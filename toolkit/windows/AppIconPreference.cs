using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Security;
using Microsoft.Win32;

namespace Kulinna.Toolkit.Host;

internal static class AppIconPreference
{
    private const string SettingsKey = @"Software\Kulinna\Toolkit";
    private const string ChoiceName = "AppIconStyle";
    private const string WindowsColorsKey = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";
    private static uint styleChanged;
    private static uint StyleChanged =>
        styleChanged != 0 ? styleChanged : styleChanged = RegisterWindowMessage("Kulinna.Toolkit.AppIconStyleChanged");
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
        return "glass";
    }

    internal static bool Set(string style)
    {
        if (!Valid(style)) return false;
        // Each restored WebView announces its style on initialization. A repeated
        // announcement must not rebuild every live taskbar thumbnail and jump list.
        if (Read() == style) return false;
        try
        {
            using var settings = Registry.CurrentUser.CreateSubKey(SettingsKey);
            if (!string.Equals(settings?.GetValue(ChoiceName) as string, style, StringComparison.Ordinal))
                settings?.SetValue(ChoiceName, style, RegistryValueKind.String);
            sessionChoice = settings == null ? style : null;
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is SecurityException) { sessionChoice = style; }
        if (sessionChoice == null && StyleChanged != 0)
            PostMessage(new IntPtr(0xffff), StyleChanged, IntPtr.Zero, IntPtr.Zero);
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

    private static string Root => Path.Combine(
        Path.GetDirectoryName(typeof(AppIconPreference).Assembly.Location) ?? AppDomain.CurrentDomain.BaseDirectory,
        "Icons");

    private static string? queuedVariant;
    private static readonly object CacheLock = new();
    internal static void RefreshShortcuts()
    {
        string variant = Variant();
        if (queuedVariant == variant) return;
        queuedVariant = variant;
        System.Threading.Tasks.Task.Run(() =>
        {
            lock (CacheLock)
            {
                if (variant != Variant()) return;
                foreach (var stem in new[] { "kulinna-toolkit", "documents", "write", "present", "data",
                    "design", "motion", "pdf", "code", "references", "rechnungen", "boards", "notes", "flow" })
                    AdaptiveShortcut.Update(Root, variant, stem);
            }
        });
    }

    internal static string Variant(bool preview = false)
    {
        string style = Read();
        return style == "symbols" && (preview || !LightTaskbar()) ? "symbols-dark" : style;
    }

    internal static string Resolve(string area, bool preview = false) => ResolveAsset(Root, area, Variant(preview));

    internal static string ResolveAsset(string root, string area, string variant)
    {
        string original = Path.Combine(root, TaskbarIdentity.IconStem(area) + ".ico");
        // The invoice ICO has its historical name in the original Windows palette.
        string stem = area switch { "invoice" => "rechnungen.ico", "documents" or "dokumente" => "documents.ico", _ => Path.GetFileName(original) };
        string candidate = Path.Combine(root, "AppStyles", variant, stem);
        return File.Exists(candidate) ? candidate : original;
    }

    internal static string FileMark(string stem) =>
        Path.Combine(Root, stem.Replace('/', Path.DirectorySeparatorChar) + ".ico");

    internal static bool IsChangeMessage(int message) =>
        message is 0x001A or 0x031A || StyleChanged != 0 && (uint)message == StyleChanged;

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern uint RegisterWindowMessage(string name);

    [DllImport("user32.dll", EntryPoint = "PostMessageW")]
    private static extern bool PostMessage(IntPtr window, uint message, IntPtr wParam, IntPtr lParam);
}
