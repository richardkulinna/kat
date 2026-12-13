using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using Kulinna.Toolkit.Explorer;
using Microsoft.Web.WebView2.Core;

namespace Kulinna.Toolkit.Host;

internal sealed partial class DocumentFiles
{
    // Root is initialized by another part of DocumentFiles. Partial types have no
    // guaranteed cross-file field order, so resolve this only at the point of use.
    private static string AutosaveFolderFile => Path.Combine(Root, "autosave-folder.json");

    private void DiskAutosave(string requestId, string action, string filename)
    {
        if (dialogOpen || !Program.IsEntry(view.Source)) { Reply(requestId, "cancelled"); return; }
        string fallback = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Toolkit", "Explorer");
        string path = WithRegistryLock(() => ReadRegistry<string>(AutosaveFolderFile).Find(Path.IsPathRooted) ?? fallback);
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
