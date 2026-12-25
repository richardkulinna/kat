using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using Kulinna.Toolkit.Explorer;
using Microsoft.Web.WebView2.Core;

namespace Kulinna.Toolkit.Host;

internal sealed partial class DocumentFiles
{
    // WebView2 writes a sibling .part file. Never publish an incomplete
    // stream. If the history volume fills after the atomic exchange, leave
    // both versions accessible rather than racing another writer on rollback.
    private static void CheckLength106(string staging, long expected)
    {
        if (expected >= 0 && new FileInfo(staging).Length != expected)
            throw new IOException("Die Datei ist unvollständig. Prüfe den freien Speicherplatz. Das Original bleibt erhalten.");
    }

    private static void PublishFile106(string staging, string path, bool replace, Action commitHistory)
    {
        string? backup = replace
            ? Path.Combine(Path.GetDirectoryName(path), "Sicherung-" + Guid.NewGuid().ToString("N") + Path.GetExtension(path))
            : null;
        if (replace) File.Replace(staging, path, backup);
        else File.Move(staging, path);
        try { commitHistory(); }
        catch (Exception error) when (backup != null && File.Exists(backup))
        {
            throw new IOException("Der vorherige Stand liegt im selben Ordner unter „" +
                Path.GetFileName(backup) + "“. " + error.Message, error);
        }
        if (backup != null) RemovePart(backup);
    }

    // Root is initialized by another part of DocumentFiles. Partial types have no
    // guaranteed cross-file field order, so resolve this only at the point of use.
    private static string AutosaveFolderFile => Path.Combine(Root, "autosave-folder.json");

    // Only an explicit Windows move may authorize replacement. Rename, trash
    // and restore continue to use the strict no-overwrite code path.
    private void MoveToSelectedFolder(string requestId, Entry entry, string folder)
    {
        string target = Path.Combine(folder, Path.GetFileName(entry.path));
        string replacement = "";
        if (!entry.path.Equals(target, StringComparison.OrdinalIgnoreCase) && File.Exists(target))
        {
            string identity = LinkedFileMoves.Capture(target);
            if (identity.Length == 0 || identity == entry.identity)
                throw new IOException("Die Zieldatei ist nicht eindeutig erreichbar.");
            string extension = Path.GetExtension(target);
            var dialog = new Microsoft.Win32.SaveFileDialog {
                Title = "Datei verschieben oder ersetzen",
                InitialDirectory = folder,
                FileName = Path.GetFileName(target),
                DefaultExt = extension,
                AddExtension = true,
                OverwritePrompt = true,
                CheckPathExists = true
            };
            dialogOpen = true;
            try
            {
                if (dialog.ShowDialog(owner) != true) { Reply(requestId, "cancelled"); return; }
            }
            finally { dialogOpen = false; }
            string chosen = Path.GetFullPath(dialog.FileName);
            if (!folder.Equals(Path.GetDirectoryName(chosen), StringComparison.OrdinalIgnoreCase) ||
                !extension.Equals(Path.GetExtension(chosen), StringComparison.OrdinalIgnoreCase))
                throw new IOException("Behalte den gewählten Ordner und die Dateiendung bei.");
            if (target.Equals(chosen, StringComparison.OrdinalIgnoreCase)) replacement = identity;
            else if (File.Exists(chosen)) throw new IOException("Wähle einen freien Namen oder bestätige den ursprünglichen Zielnamen.");
            target = chosen;
        }
        Reply(requestId, "moved", "", new[] { Describe(MoveConfirmedNative(entry, target, replacement)) });
    }

    private void DiskAutosave(string requestId, string action, string filename)
    {
        if (dialogOpen || !Program.IsEntry(view.Source)) { Reply(requestId, "cancelled"); return; }
        string fallback = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Toolkit", "Explorer");
        string path = WithRegistryLock(() => ReadRegistry<string>(AutosaveFolderFile).Find(Path.IsPathRooted) ?? fallback);
        if (action == "open-documents-folder")
        {
            // Resolve the configured local directory here. Never accept a command or path from a WebView.
            path = Path.GetFullPath(path);
            Directory.CreateDirectory(path);
            try
            {
                using var process = System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo {
                    FileName = path, Verb = "open", UseShellExecute = true
                });
            }
            catch (System.ComponentModel.Win32Exception error)
            {
                throw new IOException("Windows konnte den Toolkit-Ordner nicht öffnen.", error);
            }
            Reply(requestId, "folder", "", new[] { new { path } });
            return;
        }
        if (action == "autosave-choose")
        {
            using var picker = new System.Windows.Forms.FolderBrowserDialog {
                Description = "Ordner für automatisch gesicherte Toolkit-Dateien",
                SelectedPath = Directory.Exists(path) ? path : "",
                ShowNewFolderButton = true
            };
            dialogOpen = true;
            try
            {
                if (picker.ShowDialog(new DialogOwner(owner)) != System.Windows.Forms.DialogResult.OK)
                {
                    Reply(requestId, "cancelled");
                    return;
                }
                path = Path.GetFullPath(picker.SelectedPath);
            }
            finally { dialogOpen = false; }
        }
        if (action == "autosave-reset") path = fallback;
        if (action is "autosave-reset" or "autosave-choose")
            WithRegistryLock(() => { SaveRegistry(AutosaveFolderFile, new List<string> { path }); return true; });
        if (action != "autosave-create")
        {
            Reply(requestId, "folder", "", new[] { new { path } });
            return;
        }

        // No absolute paths from the page. Allocate a fresh file with CreateNew.
        // WebView2 receives a writable capability only for that particular copy.
        if (!ValidName(filename) || FileKinds.Find(filename) == null)
            throw new IOException("Dieses Format ist für die automatische Dateisicherung nicht verfügbar.");
        if (path == fallback)
        {
            // Fixed subfolders only. Never accept directory components from the web app.
            string app = Path.GetExtension(filename).ToLowerInvariant() switch
            {
                ".kwrite" => "Write", ".kpresent" => "Present", ".kdata" => "Data",
                ".kdesign" => "Design", ".kmotion" => "Motion", ".kref" => "References",
                ".kpdf" or ".pdf" => "PDF", ".krech" => "Rechnungen", _ => "Code"
            };
            path = Path.Combine(path, app);
            Directory.CreateDirectory(path);
        }
        if (!Directory.Exists(path)) throw new IOException("Wähle einen erreichbaren Ordner für die automatische Sicherung.");
        string file = Path.Combine(path, filename);
        using (new FileStream(file, FileMode.CreateNew, FileAccess.Write, FileShare.None)) { }
        try
        {
            var handle = view.Environment.CreateWebFileSystemFileHandle(file, CoreWebView2FileSystemHandlePermission.ReadWrite);
            view.PostWebMessageAsJson(Json.Serialize(new { type = "kulinna.files", requestId, state = "created",
                items = new[] { new { path = file } } }), new List<object> { handle });
        }
        catch (Exception error) when (error is COMException || error is NotSupportedException)
        {
            throw new IOException("Der Dateizugriff ist in dieser WebView2-Version nicht verfügbar.", error);
        }
    }
}
