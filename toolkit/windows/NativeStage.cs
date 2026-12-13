using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.RegularExpressions;

namespace Kulinna.Toolkit.Setup;

// Side-by-side setup. No registration or change of the active HTML pointer until
// the signed candidate and its local WebView2 runtime have passed the probe.
internal static class NativeStage
{
    private static string Host(string path) => Path.Combine(path, "Desktop", "Kulinna.Toolkit.exe");

    internal static int Run(string[] args)
    {
        try
        {
            var setup = Assembly.GetExecutingAssembly();
            Version target = setup.GetName().Version;
            if (args.Length != 5 || args[1] != target.ToString(3) ||
                !Regex.IsMatch(args[2], @"\AVersion-[0-9]+\.[0-9]+\.[0-9]+-[a-f0-9]{16}(-Reparatur-[a-f0-9]{32})?\z") ||
                !Regex.IsMatch(args[3], @"\A[a-f0-9]{64}\z") ||
                !Regex.IsMatch(args[4], @"\A(-|[a-z]{1,24})\z") ||
                new Version(args[1]) <= VersionGuard.Highest()) return 1;
            var root = ExplorerRegistration.Root;
            string previous = Path.Combine(root, args[2]);
            string uninstall = Path.Combine(root, "Uninstall.exe");
            NativeTrust.SamePublisher(Host(previous), setup.Location);
            NativeTrust.SamePublisher(Host(previous), uninstall);
            NativeTrust.SamePublisher(Host(previous), Path.ChangeExtension(Host(previous), ".dll"));
            var prior = AssemblyName.GetAssemblyName(uninstall).Version;
            if (!args[2].StartsWith("Version-" + prior.ToString(3) + "-", StringComparison.Ordinal)) return 2;
            using var payload = setup.GetManifestResourceStream("Kulinna.Portable.zip");
            var directory = InstallFiles.Install(payload, root, target);
            using (var stream = File.OpenRead(Path.Combine(directory, "index.html")))
            using (var hash = SHA256.Create())
                if (BitConverter.ToString(hash.ComputeHash(stream)).Replace("-", "").ToLowerInvariant() != args[3]) return 3;
            var candidate = Host(directory);
            using var exeLock = File.OpenRead(candidate);
            using var entryLock = File.OpenRead(Path.ChangeExtension(candidate, ".dll"));
            NativeTrust.SamePublisher(setup.Location, candidate);
            NativeTrust.SamePublisher(setup.Location, entryLock.Name);
            using (var probe = Start(candidate, "--native-probe " + args[1]))
                if (!probe.WaitForExit(20000) || probe.ExitCode != 84) return 4;
            if (new Version(args[1]) <= VersionGuard.Highest()) return 5;
            string backup = uninstall + "." + Guid.NewGuid().ToString("N") + ".bak";
            File.Copy(uninstall, backup);
            NativeActivation.Commit(
                () => Register(directory, target),
                () => { using var child = Start(candidate, args[4] == "-" ? "" : "--isolated " + args[4]); },
                () => {
                    try { Register(previous, prior); }
                    finally { File.Replace(backup, uninstall, null); }
                });
            try { File.Delete(backup); } catch (IOException) { } catch (UnauthorizedAccessException) { }
            return 0;
        }
        catch (Exception) { return 6; }
    }

    private static Process Start(string path, string arguments) =>
        Process.Start(new ProcessStartInfo(path, arguments) {
            WorkingDirectory = Path.GetDirectoryName(path), UseShellExecute = false
        }) ?? throw new IOException("Toolkit konnte nicht geöffnet werden.");

    private static void Register(string directory, Version version)
    {
        StartMenu.Install(directory);
        ExplorerRegistration.Install(directory, version);
    }
}
