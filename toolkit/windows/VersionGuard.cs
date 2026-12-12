using System;
using System.IO;
using Microsoft.Win32;

namespace Kulinna.Toolkit;

// Shared by Setup and the host. A component update can be newer than the installed EXE.
internal static class VersionGuard
{
    private const string Product = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Kulinna.Toolkit";
    private const string Preferences = @"Software\Kulinna\Toolkit";
    private const string LastOpened = "LastOpenedVersion";
    private static readonly string Cache = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Kulinna", "Toolkit", "Updates", "v8");
    private static readonly string Pointer = Path.Combine(Cache, "active.txt");

    private static Version Read(string key, string name)
    {
        using var entry = Registry.CurrentUser.OpenSubKey(key);
        return Parse(entry?.GetValue(name) as string);
    }

    private static Version Parse(string? value) =>
        Version.TryParse(value, out var version) && version.Build >= 0
            ? new Version(version.Major, version.Minor, version.Build) : new Version(0, 0, 0);

    private static Version Active() =>
        File.Exists(Pointer) && new FileInfo(Pointer).Length <= 64
            ? Parse(File.ReadAllText(Pointer).Trim()) : new Version(0, 0, 0);

    internal static Version Highest()
    {
        var installed = Read(Product, "DisplayVersion");
        var opened = Read(Preferences, LastOpened);
        var highest = installed > opened ? installed : opened;
        var pending = Active();
        return pending > highest ? pending : highest;
    }

    internal static void Opening(Version selected)
    {
        // Serialize simultaneous launches of independent Toolkit apps.
        using var mutex = new System.Threading.Mutex(false, @"Local\Kulinna.Toolkit.VersionGuard");
        try
        {
            if (!mutex.WaitOne(TimeSpan.FromSeconds(5)))
                throw new IOException("Eine andere App prüft die Toolkit-Version. Versuche es gleich erneut.");
        }
        catch (System.Threading.AbandonedMutexException) { }
        try
        {
            Version opened = Read(Preferences, LastOpened);
            Version installed = Read(Product, "DisplayVersion");
            Version previous = installed > opened ? installed : opened;
            if (selected < previous)
                throw new InvalidOperationException($"Version {previous} wurde bereits installiert oder verwendet. " +
                    "Öffne die aktuelle Version oder verwende für den Wechsel zu einer älteren Version deren Windows-Setup.");
            if (selected > opened) Remember(selected);
        }
        finally { mutex.ReleaseMutex(); }
    }

    private static void Remember(Version selected)
    {
        using var key = Registry.CurrentUser.CreateSubKey(Preferences);
        key.SetValue(LastOpened, selected.ToString(3), RegistryValueKind.String);
    }

    // Only the explicit, confirmed Setup path may lower the floor. Keep the newer
    // bundle and back up the pointer, without deleting or rewriting any user data.
    internal static void ConfirmedDowngrade(Version selected, Version consented)
    {
        Directory.CreateDirectory(Cache);
        using var gate = File.Open(Path.Combine(Cache, "install.lock"), FileMode.OpenOrCreate, FileAccess.Write, FileShare.None);
        if (Highest() > consented)
            throw new InvalidOperationException("Eine neuere Version ist hinzugekommen. Starte das Setup erneut.");
        if (Active() > selected)
            File.Move(Pointer, Path.Combine(Cache, "active-before-downgrade-" + Guid.NewGuid().ToString("N") + ".txt"));
        Remember(selected);
    }
}
