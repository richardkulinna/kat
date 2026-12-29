param(
    [Parameter(Mandatory = $true)][Diagnostics.Process]$App,
    [Parameter(Mandatory = $true)][IntPtr]$Owner,
    [switch]$IconStyles,
    [switch]$AdaptiveIcons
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
    public struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr window, out Rect bounds);

    public static Rect Bounds(IntPtr window)
    {
        Rect bounds;
        if (!GetWindowRect(window, out bounds)) throw new InvalidOperationException("Toolkit window bounds unavailable.");
        return bounds;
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

    public static string AppId(IntPtr window) { return ReadProperty(window, 5); }
    public static string RelaunchIcon(IntPtr window) { return ReadProperty(window, 3); }
    public static string RelaunchCommand(IntPtr window) { return ReadProperty(window, 2); }

    private static string ReadProperty(IntPtr window, uint id)
    {
        Guid iid = typeof(IPropertyStore).GUID;
        IPropertyStore store;
        SHGetPropertyStoreForWindow(window, ref iid, out store);
        var key = new PropertyKey { Format = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), Id = id };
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
    [DllImport("user32.dll")]
    public static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr window, int command);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr wparam, IntPtr lparam, uint flags, uint timeout, out IntPtr result);

    public static long IconHandle(IntPtr window, int kind)
    {
        IntPtr icon;
        if (SendMessageTimeout(window, 0x7f, new IntPtr(kind), IntPtr.Zero, 2, 3000, out icon) == IntPtr.Zero ||
            icon == IntPtr.Zero) throw new InvalidOperationException("No WM_GETICON response.");
        return icon.ToInt64();
    }

    public static bool HasSmallIcon(IntPtr window)
    {
        IntPtr icon;
        return SendMessageTimeout(window, 0x7f, IntPtr.Zero, IntPtr.Zero, 2, 3000, out icon) != IntPtr.Zero &&
            icon != IntPtr.Zero;
    }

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
        if (SendMessageTimeout(window, message, new IntPtr(wparam), new IntPtr(lparam), 2, 8000, out result) == IntPtr.Zero)
            throw new InvalidOperationException(String.Format("Toolkit's preview did not answer message 0x{0:X} (Win32 {1}).",
                message, Marshal.GetLastWin32Error()));
    }
}
'@

