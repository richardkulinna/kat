# Use the SDK SignTool against disposable fixtures only. No certificates are installed.
$ErrorActionPreference = 'Stop'
$kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'
$signTool = Get-ChildItem $kits -Directory | Where-Object { $_.Name -match '^10\.\d+\.\d+\.\d+$' } |
    Sort-Object { [Version]$_.Name } -Descending | ForEach-Object { Join-Path $_.FullName 'x64\signtool.exe' } |
    Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (!$signTool) { throw 'Windows SDK x64 SignTool is unavailable.' }
dotnet run --project (Join-Path $PSScriptRoot 'signature-test/SignatureTest.csproj') -c Release -- $signTool
if ($LASTEXITCODE) { throw 'Native update signature test failed.' }
