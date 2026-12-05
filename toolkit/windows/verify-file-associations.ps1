# Inspect the installed Explorer association, an actual shell icon lookup, and optional pre-update settings.
[CmdletBinding(DefaultParameterSetName = 'Verify')]
param(
    [string] $Manifest = (Join-Path $PSScriptRoot '..\file-icons\manifest.json'),
    [Parameter(ParameterSetName = 'Record', Mandatory = $true)]
    [string] $RecordBefore,
    [Parameter(ParameterSetName = 'Verify')]
    [string] $CompareBefore,
    [Parameter(ParameterSetName = 'Verify')]
    [string[]] $RequireToolkitDefault = @(),
    [Parameter(ParameterSetName = 'Verify')]
    [switch] $RegistryOnly
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') {
    throw 'Diese Prüfung verwendet den Windows-Shell und muss auf Windows laufen.'
}

if (-not ('KulinnaShellFileAssociationProbe' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class KulinnaShellFileAssociationProbe
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct ShellFileInfo
    {
        public IntPtr Icon;
        public int Index;
        public uint Attributes;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)]
        public string Name;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)]
        public string TypeName;
    }

    [DllImport("shlwapi.dll", EntryPoint = "AssocQueryStringW", CharSet = CharSet.Unicode)]
    private static extern int Query(uint flags, uint value, string association, string extra,
        StringBuilder buffer, ref uint length);

    [DllImport("shell32.dll", EntryPoint = "SHGetFileInfoW", CharSet = CharSet.Unicode)]
    private static extern IntPtr GetFileInfo(string path, uint attributes, ref ShellFileInfo data,
        uint structureSize, uint flags);

    public static string EffectiveProgId(string extension)
    {
        const uint ProgId = 20;
        uint length = 0;
        Query(0, ProgId, extension, null, null, ref length);
        if (length == 0) return null;
        var buffer = new StringBuilder((int)length);
        return Query(0, ProgId, extension, null, buffer, ref length) == 0 ? buffer.ToString() : null;
    }

    public static string IconLocation(string actualFilePath)
    {
        const uint IconLocationFlag = 0x1000;
        var info = new ShellFileInfo();
        uint size = (uint)Marshal.SizeOf(typeof(ShellFileInfo));
        return GetFileInfo(actualFilePath, 0, ref info, size, IconLocationFlag) == IntPtr.Zero
            ? null : info.Name;
    }
}
'@
}

function Get-KeyValue($Hive, [string]$Path, [string]$Name = '') {
    $key = $Hive.OpenSubKey($Path)
    if ($null -eq $key) { return $null }
    try { return $key.GetValue($Name) }
    finally { $key.Dispose() }
}

function Test-ToolkitProgId([string]$ProgId) {
    return $ProgId -like 'Kulinna.Toolkit.*' -or $ProgId -eq 'Applications\Kulinna.Toolkit.exe'
}

function Read-Association([string]$Extension) {
    $classes = [Microsoft.Win32.Registry]::ClassesRoot
    $user = [Microsoft.Win32.Registry]::CurrentUser
    $location = "Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\$Extension\UserChoice"
    $handler = 'shellex\{e357fccd-a995-4576-b01f-234630154e96}'
    $choice = Get-KeyValue $user $location 'ProgId'
    $classDefault = Get-KeyValue $classes $Extension
    $effective = [KulinnaShellFileAssociationProbe]::EffectiveProgId($Extension)
    [pscustomobject]@{
        UserChoice = $choice
        ClassDefault = $classDefault
        Effective = $effective
        ExtensionThumbnail = Get-KeyValue $classes "$Extension\$handler"
        EffectiveThumbnail = if ($effective) { Get-KeyValue $classes "$effective\$handler" } else { $null }
    }
}

function Get-IconFile([string]$Location) {
    if (-not $Location) { return $null }
    $path = ($Location.Trim() -replace ',\s*-?\d+$', '').Trim('"')
    return [Environment]::ExpandEnvironmentVariables($path)
}

$types = Get-Content -LiteralPath $Manifest -Raw -Encoding UTF8 | ConvertFrom-Json
if ($types.Count -ne 46) { throw 'Das Manifest muss genau 46 genehmigte Dateitypen enthalten.' }
$registrations = [ordered]@{}
foreach ($format in $types) {
    foreach ($suffix in @($format.extension) + @($format.aliases)) {
        $registrations[".$suffix"] = $format
    }
}

if ($PSCmdlet.ParameterSetName -eq 'Record') {
    $snapshot = [ordered]@{}
    foreach ($extension in $registrations.Keys) { $snapshot[$extension] = Read-Association $extension }
    $snapshot | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $RecordBefore -Encoding UTF8
    return
}

