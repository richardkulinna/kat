using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

// IndexedDB owns file handles, blobs and the rollback source. Only opaque IDs,
// modification timestamps and snapshot positions cross the native boundary.
internal sealed class DocumentIndex : IDisposable
{
    private const string Library = "winsqlite3.dll";
    private const CallingConvention Cdecl = CallingConvention.Cdecl;
    private const UnmanagedType Utf8 = UnmanagedType.LPUTF8Str;
    private const int Row = 100, Done = 101;
    private IntPtr db;
    private static readonly object Gate = new();

    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_open_v2([MarshalAs(Utf8)] string path, out IntPtr db, int flags, IntPtr vfs);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_close(IntPtr db);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_prepare_v2(IntPtr db, [MarshalAs(Utf8)] string sql, int length, out IntPtr stmt, IntPtr tail);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_step(IntPtr stmt);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_reset(IntPtr stmt);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_finalize(IntPtr stmt);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_bind_int64(IntPtr stmt, int index, long value);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_bind_text(IntPtr stmt, int index, [MarshalAs(Utf8)] string value, int length, IntPtr destructor);
    [DllImport(Library, CallingConvention=Cdecl)]
    [DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
    private static extern int sqlite3_column_int(IntPtr stmt, int column);

    private DocumentIndex(string file)
    {
        int code = sqlite3_open_v2(file, out db, 6, IntPtr.Zero);
        if (code != 0) { Dispose(); Check(code); }
    }

    public void Dispose()
    {
        if (db != IntPtr.Zero) sqlite3_close(db);
        db = IntPtr.Zero;
    }

    private static void Check(int code, int expected = 0)
    {
        if (code != expected) throw new IOException("SQLite " + code);
    }

    private void Statement(string sql, Action<IntPtr> run)
    {
        Check(sqlite3_prepare_v2(db, sql, -1, out var stmt, IntPtr.Zero));
        try { run(stmt); }
        finally { sqlite3_finalize(stmt); }
    }

    private void Exec(string sql) => Statement(sql, stmt => Check(sqlite3_step(stmt), Done));
    private static void Text(IntPtr stmt, int column, string value) =>
        Check(sqlite3_bind_text(stmt, column, value, -1, new IntPtr(-1)));
    private static string Digest(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    internal static int[]? Read(string scope, string payload, string? root = null, Action? interrupt = null)
    {
        if (scope.Length is 0 or > 512 || payload.Length is 0 or > 970000) return null;
        try
        {
            root ??= Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Kulinna Toolkit", "Indexes");
            Directory.CreateDirectory(root);
            lock (Gate)
            {
                using var index = new DocumentIndex(Path.Combine(root, Digest(scope) + ".sqlite"));
                return index.Query(payload, interrupt);
            }
        }
        catch (Exception ex) when (ex is IOException or InvalidDataException or UnauthorizedAccessException or DllNotFoundException
            or EntryPointNotFoundException or JsonException or InvalidOperationException or FormatException or ArgumentException)
        {
            return null; // Closing an uncommitted connection rolls the entire transaction back.
        }
    }

    private int[] Query(string payload, Action? interrupt)
    {
        string digest = Digest(payload);
        Exec("BEGIN IMMEDIATE");
        int version = 0;
        Statement("PRAGMA user_version", stmt =>
        {
            Check(sqlite3_step(stmt), Row);
            version = sqlite3_column_int(stmt, 0);
        });
        if (version == 0)
        {
            Exec("CREATE TABLE documents(pos INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, modified INTEGER NOT NULL)");
            Exec("CREATE INDEX recent ON documents(modified DESC, pos)");
            Exec("CREATE TABLE snapshot(digest TEXT PRIMARY KEY)");
            Exec("PRAGMA user_version=1");
        }
        else if (version != 1) throw new IOException("Unsupported document index");
        bool current = false;
        Statement("SELECT 1 FROM snapshot WHERE digest=?", stmt =>
        {
            Text(stmt, 1, digest);
            int code = sqlite3_step(stmt);
            if (code == Row) current = true;
            else Check(code, Done);
        });
        if (!current)
        {
            Exec("DELETE FROM documents");
            Exec("DELETE FROM snapshot");
            using var json = JsonDocument.Parse(payload);
            int pos = 0;
            Statement("INSERT INTO documents VALUES(?,?,?)", stmt =>
            {
                foreach (var record in json.RootElement.EnumerateArray())
                {
                    if (record.GetArrayLength() != 2 || pos >= 20000) throw new InvalidDataException();
                    var id = record[0].GetString();
                    if (string.IsNullOrEmpty(id) || id.Contains('\0')) throw new InvalidDataException();
                    Check(sqlite3_bind_int64(stmt, 1, pos++));
                    Text(stmt, 2, id);
                    Check(sqlite3_bind_int64(stmt, 3, record[1].GetInt64()));
                    Check(sqlite3_step(stmt), Done);
                    Check(sqlite3_reset(stmt));
                }
            });
            interrupt?.Invoke();
            Statement("INSERT INTO snapshot VALUES(?)", stmt =>
            {
                Text(stmt, 1, digest);
                Check(sqlite3_step(stmt), Done);
            });
            // Keep the first successful nonempty import for offline diagnostics.
            if (pos > 0) Exec("CREATE TABLE IF NOT EXISTS migration_backup AS SELECT * FROM documents");
        }
        var result = new List<int>();
        Statement("SELECT pos FROM documents ORDER BY modified DESC, pos", stmt =>
        {
            int code;
            while ((code = sqlite3_step(stmt)) == Row) result.Add(sqlite3_column_int(stmt, 0));
            Check(code, Done);
        });
        Exec("COMMIT");
        return result.ToArray();
    }
}
