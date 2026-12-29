param([Parameter(Mandatory = $true)][string]$HostExe, [switch]$Isolation, [switch]$ExistingFile, [switch]$SuiteQuit, [switch]$MultipleWindows, [switch]$PinnedWorkspace, [switch]$Desktop10)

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
    [DllImport("user32.dll")] private static extern IntPtr GetWindow(IntPtr window, uint command);
    [DllImport("user32.dll")] private static extern int GetWindowLong(IntPtr window, int index);
    public static bool TaskbarEligible(IntPtr handle)
    {
        if (!IsWindowVisible(handle)) return false;
        int style = GetWindowLong(handle, -20); // GWL_EXSTYLE
        return (style & 0x40000) != 0 || // WS_EX_APPWINDOW
            ((style & 0x80) == 0 && GetWindow(handle, 4) == IntPtr.Zero); // !WS_EX_TOOLWINDOW && !GW_OWNER
    }
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
    [StructLayout(LayoutKind.Sequential)] private struct Frame { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr window, out Frame frame);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr window, StringBuilder title, int count);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr window, StringBuilder name, int count);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window, uint message, IntPtr wParam, IntPtr lParam);
    [DllImport("shell32.dll", PreserveSig = false)]
    private static extern void SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);
    [DllImport("ole32.dll")] private static extern int PropVariantClear(ref PropVariant value);

    public static void MoveNormal(IntPtr window, int x, int y, int width, int height)
    {
        ShowWindow(window, 9);
        if (!SetWindowPos(window, IntPtr.Zero, x, y, width, height, 0x0014))
            throw new InvalidOperationException("The startup window could not be positioned.");
    }

    public static string ReadFrame(IntPtr window)
    {
        Frame frame;
        if (!GetWindowRect(window, out frame)) throw new InvalidOperationException("The startup window could not be measured.");
        return string.Format("{0},{1},{2},{3}", frame.Left, frame.Top, frame.Right, frame.Bottom);
    }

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

    [DllImport("user32.dll")] private static extern bool EnumChildWindows(IntPtr parent, EnumWindow callback, IntPtr context);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr SendMessageTimeout(IntPtr child, uint message, IntPtr capacity, StringBuilder text, uint flags, uint timeout, out IntPtr result);

    public static string Describe(IntPtr dialog)
    {
        var details = new StringBuilder();
        EnumChildWindows(dialog, delegate(IntPtr child, IntPtr unused) {
            var text = new StringBuilder(2048);
            IntPtr result;
            if (SendMessageTimeout(child, 13, (IntPtr)text.Capacity, text, 2, 500, out result) != IntPtr.Zero)
                details.Append(text).Append(" ");
            return true;
        }, IntPtr.Zero);
        return details.ToString().Trim();
    }

    public static Window[] Current(int pid)
    {
        var windows = new List<Window>();
        EnumWindows(delegate(IntPtr handle, IntPtr unused) {
            int process;
            GetWindowThreadProcessId(handle, out process);
            if (process != pid || !IsWindowVisible(handle)) return true;
            var title = new StringBuilder(240);
            GetWindowText(handle, title, title.Capacity);
            var windowClass = new StringBuilder(80);
            GetClassName(handle, windowClass, windowClass.Capacity);
            if (title.ToString() == "Kulinna Toolkit" && windowClass.ToString() == "#32770")
            {
                windows.Add(new Window {Handle = handle, Title = title.ToString(), AppId = "StartupDialog"});
                return true;
            }
            string appId = ReadAppId(handle);
            if (appId.StartsWith("Kulinna.Toolkit", StringComparison.Ordinal))
                windows.Add(new Window {Handle = handle, Title = title.ToString(), AppId = appId});
            return true;
        }, IntPtr.Zero);
        return windows.ToArray();
    }
}
'@
}

