param([Parameter(Mandatory = $true)][string]$Root)
$ErrorActionPreference = 'Stop'
$rootPath = (Resolve-Path -LiteralPath $Root).Path
$desktop = Join-Path $rootPath 'Desktop'
$host10 = Join-Path $desktop 'Kulinna.Toolkit.exe'
$config = Get-Content -Raw (Join-Path $desktop 'Kulinna.Toolkit.runtimeconfig.json') | ConvertFrom-Json
if ($config.runtimeOptions.tfm -ne 'net10.0' -or
    -not (Test-Path (Join-Path $desktop 'coreclr.dll')) -or
    -not (Test-Path (Join-Path $desktop 'PresentationFramework.dll'))) {
    throw 'Missing .NET 10 WindowsDesktop runtime'
}
$legacy = [Reflection.AssemblyName]::GetAssemblyName((Join-Path $rootPath 'Kulinna.Toolkit.exe'))
$modern = [Reflection.AssemblyName]::GetAssemblyName((Join-Path $desktop 'Kulinna.Toolkit.dll'))
if ($legacy.Version -ne $modern.Version) { throw 'WPF and COM versions differ' }
$probe = Start-Process -FilePath $host10 -ArgumentList @('--native-probe',$modern.Version.ToString(3)) -PassThru
if (!$probe.WaitForExit(20000) -or $probe.ExitCode -ne 84) { throw 'Native updater self-test failed' }
Write-Host 'The native staging probe verified the expected assembly version and local WebView2 runtime.'
& (Join-Path $PSScriptRoot 'verify-startup.ps1') -HostExe $host10 -MultipleWindows -Desktop10
Write-Host "Self-contained .NET 10 WPF opened and restored Write and Code."

# Measure an actual committed Write edit. The packaged HTML and existing user
# profiles remain untouched and the measurement ends after two animation frames.
$temp = Join-Path ([IO.Path]::GetTempPath()) ('kulinna-input-' + [Guid]::NewGuid().ToString('N'))
$previousProfile = $env:WEBVIEW2_USER_DATA_FOLDER
$writer = $null
try {
    $app = Join-Path $temp 'App'
    $null = New-Item -ItemType Directory -Path $app -Force
    Get-ChildItem -LiteralPath $rootPath -Force | Copy-Item -Destination $app -Recurse -Force
    $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $temp 'InputProfile'
    $htmlPath = Join-Path $app 'index.html'
    $html = [IO.File]::ReadAllText($htmlPath)
    $pos = $html.LastIndexOf('</body>', [StringComparison]::Ordinal)
    if ($pos -lt 0) { throw 'No input fixture anchor' }
    $injection = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'first-input.fixture.js'))
    [IO.File]::WriteAllText($htmlPath, $html.Insert($pos, '<script>' + $injection + '</script>'), [Text.UTF8Encoding]::new($false))
    $sample = Join-Path $temp 'FirstInput084.kwrite'
    $document = @{
        format = 'kulinna-writer'
        version = 1
        title = 'FirstInput084'
        presentation = @{}
        content = @{ type = 'doc'; content = @(@{ type = 'paragraph'; content = @(@{ type = 'text'; text = 'First input probe 084' }) }) }
    }
    [IO.File]::WriteAllText($sample, ($document | ConvertTo-Json -Depth 10 -Compress))
    $exe = Join-Path $app 'Desktop/Kulinna.Toolkit.exe'
    $watch = [Diagnostics.Stopwatch]::StartNew()
    $writer = Start-Process -FilePath $exe -ArgumentList ('--open "' + $sample + '"') -PassThru
    $last = ''
    do {
        $writer.Refresh()
        if ($writer.HasExited) { throw "Write exited early with code $($writer.ExitCode)." }
        $windows = @([KulinnaStartupProbe]::Current($writer.Id))
        $titles = ($windows | ForEach-Object { "$($_.Title) [$($_.AppId)]" }) -join '; '
        if ($titles -ne $last) {
            Write-Host "Input probe at $($watch.ElapsedMilliseconds) ms: $titles"
            $last = $titles
        }
        $reported = $windows | Where-Object { $_.AppId -eq 'Kulinna.Toolkit.writer' -and $_.Title.StartsWith('Input084-') } | Select-Object -First 1
        if ($reported -and $reported.Title -match '^Input084-(\d+)ms') {
            $watch.Stop()
            Write-Host "Write process start to committed synthetic input and two frames: $($watch.ElapsedMilliseconds) ms. Edit to two frames: $($Matches[1]) ms."
            break
        }
        Start-Sleep -Milliseconds 20
    } while ($watch.ElapsedMilliseconds -lt 60000)
    if ($watch.IsRunning) { throw "Synthetic Write input was not confirmed. Last windows: $last" }
}
finally {
    if ($writer -and !$writer.HasExited) { Stop-Process -Id $writer.Id -Force }
    $env:WEBVIEW2_USER_DATA_FOLDER = $previousProfile
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}