$previous = if ($CompareBefore) { Get-Content -LiteralPath $CompareBefore -Raw | ConvertFrom-Json } else { $null }
$classes = [Microsoft.Win32.Registry]::ClassesRoot
$user = [Microsoft.Win32.Registry]::CurrentUser
$thumbnailClsid = '{801F24F6-FDA1-4394-9D25-1829835BE04A}'
$plainTextThumbnailClsid = '{49709A55-A6D7-4386-8B1F-BDC8BEFB332E}'
$thumbnailHandler = 'shellex\{e357fccd-a995-4576-b01f-234630154e96}'
$fixtureDirectory = Join-Path ([System.IO.Path]::GetTempPath()) ('Kulinna-Explorer-' + [guid]::NewGuid().ToString('N'))
$results = [System.Collections.Generic.List[object]]::new()
New-Item -ItemType Directory -Path $fixtureDirectory | Out-Null
try {
    foreach ($extension in $registrations.Keys) {
        $format = $registrations[$extension]
        $owned = "Kulinna.Toolkit.File.$($format.extension)"
        $expectedTail = "\Icons\Files\$($format.icon).ico"
        $registered = Get-IconFile (Get-KeyValue $classes "$owned\DefaultIcon")
        if (-not $registered -or -not $registered.EndsWith($expectedTail, [StringComparison]::OrdinalIgnoreCase) -or
            -not (Test-Path -LiteralPath $registered -PathType Leaf)) {
            throw "$extension hat kein installiertes Toolkit-Dateisymbol unter $owned"
        }

        $bundleIcon = Join-Path (Split-Path -Parent $Manifest) "windows\$($format.icon).ico"
        if ((Test-Path -LiteralPath $bundleIcon -PathType Leaf) -and
            (Get-FileHash -LiteralPath $bundleIcon -Algorithm SHA256).Hash -ne
            (Get-FileHash -LiteralPath $registered -Algorithm SHA256).Hash) {
            throw "$extension verweist auf vom Paket abweichende Symbolbytes."
        }

        $key = $user.OpenSubKey("Software\Classes\$extension\OpenWithProgids")
        try {
            if ($null -eq $key -or $key.GetValueNames() -notcontains $owned) {
                throw "$extension fehlt in 'Öffnen mit'."
            }
        } finally { if ($null -ne $key) { $key.Dispose() } }
        $capability = Get-KeyValue $user 'Software\Kulinna\Toolkit\Capabilities\FileAssociations' $extension
        if ($capability -ne $owned) { throw "$extension fehlt in den Toolkit-Standard-App-Zuordnungen." }

        if (@('.md', '.markdown', '.txt') -contains $extension) {
            if ((Get-KeyValue $classes "$owned\$thumbnailHandler") -ne $plainTextThumbnailClsid) {
                throw "$extension verwendet im Toolkit-ProgID keinen lokalen Text-Thumbnail-Handler."
            }
        }
        $current = Read-Association $extension
        $saved = if ($previous) { $previous.PSObject.Properties[$extension].Value } else { $null }
        if ($saved) {
            if ($saved.UserChoice -ne $current.UserChoice) { throw "Die Explorer-Benutzerauswahl für $extension wurde geändert." }
            if ($saved.ClassDefault -and -not (Test-ToolkitProgId $saved.ClassDefault) -and
                $saved.ClassDefault -ne $current.ClassDefault) { throw "Der Fremdstandard für $extension wurde geändert." }
            if ($saved.ExtensionThumbnail -and $saved.ExtensionThumbnail -ne $thumbnailClsid -and
                $saved.ExtensionThumbnail -ne $current.ExtensionThumbnail) { throw "Der Thumbnail-Handler für $extension wurde geändert." }
            if ($saved.EffectiveThumbnail -and $saved.EffectiveThumbnail -ne $thumbnailClsid -and
                -not (Test-ToolkitProgId $saved.Effective) -and $saved.EffectiveThumbnail -ne $current.EffectiveThumbnail) {
                throw "Der Thumbnail-Handler der Standard-App für $extension wurde geändert."
            }
            if ((Test-ToolkitProgId $saved.ClassDefault) -and $saved.ClassDefault -ne $owned -and
                $current.ClassDefault -ne $owned) { throw "Der alte Toolkit-Klassenstandard für $extension wurde nicht migriert." }
        }

        $sample = Join-Path $fixtureDirectory "Datei$extension"
        [IO.File]::WriteAllBytes($sample, [byte[]](49, 50, 51, 10))
        $shellIcon = if (-not $RegistryOnly) { Get-IconFile ([KulinnaShellFileAssociationProbe]::IconLocation($sample)) }
        $required = $RequireToolkitDefault -contains $extension
        $ownsSelection = $current.Effective -eq $owned -or
            (($current.Effective -eq 'Unknown' -or -not $current.Effective) -and
                -not $current.UserChoice -and $current.ClassDefault -eq $owned)
        if ($required -and -not $ownsSelection) {
            throw "Explorer meldet für ${extension}: effektiv '$($current.Effective)', Klasse '$($current.ClassDefault)', Benutzerauswahl '$($current.UserChoice)', Symbol '$shellIcon'. Erwartet: '$owned'."
        }
        if (-not $RegistryOnly -and $ownsSelection -and (-not $shellIcon -or
            -not [string]::Equals($shellIcon, $registered, [StringComparison]::OrdinalIgnoreCase))) {
            throw "Explorer liefert für $extension '$shellIcon' statt '$registered'."
        }
        if ((Test-ToolkitProgId $current.UserChoice) -and $current.UserChoice -ne $owned) {
            Write-Verbose "Für $extension ist noch '$($current.UserChoice)' als bezogene Explorer-Benutzerauswahl gespeichert."
        }
        $results.Add([pscustomobject]@{
            Extension = $extension
            EffectiveProgId = $current.Effective
            UserChoice = $current.UserChoice
            ShellIcon = $shellIcon
            ToolkitIcon = $registered
        })
    }
} finally {
    Remove-Item -LiteralPath $fixtureDirectory -Recurse -Force
}
$results | Format-Table -AutoSize
Write-Host "Geprüft: $($types.Count) Dateisymbole und $($registrations.Count) Endungen samt Aliasen."