$appRoot = Split-Path -Parent $executable
if ($Desktop10) { $appRoot = Split-Path -Parent $appRoot }
$fixture = Join-Path $appRoot ('kulinna-startup-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture | Out-Null
$oldProfile = $env:WEBVIEW2_USER_DATA_FOLDER
$env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $fixture 'WebView'
$process = $null
$standalone = $null

function Assert-ColdStartup([Diagnostics.Process]$app, [string]$title, [string]$scenario, [string]$writeTitle = '') {
    $first = $null
    $deadline = (Get-Date).AddSeconds(50)
    do {
        if ($app.HasExited) { throw "$scenario exited before showing Documents and the editor." }
        $windows = @([KulinnaStartupProbe]::Current($app.Id))
        if ($windows | Where-Object { $_.AppId -eq 'StartupDialog' }) {
            Start-Sleep -Milliseconds 50
            $popup = $windows | Where-Object { $_.AppId -eq 'StartupDialog' } | Select-Object -First 1
            $details = [KulinnaStartupProbe]::Describe($popup.Handle)
            Write-Host "System dialog appeared during $scenario. $details"
            if (!$details -and $app.WaitForExit(2000)) { throw "$scenario exited with code $($app.ExitCode)." }
            $remaining = @([KulinnaStartupProbe]::Current($app.Id))
            if ($remaining | Where-Object { $_.AppId -eq 'StartupDialog' }) {
                throw "$scenario showed a native Toolkit startup error dialog. $details"
            }
            continue
        }
        if (!$first -and $windows) {
            if ($windows.Count -ne 1 -or $windows[0].AppId -ne 'Kulinna.Toolkit' -or
                $windows[0].Title -notmatch '^(Documents|Toolkit|Kulinna Toolkit)') {
                throw "$scenario did not first show a distinct branded Documents HWND. Found $($windows.Title -join ', ')."
            }
            $first = $windows[0].Handle
        }
        if ($first -and [KulinnaStartupProbe]::TaskbarEligible($first)) {
            throw "$scenario advertised a Toolkit taskbar button while launching an editor."
        }
        if ($windows.Count -gt 1 -and $first -in $windows.Handle) {
            throw "$scenario exposed the launcher and an editor at the same time."
        }
        $documents = $windows | Where-Object { $_.Title -in @('Documents | Kulinna Toolkit','Kulinna Toolkit') -and $_.AppId -eq 'Kulinna.Toolkit' }
        $editor = $windows | Where-Object { $_.Title.StartsWith($title) -and $_.Title.EndsWith('Code | Kulinna Toolkit') -and $_.AppId -eq 'Kulinna.Toolkit.text' }
        if ($windows | Where-Object { !$_.Title -or $_.Title -match '(Unbekanntes Fenster|Unknown Window)' }) {
            throw "$scenario showed a generic window title."
        }
        $writer = if ($writeTitle) {
            $windows | Where-Object { $_.Title.StartsWith($writeTitle) -and $_.Title.EndsWith('Write | Kulinna Toolkit') -and $_.AppId -eq 'Kulinna.Toolkit.writer' }
        }
        if ($editor -and (!$writeTitle -or $writer)) {
            if ($documents -or $first -in $windows.Handle) {
                throw "$scenario left the startup launcher visible beside the editor."
            }
            if (![KulinnaStartupProbe]::TaskbarEligible($editor.Handle) -or
                ($writer -and ![KulinnaStartupProbe]::TaskbarEligible($writer.Handle))) {
                throw "$scenario lost an editor's taskbar button."
            }
            if ($writeTitle) {
                if ($windows.Count -ne 2 -or $writer.Handle -in @($editor.Handle, $first)) {
                    throw "$scenario reused a window for Write or opened extra windows."
                }
                return @($editor.Handle, $first, $writer.Handle)
            }
            if ($windows.Count -ne 1) { throw "$scenario exposed extra taskbar windows." }
            return @($editor.Handle, $first)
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

function Copy-StartupFixture([string]$script) {
    $testApp = Join-Path $fixture 'LifecycleApp'
    $null = New-Item -ItemType Directory -Path $testApp
    Get-ChildItem -LiteralPath $appRoot -Force |
        Where-Object { $_.FullName -ne $fixture } |
        Copy-Item -Destination $testApp -Recurse -Force
    $htmlPath = Join-Path $testApp 'index.html'
    $html = [IO.File]::ReadAllText($htmlPath)
    $injection = [IO.File]::ReadAllText((Join-Path $PSScriptRoot $script))
    if ($script -eq 'session-close.fixture.js') {
        $injection = 'window.toolkitSaveStartupSamples = true;' + $injection
    }
    $bodyEnd = $html.LastIndexOf('</body>', [StringComparison]::Ordinal)
    if ($bodyEnd -lt 0) { throw 'The packaged Toolkit has no document body.' }
    [IO.File]::WriteAllText($htmlPath, $html.Insert($bodyEnd, '<script>' + $injection + '</script>'), [Text.UTF8Encoding]::new($false))
    if ($Desktop10) { return Join-Path $testApp 'Desktop/Kulinna.Toolkit.exe' }
    return Join-Path $testApp (Split-Path -Leaf $executable)
}

function Assert-SuiteClose([Diagnostics.Process]$app, [IntPtr]$owner, [int]$windows) {
    Start-Sleep -Milliseconds 6000
    [void][KulinnaStartupProbe]::PostMessage($owner, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 1500
    if ($app.HasExited -or @([KulinnaStartupProbe]::Current($app.Id)).Count -ne $windows) {
        throw 'Cancelling suite exit changed the open windows or closed the app.'
    }
    [void][KulinnaStartupProbe]::PostMessage($owner, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
    if (!$app.WaitForExit(20000) -or $app.ExitCode -ne 0) { throw 'The confirmed suite exit did not close the app.' }
}

function Get-FixtureStandalone([Diagnostics.Process]$integrated) {
    Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($executable)) -ErrorAction SilentlyContinue |
        Where-Object { $_.Id -ne $integrated.Id -and $_.Path -eq $executable }
}

try {
    $name = 'Kulinna-Cold-Startup.md'
    $file = Join-Path $fixture $name
    [IO.File]::WriteAllText($file, "# Native startup" + [Environment]::NewLine)
    if ($PinnedWorkspace) {
        # The installed integrated pin and the window's relaunch command both use this argument.
        $process = Start-Process -PassThru -FilePath $executable -ArgumentList '--workspace slides'
        $deadline = (Get-Date).AddSeconds(50)
        do {
            if ($process.HasExited) { throw "The Present shortcut exited before opening Toolkit with code $($process.ExitCode)." }
            $current = @([KulinnaStartupProbe]::Current($process.Id))
            $present = $current | Where-Object { $_.AppId -eq 'Kulinna.Toolkit.slides' -and $_.Title -eq 'Present | Kulinna Toolkit' }
            $documents = $current | Where-Object { $_.AppId -eq 'Kulinna.Toolkit' -and $_.Title -in @('Documents | Kulinna Toolkit','Kulinna Toolkit') }
            if ($present -and !$documents) { break }
            Start-Sleep -Milliseconds 100
        } while ((Get-Date) -lt $deadline)
        if (!$present -or $documents -or $current.Count -ne 1) {
            throw "The Present pin did not open exactly one Present window. Found $($current.Title -join ', ')."
        }
        $relaunch = Start-Process -PassThru -FilePath $executable -ArgumentList '--workspace slides'
        if (!$relaunch.WaitForExit(15000) -or $relaunch.ExitCode -ne 0) { throw 'The warm shortcut did not forward to the integrated process.' }
        $current = @([KulinnaStartupProbe]::Current($process.Id))
        if ($current.Count -ne 1 -or $present.Handle -notin $current.Handle) {
            throw 'The warm Present pin duplicated or replaced a Toolkit window.'
        }
        Write-Host 'Present started within the integrated Toolkit with its own shell identity and reused the same workspace on relaunch.'
        return
    }
    if ($SuiteQuit) {
        $suiteExecutable = Copy-StartupFixture 'suite-quit.fixture.js'
        $process = Start-Process -PassThru -FilePath $suiteExecutable -ArgumentList ('--open "' + $file + '"')
        $windows = Assert-ColdStartup $process $name 'Suite-quit fixture startup'

        $isolatedName = 'Kulinna-Standalone-Suite-Quit.md'
        $isolatedFile = Join-Path $fixture $isolatedName
        [IO.File]::WriteAllText($isolatedFile, "# Standalone Code" + [Environment]::NewLine)
        $standalone = Start-Process -PassThru -FilePath $suiteExecutable -ArgumentList ('--isolated text --open "' + $isolatedFile + '"')
        $isolatedHandle = $null

        $sawWriteOverview = $false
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
            if ($current.Count -eq 2 -and ($current | Where-Object { $_.Handle -ne $windows[0] -and $_.Title -eq 'Write | Kulinna Toolkit' -and $_.AppId -eq 'Kulinna.Toolkit.writer' })) {
                $sawWriteOverview = $true
            }
            if (($current | Where-Object { $_.Handle -eq $windows[0] -and $_.Title.StartsWith($name) }) -and
                ($current | Where-Object { $_.Handle -ne $windows[0] -and $_.AppId -eq 'Kulinna.Toolkit.writer' -and $_.Title.EndsWith('Write | Kulinna Toolkit') -and $_.Title -ne 'Write | Kulinna Toolkit' })) {
                $sawWriteWindow = $true
            }
            Start-Sleep -Milliseconds 50
        }
        if (!$sawWriteOverview -or !$sawWriteWindow) {
            throw "Expected a separate Write overview followed by a Write document. Overview=$sawWriteOverview Editor=$sawWriteWindow. Last windows: $($current.Title -join ', ')."
        }
        if (!$isolatedHandle) { throw 'Standalone Code did not show its document while the integrated app was running.' }
        if (!$process.HasExited -or $process.ExitCode -ne 0) { throw 'The integrated process did not close normally after Ctrl+Shift+Q.' }
        $afterQuit = Assert-Standalone $standalone $isolatedName $name 'Standalone after integrated quit'
        if ($afterQuit -ne $isolatedHandle) { throw 'Integrated quit changed the standalone window.' }
        Write-Host 'Code remained open while Write opened its overview and a document in a separate window.'
        Write-Host 'Ctrl+Shift+Q quit the integrated Windows process while standalone Code kept its own document.'
        return
    }
    $executable = Copy-StartupFixture 'session-close.fixture.js'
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
        $elapsed = [Diagnostics.Stopwatch]::StartNew()
        $process = Start-Process -PassThru -FilePath $executable -ArgumentList ('--open "' + $writeFile + '" "' + $file + '"')
        $windows = Assert-ColdStartup $process $name 'Cold Write and Code file launch' $writeTitle
        $elapsed.Stop()
        Write-Host "Cold Write and Code file launch took $($elapsed.ElapsedMilliseconds) ms to all expected window titles."
        Add-Type -AssemblyName System.Windows.Forms
        $screen = @([Windows.Forms.Screen]::AllScreens | Sort-Object Primary)[0]
        $work = $screen.WorkingArea
        [KulinnaStartupProbe]::MoveNormal($windows[2], ($work.Left + 40), ($work.Top + 48), 640, 480)
        Start-Sleep -Milliseconds 500
        $writeFrame = [KulinnaStartupProbe]::ReadFrame($windows[2])
        Assert-SuiteClose $process $windows[1] 2

        $elapsed = [Diagnostics.Stopwatch]::StartNew()
        $process = Start-Process -PassThru -FilePath $executable
        $windows = Assert-ColdStartup $process $name 'Cold Write and Code session restore' $writeTitle
        $elapsed.Stop()
        Write-Host "Cold Write and Code session restore took $($elapsed.ElapsedMilliseconds) ms to all expected window titles."
        # Observe the final shell state too. A late coordinator or duplicate
        # editor can otherwise appear after the first pair of correct titles.
        for ($sample = 0; $sample -lt 12; $sample++) {
            Start-Sleep -Milliseconds 75
            $restored = @([KulinnaStartupProbe]::Current($process.Id))
            if ($restored.Count -ne 2 -or $windows[0] -notin $restored.Handle -or $windows[2] -notin $restored.Handle -or
                [KulinnaStartupProbe]::TaskbarEligible($windows[1]) -or
                ![KulinnaStartupProbe]::TaskbarEligible($windows[0]) -or ![KulinnaStartupProbe]::TaskbarEligible($windows[2])) {
                throw 'Restoring Write and Code changed the two expected taskbar windows after readiness.'
            }
        }
        if (![KulinnaStartupProbe]::IsZoomed($windows[0])) {
            throw 'The previously maximized Code window was not restored maximized.'
        }
        if ([KulinnaStartupProbe]::IsZoomed($windows[2]) -or [KulinnaStartupProbe]::ReadFrame($windows[2]) -ne $writeFrame) {
            throw "Write did not restore its normal-sized frame $writeFrame. Found $([KulinnaStartupProbe]::ReadFrame($windows[2]))."
        }
        [void][KulinnaStartupProbe]::PostMessage($windows[2], 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
        $deadline = (Get-Date).AddSeconds(10)
        do {
            $remaining = @([KulinnaStartupProbe]::Current($process.Id))
            if ($remaining.Count -eq 1 -and $windows[2] -notin $remaining.Handle) { break }
            Start-Sleep -Milliseconds 50
        } while ((Get-Date) -lt $deadline)
        if ($remaining.Count -ne 1 -or $windows[2] -in $remaining.Handle) { throw 'Closing Write did not remove its window.' }
        Assert-SuiteClose $process $windows[1] 1
        $process = Start-Process -PassThru -FilePath $executable
        $null = Assert-ColdStartup $process $name 'Cold session with previously closed Write'
        Start-Sleep -Milliseconds 1000
        if (@([KulinnaStartupProbe]::Current($process.Id)).Count -ne 1) { throw 'An explicitly closed editor window returned at startup.' }
        Write-Host 'The confirmed exit preserved open documents, restored and maximized windows kept their monitor positions, and an explicitly closed editor stayed closed.'
        return
    }
    $process = Start-Process -PassThru -FilePath $executable -ArgumentList ('--open "' + $file + '"')
    $windows = Assert-ColdStartup $process $name 'Cold file launch'
    Assert-SuiteClose $process $windows[1] 1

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
        if ($current.Count -ne 1 -or !($current | Where-Object { $_.Handle -eq $windows[0] -and $_.Title.StartsWith($name) }) -or
            ($current | Where-Object { $_.Title.Contains($aliasName) })) { throw "The hard-link alias produced another editable document or target. Found $($current.Title -join ', ')." }
        Write-Host 'Reopening the hard-link alias restored the exact editor HWND and kept the original document active.'
    }
    if ($Isolation) {
        $isolatedName = 'Kulinna-Standalone-Code.md'
        $isolatedFile = Join-Path $fixture $isolatedName
        [IO.File]::WriteAllText($isolatedFile, "# Standalone Code" + [Environment]::NewLine)
        $standalone = Start-Process -PassThru -FilePath $executable -ArgumentList ('--isolated text --open "' + $isolatedFile + '"')
        $isolatedHandle = Assert-Standalone $standalone $isolatedName $name 'Standalone file launch'
        $integrated = @([KulinnaStartupProbe]::Current($process.Id))
        if ($integrated.Count -ne 1 -or ($integrated | Where-Object { $_.Title.Contains($isolatedName) })) {
            throw 'Isolated launch changed the integrated session.'
        }
        Assert-SuiteClose $process $windows[1] 1
        if ($standalone.HasExited) { throw 'The confirmed suite exit closed the standalone app.' }
        Start-Sleep -Milliseconds 1600
        [void][KulinnaStartupProbe]::PostMessage($isolatedHandle, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
        if (!$standalone.WaitForExit(10000)) { throw 'The clean standalone Code fixture failed to close.' }
        $process = Start-Process -PassThru -FilePath $executable
        $windows = Assert-ColdStartup $process $name 'Integrated launch after explicit standalone close'
        Start-Sleep -Milliseconds 500
        if (Get-FixtureStandalone $process) { throw 'An explicitly closed standalone app reopened with the integrated app.' }
        $standalone = Start-Process -PassThru -FilePath $executable -ArgumentList '--isolated text'
        $null = Assert-Standalone $standalone $isolatedName $name 'Standalone saved-session restore'
        Assert-SuiteClose $process $windows[1] 1
        # Simulate the fixture's remaining Windows process disappearing on shutdown.
        Stop-Process -Id $standalone.Id -Force
        if (!$standalone.WaitForExit(10000)) { throw 'The standalone shutdown fixture did not end.' }
        $process = Start-Process -PassThru -FilePath $executable
        $null = Assert-ColdStartup $process $name 'Integrated launch with a saved standalone app'
        $deadline = (Get-Date).AddSeconds(12)
        do {
            $standalone = Get-FixtureStandalone $process | Select-Object -First 1
            if ($standalone) { break }
            Start-Sleep -Milliseconds 100
        } while ((Get-Date) -lt $deadline)
        if (!$standalone) { throw 'Previously running standalone Code did not reopen automatically.' }
        $null = Assert-Standalone $standalone $isolatedName $name 'Automatically restored standalone Code'
        Write-Host 'Standalone Code remained independent, restored its own session automatically, and stayed closed after an explicit exit.'
    }
} finally {
    if ($standalone -and !$standalone.HasExited) { Stop-Process -Id $standalone.Id }
    if ($process -and !$process.HasExited) { Stop-Process -Id $process.Id }
    $env:WEBVIEW2_USER_DATA_FOLDER = $oldProfile
    Remove-Item -LiteralPath $fixture -Recurse -Force -ErrorAction SilentlyContinue
}
