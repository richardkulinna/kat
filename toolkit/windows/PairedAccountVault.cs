using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;

namespace Kulinna.Toolkit.Host;

internal static class PairedAccountVault
{
    private static readonly string PathName = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "Kulinna", "Toolkit", "Accounts", "pairing.dat");
    private static readonly byte[] Purpose = Encoding.UTF8.GetBytes("Kulinna.Toolkit.Account.Pairing.v1");
    private static readonly Regex Token = new Regex(@"\A[A-Za-z0-9_-]{43}\z");

    internal static bool Handles(string action) =>
        action is "paired-capability" or "paired-read" or "paired-write" or "paired-import" or "paired-remove";

    internal static string Reply(string requestId, string action, string input)
    {
        string envelope = "", error = "";
        var json = new JavaScriptSerializer { MaxJsonLength = 4096 };
        if (action == "paired-capability")
            return json.Serialize(new { type = "kulinna.account", requestId, envelope = "1:null", error });
        try
        {
            using var guard = new Mutex(false, @"Local\Kulinna.Toolkit.PairedAccount");
            try
            {
                if (!guard.WaitOne(TimeSpan.FromSeconds(2))) throw new IOException();
            }
            catch (AbandonedMutexException) { }
            try
            {
                if (action == "paired-remove" && input.Length == 0)
                {
                    if (File.Exists(PathName)) File.Delete(PathName);
                    envelope = "1:null";
                }
                else
                {
                    string? stored = action == "paired-write" ? null : Read();
                    if (action == "paired-remove" && Token.IsMatch(input) && stored != null && Proof(json, stored) == input)
                    {
                        File.Delete(PathName);
                        stored = null;
                    }
                    if (action == "paired-write" || action == "paired-import" && stored == null)
                    {
                        if (!Token.IsMatch(Proof(json, input))) throw new InvalidDataException();
                        Write(input);
                        stored = input;
                    }
                    envelope = "1:" + (stored ?? "null");
                }
            }
            finally { guard.ReleaseMutex(); }
        }
        catch (Exception)
        {
            error = "Die lokale Geräteanmeldung konnte nicht gespeichert oder gelesen werden.";
        }
        return json.Serialize(new { type = "kulinna.account", requestId, envelope, error });
    }

    private static string Proof(JavaScriptSerializer json, string input)
    {
        if (input.Length > 512) throw new InvalidDataException();
        var data = json.Deserialize<Dictionary<string, object>>(input);
        if (data == null || !data.TryGetValue("token", out var value)) throw new InvalidDataException();
        return value as string ?? "";
    }

    private static string? Read()
    {
        if (!File.Exists(PathName)) return null;
        if (new FileInfo(PathName).Length > 4096) throw new InvalidDataException();
        byte[] plain = ProtectedData.Unprotect(File.ReadAllBytes(PathName), Purpose, DataProtectionScope.CurrentUser);
        try { return Encoding.UTF8.GetString(plain); }
        finally { Array.Clear(plain, 0, plain.Length); }
    }

    private static void Write(string input)
    {
        string directory = Path.GetDirectoryName(PathName)!;
        Directory.CreateDirectory(directory);
        byte[] plain = Encoding.UTF8.GetBytes(input);
        byte[] encrypted;
        try { encrypted = ProtectedData.Protect(plain, Purpose, DataProtectionScope.CurrentUser); }
        finally { Array.Clear(plain, 0, plain.Length); }
        string temporary = Path.Combine(directory, Guid.NewGuid().ToString("N") + ".tmp");
        try
        {
            File.WriteAllBytes(temporary, encrypted);
            if (File.Exists(PathName)) File.Replace(temporary, PathName, null);
            else File.Move(temporary, PathName);
        }
        finally { File.Delete(temporary); }
    }
}
