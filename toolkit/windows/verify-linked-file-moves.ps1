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
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Reflection;

public static class ToolkitLinkedFileFixture
{
    private const BindingFlags Flags = BindingFlags.Static | BindingFlags.NonPublic;

    public static object Read(Type type, string method, string argument)
    {
        return type.GetMethod(method, Flags).Invoke(null, new object[] { argument });
    }

    public static object Rename(Type type, string id, string name)
    {
        object entry = Read(type, "Resolve", id);
        if (entry == null) throw new InvalidOperationException("The fixture binding is missing.");
        return type.GetMethod("RenameNative", Flags).Invoke(null, new object[] { entry, name });
    }

    public static object Move(Type type, string id, string path)
    {
        object entry = Read(type, "Resolve", id);
        if (entry == null) throw new InvalidOperationException("The fixture binding is missing.");
        return type.GetMethod("MoveNative", Flags).Invoke(null, new object[] { entry, path });
    }

    public static string RenameRejection(Type type, string id, string name)
    {
        try { Rename(type, id, name); }
        catch (TargetInvocationException error)
        {
            if (error.InnerException is IOException) return error.InnerException.Message;
            throw;
        }
        return null;
    }

    public static object CommitSave(Type type, string staging, string path, bool replace, string identity)
    {
        object entry = replace ? type.GetMethod("FindSavedTarget", Flags).Invoke(null, new object[] { path, identity }) : null;
        return type.GetMethod("CommitSavedFile", Flags).Invoke(null,
            new object[] { staging, path, replace, entry, identity, new Action(() => { }) });
    }

