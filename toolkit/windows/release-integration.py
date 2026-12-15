"""Install source-level hooks into the pinned Setup and Windows host before compilation."""


from pathlib import Path
import shutil


def apply(host_source, setup_source):
    def edit(path, replacements):
        code = path.read_text(encoding="utf-8")
        for before, after in replacements:
            if code.count(before) != 1:
                raise ValueError(f"{path.name}: expected one integration point for {before[:80]}")
            code = code.replace(before, after)
        path.write_text(code, encoding="utf-8", newline="\n")

    host = host_source / "Kulinna.Toolkit.Host"
    setup = setup_source / "Kulinna.Toolkit.Setup"
    for folder in (host_source, setup_source):
        shutil.copyfile(Path(__file__).with_name("AdaptiveShortcut.cs"), folder / "AdaptiveShortcut.cs")
        shutil.copyfile(Path(__file__).with_name("NativeTrust.cs"), folder / "NativeTrust.cs")
    for filename in ("NativeStage.cs", "NativeActivation.cs"):
        shutil.copyfile(Path(__file__).with_name(filename), setup_source / filename)
    edit(setup / "Program.cs", [
        ('if ((args.Length == 1 && args[0] == "--uninstall")',
         """if (args.Length != 0 && args[0] == "--native-stage")
        {
            Environment.ExitCode = NativeStage.Run(args);
            return;
        }
        if ((args.Length == 1 && args[0] == "--uninstall")"""),
    ])
    edit(setup / "StartMenu.cs", [
        ('shellLinkW.SetIconLocation(Path.Combine(application, "Icons", icon + ".ico"), 0);',
         r'''string stem = icon == "invoice" ? "rechnungen" : icon;
            // Do not reset installed app shortcuts to 3D when updating a 2D installation.
            string variant = "glass";
            try
            {
                using var settings = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Kulinna\Toolkit");
                if (settings?.GetValue("AppIconStyle") is string saved && (saved == "original" || saved == "symbols"))
                {
                    variant = saved;
                    if (saved == "symbols")
                    {
                        using var theme = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize");
                        if (!(theme?.GetValue("SystemUsesLightTheme") is int light && light != 0)) variant = "symbols-dark";
                    }
                }
            }
            catch (Exception error) when (error is IOException || error is UnauthorizedAccessException || error is System.Security.SecurityException) { }
            shellLinkW.SetIconLocation(AdaptiveShortcut.Update(Path.Combine(application, "Icons"), variant, stem), 0);'''),
    ])
    edit(setup / "InstallWindow.cs", [
        ('busy = true;', r'''Version requested = new Version(Release.ToString(3));
        Version previous;
        try { previous = VersionGuard.Highest(); }
        catch (Exception error)
        {
            feedback.Text = "Die installierte Version konnte nicht geprüft werden. " + error.Message;
            return;
        }
        bool downgrade = requested < previous;
        if (downgrade)
        {
            if (ToolkitIsRunning())
            {
                feedback.Text = "Sichere deine Dateien und schließe vor dem Versionswechsel alle Toolkit-Fenster.";
                return;
            }
            if (MessageBox.Show(this,
                $"Von {previous} zu {requested} wechseln?\n\n" +
                "Die ältere Version kennt möglicherweise neue Funktionen und Datenformate nicht. " +
                "Beim Bearbeiten oder Speichern können dadurch Informationen verloren gehen. " +
                "Erstelle vorher eine Sicherungskopie deiner Dateien.\n\nÄltere Version trotzdem installieren?",
                "Ältere Toolkit-Version installieren", MessageBoxButton.YesNo, MessageBoxImage.Warning,
                MessageBoxResult.No) != MessageBoxResult.Yes) return;
        }
        busy = true;'''),
        ('StartMenu.Install(text);', '''if (downgrade)
            {
                if (ToolkitIsRunning()) throw new IOException("Schließe alle Toolkit-Fenster und starte das Setup erneut.");
                VersionGuard.ConfirmedDowngrade(requested, previous);
            }
            StartMenu.Install(text);'''),
    ])
    edit(host / "UpdateService.cs", [
        ('string temp = Path.Combine(Root, Guid.NewGuid().ToString("N"));',
         '''if (target <= running) throw new InvalidDataException("Updates müssen neuer als die laufende Version sein.");
        string temp = Path.Combine(Root, Guid.NewGuid().ToString("N"));'''),
    ])
    edit(host / "DesktopUpdates.cs", [
        ('internal static string GetEntryFile(string bundledHtml)',
         'internal static Version Running => Service.Running;\n\n\tinternal static string GetEntryFile(string bundledHtml)'),
    ])
    edit(host / "Program.cs", [
        ('string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),',
         '''VersionGuard.Opening(DesktopUpdates.Running);
                string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),'''),
    ])
    edit(host / "SuiteWindow.cs", [
        ('if (quittingSuite || !ClosedUpdateRunner.TryVersion(version, out _) ||',
         '''if (quittingSuite || !ClosedUpdateRunner.TryVersion(version, out var requested) ||
            requested! <= DesktopUpdates.Running ||'''),
        ('WindowSessionLayout.Track(child, child.ownerId, () => child.fullscreen ? child.previousState : child.visibleState);',
         '''WindowSessionLayout.Track(child, child.ownerId, () => child.fullscreen ? child.previousState : child.visibleState,
                child.view, savedPlacement?.zoom ?? 1.0);'''),
    ])
