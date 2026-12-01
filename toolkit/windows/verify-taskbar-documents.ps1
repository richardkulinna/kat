param(
    [Parameter(Mandatory = $true)][Diagnostics.Process]$App,
    [Parameter(Mandatory = $true)][int]$DebugPort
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
$targets = Invoke-RestMethod -Uri "http://127.0.0.1:$DebugPort/json/list" -TimeoutSec 5
$target = $targets | Where-Object { $_.type -eq 'page' -and $_.url -eq 'https://toolkit.kulinna.invalid/index.html' } | Select-Object -First 1
if (!$target) { throw 'The verification process could not discover the Toolkit WebView on the loopback debugger.' }
$socket = [Net.WebSockets.ClientWebSocket]::new()
$timeout = [Threading.CancellationTokenSource]::new(12000)
$requestId = 0
function Invoke-ToolkitScript([string]$Expression) {
    $script:requestId++
    $request = @{id=$script:requestId; method='Runtime.evaluate'; params=@{expression=$Expression; awaitPromise=$true; returnByValue=$true}} | ConvertTo-Json -Depth 5 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($request)
    $socket.SendAsync([ArraySegment[byte]]::new($bytes), [Net.WebSockets.WebSocketMessageType]::Text, $true, $timeout.Token).GetAwaiter().GetResult()
    do {
        $buffer = [byte[]]::new(32768)
        $message = $socket.ReceiveAsync([ArraySegment[byte]]::new($buffer), $timeout.Token).GetAwaiter().GetResult()
        if (!$message.EndOfMessage) { throw 'Unexpected oversized response from the Toolkit debugger.' }
        $reply = [Text.Encoding]::UTF8.GetString($buffer, 0, $message.Count) | ConvertFrom-Json
    } while ($reply.id -ne $script:requestId)
    if ($reply.error -or $reply.result.exceptionDetails) { throw ('The Toolkit fixture script failed. ' + ($reply | ConvertTo-Json -Depth 8 -Compress)) }
    return $reply.result.result.value
}
try {
    $socket.ConnectAsync([Uri]$target.webSocketDebuggerUrl, $timeout.Token).GetAwaiter().GetResult()
    $opened = Invoke-ToolkitScript @'
(async () => {
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const input = document.getElementById('file-input');
    const files = [
        ['Taskbar-Probe-First.txt', 'A visible first document.'],
        ['Taskbar-Probe-Second.txt', 'A distinctly different second document.']
    ];
    for (const [name,text] of files) {
        const source = new DataTransfer();
        source.items.add(new File([text], name, {type:'text/plain'}));
        input.files = source.files;
        input.dispatchEvent(new Event('change', {bubbles:true}));
        const list = document.getElementById('global-document-tabs');
        const title = name.slice(0,-4);
        for (let attempt=0; attempt<30 && !list.textContent.includes(title); attempt++) await sleep(100);
        const button = [...list.querySelectorAll('button')].find(item => item.textContent.includes(title));
        if (!button) throw new Error('Editor tab did not open: ' + name);
        button.click();
        await sleep(650);
    }
    return document.body.dataset.activeWorkspace;
})()
'@
    if ($opened -ne 'text') { throw "Expected the Code workspace with live fixture documents. Got $opened." }
} finally { $socket.Dispose(); $timeout.Dispose() }
$App.Refresh()
if (!$App.MainWindowTitle.StartsWith('Taskbar-Probe-Second')) { throw "The actual window title does not show the second document. Current: $($App.MainWindowTitle)" }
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
