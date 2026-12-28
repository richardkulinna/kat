using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Security;

namespace Kulinna.Toolkit;

// A pin copies the icon path from its link. Keep that path stable when switching
// packs, and refresh only Toolkit resources. Never modify a user's pins.
internal static class AdaptiveShortcut
{
    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern void SHChangeNotify(int change, uint flags, string path, IntPtr unused);

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct ShellFileInfo
    {
        public IntPtr Icon;
        public int Index;
        public uint Attributes;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string Name;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)] public string Type;
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr SHGetFileInfo(string path, uint attributes, out ShellFileInfo info, uint size, uint flags);

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern void SHUpdateImage(string path, int iconIndex, uint flags, int imageIndex);

    internal static string Update(string icons, string variant, string stem)
    {
        string source = Path.Combine(icons, "AppStyles", variant, stem + ".ico");
        string folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                     "Kulinna", "Toolkit", "ShortcutIcons");
        string dest = Path.Combine(folder, stem + ".ico");
        string temp = Path.Combine(folder, Guid.NewGuid().ToString("N") + ".tmp");
        try
        {
            Directory.CreateDirectory(folder);
            try
            {
                File.Copy(source, temp);
                if (File.Exists(dest)) File.Replace(temp, dest, null);
                else File.Move(temp, dest);
            }
            finally { if (File.Exists(temp)) File.Delete(temp); }
            SHChangeNotify(0x2000, 0x2005, dest, IntPtr.Zero); // UPDATEITEM, PATHW, FLUSHNOWAIT
            // Pinned links retain the same ICO path. Notify Explorer about
            // that specific image-list slot without clearing other apps' icons.
            if (SHGetFileInfo(dest, 0, out var info, (uint)Marshal.SizeOf<ShellFileInfo>(), 0x4000) != IntPtr.Zero &&
                info.Index > 0) SHUpdateImage(dest, 0, 0, info.Index);
            return dest;
        }
        catch (Exception ex) when (ex is IOException || ex is UnauthorizedAccessException || ex is SecurityException)
        { return source; }
    }
}
