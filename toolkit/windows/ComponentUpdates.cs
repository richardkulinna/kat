using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Runtime.Serialization;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace Kulinna.Toolkit.Host;

internal sealed partial class UpdateService
{
    // Increment whenever newer HTML requires an incompatible change in the Windows bridge.
    private const int ComponentBridge = 5;
    private const int MaxHtml = 80 * 1024 * 1024;
    private static readonly Lazy<bool> CanStageNative = new Lazy<bool>(() =>
    {
        var directory = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
        var installed = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Kulinna Toolkit");
        if (directory.Name != "Desktop" || !string.Equals(directory.Parent?.Parent?.FullName, installed, StringComparison.OrdinalIgnoreCase)) return false;
        try
        {
            using var certificate = System.Security.Cryptography.X509Certificates.X509Certificate.CreateFromSignedFile(
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Kulinna.Toolkit.exe"));
            return true;
        }
        catch (System.Security.Cryptography.CryptographicException) { return false; }
        catch (IOException) { return false; }
    });
    internal static int Bridge116 => ComponentBridge;
    internal static bool CanStage116 => CanStageNative.Value;
    private string used116 = "full";
    private string[]? applied116;
    internal string[] Applied116 => applied116 ??= ReadApplied116();

    private string[] ReadApplied116()
    {
        try
        {
            string? inherited = Environment.GetEnvironmentVariable("KULINNA_TOOLKIT_NATIVE_STAGE_116");
            if (inherited != null)
            {
                Environment.SetEnvironmentVariable("KULINNA_TOOLKIT_NATIVE_STAGE_116", null);
                var fields = inherited.Split('|');
                if (fields.Length == 2 && fields[1] == running.ToString() && CanStage116 &&
                    typeof(UpdateService).Assembly.GetName().Version!.ToString(3) == fields[1] &&
                    Version.TryParse(fields[0], out var prior) && prior < running)
                    RememberApplied116("native", prior, running);
            }
            string path = Path.Combine(Root, "last-route-116.txt");
            var info = new FileInfo(path);
            if (info.Exists && info.Length < 150 && (info.Attributes & FileAttributes.ReparsePoint) == 0)
            {
                var fields = File.ReadAllLines(path);
                if (fields.Length == 3 && fields[2] == running.ToString() &&
                    Version.TryParse(fields[1], out var from) && from < running &&
                    (fields[0] == "full" || fields[0] == "delta" || fields[0] == "native" && CanStage116))
                    return fields;
            }
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
        return new[] { "", "", "" };
    }

    private void RememberApplied116(string route, Version from, Version target)
    {
        try
        {
            string path = Path.Combine(Root, "last-route-116.txt");
            File.Delete(path);
            using var file = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None);
            using var writer = new StreamWriter(file, Encoding.ASCII);
            writer.WriteLine(route);
            writer.WriteLine(from.ToString());
            writer.WriteLine(target.ToString());
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    private string PreferredRoute116(ComponentRelease component)
    {
        var native = component.nativeSetup;
        if (CanStage116 && native != null && ComponentHash(native.sha) && native.size > 0 &&
            native.size <= 256 * 1024 * 1024 && Regex.IsMatch(native.commit ?? "", @"\A[a-f0-9]{40}\z"))
            return "native";
        var patch = component.patches.FirstOrDefault(item => item != null && item.from == running.ToString() &&
            item.size > 0 && item.size < component.fullSize && ComponentHash(item.sha) && ComponentHash(item.baseSha));
        try
        {
            if (patch != null && runningHtml != null && Sha256(runningHtml) == patch.baseSha) return "delta";
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
        return "full";
    }

    internal Version Running => running;
    private string? runningHtml;
    private IProgress<ClosedUpdateProgress>? closedUpdateProgress;

    internal async Task InstallAfterExit(string bundledHtml, Version target, IProgress<ClosedUpdateProgress> progress)
    {
        await Gate.WaitAsync();
        try
        {
            closedUpdateProgress = progress;
            progress.Report(new ClosedUpdateProgress("Update wird geprüft …"));
            GetEntryFile(bundledHtml);
            if (target <= running) return;
            var previous116 = running;
            used116 = "full";
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(90));
            Version? offered = await FetchManualVersion(timeout.Token);
            if (offered != null)
            {
                if (offered != target)
                    throw new InvalidDataException("Die angebotene Version hat sich geändert. Prüfe erneut nach Updates.");
                var component = await FindComponents(target, timeout.Token);
                if (component == null)
                    throw new InvalidDataException("Für dieses Update ist ein Windows-Setup erforderlich.");
                if (CanStageNative.Value && component.nativeSetup != null)
                {
                    await InstallNative(component.nativeSetup, target, component.htmlSha, timeout.Token);
                    return;
                }
                await InstallInterface(target, (directory, html) =>
                    FetchComponent(component, target, directory, html, timeout.Token));
            }
            else
            {
                var legacy = await Latest(timeout.Token);
                if (legacy.Version != target || !legacy.Compatible)
                    throw new InvalidDataException("Das gewählte Update ist nicht mehr verfügbar. Prüfe erneut nach Updates.");
                await Install(legacy, timeout.Token);
            }
            progress.Report(new ClosedUpdateProgress("Toolkit wird neu geöffnet …"));
            GetEntryFile(bundledHtml);
            if (running < target)
                throw new InvalidDataException("Das Update konnte nicht aktiviert werden. Die vorige Version wird geöffnet.");
            if (running == target) RememberApplied116(used116, previous116, target);
        }
        finally
        {
            closedUpdateProgress = null;
            Gate.Release();
        }
    }

    private void ReportDownloadProgress(int received, int total)
    {
        closedUpdateProgress?.Report(new ClosedUpdateProgress("Update wird geladen …", received, total));
    }

    internal async Task<bool> IsPreparedForRestart(string requested)
    {
        await Gate.WaitAsync();
        try
        {
            if (!Version.TryParse(requested, out var version) || version.Build < 0 ||
                version.Revision != -1 || version <= running) return false;
            Version selected = SelectedVersion();
            return selected > running && selected >= version && ValidCache(selected);
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is InvalidDataException)
        {
            return false;
        }
        finally { Gate.Release(); }
    }

    [DataContract]
    private sealed class ComponentRelease
    {
        [DataMember] public string version = "";
        [DataMember] public int bridge;
        [DataMember] public int[]? compatibleBridges;
        [DataMember] public int fullSize;
        [DataMember] public string fullSha = "";
        [DataMember] public int htmlSize;
        [DataMember] public string htmlSha = "";
        [DataMember] public NativeRelease? nativeSetup;
        [DataMember] public ComponentPatch[] patches = Array.Empty<ComponentPatch>();
    }

    [DataContract]
    private sealed class NativeRelease
    {
        [DataMember] public int size;
        [DataMember] public string sha = "";
        [DataMember] public string commit = "";
    }

    private async Task InstallNative(NativeRelease release, Version target, string htmlSha, CancellationToken token)
    {
        if (!ComponentHash(release.sha) || release.size <= 0 || release.size > 256 * 1024 * 1024 ||
            !Regex.IsMatch(release.commit ?? "", @"\A[a-f0-9]{40}\z"))
            throw new InvalidDataException("Das native Update hat ungültige Paketdaten.");
        var host = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
        var previous = host.Parent!;
        string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Programs", "Kulinna Toolkit");
        if (!string.Equals(previous.Parent?.FullName, root, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("Für eine portable Installation ist das vollständige Setup erforderlich.");
        var temp = Directory.CreateDirectory(Path.Combine(Root, Guid.NewGuid().ToString("N")));
        string setup = Path.Combine(temp.FullName, "Kulinna Toolkit Setup.exe");
        try
        {
            string url = "https://raw.githubusercontent.com/richardkulinna/kat/" + release.commit + "/release.exe";
            await Download(url, setup, release.size, release.sha, token);
            // Deny modification or replacement between verification and process startup.
            using var locked = File.Open(setup, FileMode.Open, FileAccess.Read, FileShare.Read);
            if (Sha256(setup) != release.sha || System.Reflection.AssemblyName.GetAssemblyName(setup).Version!.ToString(3) != target.ToString(3))
                throw new InvalidDataException("Die Setup-Version stimmt nicht mit dem Update überein.");
            NativeTrust.SamePublisher(Path.Combine(host.FullName, "Kulinna.Toolkit.exe"), setup);
            token.ThrowIfCancellationRequested();
            closedUpdateProgress?.Report(new ClosedUpdateProgress("Windows-Komponenten werden geprüft …"));
            string arguments = "--native-stage " + target.ToString(3) + " " + previous.Name + " " +
                htmlSha + " " + ClosedUpdateRunner.Isolated;
            var launch = new System.Diagnostics.ProcessStartInfo(setup, arguments)
                { WorkingDirectory = temp.FullName, UseShellExecute = false };
            launch.EnvironmentVariables["KULINNA_TOOLKIT_NATIVE_STAGE_116"] = running + "|" + target;
            using var installer = System.Diagnostics.Process.Start(launch);
            // Once registration starts, never interrupt it in the middle of a rollback.
            if (installer == null) throw new IOException("Das Windows-Setup konnte nicht gestartet werden.");
            await Task.Run(() => installer.WaitForExit());
            if (installer.ExitCode != 0)
                throw new IOException("Das native Update ist fehlgeschlagen. Die vorige Version wird erneut geöffnet.");
            ClosedUpdateRunner.NativeStarted = true;
        }
        finally
        {
            try { File.Delete(setup); temp.Delete(); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }
    }

    [DataContract]
    private sealed class ComponentPatch
    {
        [DataMember] public string from = "";
        [DataMember] public int size;
        [DataMember] public string sha = "";
        [DataMember] public string baseSha = "";
    }

    private static bool ComponentHash(string value) => value != null && Regex.IsMatch(value, "\\A[a-f0-9]{64}\\z");

    private static string ComponentRoot(Version version) =>
        "https://tools.kulinna.art/toolkit/components/v" + version + "/";

    private async Task<ComponentRelease?> FindComponents(Version version, CancellationToken token)
    {
        if (version <= running) return null;
        // An older edge may ignore the headers. A malformed response can be
        // retried once on the same origin with the legacy request.
        return await RequestComponents(version, true, token) ??
            await RequestComponents(version, false, token);
    }

    private async Task<ComponentRelease?> RequestComponents(Version version, bool negotiate, CancellationToken token)
    {
        var url = new Uri(ComponentRoot(version) + "manifest.json");
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(token);
        limit.CancelAfter(TimeSpan.FromSeconds(7));
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            if (negotiate)
            {
                request.Headers.Add("X-Toolkit-Protocol", "1");
                if (CanStageNative.Value) request.Headers.Add("X-Toolkit-Native", "1");
                request.Headers.Add("X-Toolkit-Bridge", ComponentBridge.ToString(System.Globalization.CultureInfo.InvariantCulture));
                request.Headers.Add("X-Toolkit-From", running.ToString());
            }
            using var response = await Client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, limit.Token);
            if (response.StatusCode != HttpStatusCode.OK || response.RequestMessage?.RequestUri != url ||
                !string.Equals(response.Content.Headers.ContentType?.MediaType, "application/json", StringComparison.OrdinalIgnoreCase))
                return null;

            using var stream = await response.Content.ReadAsStreamAsync();
            using var json = new MemoryStream();
            await CopyLimited(stream, json, 8192, limit.Token);
            json.Position = 0;
            var release = ReadJson<ComponentRelease>(json);
            if (release == null || version <= running || release.version != version.ToString() || (release.bridge != ComponentBridge &&
                release.compatibleBridges?.Contains(ComponentBridge) != true) ||
                release.fullSize <= 0 || release.fullSize > 40 * 1024 * 1024 || release.htmlSize <= 0 ||
                release.htmlSize > MaxHtml || !ComponentHash(release.fullSha) || !ComponentHash(release.htmlSha)) return null;

            release.patches ??= Array.Empty<ComponentPatch>();
            return release;
        }
        catch (OperationCanceledException) when (!token.IsCancellationRequested) { return null; }
        catch (Exception error) when (error is HttpRequestException || error is IOException ||
            error is SerializationException || error is InvalidDataException || error is System.Xml.XmlException)
        { return null; }
    }

    private static void CopyComponentBytes(Stream input, Stream output, int size, byte[] buffer, CancellationToken token)
    {
        while (size > 0)
        {
            token.ThrowIfCancellationRequested();
            int read = input.Read(buffer, 0, Math.Min(size, buffer.Length));
            if (read == 0) throw new InvalidDataException("Das Teilupdate ist unvollständig.");
            output.Write(buffer, 0, read);
            size -= read;
        }
    }

    internal static void ApplyComponentPatch(Stream baseline, Stream patch, Stream output, int expected, CancellationToken token)
    {
        using var reader = new BinaryReader(patch, Encoding.ASCII, leaveOpen: true);
        if (new string(reader.ReadChars(8)) != "KTDELTA1" || reader.ReadUInt32() != expected)
            throw new InvalidDataException("Das Teilupdate hat ein ungültiges Format.");
        var buffer = new byte[64 * 1024];
        int remaining = expected;
        while (remaining > 0)
        {
            token.ThrowIfCancellationRequested();
            byte type = reader.ReadByte();
            int size = reader.ReadInt32();
            if (size <= 0 || size > remaining) throw new InvalidDataException("Das Teilupdate hat eine ungültige Länge.");
            Stream source = patch;
            if (type == 1)
            {
                int offset = reader.ReadInt32();
                if (offset < 0 || (long)offset + size > baseline.Length)
                    throw new InvalidDataException("Das Teilupdate verweist auf ungültige Daten.");
                baseline.Position = offset;
                source = baseline;
            }
            else if (type != 0) throw new InvalidDataException("Das Teilupdate verwendet einen unbekannten Befehl.");

            CopyComponentBytes(source, output, size, buffer, token);
            remaining -= size;
        }
        if (patch.ReadByte() != -1) throw new InvalidDataException("Das Teilupdate enthält zusätzliche Daten.");
    }

    private static bool ValidComponent(string path, ComponentRelease release) =>
        new FileInfo(path).Length == release.htmlSize && Sha256(path) == release.htmlSha;

    private async Task FetchComponent(ComponentRelease release, Version version, string directory, string html, CancellationToken token)
    {
        string root = ComponentRoot(version);
        string archive = Path.Combine(directory, "component.gz");
        string? baselinePath = runningHtml;
        var patch = release.patches.FirstOrDefault(item => item != null && item.from == running.ToString() &&
            item.size > 0 && item.size < release.fullSize && ComponentHash(item.sha) && ComponentHash(item.baseSha));

        if (patch != null && baselinePath != null && File.Exists(baselinePath))
        {
            try
            {
                if (Sha256(baselinePath) == patch.baseSha)
                {
                    await Download(root + "from-" + running + ".gz", archive, patch.size, patch.sha, token);
                    using (var baseline = File.OpenRead(baselinePath))
                    using (var file = File.OpenRead(archive))
                    using (var compressed = new GZipStream(file, CompressionMode.Decompress))
                    using (var output = File.Create(html))
                        ApplyComponentPatch(baseline, compressed, output, release.htmlSize, token);
                    if (ValidComponent(html, release)) { File.Delete(archive); used116 = "delta"; return; }
                }
            }
            catch (Exception error) when (error is HttpRequestException || error is IOException || error is InvalidDataException)
            {
                // A missing or damaged delta can be replaced by the verified complete HTML component.
            }
        }

        await Download(root + "interface.gz", archive, release.fullSize, release.fullSha, token);
        using (var file = File.OpenRead(archive))
        using (var compressed = new GZipStream(file, CompressionMode.Decompress))
        using (var output = File.Create(html))
            await CopyLimited(compressed, output, release.htmlSize, token);
        if (!ValidComponent(html, release))
            throw new InvalidDataException("Die Prüfsumme der aktualisierten Oberfläche stimmt nicht.");
        File.Delete(archive);
    }
}
