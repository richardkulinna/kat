"""Apply the app icon preference to the pinned Windows host's real app windows."""

from hashlib import sha256
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
AREAS = ('boards', 'notes', 'flow', 'code', 'data', 'design', 'documents', 'kulinna-toolkit', 'motion', 'pdf',
         'present', 'rechnungen', 'references', 'write')


def source_assets():
    root = ROOT.parent / 'app-icons' / 'windows'
    result = {}
    for variant in ('glass', 'symbols', 'symbols-dark', 'original'):
        for area in AREAS:
            folder = ROOT / 'taskbar-icons' if variant == 'glass' else root / variant
            path = folder / f'{area}.ico'
            data = path.read_bytes()
            if data[:4] != b'\x00\x00\x01\x00':
                raise ValueError(f'{path} is not a Windows icon.')
            result[f'Icons/AppStyles/{variant}/{area}.ico'] = data
    return result


def digests(files):
    return {name: sha256(data).hexdigest() for name, data in files.items()}


def assets():
    # The Windows build has no image libraries. Only package the exact icon
    # bytes that passed the raster checks, including every embedded size.
    files = source_assets()
    checked = json.loads((ROOT / "taskbar-icons.json").read_text(encoding="utf-8"))
    if digests(files) != checked:
        raise ValueError("Unverified taskbar icons. Check the artwork and run taskbar-icons.py.")
    return files


