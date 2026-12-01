param([Parameter(Mandatory = $true)][IntPtr]$Window)

$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class ToolkitCaptionProbe
{
    [StructLayout(LayoutKind.Sequential)]
    public struct Rect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)]
    public struct MonitorInfo { public int Size; public Rect Full, Work; public uint Flags; }

    [DllImport("user32.dll")]
    public static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")]
    private static extern IntPtr MonitorFromWindow(IntPtr window, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    private static extern bool GetMonitorInfo(IntPtr monitor, ref MonitorInfo info);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr wparam, IntPtr lparam, uint flags, uint timeout, out IntPtr result);

    public static Rect WorkArea(IntPtr window)
    {
        var info = new MonitorInfo { Size = Marshal.SizeOf(typeof(MonitorInfo)) };
        if (!GetMonitorInfo(MonitorFromWindow(window, 2), ref info)) throw new InvalidOperationException("Monitor work area unavailable.");
        return info.Work;
    }

    public static int HitTest(IntPtr window, int x, int y)
    {
        int packed = (x & 0xFFFF) | ((y & 0xFFFF) << 16);
        IntPtr result;
        IntPtr sent = SendMessageTimeout(window, 0x84, IntPtr.Zero, new IntPtr(packed), 2, 3000, out result);
        if (sent == IntPtr.Zero) throw new InvalidOperationException("Native window did not answer WM_NCHITTEST.");
        return result.ToInt32();
    }
}
'@

if (![ToolkitCaptionProbe]::IsZoomed($Window)) { throw 'The caption test requires a maximized Windows window.' }
$area = [ToolkitCaptionProbe]::WorkArea($Window)
$x = $area.Right - 1
$y = $area.Top
# The last window state message can arrive just before WindowChrome connects.
$deadline = (Get-Date).AddSeconds(8)
do {
    $hit = [ToolkitCaptionProbe]::HitTest($Window, $x, $y)
    if ($hit -eq 1) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if ($hit -ne 1) { throw "Top-right work-area pixel ($x, $y) returned native hit result $hit. Expected HTCLIENT." }
Write-Host "Maximized native top-right work-area pixel ($x, $y) returned HTCLIENT."