    public static bool RejectsReplacedSaveTarget(Type type, string staging, string path, string identity)
    {
        try { CommitSave(type, staging, path, true, identity); }
        catch (TargetInvocationException error)
        {
            var failure = error.InnerException as IOException;
            return failure != null && (failure.Message.Contains("am bisherigen Speicherort") || failure.Message.Contains("des Speicherns"));
        }
        return false;
    }
}
'@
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
    $row = [ToolkitLinkedFileFixture]::Read($files, 'TrackExplorerFile', $notSelected)
    if (!$row -or !($row.id)) { throw 'The verified file could not be linked for the rename fixture.' }
    $id = [string]$row.id
    $occupied = Join-Path $outside 'Occupied.txt'
    [IO.File]::WriteAllText($occupied, 'Independent file.')
    $rejections = @{ 'Occupied.txt' = 'existiert der Dateiname'; 'Wrong.pdf' = 'bisherigen Endung'; '..\Outside.txt' = 'bisherigen Endung' }
    foreach ($invalid in $rejections.Keys) {
        $reason = [ToolkitLinkedFileFixture]::RenameRejection($files, $id, $invalid)
        if (!$reason -or !$reason.Contains($rejections[$invalid]) -or $capture.Invoke($notSelected) -ne $identity) {
            throw "An unsafe rename was not rejected as expected: $invalid."
        }
    }
    if ([IO.File]::ReadAllText($occupied) -cne 'Independent file.') { throw 'Native rename overwrote an unrelated file.' }
    $updated = [ToolkitLinkedFileFixture]::Rename($files, $id, 'Neuer Name.txt')
    $updatedPath = Join-Path $outside 'Neuer Name.txt'
    if ($updated.id -ne $id -or $updated.path -cne $updatedPath -or
        (Test-Path -LiteralPath $notSelected) -or $capture.Invoke($updatedPath) -ne $identity -or
        [ToolkitLinkedFileFixture]::Read($files, 'Resolve', $id).path -cne $updatedPath) {
        throw 'Renaming did not preserve the path and original identity in the live registry.'
    }
    $movedDestination = Join-Path $nested 'Neuer Name.txt'
    $physical = [ToolkitLinkedFileFixture]::Move($files, $id, $movedDestination)
    if ($physical.id -ne $id -or $physical.path -cne $movedDestination -or
        [ToolkitLinkedFileFixture]::Read($files, 'Resolve', $id).path -cne $movedDestination -or
        $capture.Invoke($movedDestination) -ne $identity -or (Test-Path -LiteralPath $updatedPath)) {
        throw 'Cross-folder move did not retain the exact original and its registry binding.'
    }
    $null = [ToolkitLinkedFileFixture]::Move($files, $id, $updatedPath)
    Write-Host 'Native physical moves retain the original file ID, update the registry, and remain reversible.'
    if ([ToolkitLinkedFileFixture]::Read($files, 'SuggestedSaveFolder', $original) -cne $origin) {
        throw 'An unconfigured save folder did not fall back to the existing document folder.'
    }
    $null = [ToolkitLinkedFileFixture]::Read($files, 'RememberSaveFolder', $updatedPath)
    if ([ToolkitLinkedFileFixture]::Read($files, 'SuggestedSaveFolder', $original) -cne $outside) {
        throw 'The last saved directory did not take priority.'
    }
    Remove-Item -LiteralPath $updatedPath
    $removed = [ToolkitLinkedFileFixture]::Read($files, 'RemoveNativeLink', $id)
    if (!$removed.removed -or (Test-Path -LiteralPath $updatedPath) -or !([ToolkitLinkedFileFixture]::Read($files, 'Resolve', $id).removed)) {
        throw 'A disconnected registry entry could not be removed.'
    }
    Write-Host 'Native rename preserves identity and updates the registered path, rejects path traversal, extension changes and collisions. A missing original can be unlinked; the last save folder takes priority.'

    # Simulate the handoff from the Windows overwrite prompt, exclusively
    # inside the isolated test tree. A substituted target must be preserved.
    $moveConfirmed = $type.GetMethod('MoveConfirmed', $flags).CreateDelegate([System.Action[string,string,string,string]])
    $source82 = Join-Path $outside 'Move.txt'
    $target82 = Join-Path $nested 'Move.txt'
    [IO.File]::WriteAllText($source82, 'New')
    [IO.File]::WriteAllText($target82, 'Previous')
    $sourceId82 = $capture.Invoke($source82)
    $targetId82 = $capture.Invoke($target82)
    Move-Item -LiteralPath $target82 -Destination (Join-Path $nested 'Other.txt')
    [IO.File]::WriteAllText($target82, 'Substitute')
    $rejected82 = $false
    try { $moveConfirmed.Invoke($source82, $target82, $sourceId82, $targetId82) }
    catch { $rejected82 = $true }
    if (!$rejected82 -or [IO.File]::ReadAllText($target82) -cne 'Substitute') {
        throw 'Move replaced a file that was not confirmed.'
    }
    $moveConfirmed.Invoke($source82, $target82, $sourceId82, $capture.Invoke($target82))
    if ((Test-Path -LiteralPath $source82) -or $capture.Invoke($target82) -ne $sourceId82 -or
        [IO.File]::ReadAllText($target82) -cne 'New') {
        throw 'Confirmed move did not retain the exact source file.'
    }
    Write-Host 'Confirmed replacement preserves the source identity and rejects substituted targets.'

    $savePath = Join-Path $outside 'Wirklicher Dateiname.txt'
    $savePart = Join-Path $outside 'saving.part'
    [IO.File]::WriteAllText($savePart, 'First explicit save')
    $firstSave = [ToolkitLinkedFileFixture]::CommitSave($files, $savePart, $savePath, $false, '')
    if (!$firstSave.id -or $firstSave.path -cne $savePath -or
        [IO.File]::ReadAllText($savePath) -cne 'First explicit save' -or
        [ToolkitLinkedFileFixture]::Read($files, 'Resolve', [string]$firstSave.id).path -cne $savePath) {
        throw 'The first save did not bind the actual selected filename and path.'
    }
    $saveIdentity = $capture.Invoke($savePath)
    [IO.File]::WriteAllText($savePart, 'Explicit overwrite of the same original')
    $secondSave = [ToolkitLinkedFileFixture]::CommitSave($files, $savePart, $savePath, $true, $saveIdentity)
    if ($secondSave.id -ne $firstSave.id -or [IO.File]::ReadAllText($savePath) -cne 'Explicit overwrite of the same original') {
        throw 'A confirmed overwrite lost the existing logical file tracker.'
    }
    $saveIdentity = $capture.Invoke($savePath)
    $newPath = Join-Path $outside 'Nach dem Speichern umbenannt.txt'
    Move-Item -LiteralPath $savePath -Destination $newPath
    [IO.File]::WriteAllText($savePath, 'Replacement by another process')
    [IO.File]::WriteAllText($savePart, 'Third write')
    if (![ToolkitLinkedFileFixture]::RejectsReplacedSaveTarget($files, $savePart, $savePath, $saveIdentity)) {
        throw 'Save did not report that its registered original or the confirmed target had changed.'
    }
    if ([IO.File]::ReadAllText($savePath) -cne 'Replacement by another process') {
        throw 'The save replaced a different file that had taken the old name.'
    }
    $afterMove = [ToolkitLinkedFileFixture]::Read($files, 'Resolve', [string]$firstSave.id)
    if ($afterMove.path -ne $newPath -or $capture.Invoke($newPath) -ne $saveIdentity) {
        throw "The stored ID resolved to '$($afterMove.path)' instead of the moved original '$newPath'."
    }
    Write-Host 'Native save tracks the actual chosen path, keeps its ID on overwrite and follows the original after a move.'
} finally {
    if (Test-Path -LiteralPath $root) { Remove-Item -LiteralPath $root -Recurse -Force }
}
