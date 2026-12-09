param([Parameter(Mandatory = $true)][string]$HostAssembly)

$ErrorActionPreference = 'Stop'
$assembly = [Reflection.Assembly]::LoadFrom((Resolve-Path $HostAssembly).Path)
$type = $assembly.GetType('Kulinna.Toolkit.Host.LinkedFileMoves', $true)
$flags = [Reflection.BindingFlags]'Static, NonPublic'
$captureSignature = [System.Func[string,string]]
$findSignature = [System.Func[string,string,System.Collections.Generic.IEnumerable[string],string]]
$capture = $type.GetMethod('Capture', $flags).CreateDelegate($captureSignature)
$find = $type.GetMethod('Find', $flags).CreateDelegate($findSignature)
$findOnVolume = $type.GetMethod('FindOnVolume', $flags).CreateDelegate([System.Func[string,string,string]])
$moveByIdentity = $type.GetMethod('MoveByIdentity', $flags).CreateDelegate([System.Action[string,string,string]])
$root = Join-Path ([IO.Path]::GetTempPath()) ('KulinnaFileMoves-' + [Guid]::NewGuid().ToString('N'))
try {
    $origin = Join-Path $root 'Origin'
    $selected = Join-Path $root 'Selected'
    $nested = Join-Path $selected 'Nested'
    $outside = Join-Path $root 'Outside'
    [void][IO.Directory]::CreateDirectory($origin)
    [void][IO.Directory]::CreateDirectory($nested)
    [void][IO.Directory]::CreateDirectory($outside)
    $original = Join-Path $origin 'Linked.txt'
    $renamed = Join-Path $origin 'Renamed.txt'
    $moved = Join-Path $nested 'InSelectedFolder.txt'
    $notSelected = Join-Path $outside 'Outside.txt'
    [IO.File]::WriteAllText($original, 'Only this physical file is linked.')
    $identity = $capture.Invoke($original)
    if (-not $identity) { throw 'Fixture requires an accessible local NTFS or ReFS directory.' }
    function Find-Linked([string[]]$Folders) {
        return $find.Invoke($identity, $origin, $Folders)
    }
    Move-Item -LiteralPath $original -Destination $renamed
    [IO.File]::WriteAllText($original, 'A different file with the same original name.')
    if ($capture.Invoke($original) -eq $identity) { throw 'The substitute file reused the linked identity.' }
    if ((Find-Linked @()) -ne $renamed) { throw 'The original identity was not found after its same-folder rename.' }
    Move-Item -LiteralPath $renamed -Destination $moved
    if (Find-Linked @()) { throw 'The identity was followed into a folder before that folder was selected.' }
    if ((Find-Linked @($selected)) -ne $moved) { throw 'The same identity was not found in the selected nested folder.' }
    Move-Item -LiteralPath $moved -Destination $notSelected
    if (Find-Linked @($selected)) { throw 'The identity was followed outside the opted-in roots.' }
    if ($findOnVolume.Invoke($identity, $original) -ne $notSelected) {
        throw 'Same-volume ID lookup with normal Windows permissions missed the moved file.'
    }

    $staging = Join-Path $outside '.kulinna-papierkorb-fixture'
    [void][IO.Directory]::CreateDirectory($staging)
    $trashed = Join-Path $staging 'Outside.txt'
    $rejectedReplacement = $false
    try { $moveByIdentity.Invoke($original, $trashed, $identity) }
    catch { $rejectedReplacement = $true }
    if (!$rejectedReplacement -or !(Test-Path -LiteralPath $original) -or (Test-Path -LiteralPath $trashed)) {
        throw 'The identity-bound trash move modified a same-name substitute.'
    }
    $moveByIdentity.Invoke($notSelected, $trashed, $identity)
    if ((Test-Path -LiteralPath $notSelected) -or $capture.Invoke($trashed) -ne $identity) {
        throw 'The move to Toolkit trash did not preserve the exact physical file.'
    }
    if (Find-Linked @($outside)) { throw 'Ordinary tracking recovered a Toolkit trash entry as an active file.' }
    [IO.File]::WriteAllText($notSelected, 'A new file at the restore destination.')
    $rejectedCollision = $false
    try { $moveByIdentity.Invoke($trashed, $notSelected, $identity) }
    catch { $rejectedCollision = $true }
    if (!$rejectedCollision -or [IO.File]::ReadAllText($notSelected) -ne 'A new file at the restore destination.' -or
        $capture.Invoke($trashed) -ne $identity) {
        throw 'The restore overwrote an unrelated file at the original destination.'
    }
    Remove-Item -LiteralPath $notSelected
    $moveByIdentity.Invoke($trashed, $notSelected, $identity)
    if ((Test-Path -LiteralPath $trashed) -or $capture.Invoke($notSelected) -ne $identity) {
        throw 'Restoring the original did not preserve the exact physical identity.'
    }
    Write-Host 'The native locator follows physical file identity through a rename and selected-folder move. The same-name substitute and out-of-scope moves remain unbound.'
    Write-Host 'Opted-in volume lookup follows the same identity. Handle-bound trash and restore preserve it and refuse name collisions.'
} finally {
    if (Test-Path -LiteralPath $root) { Remove-Item -LiteralPath $root -Recurse -Force }
}
