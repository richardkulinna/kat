param([Parameter(Mandatory = $true)][string]$HostExe, [switch]$Isolation, [switch]$ExistingFile, [switch]$SuiteQuit, [switch]$MultipleWindows)

$ErrorActionPreference = 'Stop'
$executable = (Resolve-Path -LiteralPath $HostExe).Path
if (-not ('KulinnaStartupProbe' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class KulinnaStartupProbe
{
    public sealed class Window
    {
        public IntPtr Handle;
        public string Title;
        public string AppId;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct PropertyKey { public Guid Format; public uint Id; }
    [StructLayout(LayoutKind.Explicit, Size = 24)]
    private struct PropVariant
    {
        [FieldOffset(0)] public ushort Type;
        [FieldOffset(8)] public IntPtr Text;
    }
    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore
    {
        void GetCount(out uint count);
        void GetAt(uint index, out PropertyKey key);
        void GetValue(ref PropertyKey key, out PropVariant value);
    }

    private delegate bool EnumWindow(IntPtr window, IntPtr context);
    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumWindow callback, IntPtr context);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out int process);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr window, StringBuilder title, int count);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr window, StringBuilder name, int count);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window, uint message, IntPtr wParam, IntPtr lParam);
    [DllImport("shell32.dll", PreserveSig = false)]
    private static extern void SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);
    [DllImport("ole32.dll")] private static extern int PropVariantClear(ref PropVariant value);

    private static string ReadAppId(IntPtr handle)
    {
        Guid iid = typeof(IPropertyStore).GUID;
        IPropertyStore store;
        SHGetPropertyStoreForWindow(handle, ref iid, out store);
        var key = new PropertyKey { Format = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), Id = 5 };
        var value = new PropVariant();
        try
        {
            store.GetValue(ref key, out value);
            return value.Type == 31 ? Marshal.PtrToStringUni(value.Text) : "";
        }
        finally
        {
            PropVariantClear(ref value);
            Marshal.ReleaseComObject(store);
        }
    }

    public static Window[] Current(int pid)
    {
        var windows = new List<Window>();
        EnumWindows(delegate(IntPtr handle, IntPtr unused) {
            int process;
            uint thread = GetWindowThreadProcessId(handle, out process);
            if (process != pid || !IsWindowVisible(handle)) return true;
            var title = new StringBuilder(240);
            GetWindowText(handle, title, title.Capacity);
            var windowClass = new StringBuilder(80);
            GetClassName(handle, windowClass, windowClass.Capacity);
            if (title.ToString() == "Kulinna Toolkit" && windowClass.ToString() == "#32770")
            {
                if (GetWindowThreadProcessId(handle, out process) == thread && process == pid && IsWindowVisible(handle))
                    windows.Add(new Window {Handle = handle, Title = title.ToString(), AppId = "StartupDialog"});
                return true;
            }
            string appId;
            try { appId = ReadAppId(handle); }
            catch (COMException) {
                if (GetWindowThreadProcessId(handle, out process) != thread || process != pid || !IsWindowVisible(handle)) return true;
                throw;
            }
            if (appId.StartsWith("Kulinna.Toolkit", StringComparison.Ordinal) &&
                GetWindowThreadProcessId(handle, out process) == thread && process == pid && IsWindowVisible(handle))
                windows.Add(new Window {Handle = handle, Title = title.ToString(), AppId = appId});
            return true;
        }, IntPtr.Zero);
        return windows.ToArray();
    }
}
'@
}

