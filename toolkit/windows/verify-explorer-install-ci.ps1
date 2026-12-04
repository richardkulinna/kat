param([Parameter(Mandatory = $true)][string]$Setup)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw 'Registry migration fixtures require a disposable GitHub-hosted Windows runner.'
}
$assembly = [Reflection.Assembly]::LoadFrom((Resolve-Path -LiteralPath $Setup).Path)
$flags = [Reflection.BindingFlags]'Static, Public, NonPublic'
$registration = $assembly.GetType('Kulinna.Toolkit.Setup.ExplorerRegistration', $true)
$root = $registration.GetField('Root', $flags).GetValue($null)
if (Test-Path -LiteralPath $root) { throw 'Toolkit is already installed on the fixture runner.' }
$asset = $assembly.GetManifestResourceStream('Kulinna.Portable.zip')
try {
    $installer = $assembly.GetType('Kulinna.Toolkit.Setup.InstallFiles', $true).GetMethod('Install', $flags)
    $version = $assembly.GetName().Version
    $installed = $installer.Invoke($null, @($asset, $root, $version))
} finally { $asset.Dispose() }
$classes = [Microsoft.Win32.Registry]::CurrentUser
foreach ($fixture in @(@('.md', 'Kulinna.Toolkit.File.txt'), @('.markdown', 'Kulinna.Toolkit.text.Import'))) {
    $key = $classes.CreateSubKey('Software\Classes\' + $fixture[0])
    try { $key.SetValue('', $fixture[1]) } finally { $key.Dispose() }
}
$snapshot = Join-Path $env:RUNNER_TEMP 'kulinna-explorer-before.json'
& (Join-Path $PSScriptRoot 'verify-file-associations.ps1') -RecordBefore $snapshot
$registration.GetMethod('Install', $flags).Invoke($null, @($installed, $version)) | Out-Null
$env:KULINNA_SHELL_TEST = Join-Path $PSScriptRoot 'verify-file-associations.ps1'
$env:KULINNA_SHELL_SNAPSHOT = $snapshot
& (Join-Path $PSHOME 'powershell.exe') -NoProfile -NonInteractive -Command {
    & $env:KULINNA_SHELL_TEST -CompareBefore $env:KULINNA_SHELL_SNAPSHOT -RequireToolkitDefault @('.md', '.markdown')
}
if ($LASTEXITCODE) { throw 'Installed Explorer association failed verification.' }
