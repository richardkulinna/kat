using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Kulinna.Toolkit.Explorer;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace Kulinna.Toolkit.Host;

internal sealed class TaskbarDocuments : IDisposable
{
    // Give real top-level HWNDs the same exact ICO frames as their registered
    // tabs. WPF's image conversion may otherwise select a low-resolution frame.
    internal sealed class WindowIcons : IDisposable
    {
        private string? iconPath;
        private IntPtr smallIcon;
        private IntPtr largeIcon;

        private uint dpi;
        [DllImport("user32.dll")]
        private static extern uint GetDpiForWindow(IntPtr handle);
        [DllImport("user32.dll")]
        private static extern int GetSystemMetricsForDpi(int index, uint dpi);

        public void Apply(IntPtr Handle, string path)
        {
            if (Handle == IntPtr.Zero) return;
            uint current = GetDpiForWindow(Handle);
            int Size(int index) => current == 0 ? GetSystemMetrics(index) : GetSystemMetricsForDpi(index, current);
            // WPF can reset either HWND icon after initialization or a monitor change.
            // Reattach the cached handles without decoding another ICO in that case.
            if (path == iconPath && current == dpi)
            {
                if (SendIcon(Handle, 0x007F, IntPtr.Zero, IntPtr.Zero) != smallIcon)
                    SendIcon(Handle, 0x0080, IntPtr.Zero, smallIcon);
                if (SendIcon(Handle, 0x007F, new IntPtr(1), IntPtr.Zero) != largeIcon)
                    SendIcon(Handle, 0x0080, new IntPtr(1), largeIcon);
            }
            else
            {
                IntPtr small = LoadIconFile(IntPtr.Zero, path, 1, Size(49), Size(50), 0x0010);
                IntPtr large = LoadIconFile(IntPtr.Zero, path, 1, Size(11), Size(12), 0x0010);
                if (small != IntPtr.Zero && large != IntPtr.Zero)
                {
                    SendIcon(Handle, 0x0080, IntPtr.Zero, small);
                    SendIcon(Handle, 0x0080, new IntPtr(1), large);
                    ReleaseIcons();
                    smallIcon = small;
                    largeIcon = large;
                    iconPath = path;
                    dpi = current;
                }
                else
                {
                    if (small != IntPtr.Zero) DestroyIcon(small);
                    if (large != IntPtr.Zero) DestroyIcon(large);
                }
            }

        }

        public void Dispose() => ReleaseIcons();

        private void ReleaseIcons()
        {
            if (smallIcon != IntPtr.Zero) DestroyIcon(smallIcon);
            if (largeIcon != IntPtr.Zero) DestroyIcon(largeIcon);
            smallIcon = largeIcon = IntPtr.Zero;
            iconPath = null;
        }

    }

    private const int Activate = 0x0006;
    private const int Close = 0x0010;
    private const int SystemCommand = 0x0112;
    private const int IconicThumbnail = 0x0323;
    private const int IconicLivePreview = 0x0326;
    private const int ForceIconicRepresentation = 7;
    private const int HasIconicBitmap = 10;
    private const int MaximumCapturedTabs = 48;
    internal static readonly uint TaskbarButtonCreated = RegisterWindowMessage("TaskbarButtonCreated");
    private static readonly Brush Background = Freeze(Color.FromRgb(15, 23, 40));
    private static readonly Brush Secondary = Freeze(Color.FromRgb(178, 191, 215));
    private static readonly Typeface Typeface = new Typeface("Segoe UI");

    private readonly HwndSource owner;
    private readonly Window window;
    private readonly WebView2 view;
    private readonly string group;
    private readonly Action<string, string, string> command;
    private readonly Action<string> windowCommand;
    private readonly DispatcherTimer captureTimer;
    private readonly Dictionary<(string Workspace, string Id), Tab> tabs = new();
    private readonly Dictionary<TaskbarDocuments, Tab> windowTabs = new();
    private readonly Dictionary<string, BitmapSource> marks = new(StringComparer.Ordinal);
    private List<Tab> ordered = new();
    private List<Tab> windowOrder = new();
    private ITaskbarList3? shell;
    private Tab? visible;
    private Tab? recent;
    private string applicationId;
    private string workspace = "home";
    private string? hubArea;

