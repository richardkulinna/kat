param([Parameter(Mandatory = $true)][string]$HostExe)

$ErrorActionPreference = 'Stop'
$executable = (Resolve-Path -LiteralPath $HostExe).Path
$fixture = Join-Path (Split-Path -Parent $executable) ('kulinna-suite-quit-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $fixture
$oldProfile = $env:WEBVIEW2_USER_DATA_FOLDER
$oldArguments = $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
$integrated = $null
$standalone = $null

function Set-DebuggingPort {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    try { $port = $listener.LocalEndpoint.Port } finally { $listener.Stop() }
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "$oldArguments --remote-debugging-port=$port --remote-debugging-address=127.0.0.1"
    return $port
}

function Get-SuiteTargets([int]$Port) {
    try {
        $targets = Invoke-RestMethod -UseBasicParsing -TimeoutSec 2 -Uri "http://127.0.0.1:$port/json/list"
        return $targets | Where-Object { $_.type -eq 'page' -and $_.url.StartsWith('https://toolkit.kulinna.invalid/index.html') }
    } catch { return @() }
}

function Invoke-Renderer($Target, [string]$Expression, [int]$Port = $integratedPort) {
    $socket = [Net.WebSockets.ClientWebSocket]::new()
    $timeout = [Threading.CancellationTokenSource]::new(7000)
    try {
        $url = [Uri]$Target.webSocketDebuggerUrl
        if (!$url.IsLoopback -or $url.Port -ne $port) { throw 'Unexpected WebView debugging endpoint.' }
        [void]$socket.ConnectAsync($url, $timeout.Token).GetAwaiter().GetResult()
        $message = @{id=1;method='Runtime.evaluate';params=@{expression=$Expression;returnByValue=$true;awaitPromise=$true}} |
            ConvertTo-Json -Compress -Depth 4
        $bytes = [Text.Encoding]::UTF8.GetBytes($message)
        $frame = [ArraySegment[byte]]::new($bytes)
        [void]$socket.SendAsync($frame, [Net.WebSockets.WebSocketMessageType]::Text, $true, $timeout.Token).GetAwaiter().GetResult()
        $buffer = [byte[]]::new(4096)
        $receive = [ArraySegment[byte]]::new($buffer)
        do {
            $reply = [IO.MemoryStream]::new()
            try {
                do {
                    $chunk = $socket.ReceiveAsync($receive, $timeout.Token).GetAwaiter().GetResult()
                    if ($chunk.MessageType -eq [Net.WebSockets.WebSocketMessageType]::Close) { throw 'The target WebView closed during evaluation.' }
                    $reply.Write($buffer, 0, $chunk.Count)
                } while (!$chunk.EndOfMessage)
                $data = [Text.Encoding]::UTF8.GetString($reply.ToArray()) | ConvertFrom-Json
            } finally { $reply.Dispose() }
        } while ($data.id -ne 1)
        if ($data.error -or $data.result.exceptionDetails) { throw "WebView evaluation failed: $Expression" }
        return $data.result.result.value
    } finally { $timeout.Dispose(); $socket.Dispose() }
}

function Wait-Until([string]$Description, [scriptblock]$Condition) {
    $deadline = (Get-Date).AddSeconds(35)
    do {
        $result = & $Condition
        if ($result) { return $result }
        Start-Sleep -Milliseconds 125
    } while ((Get-Date) -lt $deadline)
    throw "Timed out waiting for $Description. Integrated WebViews: $((Get-SuiteTargets $integratedPort).url -join ', '). Standalone WebViews: $((Get-SuiteTargets $standalonePort).url -join ', ')."
}

try {
    $file = Join-Path $fixture 'Suite-Quit-Integrated.md'
    $standaloneFile = Join-Path $fixture 'Suite-Quit-Standalone.md'
    [IO.File]::WriteAllText($file, '# Integrated Code')
    [IO.File]::WriteAllText($standaloneFile, '# Standalone Code')
    $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $fixture 'Standalone-WebView'
    $standalonePort = Set-DebuggingPort
    $standalone = Start-Process -PassThru -FilePath $executable -ArgumentList ('--isolated text --open "' + $standaloneFile + '"')
    $standaloneTarget = Wait-Until 'the standalone Code document' {
        if ($standalone.HasExited) { throw "Standalone Code exited prematurely with code $($standalone.ExitCode)." }
        $target = @(Get-SuiteTargets $standalonePort) | Where-Object { $_.url -match '[?&#]isolated=text(?:&|$)' } | Select-Object -First 1
        if ($target -and (Invoke-Renderer $target 'Boolean([...document.querySelectorAll("#global-document-tabs [role=tab]")].some(tab=>tab.getAttribute("aria-label")?.includes("Suite-Quit-Standalone")))' $standalonePort)) { $target }
    }

    $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $fixture 'Integrated-WebView'
    $integratedPort = Set-DebuggingPort
    $integrated = Start-Process -PassThru -FilePath $executable -ArgumentList ('--open "' + $file + '"')
    $codeTarget = Wait-Until 'the integrated Code document and Documents host' {
        $targets = @(Get-SuiteTargets $integratedPort)
        $code = $targets | Where-Object { $_.url -match '[?&#]neu=text(?:&|$)' } | Select-Object -First 1
        if ($targets.Count -eq 2 -and $code -and (Invoke-Renderer $code 'Boolean([...document.querySelectorAll("#global-document-tabs [role=tab]")].some(tab=>tab.getAttribute("aria-label")?.includes("Suite-Quit-Integrated")))')) { $code }
    }
    $null = Invoke-Renderer $codeTarget 'document.querySelector(".workspace-switch [data-workspace=writer]").click()'
    $null = Wait-Until 'Write overview in the Code window' {
        Invoke-Renderer $codeTarget 'document.body.dataset.overview === "writer"'
    }
    if (@(Get-SuiteTargets $integratedPort).Count -ne 2) { throw 'Opening the Write overview created a new native window before the document action.' }
    $null = Invoke-Renderer $codeTarget 'document.getElementById("overview-new").click()'
    $writerTarget = Wait-Until 'a distinct Write editor with a real document tab' {
        $write = @(Get-SuiteTargets $integratedPort) | Where-Object { $_.url -match '[?&#]neu=writer(?:&|$)' } | Select-Object -First 1
        if ($write -and $write.id -ne $codeTarget.id -and
            (Invoke-Renderer $write 'Boolean(document.querySelector("#global-document-tabs .global-document-tab[data-app-appearance=writer]:not([data-toolkit-remote])"))')) { $write }
    }
    if (!(Invoke-Renderer $codeTarget 'document.body.dataset.activeWorkspace === "text" && !document.body.dataset.overview && [...document.querySelectorAll("#global-document-tabs [role=tab]")].some(tab=>tab.getAttribute("aria-label")?.includes("Suite-Quit-Integrated"))')) {
        throw 'Creating the Write document did not restore the original Code view and keep its document.'
    }
    Write-Host 'The existing Code WebView showed Write overview in place, then restored Code when the Write document opened in a distinct native WebView.'

    $null = Invoke-Renderer $codeTarget 'setTimeout(()=>document.dispatchEvent(new KeyboardEvent("keydown", {key:"Q",code:"KeyQ",ctrlKey:true,shiftKey:true,bubbles:true,cancelable:true})), 150)'
    if (!$integrated.WaitForExit(35000) -or $integrated.ExitCode -ne 0) { throw 'The integrated Toolkit process did not close normally after Ctrl+Shift+Q.' }
    if ($standalone.HasExited -or !(Invoke-Renderer $standaloneTarget 'Boolean([...document.querySelectorAll("#global-document-tabs [role=tab]")].some(tab=>tab.getAttribute("aria-label")?.includes("Suite-Quit-Standalone")))' $standalonePort)) {
        throw 'Integrated quit did not preserve the standalone Code process and document.'
    }
    Write-Host 'Ctrl+Shift+Q quit the integrated Windows process while standalone Code kept its own document.'
} finally {
    if ($integrated -and !$integrated.HasExited) { Stop-Process -Id $integrated.Id }
    if ($standalone -and !$standalone.HasExited) { Stop-Process -Id $standalone.Id }
    $env:WEBVIEW2_USER_DATA_FOLDER = $oldProfile
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = $oldArguments
    Remove-Item -LiteralPath $fixture -Recurse -Force -ErrorAction SilentlyContinue
}
