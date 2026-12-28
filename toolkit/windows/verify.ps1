param(
    [Parameter(Mandatory = $true)][string]$Setup,
    [Parameter(Mandatory = $true)][string]$AppHtml,
    [Parameter(Mandatory = $true)][Version]$Version,
    [switch]$NativeV8,
    [switch]$ManualUpdateCheck,
    [switch]$CaptionCorner,
    [switch]$CaptionCornerClick,
    [switch]$TaskbarTabs,
    [switch]$FileIconCheck
)

$ErrorActionPreference = 'Stop'
$setupPath = (Resolve-Path -LiteralPath $Setup).Path
$htmlPath = (Resolve-Path -LiteralPath $AppHtml).Path
$runtimeRoot = Join-Path ([IO.Path]::GetTempPath()) ('kulinna-smoke-' + [Guid]::NewGuid())
$null = New-Item -ItemType Directory -Path $runtimeRoot
$hostProcess = $null
$testTaskbarIcons = $TaskbarTabs -and $Version -ge [Version]'0.59.0'
$iconSettingsKey = 'HKCU:\Software\Kulinna\Toolkit'
if ($testTaskbarIcons) {
    $previousIconStyle = (Get-ItemProperty -LiteralPath $iconSettingsKey -Name AppIconStyle -ErrorAction SilentlyContinue).AppIconStyle
}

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
    if ($NativeV8) {
        $hostAssembly = [Reflection.Assembly]::LoadFrom($exe)
        # A WPF title can appear before the first file message. Check the real
        # type initializer too, including fields spread across partial classes.
        $fileBridge = $hostAssembly.GetType('Kulinna.Toolkit.Host.DocumentFiles', $true)
        [Runtime.CompilerServices.RuntimeHelpers]::RunClassConstructor($fileBridge.TypeHandle)
        $nativeKinds = $hostAssembly.GetType('Kulinna.Toolkit.Explorer.FileKinds', $true)
        $flags = [Reflection.BindingFlags]'Static, Public, NonPublic'
        $invoice = $nativeKinds.GetMethod('Find', $flags).Invoke($null, @('Test.krech'))
        if (!$invoice) { throw 'Native app did not recognize the .krech extension.' }
        $setupKinds = $assembly.GetType('Kulinna.Toolkit.Explorer.FileKinds', $true)
        if (!$setupKinds.GetMethod('Find', $flags).Invoke($null, @('Test.krech'))) {
            throw 'Setup did not register the .krech extension.'
        }
        if (!(Test-Path -LiteralPath (Join-Path $installed 'Icons/invoice.ico'))) {
            throw 'The Windows invoice icon is missing.'
        }
        Write-Host 'Native and Setup file handling both include .krech with the supplied Rechnungen icon.'
    }
    if ($FileIconCheck) {
        if ($Version -ge [Version]'0.109.0') {
            & (Join-Path $PSScriptRoot 'verify-109.ps1') -HostExe $exe
            & (Join-Path $PSScriptRoot 'verify-explorer-thumbnail.ps1') -HostExe $exe
        }
        $hostAssembly = [Reflection.Assembly]::LoadFrom($exe)
        $hostKinds = $hostAssembly.GetType('Kulinna.Toolkit.Explorer.FileKinds', $true)
        $setupKinds = $assembly.GetType('Kulinna.Toolkit.Explorer.FileKinds', $true)
        $manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot '../file-icons/manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        $methods = [Reflection.BindingFlags]'Static, Public, NonPublic'
        $fields = [Reflection.BindingFlags]'Instance, Public, NonPublic'
        foreach ($format in $manifest) {
            $icon = Join-Path $installed ('Icons/Files/' + $format.icon + '.ico')
            if (!(Test-Path -LiteralPath $icon)) { throw "Packaged Explorer icon missing at $icon" }
            foreach ($extension in @($format.extension) + @($format.aliases)) {
                foreach ($kinds in @($hostKinds, $setupKinds)) {
                    $entry = $kinds.GetMethod('Find', $methods).Invoke($null, @('file.' + $extension))
                    if (!$entry) { throw "No compatibility route for .$extension" }
                    $type = $entry.GetType()
                    $previewOnly = $type.GetProperty('PreviewOnly', $fields).GetValue($entry)
                    $iconStem = $type.GetField('Icon', $fields).GetValue($entry)
                    $application = $type.GetField('Area', $fields).GetValue($entry)
                    if ($format.opens) { $expectedApp = $format.workspace } else { $expectedApp = 'home' }
                    if ($iconStem -ne ('Files/' + $format.icon) -or $application -ne $expectedApp -or $previewOnly -eq $format.opens) {
                        throw "Wrong Explorer route or icon for .$extension"
                    }
                }
            }
        }
        Write-Host "Explorer sees $($manifest.Count) shipped ICO formats plus aliases in both host and Setup. Preview-only types are routed to Documents."
    }
    if ($ManualUpdateCheck) {
        $hostAssembly = [Reflection.Assembly]::LoadFrom($exe)
        & (Join-Path $PSScriptRoot 'verify-manual-update.ps1') -HostAssembly $hostAssembly -AppHtml $installedHtml `
            -Cache (Join-Path $runtimeRoot 'manual-update-probe') -Version $Version
    }
    Write-Host "Windows CLR loaded both binaries, and the original installer verified and extracted Toolkit $Version."
    Add-Type -AssemblyName UIAutomationClient
    Add-Type -AssemblyName UIAutomationTypes
    $previousProfile = $env:WEBVIEW2_USER_DATA_FOLDER
    try {
        if ($TaskbarTabs -or $CaptionCornerClick) {
            # Verify the installer against the frozen HTML first. This temporary test copy
            # then opens two documents through the actual integrated editor controls.
            $fixture = ''
            if ($TaskbarTabs) {
                if ($testTaskbarIcons) { $fixture += 'window.toolkitFixtureTaskbarIcons = true;' }
                $fixture += [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'taskbar-documents.fixture.js'))
            }
            if ($CaptionCornerClick) {
                $fixture += 'window.toolkitFixtureApproveExit = true;' + [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'session-close.fixture.js'))
            }
            $source = [IO.File]::ReadAllText($installedHtml)
            $end = $source.LastIndexOf('</body>', [StringComparison]::Ordinal)
            if ($end -lt 0) { throw 'The packaged Toolkit has no document body.' }
            $source = $source.Insert($end, ('<script>' + $fixture + '</script>'))
            [IO.File]::WriteAllText($installedHtml, $source, [Text.UTF8Encoding]::new($false))
            $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $runtimeRoot 'TaskbarWebView2'
        }
        $desktop = Join-Path $installed 'Desktop/Kulinna.Toolkit.exe'
        if (Test-Path -LiteralPath $desktop) {
            $exe = $desktop
            Write-Host "Testing the installed self-contained .NET 10 host"
        }
        $startupTimer = [Diagnostics.Stopwatch]::StartNew()
        $hostProcess = Start-Process -PassThru -FilePath $exe
    } finally { $env:WEBVIEW2_USER_DATA_FOLDER = $previousProfile }
    $deadline = (Get-Date).AddSeconds(45)
    # The WPF constructor adds a middle dot. The final start title is set
    # only when the actual document sends its window state through WebView2.
    $expectedTitle = if ($Version -ge [Version]'0.68.0') { 'Kulinna Toolkit' } else { 'Documents | Kulinna Toolkit' }
    do {
        $hostProcess.Refresh()
        if ($hostProcess.HasExited) {
            throw "Toolkit exited with code $($hostProcess.ExitCode) before the app opened."
        }
        if ($hostProcess.MainWindowTitle -eq $expectedTitle) { break }
        Start-Sleep -Milliseconds 30
    } while ((Get-Date) -lt $deadline)
    if ($hostProcess.MainWindowTitle -ne $expectedTitle) {
        throw "Toolkit did not report its start view. Window title: $($hostProcess.MainWindowTitle)"
    }
    $startupTimer.Stop()
    $window = [Windows.Automation.AutomationElement]::FromHandle($hostProcess.MainWindowHandle)
    if ($window.Current.ClassName -eq '#32770' -or $window.Current.FrameworkId -ne 'WPF') {
        throw 'Startup reached a system dialog instead of the Toolkit window.'
    }
    Write-Host "Toolkit process startup $Version $($startupTimer.ElapsedMilliseconds) ms to WebView2 title"
    Write-Host "Native WebView2 opened $($hostProcess.MainWindowTitle) for Toolkit $Version."
    if ($CaptionCorner -or $CaptionCornerClick) {
        $clicked = & (Join-Path $PSScriptRoot 'verify-caption-corner.ps1') -Window $hostProcess.MainWindowHandle -Click:$CaptionCornerClick
        if ($clicked -and !$hostProcess.WaitForExit(12000)) { throw 'Clicking the physical top-right pixel did not close the app.' }
        if ($clicked) { Write-Host 'A physical top-right pointer click opened the exit confirmation and the confirmed app closed.' }
    }
    if ($TaskbarTabs) {
        & (Join-Path $PSScriptRoot 'verify-taskbar-documents.ps1') -App $hostProcess -Owner $hostProcess.MainWindowHandle -IconStyles:$testTaskbarIcons -AdaptiveIcons:($Version -ge [Version]'0.86.0')
    }
} finally {
    if ($hostProcess -and !$hostProcess.HasExited) {
        Stop-Process -Id $hostProcess.Id
    }
    if ($testTaskbarIcons) {
        if ($null -eq $previousIconStyle) { Remove-ItemProperty -LiteralPath $iconSettingsKey -Name AppIconStyle -ErrorAction SilentlyContinue }
        else { Set-ItemProperty -LiteralPath $iconSettingsKey -Name AppIconStyle -Value $previousIconStyle }
    }
    Remove-Item -LiteralPath $runtimeRoot -Recurse -Force -ErrorAction SilentlyContinue
}
