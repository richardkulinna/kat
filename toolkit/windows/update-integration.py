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
        # Keep release.SetupName versioned for asset lookup. The directory
        # already separates versions of the downloaded Windows installer.
        ("Path.Combine(SetupDirectory(release.Version), release.SetupName)",
         'Path.Combine(SetupDirectory(release.Version), "Kulinna Toolkit Setup.exe")'),
        ("internal sealed class UpdateService", "internal sealed partial class UpdateService"),
        ("CopyLimited(Stream input, Stream output, int limit, CancellationToken token)",
         "CopyLimited(Stream input, Stream output, int limit, CancellationToken token, Action<int>? progress = null)"),
        ("await output.WriteAsync(buffer, 0, num, token);", "await output.WriteAsync(buffer, 0, num, token);\n\t\t\tprogress?.Invoke(total);"),
        ("await CopyLimited(remote, file, size, token);",
         "await CopyLimited(remote, file, size, token, closedUpdateProgress == null ? null : received => ReportDownloadProgress(received, size));"),
        ("if (new FileInfo(archive).Length != size || Sha256(archive) != digest)",
         'closedUpdateProgress?.Report(new ClosedUpdateProgress("Paket wird geprüft …"));\n\t\tif (new FileInfo(archive).Length != size || Sha256(archive) != digest)'),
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

	internal static Task InstallAfterExit(Version target, IProgress<ClosedUpdateProgress> progress) =>
		Task.Run(() => Service.InstallAfterExit(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "index.html"), target, progress));

	internal static Task<string> HandleMessageAsync(string json)"""),
    ])

    edit("SuiteWindow.cs", [
        ('if (text == "kulinna.default-apps")', '''if (text == "kulinna.update" && Field("action") == "install")
			{
				Send(new { type = "kulinna.update", requestId = Field("requestId"), state = "error",
					message = "Starte das Update über Alles speichern und aktualisieren." });
				return;
			}
			if (text == "kulinna.update" && (Field("action") == "activate" || Field("action") == "save-update"))
			{
				string id = Field("requestId");
				if (Guid.TryParse(id, out _)) await ActivateComponentUpdate(id, Field("version"), Field("action") == "activate");
				return;
			}
			if (text == "kulinna.default-apps")'''),
        ("linkedFileRename = true,", """linkedFileRename = true,
							restartForUpdate = true,
							hostVersion = typeof(SuiteWindow).Assembly.GetName().Version!.ToString(3),
							closedUpdate = true,
							updateFailure = Program.UpdateFailure,"""),
        ("&& Windows().Length == 0)\n\t\t\t\tWindowSessionLayout.MarkStandaloneClosed(isolated);",
         "&& !Program.RestartForUpdate && Windows().Length == 0)\n\t\t\t\tWindowSessionLayout.MarkStandaloneClosed(isolated);"),
        ("private static async Task QuitSuite(bool confirm = false)", """private async Task ActivateComponentUpdate(string requestId, string version, bool requiresPrepared)
	{
		void Reply(string state, string message = "") =>
			Send(new { type = "kulinna.update", requestId, version, state, message });

		if (quittingSuite || !ClosedUpdateRunner.TryVersion(version, out _) ||
			(requiresPrepared && !await DesktopUpdates.IsPreparedForRestart(version)))
		{
			Reply("error", "Das Update ist nicht für einen Neustart bereit.");
			return;
		}

		bool committed = false;
		bool Commit()
		{
			if (!ClosedUpdateRunner.TryStart(version, Program.IsolatedArea)) return false;
			Program.RestartForUpdate = true;
			committed = true;
			Reply("activating");
			return true;
		}

		await QuitSuite(prepareRestart: Commit);

		if (!committed) Reply("error", "Das Toolkit bleibt geöffnet. Prüfe offene Dialoge und speichere Änderungen, die noch ausstehen.");
	}

	private static async Task QuitSuite(bool confirm = false, Func<bool>? prepareRestart = null)"""),
        ("if (Program.IsolatedArea != null || quittingSuite || ClosingWorkspaces.Count != 0) return;",
         """string? isolated = Program.IsolatedArea;
		if ((isolated != null && prepareRestart == null) || quittingSuite || ClosingWorkspaces.Count != 0) return;"""),
        ("var anchor = windows.FirstOrDefault(w => w.documentsAnchor);",
         "var anchor = isolated == null ? windows.FirstOrDefault(w => w.documentsAnchor) : windows.FirstOrDefault();"),
        ('window.RequestAppClose(SuiteCloseArea, "save-session")',
         'window.RequestAppClose(isolated ?? SuiteCloseArea, prepareRestart == null ? "save-session" : "save-update-session")'),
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
			if (prepareRestart != null && !prepareRestart()) return;
			foreach (var window in windows.OrderBy(w => w.documentsAnchor)) window.CloseConfirmed();
			if (prepareRestart != null) Application.Current.Shutdown();"""),

    ])

    edit("Program.cs", [
        ('internal static string EntryFile { get; private set; } = "";', '''internal static string EntryFile { get; private set; } = "";
	internal static bool RestartForUpdate { get; set; }
	internal static string? UpdateFailure { get; private set; }'''),
        ('public static void Main(string[] args)\n\t{', '''public static void Main(string[] args)
	{
		if (ClosedUpdateRunner.HandleArguments(args)) return;
		UpdateFailure = ClosedUpdateRunner.TakeFailure();
		if (!ClosedUpdateRunner.WaitForUpdater()) return;'''),
    ])

    integrate116(source)


