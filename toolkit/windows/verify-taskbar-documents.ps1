param(
    [Parameter(Mandatory = $true)][Diagnostics.Process]$App,
    [Parameter(Mandatory = $true)][IntPtr]$Owner
)

$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class ToolkitTaskbarProbe
{
    public sealed class Entry
    {
        public IntPtr Handle;
        public string Title;
        public bool Visible;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct PropertyKey { public Guid Format; public uint Id; }
    [StructLayout(LayoutKind.Explicit, Size = 24)]
    private struct PropVariant
    {
        [FieldOffset(0)] public ushort Type;
        [FieldOffset(8)] public IntPtr Text;
    }

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore
    {
        void GetCount(out uint count);
        void GetAt(uint index, out PropertyKey key);
        void GetValue(ref PropertyKey key, out PropVariant value);
    }

    [DllImport("shell32.dll", PreserveSig = false)]
    private static extern void SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);
    [DllImport("ole32.dll")]
    private static extern int PropVariantClear(ref PropVariant value);

    public static string AppId(IntPtr window)
    {
        Guid iid = typeof(IPropertyStore).GUID;
        IPropertyStore store;
        SHGetPropertyStoreForWindow(window, ref iid, out store);
        var key = new PropertyKey { Format = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), Id = 5 };
        var value = new PropVariant();
        try
        {
            store.GetValue(ref key, out value);
            return value.Type == 31 ? Marshal.PtrToStringUni(value.Text) : "";
        }
        finally
        {
            PropVariantClear(ref value);
            Marshal.ReleaseComObject(store);
        }
    }

    private delegate bool EnumerateWindow(IntPtr window, IntPtr context);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
    [DllImport("user32.dll")]
    private static extern bool EnumThreadWindows(uint thread, EnumerateWindow callback, IntPtr context);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr window, StringBuilder text, int limit);
    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr wparam, IntPtr lparam, uint flags, uint timeout, out IntPtr result);

    public static Entry[] Read(IntPtr owner)
    {
        uint process;
        uint thread = GetWindowThreadProcessId(owner, out process);
        var entries = new List<Entry>();
        EnumThreadWindows(thread, delegate(IntPtr window, IntPtr context) {
            var title = new StringBuilder(240);
            if (GetWindowText(window, title, title.Capacity) != 0)
                entries.Add(new Entry {Handle = window, Title = title.ToString(), Visible = IsWindowVisible(window)});
            return true;
        }, IntPtr.Zero);
        return entries.ToArray();
    }

    public static void Message(IntPtr window, uint message, int wparam, int lparam)
    {
        IntPtr result;
        if (SendMessageTimeout(window, message, new IntPtr(wparam), new IntPtr(lparam), 2, 3000, out result) == IntPtr.Zero)
            throw new InvalidOperationException("Toolkit's document preview window did not answer the message.");
    }
}
'@

$deadline = (Get-Date).AddSeconds(30)
do {
    $App.Refresh()
    if ($App.HasExited) { throw 'Toolkit closed while preparing the document previews.' }
    $windows = @([ToolkitTaskbarProbe]::Read($Owner))
    $main = $windows | Where-Object { $_.Visible -and $_.Handle -eq $Owner -and $_.Title -match '^Taskbar-Probe-Second' }
    $detached = $windows | Where-Object { $_.Visible -and $_.Handle -ne $Owner -and $_.Title -match '^Taskbar-Second-Window' }
    if ($main -and $detached) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if (!$main -or !$detached) { throw ('Expected two real Toolkit windows. Observed: ' + ($windows.Title -join ', ')) }
if ([ToolkitTaskbarProbe]::AppId($main.Handle) -ne 'Kulinna.Toolkit' -or [ToolkitTaskbarProbe]::AppId($detached.Handle) -ne 'Kulinna.Toolkit') {
    throw 'The Windows Shell sees different application identities for the two Toolkit owner windows.'
}
$window = $main.Handle
Start-Sleep -Milliseconds 500
$proxies = @([ToolkitTaskbarProbe]::Read($window) | Where-Object { !$_.Visible -and $_.Title -match 'Taskbar-(Probe-(First|Second)|Second-Window)' })
if ($proxies.Count -ne 3) { throw "Expected three hidden Windows preview HWNDs. Found $($proxies.Count)." }
$firstPreview = $proxies | Where-Object { $_.Title -match ('^Fenster 1 ' + [char]0x00b7 + ' Taskbar-Probe-First') }
$secondPreview = $proxies | Where-Object { $_.Title -match '^Taskbar-Probe-Second' }
$detachedPreview = $proxies | Where-Object { $_.Title -match ('^Fenster 2 ' + [char]0x00b7 + ' Taskbar-Second-Window') }
if (!$firstPreview -or !$secondPreview -or !$detachedPreview) { throw 'Native preview titles or the distinct window-group labels are incorrect.' }
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0323, 0, (200 -shl 16) -bor 100)
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0326, 0, 0)
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0006, 1, 0)
$deadline = (Get-Date).AddSeconds(10)
do {
    $activated = [ToolkitTaskbarProbe]::Read($window) | Where-Object { $_.Handle -eq $window -and $_.Title -match '^Taskbar-Probe-First' }
    if ($activated) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if (!$activated) { throw 'Activating the first native preview without selecting its tab in the renderer failed.' }
[ToolkitTaskbarProbe]::Message($secondPreview.Handle, 0x0010, 0, 0)
$deadline = (Get-Date).AddSeconds(10)
do {
    $remaining = @([ToolkitTaskbarProbe]::Read($window) | Where-Object { $_.Handle -eq $secondPreview.Handle })
    if ($remaining.Count -eq 0) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if ($remaining.Count -ne 0) { throw 'Closing the second document did not remove the corresponding native preview.' }
Write-Host 'Two real windows share the Kulinna.Toolkit Shell AppUserModelID. Three native tab windows expose distinct Fenster 1 and Fenster 2 boundaries and handle DWM paint, select, and close messages.'
