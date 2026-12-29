param([Parameter(Mandatory=$true)][string]$HostExe)
$ErrorActionPreference = 'Stop'
$assembly = [Reflection.Assembly]::LoadFrom((Resolve-Path -LiteralPath $HostExe).Path)
$type = $assembly.GetType('Kulinna.Toolkit.Host.LinkedFileMoves', $true)
$flags = [Reflection.BindingFlags]'Static, NonPublic'
$capture = $type.GetMethod('Capture', $flags).CreateDelegate([System.Func[string,string]])
$deleted = $type.GetMethod('DeletedById',$flags).CreateDelegate([System.Func[string,string,bool]])
$offline = $type.GetMethod('VolumeUnavailable120',$flags).CreateDelegate([System.Func[string,string,bool]])
$find = $type.GetMethod('Find',$flags).CreateDelegate([System.Func[string,string,System.Collections.Generic.IEnumerable[string],string]])
$dir = Join-Path ([IO.Path]::GetTempPath()) ('Toolkit109-' + [Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($dir)
try {
    $file = Join-Path $dir 'Example.txt'
    $moved = Join-Path $dir 'Renamed.txt'
    [IO.File]::WriteAllText($file,'test')
    $id = $capture.Invoke($file)
    if (!$id -or $deleted.Invoke($id,$file)) {throw 'Original not tracked'}
    $absentLetter = 90..68 | ForEach-Object { ([char]$_).ToString() + ':\' } |
        Where-Object { $_ -notin [IO.Directory]::GetLogicalDrives() } | Select-Object -First 1
    if (!$absentLetter) {throw 'No free test drive letter'}
    $absent = $absentLetter + 'Example.txt'
    if (!$offline.Invoke($id,$absent) -or $deleted.Invoke($id,$absent)) {throw 'Disconnected volume misclassified'}
    $otherId = $(if ($id.StartsWith('0')) {'1'} else {'0'}) + $id.Substring(1)
    if (!$offline.Invoke($otherId,$file) -or $deleted.Invoke($otherId,$file)) {throw 'Reused drive letter misclassified'}
    if ($offline.Invoke($id,$file)) {throw 'Original volume misclassified'}
    [IO.File]::Move($file,$moved)
    if ($deleted.Invoke($id,$file)) {throw 'Renamed file marked deleted'}
    if ($find.Invoke($id,$file,[string[]]@($dir)) -ne $moved) {throw 'Could not locate renamed file'}
    [IO.File]::Delete($moved)
    if ($offline.Invoke($id,$file) -or $offline.Invoke($id,(Join-Path $dir 'offline\Example.txt'))) {
        throw 'Missing file or parent reported as disconnected volume'
    }
    if ($deleted.Invoke($otherId,$file)) {throw 'ID from a different volume marked deleted'}
    if ($deleted.Invoke($id,(Join-Path $dir 'offline\Example.txt'))) {throw 'Missing parent marked deleted'}
    if (!$deleted.Invoke($id,$file)) {throw 'Permanent deletion not confirmed on test volume'}
    [IO.File]::WriteAllText($file,'replacement')
    if ($deleted.Invoke($id,$file)) {throw 'Replacement wrongly marked as deleted'}
    Write-Host "NTFS confirmed deletion. Move, disconnected or replaced volume, missing parent and replacement retained."
} finally {
    Remove-Item -LiteralPath $dir -Recurse -Force
}