def integrate116(source: Path):
    host = source / "Kulinna.Toolkit.Host"

    def rewrite(name, changes):
        path = host / name
        content = path.read_text(encoding="utf-8")
        for key, replacement in changes:
            if content.count(key) != 1:
                raise ValueError(f"{name}: 116 expected unique anchor {key[:90]}")
            content = content.replace(key, replacement, 1)
        path.write_text(content, encoding="utf-8", newline="\n")

    # Preserve the pinned host's redirect checks and final whole-package digest.
    service = (host / "UpdateService.cs").read_text(encoding="utf-8")
    a = service.index("using (HttpResponseMessage response = await GetTrusted(url, token))",
                      service.index("private async Task Download(string url, string archive,"))
    b = service.index('closedUpdateProgress?.Report(new ClosedUpdateProgress("Paket wird geprüft', a)
    rewrite("UpdateService.cs", [
        (service[a:b], 'await Receive116(url, archive, size, digest, token);\n\t\t'),
        ('GetTrusted(string url, CancellationToken token)',
         'GetTrusted(string url, CancellationToken token, long offset116 = 0, string? etag116 = null)'),
        ('HttpResponseMessage httpResponseMessage = await Client.GetAsync(next, HttpCompletionOption.ResponseHeadersRead, token);',
         '''using var request116 = new HttpRequestMessage(HttpMethod.Get, next);
            if (offset116 > 0 && etag116 != null)
            {
                request116.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(offset116, null);
                request116.Headers.IfRange = new System.Net.Http.Headers.RangeConditionHeaderValue(
                    new System.Net.Http.Headers.EntityTagHeaderValue(etag116));
            }
            HttpResponseMessage httpResponseMessage = await Client.SendAsync(request116, HttpCompletionOption.ResponseHeadersRead, token);'''),
        ('public string? message;', '''public string? message;
        [DataMember(EmitDefaultValue = false)] public string? updateRoute;
        [DataMember(EmitDefaultValue = false)] public bool nativePlanned;'''),
        ('string state = "error";', 'string? route116 = null;\n        string state = "error";'),
        ('if (newer && await FindComponents(manualVersion, timeout.Token) is { } component)\n\t\t\t\t{',
         '''if (newer && await FindComponents(manualVersion, timeout.Token) is { } component)
                {
                    route116 = PreferredRoute116(component);'''),
        ('current = running.ToString(),', '''current = running.ToString(),
            updateRoute = state == "available" ? route116 : null,
            nativePlanned = state == "available" && route116 == "native",'''),
    ])
    rewrite("DesktopUpdates.cs", [
        ('internal static Task<bool> IsPreparedForRestart(string requested)', '''internal static string[] Applied116 => Service.Applied116;
    internal static Task<bool> IsPreparedForRestart(string requested)'''),
    ])
    rewrite("SuiteWindow.cs", [
        ('closedUpdate = true,', '''closedUpdate = true,
                            updateResume = true,
                            componentBridge = UpdateService.Bridge116,
                            nativeAutoUpdate = UpdateService.CanStage116,
                            appliedUpdateRoute = DesktopUpdates.Applied116[0],
                            appliedUpdateFrom = DesktopUpdates.Applied116[1],
                            appliedUpdateVersion = DesktopUpdates.Applied116[2],'''),
    ])
