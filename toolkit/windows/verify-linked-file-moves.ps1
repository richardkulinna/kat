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

    $files = $assembly.GetType('Kulinna.Toolkit.Host.DocumentFiles', $true)
    foreach ($name in 'Root', 'HistoryFile', 'SaveFolderFile') {
        $field = $files.GetField($name, $flags)
        $fixtureRegistry = if ($name -eq 'Root') { $root } else { Join-Path $root ($name + '.json') }
        $field.SetValue($null, $fixtureRegistry)
        if ($field.GetValue($null) -cne $fixtureRegistry) { throw 'Fixture must isolate the real profile registry.' }
    }
    $track = $files.GetMethod('TrackExplorerFile', $flags)
    $resolve = $files.GetMethod('Resolve', $flags)
    $rename = $files.GetMethod('RenameNative', $flags)
    $unlink = $files.GetMethod('RemoveNativeLink', $flags)
    $suggest = $files.GetMethod('SuggestedSaveFolder', $flags)
    $remember = $files.GetMethod('RememberSaveFolder', $flags)
    $row = $track.Invoke($null, @($notSelected))
    if (!$row -or !($row.id)) { throw 'The verified file could not be linked for the rename fixture.' }
    $id = $row.id
    $binding = $resolve.Invoke($null, @($id))
    $occupied = Join-Path $outside 'Occupied.txt'
    [IO.File]::WriteAllText($occupied, 'Independent file.')
    foreach ($invalid in 'Occupied.txt', 'Wrong.pdf', '..\Outside.txt') {
        $rejected = $false
        try { $null = $rename.Invoke($null, @($binding, $invalid)) }
        catch [Reflection.TargetInvocationException] { $rejected = $true }
        if (!$rejected -or $capture.Invoke($notSelected) -ne $identity) { throw 'An unsafe rename changed the original.' }
    }
    if ([IO.File]::ReadAllText($occupied) -cne 'Independent file.') { throw 'Native rename overwrote an unrelated file.' }
    $updated = $rename.Invoke($null, @($binding, 'Neuer Name.txt'))
    $updatedPath = Join-Path $outside 'Neuer Name.txt'
    if ($updated.id -ne $id -or $updated.path -cne $updatedPath -or
        (Test-Path -LiteralPath $notSelected) -or $capture.Invoke($updatedPath) -ne $identity -or
        $resolve.Invoke($null, @($id)).path -cne $updatedPath) {
        throw 'Renaming did not preserve the path and original identity in the live registry.'
    }
    if ($suggest.Invoke($null, @($original)) -cne $origin) { throw 'An unconfigured save folder did not fall back to the existing document folder.' }
    $null = $remember.Invoke($null, @($updatedPath))
    if ($suggest.Invoke($null, @($original)) -cne $outside) { throw 'The last saved directory did not take priority.' }
    Remove-Item -LiteralPath $updatedPath
    $removed = $unlink.Invoke($null, @($id))
    if (!$removed.removed -or (Test-Path -LiteralPath $updatedPath) -or !($resolve.Invoke($null, @($id)).removed)) {
        throw 'A disconnected registry entry could not be removed.'
    }
    Write-Host 'Native rename preserves identity and updates the registered path, rejects path traversal, extension changes and collisions. A missing original can be unlinked; the last save folder takes priority.'
} finally {
    if (Test-Path -LiteralPath $root) { Remove-Item -LiteralPath $root -Recurse -Force }
}