    public void SetHubIcon(string? area)
    {
        hubArea = area;
        foreach (var tab in linkedPreviews) tab.RefreshIcon();
    }
    private string windowTitle = "Documents";
    private byte[]? windowPreview;
    private DateTime windowCaptured;
    private readonly HashSet<Tab> linkedPreviews = new();
    private bool capturing;
    private bool disposed;

    public TaskbarDocuments(HwndSource owner, Window window, WebView2 view,
        int number, string applicationId,
        Action<string, string, string> command, Action<string> windowCommand)
    {
        this.owner = owner;
        this.window = window;
        this.view = view;
        this.command = command;
        this.windowCommand = windowCommand;
        this.applicationId = applicationId;
        group = "Fenster " + number.ToString(CultureInfo.CurrentUICulture);
        captureTimer = new DispatcherTimer(DispatcherPriority.Background, owner.Dispatcher)
        {
            Interval = TimeSpan.FromMilliseconds(250)
        };
        captureTimer.Tick += async (_, _) =>
        {
            captureTimer.Stop();
            await Capture();
        };
        owner.AddHook(OwnerMessage);
    }

    // Hide the coordinator without leaving a preview HWND or a taskbar group.
    // A later identity change must not call AddTab for this invisible owner.
    public void Suspend()
    {
        if (disposed) return;
        captureTimer.Stop();
        UpdateWindows(Array.Empty<TaskbarDocuments>());
        foreach (var tab in ordered)
        {
            if (tab.Registered) shell?.UnregisterTab(tab.Handle);
            tab.Registered = false;
        }
        if (EnsureShell()) shell?.DeleteTab(owner.Handle);
    }

    public void ChangeApplicationId(string id)
    {
        if (disposed || applicationId == id) return;
        applicationId = id;
        if (id != TaskbarIdentity.ForWorkspace("home")) UpdateWindows(Array.Empty<TaskbarDocuments>());
        foreach (var tab in ordered)
        {
            if (tab.Registered) shell?.UnregisterTab(tab.Handle);
            tab.Registered = false;
            tab.ApplyGroup(id);
        }
        if (shell != null && window.IsVisible && window.ShowInTaskbar)
        {
            // Refresh the Shell button after the owner has changed its window property.
            shell.DeleteTab(owner.Handle);
            shell.AddTab(owner.Handle);
        }
        if (RegisterTabs()) OrderTabs();
        MarkActive();
    }

    public void UpdateWindows(IEnumerable<TaskbarDocuments> peers)
    {
        var others = window.IsVisible && window.ShowInTaskbar
            ? peers.Where(peer => !peer.disposed && peer != this && peer.window.IsVisible && peer.window.ShowInTaskbar).ToArray()
            : Array.Empty<TaskbarDocuments>();
        var targets = others.Length == 0 ? others : new[] { this }.Concat(others).ToArray();
        foreach (var old in windowTabs.Keys.Except(targets).ToArray())
        {
            windowTabs[old].Dispose();
            windowTabs.Remove(old);
        }

        var next = new List<Tab>(targets.Length);
        foreach (var target in targets)
        {
            if (!windowTabs.TryGetValue(target, out var tab))
                windowTabs.Add(target, tab = new Tab(this, "home", "", target));
            tab.SetTitle(target == this ? "Toolkit" : target.windowTitle, target == this ? "" : target.group);
            next.Add(tab);
        }
        bool changed = !next.SequenceEqual(windowOrder);
        windowOrder = next;
        bool registered = RegisterTabs();
        if (changed || registered)
        {
            OrderTabs();
            MarkActive();
        }
    }

