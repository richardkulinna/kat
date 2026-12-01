param(
    [Parameter(Mandatory = $true)][Diagnostics.Process]$App,
    [Parameter(Mandatory = $true)][string]$Executable,
    [Parameter(Mandatory = $true)][string]$Directory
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

$window = $App.MainWindowHandle
$first = Join-Path $Directory 'Taskbar-Probe-First.txt'
$second = Join-Path $Directory 'Taskbar-Probe-Second.txt'
[IO.File]::WriteAllText($first, 'A visible first document.')
[IO.File]::WriteAllText($second, 'A distinctly different second document.')

function Open-ToolkitProbe([string]$File, [string]$Title) {
    $trigger = Start-Process -PassThru -FilePath $Executable -ArgumentList @('--open', ('"' + $File + '"'))
    if (!$trigger.WaitForExit(7000)) { throw 'The second Toolkit process failed to hand off a document to the running app.' }
    $deadline = (Get-Date).AddSeconds(16)
    do {
        $App.Refresh()
        if ($App.HasExited) { throw 'The Toolkit app exited during native document opening.' }
        if ($App.MainWindowTitle.StartsWith($Title)) { return }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)
    throw "The actual Toolkit window did not display $Title. Current: $($App.MainWindowTitle)"
}

Open-ToolkitProbe $first 'Taskbar-Probe-First'
Start-Sleep -Milliseconds 500
Open-ToolkitProbe $second 'Taskbar-Probe-Second'
Start-Sleep -Milliseconds 500
$proxies = @([ToolkitTaskbarProbe]::Read($window) | Where-Object { !$_.Visible -and $_.Title -match 'Taskbar-Probe-(First|Second)' })
if ($proxies.Count -ne 2) { throw "Expected two hidden Windows preview HWNDs. Found $($proxies.Count)." }
$firstPreview = $proxies | Where-Object { $_.Title -match ('^Fenster 1 ' + [char]0x00b7 + ' Taskbar-Probe-First') }
$secondPreview = $proxies | Where-Object { $_.Title -match '^Taskbar-Probe-Second' }
if (!$firstPreview -or !$secondPreview) { throw 'Native preview titles or the window-group label are incorrect.' }
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0323, 0, (200 -shl 16) -bor 100)
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0326, 0, 0)
[ToolkitTaskbarProbe]::Message($firstPreview.Handle, 0x0006, 1, 0)
$deadline = (Get-Date).AddSeconds(10)
do {
    $App.Refresh()
    if ($App.MainWindowTitle.StartsWith('Taskbar-Probe-First')) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if (!$App.MainWindowTitle.StartsWith('Taskbar-Probe-First')) { throw 'Activating the first native preview without selecting its tab in the renderer failed.' }
[ToolkitTaskbarProbe]::Message($secondPreview.Handle, 0x0010, 0, 0)
$deadline = (Get-Date).AddSeconds(10)
do {
    $remaining = @([ToolkitTaskbarProbe]::Read($window) | Where-Object { $_.Handle -eq $secondPreview.Handle })
    if ($remaining.Count -eq 0) { break }
    Start-Sleep -Milliseconds 250
} while ((Get-Date) -lt $deadline)
if ($remaining.Count -ne 0) { throw 'Closing the second document did not remove the corresponding native preview.' }
Write-Host 'Two real documents received hidden per-tab HWNDs, grouped titles, DWM paint messages, and the expected select and close behavior.'
