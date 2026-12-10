using System;
using System.IO;
using System.Reflection;
using System.Security;
using System.Web.Script.Serialization;
using Microsoft.Win32;

namespace Kulinna.Toolkit.Host;

internal static class StartupPreference
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string SettingsKey = @"Software\Kulinna\Toolkit";
    private const string RunName = "Kulinna Toolkit";
    private const string ChoiceName = "StartWithWindows";

    internal static string Reply(string requestId, string action)
    {
        var json = new JavaScriptSerializer();
        try
        {
            using var run = action == "get" ? Registry.CurrentUser.OpenSubKey(RunKey) : Registry.CurrentUser.CreateSubKey(RunKey);
            using var settings = action == "get" ? Registry.CurrentUser.OpenSubKey(SettingsKey) : Registry.CurrentUser.CreateSubKey(SettingsKey);
            if (action == "enable" && run != null && settings != null)
            {
                string executable = Assembly.GetExecutingAssembly().Location;
                if (!File.Exists(executable)) throw new IOException("Die Windows-Anwendung konnte nicht gefunden werden.");
                run.SetValue(RunName, "\"" + executable + "\"", RegistryValueKind.String);
                settings.SetValue(ChoiceName, 1, RegistryValueKind.DWord);
            }
            else if (action == "disable" && run != null && settings != null)
            {
                run.DeleteValue(RunName, throwOnMissingValue: false);
                settings.SetValue(ChoiceName, 0, RegistryValueKind.DWord);
            }
            else if (action != "get") throw new IOException("Die Windows-Einstellung konnte nicht geändert werden.");

            bool enabled = run?.GetValue(RunName) is string command && !string.IsNullOrWhiteSpace(command);
            bool decided = enabled || settings?.GetValue(ChoiceName) is int;
            return json.Serialize(new {type = "kulinna.startup-preference", requestId, enabled, decided});
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is SecurityException)
        {
            return json.Serialize(new
            {
                type = "kulinna.startup-preference", requestId,
                error = "Die Autostart-Einstellung konnte nicht gelesen oder gespeichert werden."
            });
        }
    }
}
