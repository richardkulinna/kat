using System;
using System.IO;
using System.Security;
using Microsoft.Win32;

namespace Kulinna.Toolkit.Host;

internal static class AppIconPreference
{
    private const string SettingsKey = @"Software\Kulinna\Toolkit";
    private const string ChoiceName = "AppIconStyle";
    private const string WindowsColorsKey = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";
    private static string? sessionChoice;

    private static bool Valid(string? choice) => choice is "original" or "symbols" or "glass";

    private static string Read()
    {
        if (sessionChoice != null) return sessionChoice;
        try
        {
            using var settings = Registry.CurrentUser.OpenSubKey(SettingsKey);
            if (settings?.GetValue(ChoiceName) is string saved && Valid(saved)) return saved;
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is SecurityException) { }
        return "original";
    }

    internal static bool Set(string style)
    {
        if (!Valid(style)) return false;
        try
        {
            using var settings = Registry.CurrentUser.CreateSubKey(SettingsKey);
            if (!string.Equals(settings?.GetValue(ChoiceName) as string, style, StringComparison.Ordinal))
                settings?.SetValue(ChoiceName, style, RegistryValueKind.String);
            sessionChoice = settings == null ? style : null;
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is SecurityException) { sessionChoice = style; }
        return true;
    }

    private static bool LightTaskbar()
    {
        try
        {
            using var settings = Registry.CurrentUser.OpenSubKey(WindowsColorsKey);
            return settings?.GetValue("SystemUsesLightTheme") is int choice && choice != 0;
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is SecurityException) { return false; }
    }

    internal static string Resolve(string area)
    {
        string appRoot = Path.GetDirectoryName(typeof(AppIconPreference).Assembly.Location)
            ?? AppDomain.CurrentDomain.BaseDirectory;
        string root = Path.Combine(appRoot, "Icons");
        string original = TaskbarIdentity.IconStem(area) + ".ico";
        string style = Read();
        if (style == "original") return Path.Combine(root, original);
        if (style == "symbols" && !LightTaskbar()) style = "symbols-dark";
        string stem = area == "invoice" ? "rechnungen.ico" : original;
        string candidate = Path.Combine(root, "AppStyles", style, stem);
        return File.Exists(candidate) ? candidate : Path.Combine(root, original);
    }
}
