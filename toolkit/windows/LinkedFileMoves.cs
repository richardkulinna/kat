using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32.SafeHandles;

namespace Kulinna.Toolkit.Host;

internal static class LinkedFileMoves
{
    private const FileAttributes UnsafeFile = FileAttributes.ReparsePoint | FileAttributes.Offline;
    private const uint ReadAttributes = 0x80;
    private const uint BackupSemantics = 0x02000000;
    private const int ScanLimit = 1600;

    [StructLayout(LayoutKind.Sequential)]
    private struct FileIdDescriptor
    {
        internal uint Size;
        internal int Kind;
        internal ulong Low, High;
    }

    [DllImport("kernel32.dll", EntryPoint = "CreateFileW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern SafeFileHandle OpenPath(string name, uint access, uint share,
        IntPtr security, uint creation, uint flags, IntPtr template);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern SafeFileHandle OpenFileById(SafeFileHandle volume, ref FileIdDescriptor id,
        uint access, uint share, IntPtr security, uint flags);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern uint GetFinalPathNameByHandle(SafeFileHandle handle, StringBuilder path, uint length, uint flags);

    private static bool IsUnavailable(Exception error) => error is IOException ||
        error is UnauthorizedAccessException || error is ArgumentException || error is NotSupportedException;

    internal static string? LocalDirectory(string? candidate)
    {
        if (string.IsNullOrWhiteSpace(candidate)) return null;
        try
        {
            string path = Path.GetFullPath(candidate);
            string root = Path.GetPathRoot(path);
            if (root.Length != 3 || root[1] != ':') return null;
            var drive = new DriveInfo(root);
            if ((drive.DriveType != DriveType.Fixed && drive.DriveType != DriveType.Removable) ||
                !new[] { "NTFS", "ReFS" }.Contains(drive.DriveFormat, StringComparer.OrdinalIgnoreCase)) return null;
            for (var directory = new DirectoryInfo(path); directory != null; directory = directory.Parent)
            {
                FileAttributes attributes = directory.Attributes;
                if ((attributes & (UnsafeFile | FileAttributes.Directory)) != FileAttributes.Directory) return null;
            }
            return path.Length == root.Length ? path : path.TrimEnd('\\');
        }
        catch (Exception error) when (IsUnavailable(error)) { return null; }
    }

    private static bool IsLocalFile(string path)
    {
        try { return (File.GetAttributes(path) & (UnsafeFile | FileAttributes.Directory)) == 0; }
        catch (Exception error) when (IsUnavailable(error)) { return false; }
    }

    internal static string Capture(string path) => LocalDirectory(Path.GetDirectoryName(path)) != null && IsLocalFile(path)
        ? DocumentFiles.PhysicalIdentity(path) : "";

    private static bool Within(string path, string folder) =>
        path.StartsWith(folder.EndsWith("\\", StringComparison.Ordinal) ? folder : folder + "\\", StringComparison.OrdinalIgnoreCase);

    internal static bool IsAllowed(string path, string? origin, IEnumerable<string> selectedFolders) =>
        string.Equals(Path.GetDirectoryName(path), origin, StringComparison.OrdinalIgnoreCase) ||
        selectedFolders.Any(root => Within(path, root));

    internal static string? ActualName(string path)
    {
        using var file = OpenPath(path, ReadAttributes, 7, IntPtr.Zero, 3, 0, IntPtr.Zero);
        return file.IsInvalid ? null : NormalizedPath(file);
    }

    internal static string? Find(string identity, string origin, IEnumerable<string> selectedFolders)
    {
        var folders = selectedFolders.Select(LocalDirectory).OfType<string>().Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        string? nearby = LocalDirectory(origin);
        var candidates = new[] { nearby }.OfType<string>().Concat(folders).Distinct(StringComparer.OrdinalIgnoreCase);
        foreach (string candidate in candidates)
        {
            string? found = ByIdentity(identity, candidate);
            if (found != null && IsAllowed(found, nearby, folders) && Capture(found) == identity) return found;
        }

        // The volume API can be unavailable to a standard user. Scan only explicitly allowed paths.
        var pending = new Queue<(string Path, bool Subfolders)>();
        if (nearby != null && !folders.Any(root => string.Equals(root, nearby, StringComparison.OrdinalIgnoreCase)))
            pending.Enqueue((nearby, false));
        foreach (string folder in folders) pending.Enqueue((folder, true));
        var visited = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var clock = Stopwatch.StartNew();
        int left = ScanLimit;
        while (pending.Count != 0 && left > 0 && clock.ElapsedMilliseconds < 220)
        {
            var next = pending.Dequeue();
            if (!visited.Add(next.Path)) continue;
            try
            {
                foreach (string path in Directory.EnumerateFileSystemEntries(next.Path))
                {
                    if (--left < 0 || clock.ElapsedMilliseconds >= 220) return null;
                    FileAttributes attributes;
                    try { attributes = File.GetAttributes(path); }
                    catch (Exception error) when (IsUnavailable(error)) { continue; }
                    if ((attributes & UnsafeFile) != 0) continue;
                    if ((attributes & FileAttributes.Directory) != 0)
                    {
                        if (next.Subfolders) pending.Enqueue((path, true));
                    }
                    else if (DocumentFiles.PhysicalIdentity(path) == identity)
                    {
                        return LocalDirectory(Path.GetDirectoryName(path)) != null ? path : null;
                    }
                }
            }
            catch (Exception error) when (IsUnavailable(error)) { }
        }
        return null;
    }

    private static string? ByIdentity(string identity, string folder)
    {
        string[] fields = identity.Split(':');
        if (fields.Length != 3 ||
            !ulong.TryParse(fields[1], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out ulong low) ||
            !ulong.TryParse(fields[2], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out ulong high)) return null;
        using var root = OpenPath(folder, ReadAttributes, 7, IntPtr.Zero, 3, BackupSemantics, IntPtr.Zero);
        if (root.IsInvalid) return null;
        var id = new FileIdDescriptor { Size = (uint)Marshal.SizeOf<FileIdDescriptor>(), Kind = 2, Low = low, High = high };
        using var target = OpenFileById(root, ref id, ReadAttributes, 7, IntPtr.Zero, 0);
        return target.IsInvalid ? null : NormalizedPath(target);
    }

    private static string? NormalizedPath(SafeFileHandle file)
    {
        var path = new StringBuilder(1024);
        uint length = GetFinalPathNameByHandle(file, path, (uint)path.Capacity, 0);
        string name = length == 0 || length >= path.Capacity ? "" : path.ToString();
        return name.StartsWith(@"\\?\", StringComparison.Ordinal) && name.Length > 7 && name[5] == ':' ? name.Substring(4) : null;
    }
}
