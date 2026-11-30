param(
    [Parameter(Mandatory = $true)][string]$Setup,
    [Parameter(Mandatory = $true)][string]$AppHtml,
    [Parameter(Mandatory = $true)][Version]$Version
)

$ErrorActionPreference = 'Stop'
$setupPath = (Resolve-Path -LiteralPath $Setup).Path
$htmlPath = (Resolve-Path -LiteralPath $AppHtml).Path
$runtimeRoot = Join-Path ([IO.Path]::GetTempPath()) ('kulinna-smoke-' + [Guid]::NewGuid())
$null = New-Item -ItemType Directory -Path $runtimeRoot
$hostProcess = $null

try {
    $setupVersion = [Reflection.AssemblyName]::GetAssemblyName($setupPath).Version
    if ($setupVersion.ToString(3) -ne $Version.ToString(3)) {
        throw "Setup version is $setupVersion. Expected $Version."
    }
    $assembly = [Reflection.Assembly]::LoadFrom($setupPath)
    $payload = $assembly.GetManifestResourceStream('Kulinna.Portable.zip')
    if (!$payload) { throw 'Windows CLR cannot open the managed Setup package.' }

    try {
        $flags = [Reflection.BindingFlags]'Static, Public, NonPublic'
        $installer = $assembly.GetType('Kulinna.Toolkit.Setup.InstallFiles', $true).GetMethod('Install', $flags)
        $installRoot = Join-Path $runtimeRoot 'App'
        $arguments = [object[]]@($payload.PSObject.BaseObject, $installRoot.PSObject.BaseObject, $setupVersion.PSObject.BaseObject)
        $installed = $installer.Invoke($null, $arguments)
        $installedHtml = Join-Path $installed 'index.html'
        if ((Get-FileHash -Algorithm SHA256 $installedHtml).Hash -ne (Get-FileHash -Algorithm SHA256 $htmlPath).Hash) {
            throw 'Installed HTML differs from the built Toolkit.'
        }
    } finally {
        $payload.Dispose()
    }

    $exe = Join-Path $installed 'Kulinna.Toolkit.exe'
    if ([Reflection.AssemblyName]::GetAssemblyName($exe).Version -ne $setupVersion) {
        throw 'Installed host and Setup assembly versions differ.'
    }
    Write-Host "Windows CLR loaded both binaries, and the original installer verified and extracted Toolkit $Version."
    $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9229 --remote-debugging-address=127.0.0.1'
    $hostProcess = Start-Process -PassThru -FilePath $exe
    $found = $null
    $deadline = (Get-Date).AddSeconds(45)
    while ((Get-Date) -lt $deadline) {
        $hostProcess.Refresh()
        if ($hostProcess.HasExited) { throw "Toolkit exited with code $($hostProcess.ExitCode) before the app opened." }
        try {
            $documents = Invoke-RestMethod -Uri 'http://127.0.0.1:9229/json/list' -TimeoutSec 2
            $found = $documents | Where-Object { $_.url -like 'https://toolkit.kulinna.invalid/index.html*' } | Select-Object -First 1
        } catch {
            # WebView2 is still starting.
        }
        if ($found) { break }
        Start-Sleep -Milliseconds 700
    }
    if (!$found) { throw "Toolkit WebView2 did not start in 45 seconds. Window title: $($hostProcess.MainWindowTitle)" }

    $socket = New-Object System.Net.WebSockets.ClientWebSocket
    $timeout = New-Object System.Threading.CancellationTokenSource 15000
    try {
        $socket.ConnectAsync([uri]$found.webSocketDebuggerUrl, $timeout.Token).GetAwaiter().GetResult()
        $probe = @{
            id = 1
            method = 'Runtime.evaluate'
            params = @{
                expression = @'
new Promise((resolve) => {
  const visible = () => document.querySelector("#home-workspace")?.offsetHeight > 0;
  const start = Date.now();
  const timer = setInterval(() => {
    if (visible() || Date.now() - start > 9000) {
      clearInterval(timer);
      resolve({version: document.querySelector('meta[name="kulinna-version"]')?.content,
        visible: visible(), native: !!window.chrome?.webview});
    }
  }, 100);
})
'@
                awaitPromise = $true
                returnByValue = $true
            }
        } | ConvertTo-Json -Depth 8 -Compress
        $json = [Text.Encoding]::UTF8.GetBytes($probe)
        $outgoing = [ArraySegment[byte]]::new($json)
        $socket.SendAsync($outgoing, [Net.WebSockets.WebSocketMessageType]::Text, $true, $timeout.Token).GetAwaiter().GetResult()
        $buffer = New-Object byte[] 65536
        $incoming = [ArraySegment[byte]]::new($buffer)
        $message = New-Object IO.MemoryStream
        try {
            do {
                $message.SetLength(0)
                do {
                    $response = $socket.ReceiveAsync($incoming, $timeout.Token).GetAwaiter().GetResult()
                    $message.Write($buffer, 0, $response.Count)
                } while (!$response.EndOfMessage)
                $reply = [Text.Encoding]::UTF8.GetString($message.ToArray()) | ConvertFrom-Json
            } while ($reply.id -ne 1)
            $details = $reply.result.result.value
            if ($details.version -ne $Version.ToString(3) -or !$details.visible -or !$details.native) {
                throw "Windows Toolkit document failed the UI probe: $($reply | ConvertTo-Json -Depth 10 -Compress)"
            }
        } finally {
            $message.Dispose()
        }
        Write-Host "Native WebView2 loaded Documents for Toolkit $($details.version)."
    } finally {
        $socket.Dispose()
        $timeout.Dispose()
    }
} finally {
    if ($hostProcess -and !$hostProcess.HasExited) {
        Stop-Process -Id $hostProcess.Id
    }
    Remove-Item -LiteralPath $runtimeRoot -Recurse -Force -ErrorAction SilentlyContinue
}