    public void SetWindowTitle(string area, string title)
    {
        if (area != workspace)
        {
            workspace = area;
            windowPreview = null;
            windowCaptured = default;
            foreach (var tab in linkedPreviews) tab.RefreshIcon();
        }
        windowTitle = title;
    }

    public void RefreshIcons(bool styleChanged)
    {
        if (disposed) return;
        foreach (var tab in ordered.Concat(windowOrder).Concat(linkedPreviews).Distinct()) tab.RefreshIcon();
        // Windows retains its grouped icon while the AppUserModelID stays the same.
        // Re-register only after a real preference change, never on tab switches.
        if (!styleChanged || shell == null || !window.IsVisible || !window.ShowInTaskbar) return;
        foreach (var tab in windowOrder.Concat(ordered))
        {
            if (tab.Registered) shell.UnregisterTab(tab.Handle);
            tab.Registered = false;
        }
        shell.DeleteTab(owner.Handle);
        shell.AddTab(owner.Handle);
        if (RegisterTabs()) OrderTabs();
        MarkActive();
    }

    public void Update(IEnumerable<Dictionary<string, object>> documents, string workspace, string visibleId)
    {
        var retained = new HashSet<(string, string)>();
        var next = new List<Tab>();
        foreach (var document in documents.OrderBy(OpenOrder))
        {
            string area = (string)document["workspace"];
            string id = (string)document["id"];
            if (id.Length == 0 || !retained.Add((area, id))) continue;
            if (!tabs.TryGetValue((area, id), out var tab))
                tabs.Add((area, id), tab = new Tab(this, area, id));
            tab.SetTitle((string)document["title"], next.Count == 0 ? group : "");
            tab.SetFileFormat(document);
            next.Add(tab);
        }
        foreach (var key in tabs.Keys.Where(key => !retained.Contains(key)).ToArray())
        {
            tabs[key].Dispose();
            tabs.Remove(key);
        }
        bool changedOrder = !next.SequenceEqual(ordered);
        ordered = next;
        if (recent != null && !ordered.Contains(recent)) recent = null;
        bool changedRegistration = RegisterTabs();
        if (changedOrder || changedRegistration) OrderTabs();

        tabs.TryGetValue((workspace, visibleId), out var selected);
        if (visible != selected)
        {
            visible = selected;
            if (selected != null) recent = selected;
            MarkActive();
        }
        QueueCapture(deferred: true);
    }

    private static long OpenOrder(Dictionary<string, object> document)
    {
        return document.TryGetValue("order", out var order) ? order switch { long value => value, int value => value, _ => 0 } : 0;
    }

    public void MarkActive()
    {
        if (disposed || !window.IsActive) return;
        if (RegisterTabs()) OrderTabs();
        Tab? target = visible ?? recent ?? windowOrder.FirstOrDefault();
        if (target?.Registered == true) shell?.SetTabActive(target.Handle, owner.Handle, 0);
        QueueCapture();
    }

    // A window that has never owned tabs can still have a Windows shell
    // button. Acquire ITaskbarList3 for DeleteTab even on a fresh launcher.
    private bool EnsureShell()
    {
        if (shell == null)
        {
            try
            {
                var candidate = (ITaskbarList3)new TaskbarList();
                if (candidate.HrInit() < 0)
                {
                    Marshal.ReleaseComObject(candidate);
                    return false;
                }
                shell = candidate;
            }
            catch (COMException) { return false; }
        }
        return true;
    }

    private bool RegisterTabs()
    {
        if (ordered.Count + windowOrder.Count == 0 || disposed || !window.IsVisible || !window.ShowInTaskbar) return false;
        if (!EnsureShell() || shell == null) return false;
        bool added = false;
        foreach (var tab in windowOrder.Concat(ordered))
        {
            if (!tab.Registered && shell.RegisterTab(tab.Handle, owner.Handle) >= 0)
                added = tab.Registered = true;
        }
        return added;
    }

