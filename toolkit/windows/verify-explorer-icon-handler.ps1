[CmdletBinding(DefaultParameterSetName = 'Install')]
param(
    [Parameter(Mandatory = $true, ParameterSetName = 'Install')] [string] $Setup,
    [Parameter(Mandatory = $true, ParameterSetName = 'Probe')] [string] $Installed
)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw 'Explorer registration fixtures require a disposable GitHub-hosted Windows runner.'
}

function Set-ClassDefault([string] $Extension, [string] $ProgId) {
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey("Software\Classes\$Extension")
    try { $key.SetValue('', $ProgId) } finally { $key.Dispose() }
}

if ($PSCmdlet.ParameterSetName -eq 'Install') {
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

    Set-ClassDefault '.md' 'Kulinna.Toolkit.File.txt'
    Set-ClassDefault '.markdown' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.docx' 'Fixture.DifferentOfficeApp'
    $snapshot = Join-Path $env:RUNNER_TEMP 'kulinna-explorer-before.json'
    & (Join-Path $PSScriptRoot 'verify-file-associations.ps1') -RecordBefore $snapshot
    $registration.GetMethod('Install', $flags).Invoke($null, @($installed, $version)) | Out-Null
    $env:KULINNA_SHELL_TEST = Join-Path $PSScriptRoot 'verify-file-associations.ps1'
    $env:KULINNA_SHELL_SNAPSHOT = $snapshot
    $powershell = Join-Path $PSHOME 'powershell.exe'
    & $powershell -NoProfile -NonInteractive -Command {
        & $env:KULINNA_SHELL_TEST -CompareBefore $env:KULINNA_SHELL_SNAPSHOT -RequireToolkitDefault @('.md', '.markdown')
    }
    $migrationFailed = $LASTEXITCODE -ne 0

    # Force the old class through supported per-user class registrations. A real Windows
    # UserChoice is hash-protected and remains the responsibility of Windows Settings.
    Set-ClassDefault '.md' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.markdown' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.txt' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.js' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.pdf' 'Applications\Kulinna.Toolkit.exe'
    Set-ClassDefault '.csv' 'Applications\Kulinna.Toolkit.exe'
    & $powershell -NoProfile -NonInteractive -Sta -File $PSCommandPath -Installed $installed
    $sharedFailed = $LASTEXITCODE -ne 0
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class KulinnaLoadedIconFixture
{
    [DllImport("kernel32.dll", EntryPoint = "LoadLibraryW", CharSet = CharSet.Unicode)]
    public static extern IntPtr Load(string file);
    [DllImport("kernel32.dll", EntryPoint = "FreeLibrary")]
    public static extern bool Release(IntPtr handle);
}
'@
    $iconServer = Join-Path $installed 'Kulinna.Toolkit.ExplorerIcons.dll'
    $open = [KulinnaLoadedIconFixture]::Load($iconServer)
    if ($open -eq [IntPtr]::Zero) { throw 'Fixture could not map the native Explorer icon DLL.' }
    try {
        $registration.GetMethod('Uninstall', $flags).Invoke($null, @()) | Out-Null
        if (Test-Path -LiteralPath $iconServer) { throw 'Uninstall left the mapped Explorer icon DLL on disk.' }
    } finally { [void][KulinnaLoadedIconFixture]::Release($open) }
    if ($migrationFailed) { throw 'Installed Explorer association failed verification.' }
    if ($sharedFailed) { throw 'Explorer did not resolve the shared Toolkit associations by extension.' }
    return
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

public static class KulinnaExplorerIconFixture
{
    [ComImport, Guid("000214FA-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IExtractIconW
    {
        [PreserveSig] int GetIconLocation(uint request, [Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path,
            uint capacity, out int index, out uint flags);
        [PreserveSig] int Extract([MarshalAs(UnmanagedType.LPWStr)] string path, uint index,
            out IntPtr large, out IntPtr small, uint size);
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct ShellFileInfo
    {
        public IntPtr Icon;
        public int Index;
        public uint Attributes;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string Name;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)] public string TypeName;
    }

    [DllImport("shell32.dll")]
    public static extern void SHChangeNotify(uint eventId, uint flags, IntPtr item1, IntPtr item2);

    [DllImport("shell32.dll", EntryPoint = "SHGetFileInfoW", CharSet = CharSet.Unicode)]
    private static extern IntPtr GetFileInfo(string path, uint attributes, ref ShellFileInfo data,
        uint structureSize, uint flags);

    public static string HandlerIconLocation(string path)
    {
        var classId = new Guid("239DBF2D-6604-4C0F-BFA2-97F925E9D416");
        var instance = Activator.CreateInstance(Type.GetTypeFromCLSID(classId, true));
        try {
            ((IPersistFile)instance).Load(path, 0);
            var resource = new StringBuilder(1024);
            int index;
            uint flags;
            int status = ((IExtractIconW)instance).GetIconLocation(0, resource, (uint)resource.Capacity, out index, out flags);
            if (status != 0 || index != 0 || flags != 2) throw new InvalidOperationException("Invalid IExtractIcon response: " + status);
            return resource.ToString();
        } finally { Marshal.FinalReleaseComObject(instance); }
    }

    public static string ShellIconLocation(string actualFilePath)
    {
        const uint IconLocationFlag = 0x1000;
        var info = new ShellFileInfo();
        uint size = (uint)Marshal.SizeOf(typeof(ShellFileInfo));
        return GetFileInfo(actualFilePath, 0, ref info, size, IconLocationFlag) == IntPtr.Zero
            ? null : info.Name;
    }
}
'@

[KulinnaExplorerIconFixture]::SHChangeNotify(0x08000000, 0x1000, [IntPtr]::Zero, [IntPtr]::Zero)
$fixtures = [ordered]@{
    '.md' = 'md'; '.markdown' = 'md'; '.txt' = 'txt'; '.js' = 'js'; '.pdf' = 'pdf'; '.csv' = 'csv'
}
$directory = Join-Path $env:RUNNER_TEMP ('Kulinna-Shared-Icons-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $directory | Out-Null
try {
    $shellFailures = @()
    foreach ($extension in $fixtures.Keys) {
        $sample = Join-Path $directory ('Example' + $extension)
        [IO.File]::WriteAllText($sample, 'Example')
        $target = Join-Path $Installed ("Icons\Files\" + $fixtures[$extension] + '.ico')
        if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { throw "$extension has no packaged D3 icon." }
        $handler = [KulinnaExplorerIconFixture]::HandlerIconLocation($sample)
        if ($handler -ne $target) { throw "Toolkit extraction for $extension returned '$handler' instead of '$target'." }
        Write-Host "The registered COM provider returned $($fixtures[$extension]).ico for $extension."
        $shell = [KulinnaExplorerIconFixture]::ShellIconLocation($sample)
        if ($shell -ne $target) { $shellFailures += "Explorer lookup for $extension returned '$shell' instead of '$target'." }
        else { Write-Host "Explorer associated $extension with $($fixtures[$extension]).ico through its shared class." }
    }
    if ($shellFailures.Count) { throw ($shellFailures -join [Environment]::NewLine) }
} finally { Remove-Item -LiteralPath $directory -Recurse -Force }