$fixture = Join-Path (Split-Path -Parent $executable) ('kulinna-startup-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture | Out-Null
$oldProfile = $env:WEBVIEW2_USER_DATA_FOLDER
$env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $fixture 'WebView'
$process = $null
$standalone = $null

function Assert-ColdStartup([Diagnostics.Process]$app, [string]$title, [string]$scenario, [string]$writeTitle = '') {
    $first = $null
    $previousEmpty = @{}
    $deadline = (Get-Date).AddSeconds(50)
    do {
        if ($app.HasExited) { throw "$scenario exited before showing Documents and the editor." }
        $windows = @([KulinnaStartupProbe]::Current($app.Id))
        if ($windows | Where-Object { $_.AppId -eq 'StartupDialog' }) {
            throw "$scenario showed a native Toolkit startup error dialog."
        }
        $generic = @($windows | Where-Object { $_.Title -match '(Unbekanntes Fenster|Unknown Window)' })
        if ($generic.Count) {
            $reported = $generic | ForEach-Object { "'$($_.Title)' [$($_.AppId)] HWND $($_.Handle)" }
            throw "$scenario showed a generic window title. Found $($reported -join ', ')."
        }
        # GetWindowText reports an empty string when the HWND changes during a single probe.
        # Require a blank caption on the same live HWND in two observations before failing.
        $empty = @{}
        foreach ($window in $windows) {
            if (![string]::IsNullOrWhiteSpace($window.Title)) { continue }
            if ($previousEmpty.ContainsKey($window.Handle)) {
                throw "$scenario showed a blank caption on successive samples. [$($window.AppId)] HWND $($window.Handle)."
            }
            $empty[$window.Handle] = $true
        }
        $previousEmpty = $empty
        if (!$first -and ($windows | Where-Object { ![string]::IsNullOrWhiteSpace($_.Title) })) {
            if ($windows.Count -ne 1 -or $windows[0].AppId -ne 'Kulinna.Toolkit' -or
                !$windows[0].Title.StartsWith('Documents')) {
                throw "$scenario did not first show a distinct branded Documents HWND. Found $($windows.Title -join ', ')."
            }
            $first = $windows[0].Handle
        }
        $documents = $windows | Where-Object { $_.Title -eq 'Documents | Kulinna Toolkit' -and $_.AppId -eq 'Kulinna.Toolkit' }
        $editor = $windows | Where-Object { $_.Title.StartsWith($title) -and $_.Title.EndsWith('Code | Kulinna Toolkit') -and $_.AppId -eq 'Kulinna.Toolkit.text' }
        $writer = if ($writeTitle) {
            $windows | Where-Object { $_.Title.StartsWith($writeTitle) -and $_.Title.EndsWith('Write | Kulinna Toolkit') -and $_.AppId -eq 'Kulinna.Toolkit.writer' }
        }
        if ($documents -and $editor -and !$empty.Count -and (!$writeTitle -or $writer)) {
            if ($documents.Handle -ne $first -or $documents.Handle -eq $editor.Handle) {
                throw "$scenario reused the Documents HWND for Code."
            }
            if ($writeTitle) {
                if ($windows.Count -ne 3 -or $writer.Handle -in @($editor.Handle, $documents.Handle)) {
                    throw "$scenario reused a window for Write or opened extra windows."
                }
                Write-Host "$scenario first showed Documents and opened $($writer.Title) and $($editor.Title) in their own HWNDs and taskbar groups."
                return @($editor.Handle, $documents.Handle, $writer.Handle)
            }
            Write-Host "$scenario first showed Documents, then opened $($editor.Title) in its own HWND and taskbar group."
            return @($editor.Handle, $documents.Handle)
        }
        Start-Sleep -Milliseconds 20
    } while ((Get-Date) -lt $deadline)
    $reported = $windows | ForEach-Object { "$($_.Title) [$($_.AppId)]" }
    throw "$scenario did not show both windows. Found $($reported -join ', ')."
}

function Assert-Standalone([Diagnostics.Process]$app, [string]$expected, [string]$foreign, [string]$scenario) {
    $deadline = (Get-Date).AddSeconds(50)
    do {
        if ($app.HasExited) { throw "$scenario exited before showing its editor." }
        $current = @([KulinnaStartupProbe]::Current($app.Id))
        if ($current | Where-Object { $_.AppId -ne 'Kulinna.Toolkit.Isolated.text' -or $_.Title.Contains($foreign) }) {
            throw "$scenario showed an integrated window or document. Found $($current.Title -join ', ')."
        }
        $editor = $current | Where-Object { $_.Title.StartsWith($expected) -and $_.Title.EndsWith('Code | Kulinna') }
        if ($current.Count -eq 1 -and $editor) {
            Write-Host "$scenario showed $($editor.Title) in its own taskbar group."
            return $editor.Handle
        }
        Start-Sleep -Milliseconds 50
    } while ((Get-Date) -lt $deadline)
    throw "$scenario did not open $expected. Found $($current.Title -join ', ')."
}

try {
    $name = 'Kulinna-Cold-Startup.md'
    $file = Join-Path $fixture $name
    [IO.File]::WriteAllText($file, "# Native startup" + [Environment]::NewLine)
    if ($SuiteQuit) {
        # Running WebViews keep index.html open, so leave the scanned extraction
        # and standalone editor alone and inject into a temporary copy.
        $suiteApp = Join-Path $fixture 'SuiteQuitApp'
        $null = New-Item -ItemType Directory -Path $suiteApp
        Get-ChildItem -LiteralPath (Split-Path -Parent $executable) -Force |
            Where-Object { $_.FullName -ne $fixture } |
            Copy-Item -Destination $suiteApp -Recurse -Force
        $suiteExecutable = Join-Path $suiteApp (Split-Path -Leaf $executable)
        $htmlPath = Join-Path $suiteApp 'index.html'
        $html = [IO.File]::ReadAllText($htmlPath)
        $injection = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'suite-quit.fixture.js'))
        $bodyEnd = $html.LastIndexOf('</body>', [StringComparison]::Ordinal)
        if ($bodyEnd -lt 0) { throw 'The packaged Toolkit has no document body.' }
        [IO.File]::WriteAllText($htmlPath, $html.Insert($bodyEnd, '<script>' + $injection + '</script>'), [Text.UTF8Encoding]::new($false))
        $process = Start-Process -PassThru -FilePath $suiteExecutable -ArgumentList ('--open "' + $file + '"')
        $windows = Assert-ColdStartup $process $name 'Suite-quit fixture startup'

        $isolatedName = 'Kulinna-Standalone-Suite-Quit.md'
        $isolatedFile = Join-Path $fixture $isolatedName
        [IO.File]::WriteAllText($isolatedFile, "# Standalone Code" + [Environment]::NewLine)
        $standalone = Start-Process -PassThru -FilePath $suiteExecutable -ArgumentList ('--isolated text --open "' + $isolatedFile + '"')
        $isolatedHandle = $null

        $sawBorrowedOverview = $false
        $sawWriteWindow = $false
        $deadline = (Get-Date).AddSeconds(40)
        while (!$process.HasExited -and (Get-Date) -lt $deadline) {
            $current = @([KulinnaStartupProbe]::Current($process.Id))
            if (!$isolatedHandle -and !$standalone.HasExited) {
                $isolatedWindow = @([KulinnaStartupProbe]::Current($standalone.Id)) | Where-Object {
                    $_.AppId -eq 'Kulinna.Toolkit.Isolated.text' -and $_.Title.StartsWith($isolatedName)
                } | Select-Object -First 1
                if ($isolatedWindow) { $isolatedHandle = $isolatedWindow.Handle }
            }
            if ($current.Count -eq 2 -and ($current | Where-Object { $_.Handle -eq $windows[0] -and $_.Title -eq 'Write | Kulinna Toolkit' -and $_.AppId -eq 'Kulinna.Toolkit.text' })) {
                $sawBorrowedOverview = $true
            }
            if (($current | Where-Object { $_.Handle -eq $windows[0] -and $_.Title.StartsWith($name) }) -and
                ($current | Where-Object { $_.Handle -ne $windows[0] -and $_.AppId -eq 'Kulinna.Toolkit.writer' -and $_.Title.EndsWith('Write | Kulinna Toolkit') -and $_.Title -ne 'Write | Kulinna Toolkit' })) {
                $sawWriteWindow = $true
            }
            Start-Sleep -Milliseconds 50
        }
        if (!$sawBorrowedOverview -or !$sawWriteWindow) {
            throw "Expected Write overview in the original Code HWND, then a Write document in its own HWND. Overview=$sawBorrowedOverview Editor=$sawWriteWindow. Last windows: $($current.Title -join ', ')."
        }
        if (!$isolatedHandle) { throw 'Standalone Code did not show its document while the integrated app was running.' }
        if (!$process.HasExited -or $process.ExitCode -ne 0) { throw 'The integrated process did not close normally after Ctrl+Shift+Q.' }
        $afterQuit = Assert-Standalone $standalone $isolatedName $name 'Standalone after integrated quit'
        if ($afterQuit -ne $isolatedHandle) { throw 'Integrated quit changed the standalone window.' }
        Write-Host 'The existing Code HWND hosted the Write overview and then kept Code when Write opened in a distinct native window.'
        Write-Host 'Ctrl+Shift+Q quit the integrated Windows process while standalone Code kept its own document.'
        return
    }
    if ($MultipleWindows) {
        $writeTitle = 'Kulinna-Cold-Startup-Write'
        $writeFile = Join-Path $fixture ($writeTitle + '.kwrite')
        $writeDocument = @{
            format = 'kulinna-writer'
            version = 1
            title = $writeTitle
            presentation = @{}
            content = @{ type = 'doc'; content = @(@{ type = 'paragraph'; content = @(@{ type = 'text'; text = 'Cold restoration in Write' }) }) }
        }
        [IO.File]::WriteAllText($writeFile, ($writeDocument | ConvertTo-Json -Depth 10 -Compress))
        $process = Start-Process -PassThru -FilePath $executable -ArgumentList ('--open "' + $writeFile + '" "' + $file + '"')
        $windows = Assert-ColdStartup $process $name 'Cold Write and Code file launch' $writeTitle
        Start-Sleep -Milliseconds 1600
        foreach ($editorHandle in @($windows[0], $windows[2])) {
            [void][KulinnaStartupProbe]::PostMessage($editorHandle, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
        }
        $deadline = (Get-Date).AddSeconds(10)
        do {
            $remaining = @([KulinnaStartupProbe]::Current($process.Id))
            if ($remaining.Count -eq 1 -and $remaining[0].Handle -eq $windows[1]) { break }
            Start-Sleep -Milliseconds 50
        } while ((Get-Date) -lt $deadline)
        if ($remaining.Count -ne 1 -or $remaining[0].Handle -ne $windows[1]) { throw 'Closing the two editor windows did not leave Documents.' }
        [void][KulinnaStartupProbe]::PostMessage($windows[1], 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
        if (!$process.WaitForExit(10000)) { throw 'Closing Documents did not end the Toolkit process.' }

        $process = Start-Process -PassThru -FilePath $executable
        $null = Assert-ColdStartup $process $name 'Cold Write and Code session restore' $writeTitle
        return
    }
    $process = Start-Process -PassThru -FilePath $executable -ArgumentList ('--open "' + $file + '"')
    $windows = Assert-ColdStartup $process $name 'Cold file launch'
    Start-Sleep -Milliseconds 1600
    foreach ($window in $windows) {
        [void][KulinnaStartupProbe]::PostMessage($window, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
    }
    if (!$process.WaitForExit(10000)) { throw 'Closing the clean fixture did not end the Toolkit process.' }

    $process = Start-Process -PassThru -FilePath $executable
    $windows = Assert-ColdStartup $process $name 'Cold saved-session restore'
    if ($ExistingFile) {
        $aliasName = 'Kulinna-Same-Physical-File.md'
        $alias = Join-Path $fixture $aliasName
        New-Item -ItemType HardLink -Path $alias -Target $file | Out-Null
        [void][KulinnaStartupProbe]::ShowWindow($windows[0], 6)
        $launcher = Start-Process -PassThru -FilePath $executable -ArgumentList ('--open "' + $alias + '"')
        if (!$launcher.WaitForExit(12000) -or $launcher.ExitCode -ne 0) { throw 'The second Explorer-style launch was not forwarded.' }
        $deadline = (Get-Date).AddSeconds(10)
        while ([KulinnaStartupProbe]::IsIconic($windows[0]) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 50 }
        if ([KulinnaStartupProbe]::IsIconic($windows[0])) { throw 'Reopening the same physical file did not restore its editor.' }
        Start-Sleep -Milliseconds 600
        $current = @([KulinnaStartupProbe]::Current($process.Id))
        if ($current.Count -ne 2 -or !($current | Where-Object { $_.Handle -eq $windows[0] -and $_.Title.StartsWith($name) }) -or
            ($current | Where-Object { $_.Title.Contains($aliasName) })) { throw 'The hard-link alias produced another editable document or target.' }
        Write-Host 'Reopening the hard-link alias restored the exact editor HWND and kept the original document active.'
    }
    if ($Isolation) {
        $isolatedName = 'Kulinna-Standalone-Code.md'
        $isolatedFile = Join-Path $fixture $isolatedName
        [IO.File]::WriteAllText($isolatedFile, "# Standalone Code" + [Environment]::NewLine)
        $standalone = Start-Process -PassThru -FilePath $executable -ArgumentList ('--isolated text --open "' + $isolatedFile + '"')
        $isolatedHandle = Assert-Standalone $standalone $isolatedName $name 'Standalone file launch'
        $integrated = @([KulinnaStartupProbe]::Current($process.Id))
        if ($integrated.Count -ne 2 -or ($integrated | Where-Object { $_.Title.Contains($isolatedName) })) {
            throw 'Isolated launch changed the integrated session.'
        }
        [void][KulinnaStartupProbe]::PostMessage($windows[1], 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
        $deadline = (Get-Date).AddSeconds(5)
        while (![KulinnaStartupProbe]::IsIconic($windows[1]) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 50 }
        if (![KulinnaStartupProbe]::IsIconic($windows[1])) { throw 'The integrated Documents anchor closed instead of minimizing.' }
        Start-Sleep -Milliseconds 1600
        [void][KulinnaStartupProbe]::PostMessage($isolatedHandle, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
        if (!$standalone.WaitForExit(10000)) { throw 'The clean standalone Code fixture failed to close.' }
        $standalone = Start-Process -PassThru -FilePath $executable -ArgumentList '--isolated text'
        $null = Assert-Standalone $standalone $isolatedName $name 'Standalone saved-session restore'
        Write-Host 'Standalone Code opened in its own process and group, restored only its own file, and left integrated Documents and Code intact.'
    }
} finally {
    if ($standalone -and !$standalone.HasExited) { Stop-Process -Id $standalone.Id }
    if ($process -and !$process.HasExited) { Stop-Process -Id $process.Id }
    $env:WEBVIEW2_USER_DATA_FOLDER = $oldProfile
    Remove-Item -LiteralPath $fixture -Recurse -Force -ErrorAction SilentlyContinue
}