    private void OrderTabs()
    {
        IntPtr before = IntPtr.Zero;
        foreach (var tab in ordered.AsEnumerable().Reverse().Concat(windowOrder.AsEnumerable().Reverse()))
        {
            if (!tab.Registered) continue;
            shell?.SetTabOrder(tab.Handle, before);
            before = tab.Handle;
        }
    }

    private IntPtr OwnerMessage(IntPtr hwnd, int message, IntPtr wParam, IntPtr lParam, ref bool handled)
    {
        if (message != TaskbarButtonCreated || disposed) return IntPtr.Zero;
        if (shell != null) Marshal.ReleaseComObject(shell);
        shell = null;
        foreach (var tab in windowOrder.Concat(ordered)) tab.Registered = false;
        // Explorer can rebuild its taskbar after a restart or monitor change.
        if (!window.IsVisible || !window.ShowInTaskbar) Suspend();
        else
        {
            if (RegisterTabs()) OrderTabs();
            MarkActive();
        }
        return IntPtr.Zero;
    }

    private void QueueCapture(bool deferred = false)
    {
        if (disposed || capturing || captureTimer.IsEnabled ||
            window.WindowState == WindowState.Minimized || !view.IsVisible) return;
        var elapsed = DateTime.UtcNow - (visible?.Captured ?? windowCaptured);
        if (!deferred && elapsed < TimeSpan.FromSeconds(1)) return;
        captureTimer.Interval = TimeSpan.FromMilliseconds(Math.Max(250, 1000 - elapsed.TotalMilliseconds));
        captureTimer.Start();
    }

