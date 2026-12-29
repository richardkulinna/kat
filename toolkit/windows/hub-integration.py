"""Optional disk mirror and separate shell identities on the existing v4 interface."""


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
    edit(host / "DocumentFiles.cs", [
        ('public bool recycled { get; set; }', 'public bool recycled { get; set; }\n        internal bool deleted109 { get; set; }'),
        ('found = advanced ? LinkedFileMoves.FindOnVolume(identity, entry.path) : null;',
         'found = advanced ? LinkedFileMoves.FindOnVolume(identity, entry.path) : LinkedFileMoves.FindRecycled(identity, entry.path);'),
        ('found ??= LinkedFileMoves.Find(identity, entry.origin, AllowedTrackingFolders(entry));',
         '''found ??= LinkedFileMoves.Find(identity, entry.origin, AllowedTrackingFolders(entry));
            if (found == null && !entry.inferredIdentity && string.IsNullOrEmpty(entry.pendingPath) && string.IsNullOrEmpty(entry.trash))
                entry.deleted109 = LinkedFileMoves.DeletedById(identity, entry.path);'''),
        ('available ? "available" : "missing",',
         '''available ? "available" : LinkedFileMoves.VolumeUnavailable120(item.identity, item.path) ?
                    "offline" : item.deleted109 ? "deleted" : "missing",'''),
        ('Reply(requestId, "moved", "", new[] { Describe(MoveNative(entry, Path.Combine(folder, Path.GetFileName(entry.path)))) });',
         'MoveToSelectedFolder(requestId, entry, folder);'),
        ('private static Entry MoveNative(Entry entry, string target)', '''private static Entry MoveNative(Entry entry, string target) =>
        MoveConfirmedNative(entry, target, "");

    private static Entry MoveConfirmedNative(Entry entry, string target, string replaceIdentity)'''),
        ('&& File.Exists(target)) || Directory.Exists(target))',
         '&& File.Exists(target) && replaceIdentity.Length == 0) || Directory.Exists(target))'),
        ('try { LinkedFileMoves.MoveByIdentity(source, target, current.identity); }',
         'try { LinkedFileMoves.MoveConfirmed(source, target, current.identity, replaceIdentity); }'),
        ('current.path = target;', '''if (replaceIdentity.Length > 0)
                foreach (var old in records)
                    if (old.identity == replaceIdentity && old.path.Equals(target, StringComparison.OrdinalIgnoreCase) && string.IsNullOrEmpty(old.trash))
                        old.removed = true;
            current.path = target;'''),
        ('''if (replace) File.Replace(staging, path, null);
			else File.Move(staging, path);
			wrote();
			return Track(path, File.GetLastWriteTimeUtc(path), binding);''',
         '''Entry? committed106 = null;
            PublishFile106(staging, path, replace, () =>
            {
                wrote();
                committed106 = Track(path, File.GetLastWriteTimeUtc(path), binding);
            });
            return committed106!;'''),
        ('Entry item = CommitSavedFile(staging, path,', '''CheckLength106(staging, download.BytesReceived);
                        Entry item = CommitSavedFile(staging, path,'''),
        ('Reply(id, "error", "Die Datei konnte nicht gespeichert werden (" + download.InterruptReason.ToString() + ").");',
         '''Reply(id, "error", download.InterruptReason.ToString() == "FileNoSpace"
                    ? "Nicht genug Speicherplatz. Das Original bleibt erhalten. Wähle einen anderen Ordner."
                    : "Die Datei konnte nicht gespeichert werden (" + download.InterruptReason.ToString() + ").");'''),
        ('''File.WriteAllText(temporary, Json.Serialize(records));
		if (File.Exists(file)) File.Replace(temporary, file, null);
		else File.Move(temporary, file);''',
         '''try
        {
            File.WriteAllText(temporary, Json.Serialize(records));
            if (File.Exists(file)) File.Replace(temporary, file, null);
            else File.Move(temporary, file);
        }
        finally { RemovePart(temporary); }'''),
        ("internal sealed class DocumentFiles", "internal sealed partial class DocumentFiles"),
        ('if (action is "project-pick"', '''if (action is "autosave-create" or "autosave-folder" or "autosave-choose" or "autosave-reset" or "open-documents-folder")
            {
                DiskAutosave(requestId, action, filename);
                return;
            }
            if (action is "project-pick"'''),
    ])
    edit(host / "TaskbarIdentity.cs", [
        ('"home" => "kulinna-toolkit",', '"home" => "kulinna-toolkit", "documents" => "dokumente",'),
    ])
    edit(setup / "StartMenu.cs", [
        ('string group = Path.Combine(programs, "Kulinna Toolkit");',
         '''string group = Path.Combine(programs, "Kulinna Toolkit");
        RemoveShortcut(Path.Combine(group, "Kulinna Documents.lnk"), root);'''),
        ('string group = Path.Combine(folderPath, "Kulinna Toolkit");', '''string group = Path.Combine(folderPath, "Kulinna Toolkit");
        InstallShortcut(application, group, "Kulinna Documents", "documents", "Kulinna.Toolkit.documents",
            "Dateien und Projekte im Explorer öffnen", "--workspace documents");'''),
    ])
    edit(host / "Program.cs", [
        ('SuiteWindow.IsWorkspace(args[1])', '(args[1] == "documents" || SuiteWindow.IsWorkspace(args[1]))'),
        ('if (SuiteWindow.IsWorkspace(workspace))', 'if (workspace == "documents" || SuiteWindow.IsWorkspace(workspace))'),
        ('await SuiteWindow.StartDocuments();', 'await SuiteWindow.StartDocuments(area == "documents");'),
        ('if (area != null && area != "home")', 'if (area != null && area != "home" && area != "documents")'),
    ])
    edit(host / "WindowFrame.cs", [
        ('internal static void Flash(Window window, int rgb)', r'''
    [DllImport("user32.dll", EntryPoint = "GetWindow")]
    private static extern IntPtr Above90(IntPtr handle, uint command);
    [DllImport("user32.dll", EntryPoint = "IsWindowVisible")]
    private static extern bool Visible90(IntPtr handle);
    [DllImport("user32.dll", EntryPoint = "IsIconic")]
    private static extern bool Minimized90(IntPtr handle);
    [DllImport("dwmapi.dll", EntryPoint = "DwmGetWindowAttribute")]
    private static extern int Cloaked90(IntPtr handle, int attribute, out int value, int size);

    // Check native z-order before Activate changes it. DWM bounds exclude invisible resize borders.
    internal static bool Unobscured(Window window)
    {
        if (!window.IsVisible || window.WindowState == WindowState.Minimized) return false;
        IntPtr handle = new WindowInteropHelper(window).Handle;
        if (handle == IntPtr.Zero || DwmGetWindowAttribute(handle, 9, out var bounds, Marshal.SizeOf<NativeRect>()) < 0 ||
            Cloaked90(handle, 14, out int hidden, sizeof(int)) < 0 || hidden != 0) return false;
        // Bound traversal in case windows move or disappear while querying the shell.
        for (int i = 0; i < 512; i++)
        {
            handle = Above90(handle, 3); // GW_HWNDPREV
            if (handle == IntPtr.Zero) return true;
            if (!Visible90(handle) || Minimized90(handle) ||
                (Cloaked90(handle, 14, out int cloaked, sizeof(int)) >= 0 && cloaked != 0)) continue;
            if (DwmGetWindowAttribute(handle, 9, out var other, Marshal.SizeOf<NativeRect>()) < 0 &&
                !GetWindowRect(handle, out other)) continue;
            if (other.Right > bounds.Left && other.Left < bounds.Right &&
                other.Bottom > bounds.Top && other.Top < bounds.Bottom) return false;
        }
        return false;
    }

    internal static void Flash(Window window, int rgb)'''),
    ])
    edit(host / "SuiteWindow.cs", [
        ('"invoice" => "Rechnungen", _ => "Documents"', '"invoice" => "Rechnungen", "home" => "Toolkit", _ => "Documents"'),
        ('linkedFileRename = true,', 'linkedFileRename = true, diskAutosave = true, openDocumentsFolder = true, separateHubs = true,'),
        ('if (text == "kulinna.close-empty")', '''if (text == "kulinna.hub")
            {
                string requestedArea = Field("area");
                if (Program.IsolatedArea == null && !quittingSuite)
                {
                    if (requestedArea == "documents" || requestedArea == "toolkit")
                        await ShowHub(requestedArea == "documents", this);
                    else if (IsEditor(requestedArea))
                    {
                        bool launcher = taskbarWorkspace == "home" && documents.Count == 0 && !dirty;
                        await ShowRecentDocument(requestedArea);
                        if (launcher && taskbarWorkspace == "home" && documents.Count == 0 && !dirty &&
                            Windows().Any(w => w != this && w.taskbarWorkspace == requestedArea && w.IsVisible))
                        {
                            if (documentsAnchor) { ParkTaskbar102(); PublishWindows(); }
                            else CloseConfirmed();
                        }
                    }
                }
                return;
            }
            if (text == "kulinna.close-empty")'''),
        ('suiteWindow.view.Dispose();', '''suiteWindow.view.Dispose();
            if (!audience && !quittingSuite && !Program.RestartForUpdate &&
                Windows() is var remainingHubWindows && remainingHubWindows.Length == 1 && remainingHubWindows[0].documentsAnchor && !remainingHubWindows[0].IsVisible)
                {
                var hub91 = remainingHubWindows[0];
                if (!hub91.dirty && hub91.documents.Count == 0 && hub91.openingFiles.Count == 0 && !hub91.editorClosePending)
                    hub91.Dispatcher.BeginInvoke((Action)(() => {
                        if (!hub91.closing && !quittingSuite && !hub91.IsVisible && Windows().Length == 1 &&
                            !hub91.dirty && hub91.documents.Count == 0 && hub91.openingFiles.Count == 0)
                            hub91.CloseConfirmed();
                    }));
                else hub91.RevealTaskbar102();
            }'''),
        ('if (documentsAnchor) windowWorkspace = "home";',
         '''if (windowWorkspace == "home" && message.TryGetValue("documentsHub", out var isHub) && isHub is true)
                        windowWorkspace = "documents";
                    else if (windowWorkspace == "home" && taskbarWorkspace != "home" && !documentsAnchor)
                        windowWorkspace = taskbarWorkspace;'''),
        ('''if (documentsAnchor)
					{
						text3 = WorkspaceTitle("home");''',
         '''if (windowWorkspace is "home" or "documents" || (currentWorkspace == "home" && documents.Count == 0))
                    {
                        text3 = WorkspaceTitle(windowWorkspace);'''),
        ('string module = WorkspaceTitle(taskbarWorkspace);', '''if (taskbarWorkspace == "home" && documentTitle.Length == 0) base.Title = "Kulinna Toolkit";
                    string module = WorkspaceTitle(taskbarWorkspace);'''),
        ('internal static Task StartDocuments() => OpenModule("home", startup: true);',
         'internal static Task StartDocuments(bool documents = false) => OpenModule("home", startup: true, documentsHub: documents);'),
        ('bool startup = false, bool restoring = false)', 'bool startup = false, bool restoring = false, bool documentsHub = false)'),
        ('child.Show();\n\t\t\tif (savedPlacement != null)', '''if (documentsHub) child.taskbarWorkspace = "documents";
            // The branded startup view may paint while IndexedDB supplies the
            // restore plan. Don't create a Toolkit button for this temporary view.
            if (startup && !documentsHub) child.ShowInTaskbar = false;
            if (child.taskbarWorkspace != "home") ParkLauncher91();
            child.Show();
            if (savedPlacement != null)'''),
        ('child.view.CoreWebView2.Navigate(entry);',
         '''if (documentsHub) entry += entry.Contains("#") ? "&app=documents" : "#app=documents";
            child.view.CoreWebView2.Navigate(entry);'''),
        ('var initialization = Task.WhenAll(Windows().Select(window => window.fileBindingsReady.Task));\n\t\t\tawait Task.WhenAny(initialization, Task.Delay(8000));',
         '''var initialization = Task.WhenAll(Windows().Where(window => !window.ready || window.documents.Count > 0)
                .Select(window => window.fileBindingsReady.Task));
            if (!initialization.IsCompleted) await Task.WhenAny(initialization, Task.Delay(8000));'''),
        ('''internal static async Task ShowDocuments()
	{
		if (Program.IsolatedArea != null) return;
		SuiteWindow? target = WindowForWorkspace("home");
		if (target != null) target.BringForward(flash: true);
		else await OpenModule("home", instanceId: Windows().Any(w => w.ownerId == "home") ? Guid.NewGuid().ToString("D") : null);
	}''',
         '''internal static Task ShowDocuments() => ShowHub(false);

    private static async Task ShowHub(bool documents, SuiteWindow? caller = null)
    {
        if (Program.IsolatedArea != null) return;
        if (!documents)
        {
            var owner = caller is { IsVisible: true } && caller.taskbarWorkspace != "home" ? caller :
                Windows().Where(w => w.IsVisible && w.taskbarWorkspace != "home")
                    .OrderByDescending(w => w.IsActive).ThenByDescending(w => w.taskbarActivity).FirstOrDefault();
            if (owner != null)
            {
                owner.BringForward();
                if (owner.ready && owner.view.CoreWebView2 is { } web && Program.IsEntry(web.Source))
                    await web.ExecuteScriptAsync("window.dispatchEvent(new Event('toolkit:open91'))");
                return;
            }
        }
        string area = documents ? "documents" : "home";
        var target = Windows().FirstOrDefault(w => w.taskbarWorkspace == area);
        if (target != null)
        {
            bool wasVisible = target.IsVisible;
            if (!wasVisible) { target.RevealTaskbar102(); PublishWindows(); }
            target.BringForward(flash: wasVisible && !target.IsActive);
        }
        else await OpenModule("home", instanceId: Guid.NewGuid().ToString("D"), documentsHub: documents);
    }'''),
        ('if (area == "home") return ShowDocuments();', 'if (area == "documents") return ShowHub(true);\n        if (area == "home") return ShowDocuments();'),
        ('var editor = candidates.FirstOrDefault(w => !w.documentsAnchor && w != borrowed);',
         'var editor = candidates.FirstOrDefault(w => w != borrowed && (!w.documentsAnchor || IsEditor(w.taskbarWorkspace)));'),
        ('array.Where(w => w.taskbarWorkspace == "home" && w.taskbarDocuments != null)',
         'array.Where(w => w.IsVisible && w.ShowInTaskbar && w.taskbarWorkspace == "home" && w.taskbarDocuments != null)'),
        ('var appWindows = array.Where(w => w.taskbarWorkspace != "home")',
         'var appWindows = array.Where(w => w.IsVisible && w != documentsOwner)'),
        ('bool needsAttention = flash && (WindowState == WindowState.Minimized || !IsActive);',
         'bool wasActive90 = IsActive;\n\t\tbool canPulse90 = flash && WindowFrame.Unobscured(this);\n\t\tbool needsAttention = canPulse90 && !wasActive90;'),
        ('else if (flash && repeat)', 'else if (canPulse90 && repeat)'),
        ('if (documentsAnchor)\n\t\t{\n\t\t\targs.Cancel = true;', '''if (documentsAnchor && IsEditor(taskbarWorkspace) && !quittingSuite && Windows().Length > 1)
        {
            args.Cancel = true;
            if (!editorClosePending && appCloseRequest == null)
            {
                editorClosePending = true;
                Dispatcher.BeginInvoke((Action)(async () =>
                {
                    try
                    {
                        var result = await RequestAppClose(SuiteCloseArea);
                        if (result.Closed && result.Empty) ReturnToDocuments();
                    }
                    finally { editorClosePending = false; }
                }));
            }
            return;
        }
        if (documentsAnchor)
        {
            args.Cancel = true;'''),
    ])
    install_session_routing(edit, host)


