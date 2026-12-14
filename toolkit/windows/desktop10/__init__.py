"""Publish the self-contained WPF host alongside the Framework COM provider."""
from pathlib import Path
import shutil
import subprocess

HERE = Path(__file__).parent


def replace(path, before, after):
    source = path.read_text(encoding="utf-8")
    if source.count(before) != 1:
        raise ValueError(f"{path.name}: expected a single occurrence of {before!r}")
    path.write_text(source.replace(before, after), encoding="utf-8", newline="\n")


def prepare(source, project):
    shutil.copytree(source, project)
    for name in ("BridgeJson.cs", "LayoutWriter.cs", "DocumentIndex.cs", "Desktop.csproj", "packages.lock.json"):
        shutil.copyfile(HERE / name, project / name)
    core = project / "Kulinna.Toolkit.Host"
    replace(core / "SuiteWindow.cs", "core.Settings.IsWebMessageEnabled = !audience;",
            """core.Settings.IsWebMessageEnabled = !audience;
        if (!audience) await core.AddScriptToExecuteOnDocumentCreatedAsync(
            "if(self===top)window.toolkitNativeIndex85=true;");""")
    replace(core / "SuiteWindow.cs", 'if (text == "kulinna.startup-preference")',
            """if (text == "kulinna.index85")
            {
                string ticket85 = Field("requestId");
                if (!Guid.TryParse(ticket85, out _)) return;
                string scope85 = Field("scope"), payload85 = Field("payload");
                var order85 = await Task.Run(() => DocumentIndex.Read(scope85, payload85));
                Send(new { type = text, requestId = ticket85, order = order85 });
                return;
            }
            if (text == "kulinna.startup-preference")""")
    # Keep both hosts on the same data layout. Launcher paths stay relative
    # to the running host so taskbar relaunch and isolated apps use .NET 10.
    replace(core / "Program.cs", "string root = AppDomain.CurrentDomain.BaseDirectory;",
            'string root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, ".."));')
    replace(core / "DesktopUpdates.cs", 'Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "index.html")',
            'Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "index.html"))')
    replace(project / "AppIconPreference.cs",
            'Path.GetDirectoryName(typeof(AppIconPreference).Assembly.Location) ?? AppDomain.CurrentDomain.BaseDirectory',
            'Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, ".."))')
    replace(project / "StartupPreference.cs", 'Assembly.GetExecutingAssembly().Location', 'Environment.ProcessPath!')
    replace(core / "DocumentFiles.cs", "[ScriptIgnore]", "[System.Text.Json.Serialization.JsonIgnore]")
    replace(core / "DocumentFiles.cs", "Directory.CreateDirectory(folder, security);",
            "new DirectoryInfo(folder).Create(security);")
    replace(core / "ExplorerLaunch.cs", "new NamedPipeServerStream(Pipe,", "NamedPipeServerStreamAcl.Create(Pipe,")
    replace(project / "WindowSessionLayout.cs", "Write(LayoutPath, Layout);",
            """var snapshot = new Dictionary<string, Placement>(Layout);
        LayoutWriter.Schedule(() => Write(LayoutPath, snapshot));""")
    replace(core / "Program.cs", "registeredWaitHandle.Unregister(null);",
            "registeredWaitHandle.Unregister(null);\n                    LayoutWriter.Flush();")


def select_desktop(setup):
    base = setup / "Kulinna.Toolkit.Setup"
    for filename, lhs in (("InstallWindow.cs", "text"), ("StartMenu.cs", "application")):
        replace(base / filename, f'Path.Combine({lhs}, "Kulinna.Toolkit.exe")',
                f'Path.Combine({lhs}, "Desktop", "Kulinna.Toolkit.exe")')
    # COM thumbnail activation must use the Framework assembly, whereas
    # opening a document goes to the self-contained Desktop apphost.
    replace(base / "ExplorerRegistration.cs", 'string text = Path.Combine(directory, "Kulinna.Toolkit.exe");',
            'string text = Path.Combine(directory, "Desktop", "Kulinna.Toolkit.exe");')
    path = base / "ExplorerRegistration.cs"
    for cls in ("ClassId", "TextThumbnailClassId"):
        replace(path, f"RegisterThumbnailProvider(text, {cls},",
                f'RegisterThumbnailProvider(Path.Combine(directory, "Kulinna.Toolkit.exe"), {cls},')


def publish(dotnet, source, setup, working, signer):
    project = working / "desktop10"
    prepare(source, project)
    (project / "global.json").write_text('{"sdk":{"version":"10.0.405","rollForward":"disable"}}', encoding="utf-8")
    target = working / "desktop-publish"
    sdk = subprocess.check_output([dotnet, "--version"], text=True, cwd=project).strip()
    if sdk != "10.0.405":
        raise RuntimeError(f".NET SDK 10.0.405 required, found {sdk}")
    subprocess.run([dotnet, "restore", "Desktop.csproj", "--locked-mode"], cwd=project, check=True)
    subprocess.run([dotnet, "publish", "Desktop.csproj", "-c", "Release", "--no-restore",
                    "-o", str(target), "-p:ContinuousIntegrationBuild=true"], cwd=project, check=True)
    if signer:
        signer.sign(target / "Kulinna.Toolkit.exe", target / "Kulinna.Toolkit.dll")
    assets = {"Desktop/" + p.relative_to(target).as_posix(): p.read_bytes()
              for p in sorted(target.rglob("*")) if p.is_file()}
    for required in ("Kulinna.Toolkit.exe", "Kulinna.Toolkit.dll", "coreclr.dll", "PresentationFramework.dll",
                     "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.Wpf.dll"):
        if not assets.get("Desktop/" + required):
            raise ValueError("Missing .NET 10 payload " + required)
    select_desktop(setup)
    return assets