    private async Task Capture()
    {
        Tab? target = visible;
        CoreWebView2? core = view.CoreWebView2;
        if (disposed || core == null || !Program.IsEntry(core.Source) ||
            window.WindowState == WindowState.Minimized || !view.IsVisible) return;
        capturing = true;
        try
        {
            const string captureState = "document.querySelector('dialog:modal') || document.getElementById('toolkit-preferences')?.hidden === false ? 0 : document.body.dataset.overview ? 1 : 2";
            string state = await core.ExecuteScriptAsync(captureState);
            if (state == "0" || visible != target || disposed) return;
            using var screenshot = new MemoryStream();
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg, screenshot);
            // A navigation or tab switch can finish while WebView2 is capturing.
            if (disposed || visible != target || target?.Disposed == true || screenshot.Length == 0 || screenshot.Length > 6 * 1024 * 1024) return;
            windowPreview = screenshot.ToArray();
            windowCaptured = DateTime.UtcNow;
            foreach (var linked in linkedPreviews)
                DwmInvalidateIconicBitmaps(linked.Handle);
            if (target == null || state != "2") return;
            target.Preview = windowPreview;
            target.Captured = windowCaptured;
            foreach (var stale in ordered.Where(tab => tab.Preview != null)
                .OrderByDescending(tab => tab.Captured).Skip(MaximumCapturedTabs))
                stale.Preview = null;
            DwmInvalidateIconicBitmaps(target.Handle);
        }
        catch (Exception error) when (error is COMException || error is InvalidOperationException ||
                error is ArgumentException || error is IOException || error is NotSupportedException) { }
        finally
        {
            capturing = false;
            if (visible != target) QueueCapture();
        }
    }

    private BitmapSource? Mark(string workspace, string? fileIcon = null)
    {
        string path = fileIcon == null ? AppIconPreference.Resolve(workspace, preview: true) : AppIconPreference.FileMark(fileIcon);
        if (fileIcon != null && !File.Exists(path)) path = AppIconPreference.Resolve(workspace, preview: true);
        if (marks.TryGetValue(path, out var saved)) return saved;
        try
        {
            var uri = new Uri(path);
            var decoder = BitmapDecoder.Create(uri, BitmapCreateOptions.PreservePixelFormat, BitmapCacheOption.OnLoad);
            var frame = decoder.Frames.OrderBy(item => Math.Abs(item.PixelWidth - 48)).First();
            frame.Freeze();
            marks.Add(path, frame);
            return frame;
        }
        catch (Exception error) when (error is IOException || error is NotSupportedException || error is ArgumentException)
        { return null; }
    }

    private void Paint(Tab tab, int width, int height, bool live)
    {
        if (width <= 0 || height <= 0) return;
        var thumbnail = new DrawingVisual();
        using (var context = thumbnail.RenderOpen())
        {
            context.DrawRectangle(Background, null, new Rect(0, 0, width, height));
            if ((tab.PreviewOwner?.windowPreview ?? tab.Preview) is byte[] pixels)
            {
                var image = tab.DecodePreview(pixels, width, live);
                if (live) context.DrawImage(image, new Rect(0, 0, width, height));
                else
                {
                    double scale = Math.Min((double)width / image.PixelWidth, (double)height / image.PixelHeight);
                    double imageWidth = image.PixelWidth * scale, imageHeight = image.PixelHeight * scale;
                    context.DrawImage(image, new Rect((width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight));
                    string? fileIcon = tab.PreviewOwner?.visible?.FileIcon ?? tab.FileIcon;
                    if (fileIcon != null && Mark(tab.PreviewWorkspace, fileIcon) is BitmapSource documentIcon)
                    {
                        double badge = Math.Min(28, height * .25);
                        context.DrawImage(documentIcon, new Rect(width - badge - 4, height - badge - 4, badge, badge));
                    }
                }
            }
            else
            {
                // A restored document gets its real pixels after its first visible activation.
                double mark = Math.Min(56, Math.Min(height * .27, width * .23));
                double y = Math.Max(0, height / 2 - mark);
                if (Mark(tab.PreviewWorkspace, tab.FileIcon) is BitmapSource icon)
                    context.DrawImage(icon, new Rect((width - mark) / 2, y, mark, mark));
                double inset = Math.Min(width * .075, 24);
                DrawLabel(context, tab.Title, inset, y + mark + 7, width - inset * 2,
                    Math.Max(7, Math.Min(24, height * .095)), Brushes.White, centered: true);
                if (tab.Group.Length > 0)
                    DrawLabel(context, tab.Group, inset, y + mark + 12 + Math.Min(24, height * .095),
                        width - inset * 2, Math.Max(6, Math.Min(14, height * .07)), Secondary, centered: true);
            }
        }
        var rendered = new RenderTargetBitmap(width, height, 96, 96, PixelFormats.Pbgra32);
        rendered.Render(thumbnail);
        using var bitmap = new IconicBitmap(rendered);
        if (bitmap.Handle == IntPtr.Zero) return;
        if (live) DwmSetIconicLivePreviewBitmap(tab.Handle, bitmap.Handle, IntPtr.Zero, 0);
        else DwmSetIconicThumbnail(tab.Handle, bitmap.Handle, 0);
    }

    private void PaintLive(Tab tab)
    {
        WebView2 previewView = tab.PreviewOwner?.view ?? view;
        DpiScale dpi = VisualTreeHelper.GetDpi(previewView);
        double width = Math.Max(320, previewView.ActualWidth * dpi.DpiScaleX);
        double height = Math.Max(240, previewView.ActualHeight * dpi.DpiScaleY);
        double scale = Math.Min(1, Math.Min(4096 / width, 4096 / height));
        int pixelsWide = (int)Math.Round(width * scale);
        int pixelsHigh = (int)Math.Round(height * scale);
        // The proxy remains invisible. DWM's live bitmap may not exceed its client size.
        SetWindowPos(tab.Handle, IntPtr.Zero, 0, 0, pixelsWide, pixelsHigh, 0x0016);
        Paint(tab, pixelsWide, pixelsHigh, live: true);
    }

    private static Brush Freeze(Color color)
    {
        var brush = new SolidColorBrush(color);
        brush.Freeze();
        return brush;
    }

    private static void DrawLabel(DrawingContext context, string label, double x, double y,
        double width, double size, Brush brush, bool centered = false)
    {
        var text = new FormattedText(label, CultureInfo.CurrentUICulture, FlowDirection.LeftToRight,
            Typeface, size, brush, 1.0) { MaxTextWidth = width, MaxLineCount = 1, Trimming = TextTrimming.CharacterEllipsis,
                TextAlignment = centered ? TextAlignment.Center : TextAlignment.Left };
        context.DrawText(text, new Point(x, y));
    }

    public void Reset()
    {
        captureTimer.Stop();
        visible = null;
        recent = null;
        foreach (var tab in ordered) tab.Dispose();
        ordered.Clear();
        tabs.Clear();
        windowPreview = null;
        windowCaptured = default;
    }

    public void Dispose()
    {
        if (disposed) return;
        disposed = true;
        Reset();
        foreach (var tab in windowOrder) tab.Dispose();
        windowOrder.Clear();
        windowTabs.Clear();
        if (!owner.IsDisposed) owner.RemoveHook(OwnerMessage);
        if (shell != null) Marshal.ReleaseComObject(shell);
        shell = null;
    }

    private sealed class Tab : IDisposable
    {
        private readonly TaskbarDocuments host;
        private readonly HwndSource source;
        public string Workspace { get; }
        public TaskbarDocuments? PreviewOwner { get; }
        public string PreviewWorkspace => PreviewOwner?.hubArea ?? PreviewOwner?.workspace ?? Workspace;
        public string Id { get; }
        public IntPtr Handle => source.Handle;
        public string Title { get; private set; } = "";
        public string Group { get; private set; } = "";
        public bool Registered { get; set; }
        public bool Disposed { get; private set; }
        private byte[]? preview;
        private BitmapImage? thumbnail;
        private int thumbnailWidth;
        public byte[]? Preview
        {
            get => preview;
            set { preview = value; thumbnail = null; }
        }

        // Repeated DWM requests should avoid JPEG decoding. Keep at most one
        // small bitmap per captured tab, never a full live preview or a proxy.
        public BitmapImage DecodePreview(byte[] pixels, int width, bool live)
        {
            bool cache = !live && PreviewOwner == null && ReferenceEquals(preview, pixels);
            if (cache && thumbnail != null && thumbnailWidth == width) return thumbnail;
            using var screenshot = new MemoryStream(pixels, false);
            var image = new BitmapImage();
            image.BeginInit();
            image.StreamSource = screenshot;
            image.CacheOption = BitmapCacheOption.OnLoad;
            image.DecodePixelWidth = width;
            image.EndInit();
            if (cache && image.PixelHeight <= 640)
            {
                image.Freeze();
                thumbnail = image;
                thumbnailWidth = width;
            }
            return image;
        }
        public DateTime Captured { get; set; }
        public string? FileIcon { get; private set; }
        private readonly WindowIcons icons = new();

        public Tab(TaskbarDocuments host, string workspace, string id, TaskbarDocuments? previewOwner = null)
        {
            this.host = host;
            Workspace = workspace;
            Id = id;
            PreviewOwner = previewOwner;
            previewOwner?.linkedPreviews.Add(this);
            // These are taskbar tab targets only. They are never presented as windows on the desktop.
            source = new HwndSource(new HwndSourceParameters("Kulinna Toolkit Document", 640, 440)
            {
                WindowStyle = unchecked((int)0x80000000), // WS_POPUP, initially hidden
                ExtendedWindowStyle = 0x00000080, // WS_EX_TOOLWINDOW, no separate taskbar app button
                PositionX = -32000,
                PositionY = -32000,
                HwndSourceHook = HandleMessage
            });
            int enabled = 1;
            DwmSetWindowAttribute(Handle, ForceIconicRepresentation, ref enabled, sizeof(int));
            DwmSetWindowAttribute(Handle, HasIconicBitmap, ref enabled, sizeof(int));
            ApplyGroup(host.applicationId);
            RefreshIcon();
        }

        public void ApplyGroup(string id)
        {
            try { TaskbarIdentity.Apply(Handle, id); }
            catch (COMException) { }
        }

        public void RefreshIcon()
        {
            if (Disposed) return;
            icons.Apply(Handle, AppIconPreference.Resolve(PreviewWorkspace));
            DwmInvalidateIconicBitmaps(Handle);
        }

        public void SetFileFormat(Dictionary<string, object> document)
        {
            string? filename = document.TryGetValue("filename", out var name) ? name as string : null;
            if (string.IsNullOrEmpty(filename) && document.TryGetValue("extension", out var extension) && extension is string format)
                filename = "document." + format.TrimStart('.');
            string? icon = null;
            if (!string.IsNullOrEmpty(filename))
            {
                try
                {
                    var kind = FileKinds.Find(filename);
                    if (kind?.Canonical != null) icon = kind.Icon;
                }
                catch (ArgumentException) { }
            }
            if (FileIcon == icon) return;
            FileIcon = icon;
            DwmInvalidateIconicBitmaps(Handle);
        }

        public void SetTitle(string title, string group)
        {
            title = title.Replace('\r', ' ').Replace('\n', ' ').Replace('\0', ' ').Trim();
            if (title.Length > 180) title = title.Substring(0, 180);
            if (title.Length == 0) title = "Unbenannt";
            if (Title == title && Group == group) return;
            Title = title;
            Group = group;
            SetWindowText(Handle, group.Length > 0 ? group + " · " + title : title);
            DwmInvalidateIconicBitmaps(Handle);
        }

        private IntPtr HandleMessage(IntPtr hwnd, int message, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            if (Disposed || host.disposed) return IntPtr.Zero;
            string? action = null;
            switch (message)
            {
                case IconicThumbnail:
                    int width = Math.Min(540, (int)((lParam.ToInt64() >> 16) & 0xFFFF));
                    int height = Math.Min(400, (int)(lParam.ToInt64() & 0xFFFF));
                    host.Paint(this, width, height, live: false);
                    if (PreviewOwner != null) PreviewOwner.QueueCapture();
                    else if (host.visible == this) host.QueueCapture();
                    handled = true;
                    break;
                case IconicLivePreview:
                    host.PaintLive(this);
                    if (PreviewOwner != null) PreviewOwner.QueueCapture();
                    else if (host.visible == this) host.QueueCapture();
                    handled = true;
                    break;
                case Activate:
                    if ((wParam.ToInt64() & 0xFFFF) != 0) action = "select";
                    break;
                case Close:
                    action = "close";
                    handled = true;
                    break;
                case SystemCommand:
                    long control = wParam.ToInt64() & 0xFFF0;
                    if (control == 0xF060) action = "close";
                    if (control == 0xF120 || control == 0xF030) action = "select";
                    handled = action != null;
                    break;
            }
            if (action != null) host.owner.Dispatcher.BeginInvoke(new Action(() =>
            {
                if (Disposed || host.disposed) return;
                if (PreviewOwner == null) host.command(Workspace, Id, action);
                else if (!PreviewOwner.disposed) PreviewOwner.windowCommand(action);
            }));
            return IntPtr.Zero;
        }

        public void Dispose()
        {
            if (Disposed) return;
            Disposed = true;
            PreviewOwner?.linkedPreviews.Remove(this);
            if (Registered) host.shell?.UnregisterTab(Handle);
            source.Dispose();
            icons.Dispose();
            Preview = null;
        }
    }

    private sealed class IconicBitmap : IDisposable
    {
        public IntPtr Handle { get; }

        public IconicBitmap(BitmapSource image)
        {
            int width = image.PixelWidth, height = image.PixelHeight, stride = width * 4;
            var info = new BitmapInfoHeader { Size = 40, Width = width, Height = -height, Planes = 1, Bits = 32 };
            Handle = CreateDIBSection(IntPtr.Zero, ref info, 0, out var pixels, IntPtr.Zero, 0);
            if (Handle == IntPtr.Zero) return;
            var bytes = new byte[height * stride];
            image.CopyPixels(bytes, stride, 0);
            Marshal.Copy(bytes, 0, pixels, bytes.Length);
        }

        public void Dispose()
        {
            if (Handle != IntPtr.Zero) DeleteObject(Handle);
        }
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct BitmapInfoHeader
    {
        public uint Size;
        public int Width, Height;
        public ushort Planes, Bits;
        public uint Compression, ImageSize;
        public int XPixelsPerMeter, YPixelsPerMeter;
        public uint ColorsUsed, ColorsImportant;
    }

    [ComImport, Guid("56FDF344-FD6D-11D0-958A-006097C9A090")]
    private class TaskbarList { }

    [ComImport, Guid("EA1AFB91-9E28-4B86-90E9-9E9F8A5EEFAF"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface ITaskbarList3
    {
        [PreserveSig] int HrInit();
        [PreserveSig] int AddTab(IntPtr window);
        [PreserveSig] int DeleteTab(IntPtr window);
        [PreserveSig] int ActivateTab(IntPtr window);
        [PreserveSig] int SetActiveAlt(IntPtr window);
        [PreserveSig] int MarkFullscreenWindow(IntPtr window, [MarshalAs(UnmanagedType.Bool)] bool fullscreen);
        [PreserveSig] int SetProgressValue(IntPtr window, ulong completed, ulong total);
        [PreserveSig] int SetProgressState(IntPtr window, uint state);
        [PreserveSig] int RegisterTab(IntPtr tab, IntPtr window);
        [PreserveSig] int UnregisterTab(IntPtr tab);
        [PreserveSig] int SetTabOrder(IntPtr tab, IntPtr before);
        [PreserveSig] int SetTabActive(IntPtr tab, IntPtr window, uint reserved);
    }

    [DllImport("user32.dll")]
    private static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll")]
    private static extern int GetSystemMetrics(int index);
    [DllImport("user32.dll", EntryPoint = "LoadImageW", CharSet = CharSet.Unicode)]
    private static extern IntPtr LoadIconFile(IntPtr instance, string file, uint type, int width, int height, uint flags);
    [DllImport("user32.dll", EntryPoint = "SendMessageW")]
    private static extern IntPtr SendIcon(IntPtr window, uint message, IntPtr iconKind, IntPtr icon);
    [DllImport("user32.dll")]
    private static extern bool DestroyIcon(IntPtr icon);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern uint RegisterWindowMessage(string message);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern bool SetWindowText(IntPtr window, string title);
    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
    [DllImport("dwmapi.dll")]
    private static extern int DwmInvalidateIconicBitmaps(IntPtr window);
    [DllImport("dwmapi.dll")]
    private static extern int DwmSetIconicThumbnail(IntPtr window, IntPtr bitmap, uint flags);
    [DllImport("dwmapi.dll")]
    private static extern int DwmSetIconicLivePreviewBitmap(IntPtr window, IntPtr bitmap, IntPtr offset, uint flags);
    [DllImport("gdi32.dll")]
    private static extern IntPtr CreateDIBSection(IntPtr device, ref BitmapInfoHeader info, uint usage, out IntPtr pixels, IntPtr section, uint offset);
    [DllImport("gdi32.dll")]
    private static extern bool DeleteObject(IntPtr handle);
}