def install_session_routing(edit, host):
    """Distinguish a shell shortcut from a switch between existing windows."""
    edit(host / "Program.cs", [
        ('initialWindows.TrySetResult(true);',
         'if (IsolatedArea == null) await SuiteWindow.FinishLauncherStartup102();\n                        initialWindows.TrySetResult(true);'),
        ('await SuiteWindow.StartDocuments(area == "documents");',
         'await SuiteWindow.StartDocuments(area);'),
        ('await SuiteWindow.ShowRecentDocument(workspace);',
         'await SuiteWindow.ResumeShortcut(workspace);'),
        ('await SuiteWindow.ShowRecentDocument();',
         'await SuiteWindow.ResumeShortcut(null);'),
    ])
    edit(host / "SuiteWindow.cs", [
        ('internal static Task StartDocuments(bool documents = false) => OpenModule("home", startup: true, documentsHub: documents);',
         '''private string? restoreArea;
    private static readonly System.Threading.SemaphoreSlim ShortcutQueue = new(1, 1);

    internal static Task StartDocuments(string? area) =>
        OpenModule("home", startup: true, documentsHub: area == "documents",
            filter: area == "home" ? null : area);

    internal static async Task ResumeShortcut(string? area)
    {
        if (Program.IsolatedArea != null || area == "documents")
        {
            await ShowRecentDocument(area);
            return;
        }
        if (area == "home") area = null;
        await ShortcutQueue.WaitAsync();
        try
        {
            if (quittingSuite) return;
            var anchor = Windows().FirstOrDefault(w => w.documentsAnchor);
            if (anchor != null && !anchor.closing && anchor.restoreArea != null &&
                anchor.restoreArea != area && anchor.ready)
            {
                var completion = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
                anchor.startupRestore = completion;
                anchor.startupRestoreStarted = false;
                string previous = anchor.restoreArea;
                anchor.restoreArea = area;
                try
                {
                    string signal = area == null ? "new Event('toolkit:resume-all')" :
                        "new CustomEvent('toolkit:resume-area',{detail:" + new JavaScriptSerializer().Serialize(area) + "})";
                    await anchor.view.CoreWebView2.ExecuteScriptAsync("window.dispatchEvent(" + signal + ")");
                    await Task.WhenAny(completion.Task, Task.Delay(30000));
                }
                catch (Exception error) when (error is InvalidOperationException || error is COMException) { }
                finally
                {
                    completion.TrySetResult(false);
                    if (!completion.Task.Result) anchor.restoreArea = previous;
                }
            }
            if (!quittingSuite && Windows().Length != 0) await ShowRecentDocument(area);
        }
        finally { ShortcutQueue.Release(); }
    }'''),
        ('bool restoring = false, bool documentsHub = false)',
         'bool restoring = false, bool documentsHub = false, string? filter = null)'),
        ('documentsAnchor = startup,', 'documentsAnchor = startup, restoreArea = filter,'),
        ('if (startup) entry += "#neu=home&boot=1&documents-start=1";',
         '''if (startup) entry += "#neu=home&boot=1&documents-start=1";
            if (startup && filter != null) entry += "&restore-area=" + Uri.EscapeDataString(filter);'''),
        # A timed-out restoration can still have pending WebViews when a new
        # shortcut starts. Do not complete the newer plan or open its slots twice.
        ('startupRestoreStarted = true;', '''startupRestoreStarted = true;
        var restoring119 = startupRestore;'''),
        ('if (Windows().Any(window => window.ownerId == item.Slot)) continue;',
         'if (Windows().Any(window => string.Equals(window.ownerId, item.Slot, StringComparison.OrdinalIgnoreCase))) continue;'),
        ('startupRestore.TrySetResult(true);', 'restoring119.TrySetResult(true);'),
        ('if (!closing && Program.IsolatedArea == null) WindowSessionLayout.RestoreStandaloneApps();',
         '''if (!ReferenceEquals(restoring119, startupRestore)) return;
        if (!closing && Program.IsolatedArea == null)
        {
            if (restoreArea == null) WindowSessionLayout.RestoreStandaloneApps();
        }'''),
        ('// Overlap at most two asynchronous WebView initializations.\n\t\t\tvar pendingViews = new List<Task>(2);',
         '''// Grow only for a large restoration on a host with enough logical CPUs.
            int limit = Math.Max(2, Math.Min(16, Environment.ProcessorCount));
            var pendingViews = new List<Task>(limit);'''),
        ('if (pendingViews.Count < 2) continue;\n\t\t\t\tawait Task.WhenAll(pendingViews);\n\t\t\t\tpendingViews.Clear();',
         '''if (pendingViews.Count < limit) continue;
                Task finished = await Task.WhenAny(pendingViews);
                pendingViews.Remove(finished);
                await finished;'''),
        ('existing.BringForward();\n\t\t\treturn Task.CompletedTask;',
         'existing.BringForward(flash: !existing.IsActive, area: area);\n\t\t\treturn Task.CompletedTask;'),
        ('target.TaskbarDocumentCommand(document.Workspace, document.Id, "select");',
         '''// A visible editor already has the desired document, selection and undo state.
            // Focus immediately and request the target's non-interactive brand pulse.
            if (target.visibleTaskbarDocument == document)
                target.BringForward(flash: !target.IsActive, area: document.Workspace);
            else target.TaskbarDocumentCommand(document.Workspace, document.Id, "select");'''),
    ])
    edit(host / "SuiteWindow.cs", [
        ('private static void PublishWindows()', '''// Keep the session coordinator alive for restore, save and update.
    // A hidden HWND owns no taskbar group or cross-workspace preview proxies.
    private void ParkTaskbar102()
    {
        // WPF can recreate a shell button as ShowInTaskbar changes. Remove
        // Explorer registrations only after both visibility flags are final.
        if (IsVisible) Hide();
        ShowInTaskbar = false;
        taskbarDocuments?.Suspend();
    }

    private void RevealTaskbar102()
    {
        ShowInTaskbar = true;
        if (!IsVisible) Show();
    }

    // Only the final idle or in-place editor surface needs its own button.
    // Wait for explicit files and workspace pins as well as session restore.
    internal static async Task FinishLauncherStartup102()
    {
        bool ready105 = true;
        if (WindowSessionLayout.RestoringStandalone105 is { } restoring105 && Windows().Length == 1)
            ready105 = await restoring105;
        var windows = Windows();
        var launcher = windows.FirstOrDefault(w => w.documentsAnchor);
        if (launcher == null || launcher.closing || quittingSuite || Program.RestartForUpdate) return;
        if (windows.Any(w => w != launcher && w.IsVisible && w.taskbarWorkspace != "home"))
        {
            if (launcher.taskbarWorkspace == "home" && launcher.documents.Count == 0 && !launcher.dirty)
            {
                ParkLauncher91();
                return;
            }
        }
        // A restored isolated app has its own process and is absent from Windows().
        if (ready105 && launcher.taskbarWorkspace == "home" && windows.Length == 1 &&
            launcher.documents.Count == 0 && !launcher.dirty && launcher.openingFiles.Count == 0 &&
            !launcher.filePickerOpen && WindowSessionLayout.HasStandalone105())
        {
            launcher.ParkTaskbar102();
            launcher.Dispatcher.BeginInvoke((Action)(() => {
                if (launcher.closing || quittingSuite || Windows().Length != 1 || launcher.IsVisible) return;
                if (launcher.taskbarWorkspace == "home" && launcher.documents.Count == 0 && !launcher.dirty &&
                    launcher.openingFiles.Count == 0 && !launcher.filePickerOpen && WindowSessionLayout.HasStandalone105())
                    launcher.CloseConfirmed();
                else launcher.RevealTaskbar102();
            }));
            return;
        }
        if (launcher.IsVisible || !windows.Any(w => w != launcher && w.IsVisible))
            launcher.RevealTaskbar102();
    }

    private static void ParkLauncher91()
    {
        var launcher = Windows().FirstOrDefault(w => w.documentsAnchor && w.taskbarWorkspace == "home");
        if (launcher == null || !launcher.IsVisible || launcher.dirty || launcher.documents.Count != 0 ||
            launcher.openingFiles.Count != 0 || launcher.filePickerOpen) return;
        launcher.ParkTaskbar102();
    }

    private static void PublishWindows()'''),
        ('SuiteWindow[] array = Windows();\n\t\tSuiteWindow? documentsOwner',
         '''SuiteWindow[] array = Windows();
        if (array.Any(w => w.IsVisible && w.taskbarWorkspace != "home")) ParkLauncher91();
        SuiteWindow? documentsOwner'''),
    ])
    edit(host / "SuiteWindow.cs", [
        ('if (confirm && !(await anchor.RequestAppClose(SuiteCloseArea, "confirm")).Closed) return;', '''
            if (confirm)
            {
                // A parked WebView must never own an interactive quit dialog.
                var prompt = anchor.IsVisible ? anchor : windows.Where(w => w.IsVisible && !w.closing)
                    .OrderByDescending(w => w.IsActive).ThenByDescending(w => w.taskbarActivity).FirstOrDefault();
                if (prompt == null) return;
                prompt.BringForward();
                if (!(await prompt.RequestAppClose(SuiteCloseArea, "confirm")).Closed) return;
            }'''),
    ])
    # The main WebView can also own an editor. Closing its final tab should
    # never turn it into a visible empty Toolkit window or close another editor.
    edit(host / "SuiteWindow.cs", [
        ('separateHubs = true,', 'separateHubs = true, closeAnchor101 = true, parkLauncher102 = true,'),
        ('if (!documentsAnchor && !quittingSuite && appCloseRequest == null && documents.Count == 0 && !dirty)\n\t\t\t\t\t\tCloseConfirmed();',
         'if (appCloseRequest == null) RetireEmpty101();'),
        ('if (result.Closed && result.Empty) ReturnToDocuments();',
         'if (result.Closed && result.Empty) RetireEmpty101();'),
        ('if (target.CloseWindow && result.Empty) target.Window.CloseConfirmed();',
         '''if (result.Empty && (target.CloseWindow || target.Window.documentsAnchor && target.Window.taskbarWorkspace == area))
                    target.Window.RetireEmpty101();'''),
        ('private static void ParkLauncher91()', '''private void RetireEmpty101()
    {
        if (closing || quittingSuite || Program.RestartForUpdate || dirty ||
            documents.Count != 0 || openingFiles.Count != 0 || filePickerOpen) return;
        if (!documentsAnchor || Windows().Length == 1) { CloseConfirmed(); return; }
        // Keep the session coordinator only while another editor owns a window.
        ParkTaskbar102();
        ApplyTaskbarWorkspace("home");
        PublishWindows();
    }

    private static void ParkLauncher91()'''),
    ])