$deadline = (Get-Date).AddSeconds(30)
do {
    $App.Refresh()
    if ($App.HasExited) { throw 'Toolkit closed while preparing the document previews.' }
    $windows = @([ToolkitTaskbarProbe]::Read($Owner))
    $main = $windows | Where-Object { $_.Visible -and $_.Title -match '^Taskbar-Probe-Second' }
    $detached = $windows | Where-Object { $_.Visible -and $_.Handle -ne $Owner -and $_.Title -match '^Taskbar-Second-Window' }
    $writer = $windows | Where-Object { $_.Visible -and $_.Handle -ne $Owner -and $_.Title.EndsWith('Write | Kulinna Toolkit') }
    if ($main -and $detached -and $writer) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if (!$main -or !$detached -or !$writer) { throw ('Expected two Code windows and one Write window. Observed: ' + ($windows.Title -join ', ')) }
if ($main.Handle -eq $Owner -or $detached.Handle -eq $main.Handle -or $writer.Handle -eq $main.Handle) {
    throw 'The Code and Write windows must remain separate from the original Documents window.'
}
if ([ToolkitTaskbarProbe]::AppId($main.Handle) -ne 'Kulinna.Toolkit.text' -or [ToolkitTaskbarProbe]::AppId($detached.Handle) -ne 'Kulinna.Toolkit.text' -or
    [ToolkitTaskbarProbe]::AppId($writer.Handle) -ne 'Kulinna.Toolkit.writer') {
    throw 'Windows Shell AppIDs did not match the two editor groups.'
}
$left = [ToolkitTaskbarProbe]::Bounds($main.Handle)
$right = [ToolkitTaskbarProbe]::Bounds($detached.Handle)
if ($left.Top -ne $right.Top -or [Math]::Abs($left.Right - $right.Left) -gt 3 -or $left.Left -ge $right.Left) {
    throw 'The explicit sibling split did not position real windows side by side.'
}
$window = $main.Handle
Start-Sleep -Milliseconds 500
$allPreviews = @([ToolkitTaskbarProbe]::Read($window) | Where-Object { !$_.Visible })
$proxies = @($allPreviews | Where-Object {
    $_.Title -match 'Taskbar-(Probe-(First|Second)|Second-Window)' -and
    [ToolkitTaskbarProbe]::AppId($_.Handle) -eq 'Kulinna.Toolkit.text'
})
if ($proxies.Count -ne 3) { throw ('Expected three named preview HWNDs. Observed: ' + ($allPreviews.Title -join ', ')) }
if ($IconStyles) {
    $running = @(
        @{ Window = $Owner; Stem = 'kulinna-toolkit'; Area = 'home' }
        @{ Window = $main.Handle; Stem = 'code'; Area = 'text' }
        @{ Window = $detached.Handle; Stem = 'code'; Area = 'text' }
        @{ Window = $writer.Handle; Stem = 'write'; Area = 'writer' }
    )
    $deadline = (Get-Date).AddSeconds(10)
    do {
        $stale = @($running | Where-Object {
            [ToolkitTaskbarProbe]::RelaunchIcon($_.Window) -notmatch
                ('[/\\]Icons[/\\]AppStyles[/\\]glass[/\\]' + $_.Stem + '\.ico"?,0$')
        })
        if ($stale.Count -eq 0) { break }
        Start-Sleep -Milliseconds 150
    } while ((Get-Date) -lt $deadline)
    if ($stale.Count) {
        throw ('Native window icons did not switch to glass. Observed: ' +
            (($stale | ForEach-Object { [ToolkitTaskbarProbe]::RelaunchIcon($_.Window) }) -join ', '))
    }
    foreach ($entry in $running) {
        if (![ToolkitTaskbarProbe]::HasSmallIcon($entry.Window) -or
            [ToolkitTaskbarProbe]::RelaunchCommand($entry.Window) -notlike ('* --workspace ' + $entry.Area)) {
            throw 'The window lost its native icon or grouped relaunch command during an icon style change.'
        }
    }
    if (@($proxies | Where-Object { ![ToolkitTaskbarProbe]::HasSmallIcon($_.Handle) }).Count) {
        throw 'A document preview HWND has no native application icon.'
    }
    if ($AdaptiveIcons) {
        $handles = @($running | ForEach-Object { $_.Window }) + @($proxies | ForEach-Object { $_.Handle })
        $key86 = 'HKCU:\Software\Kulinna\Toolkit'
        if (!(Test-Path -LiteralPath $key86)) { $null = New-Item -Path $key86 -Force }
        foreach ($variant in @('original','symbols','glass')) {
            $before = @{}
            foreach ($hwnd in $handles) {
                foreach ($kind in 0,1) { $before["$hwnd-$kind"] = [ToolkitTaskbarProbe]::IconHandle($hwnd,$kind) }
            }
            Set-ItemProperty -LiteralPath $key86 -Name AppIconStyle -Value $variant
            foreach ($entry in $running) {
                [ToolkitTaskbarProbe]::Message($entry.Window,0x1a,0,0)
            }
            $deadline = (Get-Date).AddSeconds(10)
            $pattern = if ($variant -eq 'symbols') { 'symbols(-dark)?' } else { $variant }
            do {
                $stale = @($running | Where-Object {
                    [ToolkitTaskbarProbe]::RelaunchIcon($_.Window) -notmatch
                        ('[/\\]AppStyles[/\\]' + $pattern + '[/\\]' + $_.Stem + '\.ico"?,0$')
                })
                if (!$stale.Count) { break }
                Start-Sleep -Milliseconds 150
            } while ((Get-Date) -lt $deadline)
            if ($stale.Count) { throw "Relaunch icon did not switch to $variant." }
            foreach ($hwnd in $handles) {
                foreach ($kind in 0,1) {
                    if ($before["$hwnd-$kind"] -eq [ToolkitTaskbarProbe]::IconHandle($hwnd,$kind)) {
                        throw "Stale native icon $kind for $hwnd after switching to $variant."
                    }
                }
            }
            foreach ($entry in $running) {
                $path86 = ([ToolkitTaskbarProbe]::RelaunchIcon($entry.Window) -replace ',0$','').Trim('"')
                $cache86 = Join-Path $env:LOCALAPPDATA ("Kulinna\Toolkit\ShortcutIcons\" + $entry.Stem + ".ico")
                $expected86 = (Get-FileHash -LiteralPath $path86).Hash
                # Explorer may replace the ICO between two reads. Hash one snapshot
                # without denying the native host permission to replace it.
                $observed86 = $null
                do {
                    try {
                        $share86 = [IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete
                        $stream86 = [IO.File]::Open($cache86, 'Open', 'Read', $share86)
                        try { $observed86 = (Get-FileHash -InputStream $stream86 -ErrorAction Stop).Hash }
                        finally { $stream86.Dispose() }
                        if ($observed86 -eq $expected86) { break }
                    } catch [System.IO.IOException] {
                        if ((Get-Date) -ge $deadline) { throw }
                    }
                    Start-Sleep -Milliseconds 100
                } while ((Get-Date) -lt $deadline)
                if ($observed86 -ne $expected86) { throw "Stale shortcut cache for $path86" }
            }
            Write-Host "Updated small and large icons for 4 windows and 3 tab proxies, plus shortcut cache for $variant."
        }
    }
    Write-Host 'The existing grouped windows and preview HWNDs retain their native icons after switching to the glass style.'
}
$firstPreview = $proxies | Where-Object { $_.Title -match 'Taskbar-Probe-First' }
$secondPreview = $proxies | Where-Object { $_.Title -match 'Taskbar-Probe-Second' }
$detachedPreview = $proxies | Where-Object { $_.Title -match 'Taskbar-Second-Window' }
$groupLabels = @($allPreviews | ForEach-Object {
    if ($_.Title -match ('^Fenster ([0-9]+) ' + [char]0x00b7)) { $Matches[1] }
} | Sort-Object -Unique)
# An older renderer can open a blank tab first. The boundary belongs to the first
# tab in a window, whichever title the renderer ultimately gives that tab.
if (!$firstPreview -or !$secondPreview -or !$detachedPreview -or $groupLabels.Count -lt 2) {
    throw ('Native preview captions or distinct group labels were not found. Observed: ' + ($allPreviews.Title -join ', '))
}
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0323, 0, (200 -shl 16) -bor 100)
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0326, 0, 0)
$peek = [ToolkitTaskbarProbe]::Bounds($firstPreview.Handle)
if (($peek.Bottom - $peek.Top) -lt (($left.Bottom - $left.Top) * .8)) {
    throw 'The DWM Peek proxy did not expand to the full live window viewport.'
}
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
Write-Host 'Two real Code windows share Kulinna.Toolkit.text and snap side by side. Write has its own AppID. Per-document previews render at live viewport height and support select and close.'

$deadline = (Get-Date).AddSeconds(10)
do {
    $current = @([ToolkitTaskbarProbe]::Read($window))
    $launcher = $current | Where-Object { $_.Visible -and $_.Handle -eq $Owner -and $_.Title -eq 'Kulinna Toolkit' }
    $documentsId = 'Kulinna.Toolkit.documents'
    $documents = $current | Where-Object { $_.Visible -and $_.Title -eq 'Documents | Kulinna Toolkit' }
    $toolkitProxies = @($current | Where-Object {
        !$_.Visible -and ($_.Title -eq 'Toolkit' -or $_.Title -match 'Fenster [0-9]+ . (Code|Write|Documents)') -and
        [ToolkitTaskbarProbe]::AppId($_.Handle) -eq 'Kulinna.Toolkit'
    })
    if (!$launcher -and $documents -and $toolkitProxies.Count -eq 0) { break }
    Start-Sleep -Milliseconds 200
} while ((Get-Date) -lt $deadline)
if ($launcher -or $toolkitProxies.Count -or ($current | Where-Object { $_.Visible -and [ToolkitTaskbarProbe]::AppId($_.Handle) -eq 'Kulinna.Toolkit' })) {
    throw 'The startup launcher or its taskbar links survived after the editors opened.'
}
if (!$documents -or $documents.Handle -eq $Owner -or [ToolkitTaskbarProbe]::AppId($documents.Handle) -ne $documentsId -or
    [ToolkitTaskbarProbe]::RelaunchCommand($documents.Handle) -notlike '* --workspace documents' -or
    [ToolkitTaskbarProbe]::RelaunchIcon($documents.Handle) -notmatch 'documents\.ico"?,0$') {
    throw 'Documents must have its own HWND, shell group, command and icon.'
}
$detachedLink = $proxies | Where-Object { $_.Title.EndsWith('Taskbar-Second-Window.txt') }
if (!$detachedLink) { throw 'Code did not provide a preview of the detached window.' }
[ToolkitTaskbarProbe]::Message($detachedLink.Handle, 0x0326, 0, 0)
$detachedPeek = [ToolkitTaskbarProbe]::Bounds($detachedLink.Handle)
if (($detachedPeek.Right - $detachedPeek.Left) -lt (($right.Right - $right.Left) * .8)) {
    throw 'The Code preview did not use the target window viewport.'
}
[void][ToolkitTaskbarProbe]::ShowWindow($detached.Handle, 6)
if (![ToolkitTaskbarProbe]::IsIconic($detached.Handle)) { throw 'Fixture failed to minimize the detached Code window.' }
[ToolkitTaskbarProbe]::Message($detachedLink.Handle, 0x0006, 1, 0)
$deadline = (Get-Date).AddSeconds(3)
do {
    $highlight = [ToolkitTaskbarProbe]::Read($window) | Where-Object { $_.Visible -and $_.Title -eq 'Kulinna Toolkit Window Highlight' }
    if (!$highlight) { Start-Sleep -Milliseconds 30 }
} while (!$highlight -and (Get-Date) -lt $deadline)
if ([ToolkitTaskbarProbe]::IsIconic($detached.Handle)) { throw 'Activating the Code preview did not restore the detached Code window.' }
if ($highlight) { throw 'A previously minimized window must not flash.' }
Write-Host 'Only Documents and three editors remain. The detached-window mirror restores the minimized window without highlighting it.'
