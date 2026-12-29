using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
using Microsoft.Win32.SafeHandles;

namespace Kulinna.Toolkit.Host;

internal static class LinkedFileMoves
{
    private const FileAttributes UnsafeFile = FileAttributes.ReparsePoint | FileAttributes.Offline;
    private const uint ReadAttributes = 0x80;
    private const uint DeleteAccess = 0x10000;
    private const uint BackupSemantics = 0x02000000;
    private const int ScanLimit = 1600;

    [StructLayout(LayoutKind.Sequential)]
    private struct FileIdDescriptor
    {
        internal uint Size;
        internal int Kind;
        internal ulong Low, High;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct FileRenameInformation
    {
        internal byte Replace;
        internal IntPtr Root;
        internal uint NameSize;
        internal char FirstCharacter;
    }

    [DllImport("kernel32.dll", EntryPoint = "CreateFileW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern SafeFileHandle OpenPath(string name, uint access, uint share,
        IntPtr security, uint creation, uint flags, IntPtr template);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern SafeFileHandle OpenFileById(SafeFileHandle volume, ref FileIdDescriptor id,
        uint access, uint share, IntPtr security, uint flags);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern uint GetFinalPathNameByHandle(SafeFileHandle handle, StringBuilder path, uint length, uint flags);

    [DllImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SetFileInformationByHandle(SafeFileHandle file, int informationClass, IntPtr information, uint length);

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

    internal static string? FindOnVolume(string identity, string oldPath)
    {
        string? volume = LocalDirectory(Path.GetPathRoot(oldPath));
        if (volume == null) return null;
        string? found = ByIdentity(identity, volume);
        if (found != null && Capture(found) == identity) return found;

        return FindRecycled(identity, oldPath);
    }

    // Only the user's bin is checked when whole-drive recovery is disabled.
    internal static string? FindRecycled(string identity, string oldPath)
    {
        string? volume = LocalDirectory(Path.GetPathRoot(oldPath));
        if (volume == null) return null;
        // The only fallback outside configured folders is the current user's own Windows bin.
        string? user = WindowsIdentity.GetCurrent().User?.Value;
        string? bin = user == null ? null : LocalDirectory(Path.Combine(volume, "$Recycle.Bin", user));
        if (bin == null) return null;
        var pending = new Queue<(string Path, bool Subfolders)>();
        pending.Enqueue((bin, true));
        return Scan(identity, pending, includeRecycled: true);
    }

    // Called only for unresolved links. A drive letter can point at a different
    // disk after reconnecting a USB device. Use the same volume serial as the
    // file identity, not GetVolumeInformation's shorter display number.
    internal static bool VolumeUnavailable120(string identity, string oldPath)
    {
        try
        {
            string? root = Path.GetPathRoot(oldPath);
            if (root == null || root.Length != 3 || root[1] != ':') return false;
            var drive = new DriveInfo(root);
            var kind = drive.DriveType;
            if (kind == DriveType.NoRootDirectory) return true;
            if (kind != DriveType.Fixed && kind != DriveType.Removable && kind != DriveType.Unknown) return false;
            if (!drive.IsReady) return true;
            if (string.IsNullOrEmpty(identity) || identity.IndexOf(':') != 16) return false;
            using var volume = OpenPath(root, ReadAttributes, 7, IntPtr.Zero, 3, BackupSemantics, IntPtr.Zero);
            if (volume.IsInvalid) return false;
            string mounted = DocumentFiles.PhysicalIdentity(volume);
            return mounted.IndexOf(':') == 16 &&
                string.Compare(mounted, 0, identity, 0, 16, StringComparison.OrdinalIgnoreCase) != 0;
        }
        catch (Exception error) when (IsUnavailable(error)) { return false; }
    }

    // A vanished path is not a deletion. Require the original, mounted NTFS
    // volume and a verified stable file ID. Never interpret error 87 on its own.
    // Access errors, unsupported APIs, cloud placeholders and unavailable
    // parents remain unresolved. No path outside the allowed roots is read.
    internal static bool DeletedById(string identity, string oldPath)
    {
        try
        {
            string? parent = LocalDirectory(Path.GetDirectoryName(oldPath));
            if (parent == null || !string.Equals(new DriveInfo(Path.GetPathRoot(parent)).DriveFormat,
                "NTFS", StringComparison.OrdinalIgnoreCase)) return false;
            try { File.GetAttributes(oldPath); return false; }
            catch (FileNotFoundException) { }
            string[] fields = identity.Split(':');
            if (fields.Length != 3 || fields[2] != "0000000000000000" ||
                !ulong.TryParse(fields[1], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out ulong low)) return false;
            using var folder = OpenPath(parent, ReadAttributes, 7, IntPtr.Zero, 3, BackupSemantics, IntPtr.Zero);
            if (folder.IsInvalid || low == 0) return false;
            string parentId = DocumentFiles.PhysicalIdentity(folder);
            var parentFields = parentId.Split(':');
            if (parentFields.Length != 3 || parentFields[0] != fields[0] ||
                parentFields[2] != fields[2] ||
                !ulong.TryParse(parentFields[1], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out ulong controlId) ||
                controlId == 0 || controlId == low) return false;

            // NTFS on Windows Server 2025 returns ERROR_INVALID_PARAMETER for
            // an expired ID in both forms. Require both lookups to agree and
            // prove that both work on a live ID on this same volume.
            foreach (int kind in new[] { 0, 2 })
            {
                var query = new FileIdDescriptor { Size = (uint)Marshal.SizeOf<FileIdDescriptor>(), Kind = kind, Low = low };
                using var target = OpenFileById(folder, ref query, ReadAttributes, 7, IntPtr.Zero, BackupSemantics);
                int error = Marshal.GetLastWin32Error();
                if (!target.IsInvalid || (error != 2 && error != 87)) return false;
                query.Low = controlId;
                using var control = OpenFileById(folder, ref query, ReadAttributes, 7, IntPtr.Zero, BackupSemantics);
                if (control.IsInvalid || DocumentFiles.PhysicalIdentity(control) != parentId) return false;
            }
            return true;
        }
        catch (Exception error) when (IsUnavailable(error)) { return false; }
    }

    internal static bool IsRecycled(string path)
    {
        string volume = Path.GetPathRoot(path);
        return Within(path, Path.Combine(volume, "$Recycle.Bin"));
    }

    internal static bool IsToolkitTrash(string path) => path.Split('\\').Any(segment =>
        segment.StartsWith(".kulinna-papierkorb-", StringComparison.OrdinalIgnoreCase));

    internal static void MoveByIdentity(string source, string destination, string identity) =>
        MoveConfirmed(source, destination, identity, "");

    internal static void MoveConfirmed(string source, string destination, string identity, string replaceIdentity)
    {
        if (string.IsNullOrEmpty(identity) || Capture(source) != identity ||
            LocalDirectory(Path.GetDirectoryName(destination)) == null)
            throw new IOException("Die verknüpfte Originaldatei oder der Zielordner ist nicht erreichbar.");

        // Deny other readers the ability to replace this pathname while the exact file is being moved.
        using var file = OpenPath(source, ReadAttributes | DeleteAccess, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);
        if (file.IsInvalid) throw new Win32Exception(Marshal.GetLastWin32Error());
        if (DocumentFiles.PhysicalIdentity(file) != identity ||
            !source.Equals(NormalizedPath(file), StringComparison.OrdinalIgnoreCase))
            throw new IOException("Die Datei hat sich seit der Auswahl geändert.");

        byte[] name = Encoding.Unicode.GetBytes(destination);
        int nameStart = Marshal.OffsetOf<FileRenameInformation>(nameof(FileRenameInformation.FirstCharacter)).ToInt32();
        int size = nameStart + name.Length + sizeof(char);
        IntPtr information = Marshal.AllocHGlobal(size);
        try
        {
            if (replaceIdentity.Length > 0 && (identity == replaceIdentity || Capture(destination) != replaceIdentity))
                throw new IOException("Die ausgewählte Zieldatei wurde inzwischen geändert.");
            Marshal.StructureToPtr(new FileRenameInformation {
                Replace = (byte)(replaceIdentity.Length > 0 ? 1 : 0), NameSize = (uint)name.Length
            }, information, false);
            Marshal.Copy(name, 0, IntPtr.Add(information, nameStart), name.Length);
            Marshal.WriteInt16(information, size - sizeof(char), 0);
            if (!SetFileInformationByHandle(file, 3, information, (uint)size))
                throw new Win32Exception(Marshal.GetLastWin32Error());
        }
        finally { Marshal.FreeHGlobal(information); }
    }

    internal static string? Find(string identity, string origin, IEnumerable<string> selectedFolders)
    {
        var folders = selectedFolders.Select(LocalDirectory).OfType<string>().Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        string? nearby = LocalDirectory(origin);
        var candidates = new[] { nearby }.OfType<string>().Concat(folders).Distinct(StringComparer.OrdinalIgnoreCase);
        foreach (string candidate in candidates)
        {
            string? found = ByIdentity(identity, candidate);
            if (found != null && !IsToolkitTrash(found) && !IsRecycled(found) &&
                IsAllowed(found, nearby, folders) && Capture(found) == identity) return found;
        }

        // The volume API can be unavailable to a standard user. Scan only explicitly allowed paths.
        var pending = new Queue<(string Path, bool Subfolders)>();
        if (nearby != null && !folders.Any(root => string.Equals(root, nearby, StringComparison.OrdinalIgnoreCase)))
            pending.Enqueue((nearby, false));
        foreach (string folder in folders) pending.Enqueue((folder, true));
        return Scan(identity, pending, includeRecycled: false);
    }

    private static string? Scan(string identity, Queue<(string Path, bool Subfolders)> pending, bool includeRecycled)
    {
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
                    if ((attributes & UnsafeFile) != 0 || IsToolkitTrash(path) || !includeRecycled && IsRecycled(path)) continue;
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
        if (!target.IsInvalid) return NormalizedPath(target);
        if (high != 0) return null;
        id.Kind = 0; // Older NTFS volumes can use the 64-bit FileIdType form.
        using var legacy = OpenFileById(root, ref id, ReadAttributes, 7, IntPtr.Zero, 0);
        return legacy.IsInvalid ? null : NormalizedPath(legacy);
    }

    private static string? NormalizedPath(SafeFileHandle file)
    {
        var path = new StringBuilder(1024);
        uint length = GetFinalPathNameByHandle(file, path, (uint)path.Capacity, 0);
        string name = length == 0 || length >= path.Capacity ? "" : path.ToString();
        return name.StartsWith(@"\\?\", StringComparison.Ordinal) && name.Length > 7 && name[5] == ':' ? name.Substring(4) : null;
    }
}
