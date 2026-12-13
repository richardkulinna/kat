using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Cryptography.X509Certificates;

namespace Kulinna.Toolkit;

// Never bootstrap publisher trust from a remote manifest. Signing-key rotation
// requires an explicitly installed release signed by the new key.
internal static class NativeTrust
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct FileInfo
    {
        public uint Size;
        [MarshalAs(UnmanagedType.LPWStr)] public string Path;
        public IntPtr Handle, KnownSubject;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct TrustData
    {
        public uint Size;
        public IntPtr Policy, Client;
        public uint UI, Revocation, Union;
        public IntPtr File;
        public uint Action;
        public IntPtr State, URL;
        public uint Flags, Context;
        public IntPtr Settings;
    }

    [DllImport("wintrust.dll", ExactSpelling = true)]
    private static extern int WinVerifyTrust(IntPtr window, ref Guid action, ref TrustData data);

    private static string Publisher(string path)
    {
        using var locked = File.Open(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        var action = new Guid("00AAC56B-CD44-11D0-8CC2-00C04FC295EE");
        var file = new FileInfo { Size = (uint)Marshal.SizeOf(typeof(FileInfo)), Path = path,
            Handle = locked.SafeFileHandle.DangerousGetHandle() };
        var data = new TrustData { Size = (uint)Marshal.SizeOf(typeof(TrustData)),
            UI = 2, Revocation = 1, Union = 1, Flags = 0x80, File = Marshal.AllocHGlobal((int)file.Size) };
        try
        {
            Marshal.StructureToPtr(file, data.File, false);
            if (WinVerifyTrust(new IntPtr(-1), ref action, ref data) != 0)
                throw new InvalidDataException("Windows konnte die Signatur des Updates nicht bestätigen.");
            using var cert = X509Certificate.CreateFromSignedFile(path);
            return cert.GetKeyAlgorithm() + ":" + cert.GetPublicKeyString();
        }
        finally
        {
            Marshal.DestroyStructure(data.File, typeof(FileInfo));
            Marshal.FreeHGlobal(data.File);
            GC.KeepAlive(locked);
        }
    }

    internal static void SamePublisher(string current, string next)
    {
        if (Publisher(current) != Publisher(next))
            throw new InvalidDataException("Der Signaturschlüssel des Updates stimmt nicht überein.");
    }
}
