[CmdletBinding(DefaultParameterSetName = 'Install')]
param(
    [Parameter(Mandatory = $true, ParameterSetName = 'Install')] [string] $Setup,
    [Parameter(Mandatory = $true, ParameterSetName = 'Probe')] [string] $Installed,
    [Parameter(Mandatory = $true, ParameterSetName = 'Probe')] [ValidateSet('Canonical', 'Shared')] [string] $ProbePhase
)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw 'Explorer registration fixtures require a disposable GitHub-hosted Windows runner.'
}

function Set-ClassDefault([string] $Extension, [string] $ProgId) {
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey("Software\Classes\$Extension")
    try { $key.SetValue('', $ProgId) } finally { $key.Dispose() }
}

function Set-ExtensionIcon([string] $Extension, [string] $Icon) {
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey("Software\Classes\$Extension\DefaultIcon")
    try { $key.SetValue('', $Icon) } finally { $key.Dispose() }
}

function Get-ExtensionIcon([string] $Extension) {
    $key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey("Software\Classes\$Extension\DefaultIcon")
    if ($key) { try { $key.GetValue('') } finally { $key.Dispose() } }
}

function Get-UserChoice([string] $Extension) {
    $key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey("Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\$Extension\UserChoice")
    if ($key) { try { $key.GetValue('ProgId') } finally { $key.Dispose() } }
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
    Set-ClassDefault '.txt' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.js' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.csv' 'Applications\Kulinna.Toolkit.exe'
    Set-ClassDefault '.pdf' 'Applications\Kulinna.Toolkit.exe'
    Set-ClassDefault '.docx' 'Fixture.DifferentOfficeApp'
    Set-ExtensionIcon '.docx' 'FixtureOffice.exe,0'
    $foreign = @{}
    foreach ($extension in @('.txt', '.js', '.csv', '.pdf')) {
        $choice = Get-UserChoice $extension
        if ($choice -and $choice -notlike 'Kulinna.Toolkit.*' -and $choice -ne 'Applications\Kulinna.Toolkit.exe') {
            $foreign[$extension] = @{ Choice = $choice; Icon = (Get-ExtensionIcon $extension) }
        }
    }
    $snapshot = Join-Path $env:RUNNER_TEMP 'kulinna-explorer-before.json'
    & (Join-Path $PSScriptRoot 'verify-file-associations.ps1') -RecordBefore $snapshot
    $registration.GetMethod('Install', $flags).Invoke($null, @($installed, $version)) | Out-Null
    if ((Get-ExtensionIcon '.docx') -ne 'FixtureOffice.exe,0') { throw 'Setup replaced an icon owned by a different application.' }
    foreach ($extension in $foreign.Keys) {
        $previous = $foreign[$extension]
        if ((Get-UserChoice $extension) -ne $previous.Choice -or (Get-ExtensionIcon $extension) -ne $previous.Icon) {
            throw "Setup applied a Toolkit icon over the explicit choice for $extension."
        }
        Write-Host "The explicit $($previous.Choice) choice and its icon were preserved for $extension."
    }
    $env:KULINNA_SHELL_TEST = Join-Path $PSScriptRoot 'verify-file-associations.ps1'
    $env:KULINNA_SHELL_SNAPSHOT = $snapshot
    $powershell = Join-Path $PSHOME 'powershell.exe'
    & $powershell -NoProfile -NonInteractive -Command {
        & $env:KULINNA_SHELL_TEST -CompareBefore $env:KULINNA_SHELL_SNAPSHOT -RequireToolkitDefault @('.md', '.markdown') -RegistryOnly
    }
    $migrationFailed = $LASTEXITCODE -ne 0
    & $powershell -NoProfile -NonInteractive -Sta -File $PSCommandPath -Installed $installed -ProbePhase Canonical
    $canonicalFailed = $LASTEXITCODE -ne 0

    # Force the old class through supported per-user class registrations. A real Windows
    # UserChoice is hash-protected and remains the responsibility of Windows Settings.
    Set-ClassDefault '.md' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.markdown' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.txt' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.js' 'Kulinna.Toolkit.text.Import'
    Set-ClassDefault '.pdf' 'Applications\Kulinna.Toolkit.exe'
    Set-ClassDefault '.csv' 'Applications\Kulinna.Toolkit.exe'
    & $powershell -NoProfile -NonInteractive -Sta -File $PSCommandPath -Installed $installed -ProbePhase Shared
    $sharedFailed = $LASTEXITCODE -ne 0
    Set-ClassDefault '.js' 'Fixture.DifferentCodeApp'
    Set-ExtensionIcon '.csv' 'FixtureCSV.exe,0'
    $registration.GetMethod('Install', $flags).Invoke($null, @($installed, $version)) | Out-Null
    if ((Get-ExtensionIcon '.js') -or (Get-ExtensionIcon '.csv') -ne 'FixtureCSV.exe,0') {
        throw 'Setup did not remove only its own stale extension icon after the default changed.'
    }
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
        $classId = '{239DBF2D-6604-4C0F-BFA2-97F925E9D416}'
        if (Test-Path -LiteralPath "HKCU:\Software\Classes\CLSID\$classId") { throw 'Uninstall left the Explorer handler registered.' }
        if ((Get-ExtensionIcon '.md') -or (Get-ExtensionIcon '.docx') -ne 'FixtureOffice.exe,0' -or
            (Get-ExtensionIcon '.csv') -ne 'FixtureCSV.exe,0') {
            throw 'Uninstall removed the wrong extension icon.'
        }
        if ((Get-ChildItem -LiteralPath $installed -ErrorAction SilentlyContinue | Where-Object Name -ne 'Kulinna.Toolkit.ExplorerIcons.dll')) {
            throw 'Uninstall left unrelated files in the old Toolkit payload.'
        }
    } finally { [void][KulinnaLoadedIconFixture]::Release($open) }
    $retired = $assembly.GetType('Kulinna.Toolkit.Setup.InstallFiles', $true).GetMethod('RemoveRetiredIconHandlers', $flags)
    if (Test-Path -LiteralPath $root) { $retired.Invoke($null, @($root)) | Out-Null }
    if (Test-Path -LiteralPath $iconServer) { throw 'Setup could not clean up the retired icon handler.' }
    Write-Host 'Uninstall revoked the mapped handler, and setup removed the retired file after Windows released it.'
    if ($migrationFailed) { throw 'Installed Explorer association failed verification.' }
    if ($canonicalFailed) { throw 'Explorer did not render the migrated Markdown class icons.' }
    if ($sharedFailed) { throw 'Explorer did not resolve the shared Toolkit associations by extension.' }
    return
}

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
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

    [StructLayout(LayoutKind.Sequential)]
    private struct IconSize { public int Width, Height; }

    [ComImport, Guid("BCC18B79-BA16-442F-80C4-8A59C30C463B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IShellItemImageFactory
    {
        [PreserveSig] int GetImage(IconSize size, uint flags, out IntPtr bitmap);
    }

    [DllImport("shell32.dll")]
    public static extern void SHChangeNotify(uint eventId, uint flags, IntPtr item1, IntPtr item2);

    [DllImport("shell32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern int SHCreateItemFromParsingName(string path, IntPtr binding, ref Guid iid,
        [MarshalAs(UnmanagedType.Interface)] out IShellItemImageFactory factory);

    [DllImport("gdi32.dll")]
    private static extern bool DeleteObject(IntPtr bitmap);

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

    public static double RenderedIconDistance(string path, string expectedIcon, string diagnostic)
    {
        var interfaceId = typeof(IShellItemImageFactory).GUID;
        IShellItemImageFactory factory;
        Marshal.ThrowExceptionForHR(SHCreateItemFromParsingName(path, IntPtr.Zero, ref interfaceId, out factory));
        IntPtr handle = IntPtr.Zero;
        try {
            var size = new IconSize { Width = 32, Height = 32 };
            const uint IconOnly = 4;
            Marshal.ThrowExceptionForHR(factory.GetImage(size, IconOnly, out handle));
            using (var actual = Bitmap.FromHbitmap(handle))
            using (var icon = new Icon(expectedIcon, actual.Width, actual.Height))
            using (var expected = icon.ToBitmap()) {
                long distance = 0;
                int pixels = 0;
                for (int y = 0; y < actual.Height; y++) {
                    for (int x = 0; x < actual.Width; x++) {
                        var target = expected.GetPixel(x, y);
                        if (target.A < 250) continue;
                        var found = actual.GetPixel(x, y);
                        distance += Math.Abs(target.R - found.R) + Math.Abs(target.G - found.G) + Math.Abs(target.B - found.B);
                        pixels++;
                    }
                }
                var mean = pixels == 0 ? 255 : (double)distance / (3 * pixels);
                Console.WriteLine("Shell bitmap {0}x{1}, expected {2}x{3}, opaque samples {4}.", actual.Width, actual.Height, expected.Width, expected.Height, pixels);
                actual.Save(diagnostic, System.Drawing.Imaging.ImageFormat.Png);
                return mean;
            }
        } finally {
            if (handle != IntPtr.Zero) DeleteObject(handle);
            Marshal.FinalReleaseComObject(factory);
        }
    }

}
'@

[KulinnaExplorerIconFixture]::SHChangeNotify(0x08000000, 0x1000, [IntPtr]::Zero, [IntPtr]::Zero)
$fixtures = [ordered]@{ '.md' = 'md' }
if ($ProbePhase -eq 'Canonical') { $fixtures['.markdown'] = 'md'; $fixtures['.kstd'] = 'kstd' }
if ($ProbePhase -eq 'Shared') { $fixtures['.markdown'] = 'md' }
if ($ProbePhase -eq 'Shared') {
    $fixtures['.txt'] = 'txt'; $fixtures['.js'] = 'js'; $fixtures['.pdf'] = 'pdf'; $fixtures['.csv'] = 'csv'
}
$specimenRoot = [Environment]::GetFolderPath('MyDocuments')
if (-not $specimenRoot -or -not (Test-Path -LiteralPath $specimenRoot -PathType Container)) { $specimenRoot = $env:GITHUB_WORKSPACE }
$directory = Join-Path $specimenRoot ('Kulinna-Shared-Icons-' + [guid]::NewGuid().ToString('N'))
Write-Host "Testing real files under $specimenRoot."
New-Item -ItemType Directory -Path $directory | Out-Null
try {
    $shellFailures = @()
    $directIcon = Join-Path $directory 'KnownContent.ico'
    $known = Join-Path $Installed 'Icons\Files\md.ico'
    Copy-Item -LiteralPath $known -Destination $directIcon
    $name = Join-Path $env:RUNNER_TEMP ("Kulinna-$ProbePhase-known.png")
    $knownDistance = [KulinnaExplorerIconFixture]::RenderedIconDistance($directIcon, $known, $name)
    if ($knownDistance -gt 10) { throw "The Windows .ico control did not match (RGB difference $knownDistance)." }
    Write-Host "Known .ico file matches (RGB difference $knownDistance)."
    foreach ($extension in $fixtures.Keys) {
        $sample = Join-Path $directory ('Example' + $extension)
        [IO.File]::WriteAllText($sample, 'Example')
        $target = Join-Path $Installed ("Icons\Files\" + $fixtures[$extension] + '.ico')
        if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { throw "$extension has no packaged D3 icon." }
        if ($ProbePhase -eq 'Shared') {
            $handler = [KulinnaExplorerIconFixture]::HandlerIconLocation($sample)
            if ($handler -ne $target) { throw "Toolkit extraction for $extension returned '$handler' instead of '$target'." }
            Write-Host "The registered COM provider returned $($fixtures[$extension]).ico for $extension."
        }
        $choice = Get-UserChoice $extension
        if ($choice -and $choice -notlike 'Kulinna.Toolkit.*' -and $choice -ne 'Applications\Kulinna.Toolkit.exe') {
            if ($ProbePhase -eq 'Canonical' -or $extension -in @('.md', '.markdown')) {
                throw "The fixture runner has an explicit foreign choice for $extension."
            }
            Write-Host "Shell custom-icon probe left the explicit $choice choice for $extension alone."
            continue
        }
        $diagnostic = Join-Path $env:RUNNER_TEMP ("Kulinna-$ProbePhase-$($fixtures[$extension]).png")
        $distance = [KulinnaExplorerIconFixture]::RenderedIconDistance($sample, $target, $diagnostic)
        if ($distance -gt 10) { $shellFailures += "Shell rendered a different $ProbePhase icon for ${extension} (RGB difference $distance)." }
        else { Write-Host "Shell rendered the $ProbePhase $($fixtures[$extension]).ico for $extension (RGB difference $distance)." }
    }
    if ($shellFailures.Count) { throw ($shellFailures -join [Environment]::NewLine) }
} finally { Remove-Item -LiteralPath $directory -Recurse -Force }