def apply(source):
    host = source / 'Kulinna.Toolkit.Host'
    # Cover the full native frame including the caption. The host already
    # creates a click-through, non-activating owned window for this purpose.
    frame = host / "WindowFrame.cs"
    native = frame.read_text(encoding="utf-8")
    start = native.index("Content = new Border", native.index('Title = "Kulinna Toolkit Window Highlight"'))
    end = native.index("};",start)
    native = native[:start] + """Opacity = .5,
                Content = new Border { IsHitTestVisible = false, Background = new SolidColorBrush(accent) }
            """ + native[end:]
    native = native.replace("TimeSpan.FromMilliseconds(850)", "TimeSpan.FromMilliseconds(500)")
    native = native.replace("outline.Show();", """outline.Show();
            if (SystemParameters.ClientAreaAnimation)
                outline.BeginAnimation(UIElement.OpacityProperty,
                    new System.Windows.Media.Animation.DoubleAnimation(.5, 0, TimeSpan.FromMilliseconds(500)));""")
    frame.write_text(native,encoding="utf-8",newline="\n")
    target = host / 'SuiteWindow.cs'
    text = target.read_text(encoding='utf-8')
    changes = [
        ('suiteWindow.taskbarDocuments?.Dispose();', 'suiteWindow.taskbarDocuments?.Dispose();\n\t\t\tsuiteWindow.nativeIcons86.Dispose();'),
        ('suiteWindow.ApplyTaskbarWorkspace(taskbarWorkspace, initial: true);',
         'suiteWindow.ApplyTaskbarWorkspace(audience ? "slides" : taskbarWorkspace, initial: true);\n\t\t\t\tif (audience && HwndSource.FromHwnd(handle) is HwndSource screen86) suiteWindow.WatchTaskbarIcons(screen86);'),
        ('''private static string IconPath(string area) => Path.Combine(AppDomain.CurrentDomain.BaseDirectory,
\t\t"Icons", TaskbarIdentity.IconStem(area) + ".ico");''',
         '''private static string IconPath(string area) => AppIconPreference.Resolve(area);

	private readonly TaskbarDocuments.WindowIcons nativeIcons86 = new();
	private string? hubIconArea;
	private bool launcherIcon109;
	private string? appliedTaskbarIcon;
	private bool taskbarIconRefreshQueued;

	private void WatchTaskbarIcons(HwndSource source)
	{
		source.AddHook(delegate(IntPtr handle, int message, IntPtr wParam, IntPtr lParam, ref bool handled)
		{
			if (!closing && !taskbarIconRefreshQueued && (message == 0x02E0 || message == TaskbarDocuments.TaskbarButtonCreated || AppIconPreference.IsChangeMessage(message)))
			{
				taskbarIconRefreshQueued = true;
				Dispatcher.BeginInvoke((Action)(() =>
				{
					taskbarIconRefreshQueued = false;
					if (!closing) RefreshTaskbarIcons();
				}));
			}
			return IntPtr.Zero;
		});
	}

	private void RefreshTaskbarIcons()
	{
		ApplyTaskbarWorkspace(taskbarWorkspace, refreshIcon: true);
		AppIconPreference.RefreshShortcuts();
		if (Program.IsolatedArea == null && Application.Current is Application app) InstallStandaloneTasks(app);
	}'''),
        ("suiteWindow.taskbarDocuments = new TaskbarDocuments(source, suiteWindow, suiteWindow.view, Icons,",
         "suiteWindow.taskbarDocuments = new TaskbarDocuments(source, suiteWindow, suiteWindow.view,"),
        ("suiteWindow.taskbarDocuments.SetWindowTitle(taskbarWorkspace, WorkspaceTitle(taskbarWorkspace));",
         "suiteWindow.taskbarDocuments.SetWindowTitle(taskbarWorkspace, WorkspaceTitle(taskbarWorkspace));\n\t\t\t\t\tsuiteWindow.WatchTaskbarIcons(source);"),
        ('''string path = IconPath(area);
		if (File.Exists(path)) Icon = BitmapFrame.Create(new Uri(path), BitmapCreateOptions.PreservePixelFormat, BitmapCacheOption.OnLoad);''',
         '''string path = IconPath(area);
		if (path == appliedTaskbarIcon || !File.Exists(path)) return;
		try
		{
			Icon = BitmapFrame.Create(new Uri(path), BitmapCreateOptions.PreservePixelFormat | BitmapCreateOptions.IgnoreImageCache, BitmapCacheOption.OnLoad);
			appliedTaskbarIcon = path;
		}
		catch (Exception error) when (error is IOException || error is NotSupportedException) { }'''),
        ("private void ApplyTaskbarWorkspace(string area, bool initial = false)",
         "private void ApplyTaskbarWorkspace(string area, bool initial = false, bool refreshIcon = false)"),
        ('''if (!initial && taskbarWorkspace == area) return;
		taskbarWorkspace = area;
		ApplyIcon(area);''',
         '''if (!initial && !refreshIcon && taskbarWorkspace == area) return;
		string? previousIcon = appliedTaskbarIcon;
		if (area != "home" && area != "documents" && hubIconArea != null)
        {
            hubIconArea = null;
            taskbarDocuments?.SetHubIcon(null);
        }
        ApplyIcon(hubIconArea ?? (launcherIcon109 ? "home" : area));
		bool iconChanged = previousIcon != appliedTaskbarIcon;
		if (appliedTaskbarIcon != null)
			nativeIcons86.Apply(new WindowInteropHelper(this).Handle, appliedTaskbarIcon);
		if (initial) AppIconPreference.RefreshShortcuts();
		if (!initial && taskbarWorkspace == area && !iconChanged) return;
		taskbarWorkspace = area;'''),
        ('ApplyTaskbarWorkspace(windowWorkspace);', '''// A local launcher may cover a live editor. Keep the document's
                    // group, routing and restore identity. Only its visible icon changes.
                    bool launcher109 = Program.IsolatedArea == null &&
                        message.TryGetValue("launcher109", out var showLauncher109) && showLauncher109 is true;
                    bool changed109 = launcher109 != launcherIcon109;
                    launcherIcon109 = launcher109;
                    if (changed109) taskbarDocuments?.SetHubIcon(hubIconArea ?? (launcher109 ? "home" : null));
                    ApplyTaskbarWorkspace(windowWorkspace, refreshIcon: changed109);'''),
        ('TaskbarIdentity.Apply(new WindowInteropHelper(this).Handle, id, area, IconPath(area),',
         'TaskbarIdentity.Apply(new WindowInteropHelper(this).Handle, id, area, appliedTaskbarIcon ?? IconPath(area),'),
        ('taskbarDocuments?.ChangeApplicationId(id);',
         'taskbarDocuments?.ChangeApplicationId(id);\n\t\tif (iconChanged) taskbarDocuments?.RefreshIcons(refreshIcon && previousIcon != null);'),
        ('''internal static void InstallStandaloneTasks(Application application)
	{
		try''',
         '''private static string? jumpIconVariant;

	internal static void InstallStandaloneTasks(Application application)
	{
		string variant = AppIconPreference.Variant();
		if (variant == jumpIconVariant) return;
		try'''),
        ('JumpList.SetJumpList(application, tasks);',
         'JumpList.SetJumpList(application, tasks);\n\t\t\tjumpIconVariant = variant;'),
        ('''if (text == "kulinna.default-apps")''', '''if (text == "kulinna.hub-icon")
            {
                string nextIcon = Field("area");
                hubIconArea = nextIcon is "boards" or "notes" or "flow" ? nextIcon : null;
                taskbarDocuments?.SetHubIcon(hubIconArea ?? (launcherIcon109 ? "home" : null));
                ApplyTaskbarWorkspace(taskbarWorkspace, refreshIcon: true);
                return;
            }
            if (text == "kulinna.app-icon-style")
\t\t\t{
\t\t\t\tif (AppIconPreference.Set(Field("style")))
\t\t\t\t\tforeach (var window in Windows()) window.RefreshTaskbarIcons();
\t\t\t\treturn;
\t\t\t}
\t\t\tif (text == "kulinna.default-apps")'''),
    ]
    for old, new in changes:
        if text.count(old) != 1:
            raise ValueError(f'Native app icons expected one match for {old[:100]!r}')
        text = text.replace(old, new)
    target.write_text(text, encoding='utf-8', newline='\n')
    identity = host / 'TaskbarIdentity.cs'
    text = identity.read_text(encoding='utf-8')
    unquoted = 'Write(store, 3, icon + ",0");'
    if text.count(unquoted) != 1:
        raise ValueError('Native taskbar relaunch icon anchor changed.')
    identity.write_text(text.replace(unquoted, r'Write(store, 3, "\"" + icon + "\",0");'), encoding='utf-8', newline='\n')
