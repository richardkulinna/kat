"""Connect component updates and the consent-based startup preference to the pinned Windows host."""

from pathlib import Path


def apply(source: Path):
    def edit(file, changes):
        path = source / "Kulinna.Toolkit.Host" / file
        content = path.read_text(encoding="utf-8")
        for old, new in changes:
            if content.count(old) != 1:
                raise ValueError(f"{file}: expected one integration point for {old[:110]}")
            content = content.replace(old, new)
        path.write_text(content, encoding="utf-8", newline="\n")

    edit("UpdateService.cs", [
        ("internal sealed class UpdateService", "internal sealed partial class UpdateService"),
        ("running = ContentVersion(bundledHtml);", "runningHtml = bundledHtml;\n\t\trunning = ContentVersion(bundledHtml);"),
        ("running = version;\n\t\t\t\treturn text;", "running = version;\n\t\t\t\trunningHtml = text;\n\t\t\t\treturn text;"),
        ("""\tprivate async Task Install(Release release, CancellationToken token)
\t{
\t\tDirectory.CreateDirectory(Root);""", """\tprivate Task Install(Release release, CancellationToken token) =>
\t\tInstallInterface(release.Version, async (temp, html) =>
\t\t{
\t\t\tstring archive = Path.Combine(temp, "download.gz");
\t\t\tawait DownloadAsset(release.GithubUrl, release.RawGithubUrl, release.MirrorUrl, archive,
\t\t\t\trelease.Size, release.Digest, token);
\t\t\tusing (FileStream compressed = File.OpenRead(archive))
\t\t\tusing (GZipStream input = new GZipStream(compressed, CompressionMode.Decompress))
\t\t\tusing (FileStream output = File.Create(html))
\t\t\t\tawait CopyLimited(input, output, MaxHtml, token);
\t\t\tFile.Delete(archive);
\t\t});

\tprivate async Task InstallInterface(Version target, Func<string, string, Task> download)
\t{
\t\tDirectory.CreateDirectory(Root);"""),
        ("""\t\t\tstring archive = Path.Combine(temp, "download.gz");
\t\t\tawait DownloadAsset(release.GithubUrl, release.RawGithubUrl, release.MirrorUrl, archive,
\t\t\t\trelease.Size, release.Digest, token);
\t\t\tstring html = Path.Combine(temp, "index.html");
\t\t\tusing (FileStream compressed = File.OpenRead(archive))
\t\t\t{
\t\t\t\tusing GZipStream input = new GZipStream(compressed, CompressionMode.Decompress);
\t\t\t\tusing FileStream output = File.Create(html);
\t\t\t\tawait CopyLimited(input, output, 83886080, token);
\t\t\t}
\t\t\tif (ContentVersion(html) != release.Version)""", """\t\t\tstring html = Path.Combine(temp, "index.html");
\t\t\tawait download(temp, html);
\t\t\tif (ContentVersion(html) != target)"""),
        ('\t\t\tFile.Delete(archive);\n\t\t\tstring text = Sha256(html);', '\t\t\tstring text = Sha256(html);'),
        ('version > release.Version && ValidCache(version)', 'version > target && ValidCache(version)'),
        ('string text2 = Path.Combine(Root, release.Version.ToString());', 'string text2 = Path.Combine(Root, target.ToString());'),
        ('if (ValidCache(release.Version))', 'if (ValidCache(target))'),
        ('File.WriteAllText(pointer, release.Version.ToString());', 'File.WriteAllText(pointer, target.ToString());'),
        ('''Version? manualVersion = action == "check" ? await FetchManualVersion(timeout.Token) : null;''',
         '''Version? manualVersion = action == "check" || action == "install" ? await FetchManualVersion(timeout.Token) : null;'''),
        ('''state = newer ? "manual-available" : prepared ? "staged" : "current";''', '''state = newer ? "manual-available" : prepared ? "staged" : "current";
\t\t\t\tif (newer && await FindComponents(manualVersion, timeout.Token) is { } component)
\t\t\t\t{
\t\t\t\t\tstate = "available";
\t\t\t\t\tif (action == "install" && request.version == version)
\t\t\t\t\t{
\t\t\t\t\t\tawait InstallInterface(manualVersion, (directory, html) =>
\t\t\t\t\t\t\tFetchComponent(component, manualVersion, directory, html, timeout.Token));
\t\t\t\t\t\tstate = "staged";
\t\t\t\t\t}
\t\t\t\t}'''),
    ])

    edit("SuiteWindow.cs", [
        ('if (text == "kulinna.default-apps")', '''if (text == "kulinna.startup-preference")
\t\t\t{
\t\t\t\tstring id = Field("requestId");
\t\t\t\tif (Program.IsolatedArea == null && Guid.TryParse(id, out _))
\t\t\t\t\tview.CoreWebView2.PostWebMessageAsJson(StartupPreference.Reply(id, Field("action")));
\t\t\t\treturn;
\t\t\t}
\t\t\tif (text == "kulinna.default-apps")'''),
    ])

    edit("Program.cs", [
        ("await SuiteWindow.StartDocuments(activateRestored: area == null && files.Length == 0);",
         "await SuiteWindow.StartDocuments();"),
    ])

    edit("DesktopUpdates.cs", [
        ("internal static Task<string> HandleMessageAsync(string json)", """internal static Task<bool> IsPreparedForRestart(string requested) =>
		Task.Run(() => Service.IsPreparedForRestart(requested));

	internal static Task<string> HandleMessageAsync(string json)"""),
    ])

    edit("SuiteWindow.cs", [
        ('if (text == "kulinna.default-apps")', '''if (text == "kulinna.update" && Field("action") == "activate")
			{
				string id = Field("requestId");
				if (Guid.TryParse(id, out _)) await ActivateComponentUpdate(id, Field("version"));
				return;
			}
			if (text == "kulinna.default-apps")'''),
        ("linkedFileRename = true,", "linkedFileRename = true,\n\t\t\t\t\t\t\trestartForUpdate = true,"),
        ("&& Windows().Length == 0)\n\t\t\t\tWindowSessionLayout.MarkStandaloneClosed(isolated);",
         "&& !Program.RestartForUpdate && Windows().Length == 0)\n\t\t\t\tWindowSessionLayout.MarkStandaloneClosed(isolated);"),
        ("private static async Task QuitSuite(bool confirm = false)", """private async Task ActivateComponentUpdate(string requestId, string version)
	{
		void Reply(string state, string message = "") =>
			Send(new { type = "kulinna.update", requestId, version, state, message });

		if (quittingSuite || !await DesktopUpdates.IsPreparedForRestart(version))
		{
			Reply("error", "Das Update ist nicht für einen Neustart bereit.");
			return;
		}

		bool committed = false;
		void Commit()
		{
			Reply("activating");
			Program.RestartForUpdate = true;
			committed = true;
		}

		await QuitSuite(prepareRestart: Commit);

		if (!committed) Reply("error", "Das Toolkit bleibt geöffnet. Prüfe offene Dialoge und speichere Änderungen, die noch ausstehen.");
	}

	private static async Task QuitSuite(bool confirm = false, Action? prepareRestart = null)"""),
        ("if (Program.IsolatedArea != null || quittingSuite || ClosingWorkspaces.Count != 0) return;",
         """string? isolated = Program.IsolatedArea;
		if ((isolated != null && prepareRestart == null) || quittingSuite || ClosingWorkspaces.Count != 0) return;"""),
        ("var anchor = windows.FirstOrDefault(w => w.documentsAnchor);",
         "var anchor = isolated == null ? windows.FirstOrDefault(w => w.documentsAnchor) : windows.FirstOrDefault();"),
        ('window.RequestAppClose(SuiteCloseArea, "save-session")',
         'window.RequestAppClose(isolated ?? SuiteCloseArea, "save-session")'),
        ("""			var slots = windows.Select(w => w.documentsAnchor ? "main" : w.ownerId).ToArray();
			if (!(await anchor.RequestAppClose(SuiteCloseArea, "record-session", slots)).Closed) return;
			WindowSessionLayout.RememberStandaloneApps();
			foreach (var window in windows.OrderBy(w => w.documentsAnchor)) window.CloseConfirmed();""",
         """			if (isolated == null)
			{
				var slots = windows.Select(w => w.documentsAnchor ? "main" : w.ownerId).ToArray();
				if (!(await anchor.RequestAppClose(SuiteCloseArea, "record-session", slots)).Closed) return;
				WindowSessionLayout.RememberStandaloneApps();
			}
			prepareRestart?.Invoke();
			foreach (var window in windows.OrderBy(w => w.documentsAnchor)) window.CloseConfirmed();
			if (prepareRestart != null) Application.Current.Shutdown();"""),

    ])

    edit("Program.cs", [
        ('internal static string EntryFile { get; private set; } = "";',
         'internal static string EntryFile { get; private set; } = "";\n\tinternal static bool RestartForUpdate { get; set; }'),
        ("\n\t}\n\n\tinternal static void StartupError(Exception error)", r'''
		// Relaunch after disposing the single-instance mutex, so the new process starts normally.
		if (RestartForUpdate)
		{
			string executable = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Kulinna.Toolkit.exe");
			try
			{
				using var process = System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(
					executable, IsolatedArea is string isolated ? "--isolated " + isolated : "") { UseShellExecute = false });
			}
			catch (System.ComponentModel.Win32Exception error)
			{
				MessageBox.Show("Das Update ist bereit. Öffne das Toolkit erneut.\n\n" + error.Message,
					"Kulinna Toolkit", MessageBoxButton.OK, MessageBoxImage.Warning);
			}
		}
	}

	internal static void StartupError(Exception error)'''),
    ])
