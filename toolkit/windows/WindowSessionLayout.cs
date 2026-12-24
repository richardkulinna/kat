using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Forms;
using System.Windows.Interop;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Wpf;

namespace Kulinna.Toolkit.Host;

internal static class WindowSessionLayout
{
    internal sealed class Placement
    {
        public string monitor { get; set; } = "";
        public int x { get; set; }
        public int y { get; set; }
        public int width { get; set; }
        public int height { get; set; }
        public int workX { get; set; }
        public int workY { get; set; }
        public bool maximized { get; set; }
        public double zoom { get; set; } = 1.0;
        public long updated { get; set; }
    }

    private sealed class StandaloneSession
    {
        public string[] areas { get; set; } = Array.Empty<string>();
        public long updated { get; set; }
    }

    private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();
    private static readonly string Root = Path.Combine(
        Environment.GetEnvironmentVariable("WEBVIEW2_USER_DATA_FOLDER") ??
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Kulinna", "Toolkit"),
        "WindowSession");
    private static readonly string LayoutPath = Path.Combine(Root, "layout" + Program.InstanceScope + ".json");
    private static readonly string StandalonePath = Path.Combine(Root, "standalone.json");
    private static readonly string[] Areas = { "writer", "slides", "data", "design", "motion", "text", "pdf", "references", "invoice" };
    private static readonly Dictionary<string, Placement> Layout = Read<Dictionary<string, Placement>>(LayoutPath) ?? new();
    private static bool observeSessionEnd;
    private static bool endingWindowsSession;

    private static T? Read<T>(string path) where T : class
    {
        try
        {
            var file = new FileInfo(path);
            return file.Exists && file.Length <= 256 * 1024 ? Json.Deserialize<T>(File.ReadAllText(path)) : null;
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException ||
            error is InvalidOperationException || error is ArgumentException) { return null; }
    }

    private static void Write<T>(string path, T data)
    {
        string temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            Directory.CreateDirectory(Root);
            File.WriteAllText(temporary, Json.Serialize(data));
            if (File.Exists(path)) File.Replace(temporary, path, null);
            else File.Move(temporary, path);
        }
        catch (Exception error) when (error is IOException || error is UnauthorizedAccessException ||
            error is InvalidOperationException || error is ArgumentException) { }
        finally
        {
            try { File.Delete(temporary); }
            catch (Exception error) when (error is IOException || error is UnauthorizedAccessException) { }
        }
    }

    internal static Placement? Find(string slot) =>
        Layout.TryGetValue(slot, out var saved) && ValidSize(saved) ? saved : null;

    private static bool ValidSize(Placement? saved) => saved != null &&
        saved.width > 0 && saved.width <= 32000 && saved.height > 0 && saved.height <= 32000 &&
        Math.Abs((long)saved.x) <= 64000 && Math.Abs((long)saved.y) <= 64000 &&
        Math.Abs((long)saved.workX) <= 64000 && Math.Abs((long)saved.workY) <= 64000;

    internal static void Apply(Window window, Placement saved)
    {
        IntPtr handle = new WindowInteropHelper(window).Handle;
        var screens = Screen.AllScreens;
        if (handle == IntPtr.Zero || screens.Length == 0) return;
        var originalPosition = new System.Drawing.Point(saved.workX + saved.x + saved.width / 2, saved.workY + saved.y + saved.height / 2);
        var screen = screens.FirstOrDefault(item => item.DeviceName.Equals(saved.monitor, StringComparison.OrdinalIgnoreCase)) ??
            Screen.FromPoint(originalPosition);
        var frame = Fit(saved, screen.WorkingArea);
        SetWindowPos(handle, IntPtr.Zero, frame.Left, frame.Top, frame.Width, frame.Height, 0x0014);
    }

    internal static Rectangle Fit(Placement saved, Rectangle work)
    {
        int width = Math.Min(Math.Max(320, saved.width), work.Width);
        int height = Math.Min(Math.Max(320, saved.height), work.Height);
        int left = work.Left + Math.Max(0, Math.Min(saved.x, work.Width - width));
        int top = work.Top + Math.Max(0, Math.Min(saved.y, work.Height - height));
        return new Rectangle(left, top, width, height);
    }

    internal static void Track(Window window, string slot, Func<WindowState> state, WebView2 view, double zoom)
    {
        if (zoom >= 0.25 && zoom <= 5.0 && Math.Abs(view.ZoomFactor - zoom) > 0.0001)
            view.ZoomFactor = zoom;
        if (!observeSessionEnd && System.Windows.Application.Current is { } app)
        {
            app.SessionEnding += (_, _) => endingWindowsSession = true;
            observeSessionEnd = true;
        }
        var timer = new DispatcherTimer(DispatcherPriority.Background, window.Dispatcher)
        {
            Interval = TimeSpan.FromMilliseconds(350)
        };
        // During native moves, update a deadline without removing and re-adding
        // a dispatcher operation for every pixel. Closing still saves immediately.
        int lastChange = 0;
        void Schedule()
        {
            lastChange = Environment.TickCount;
            if (!timer.IsEnabled) timer.Start();
        }
        void Save()
        {
            timer.Stop();
            Remember(window, slot, state(), view.ZoomFactor);
        }
        timer.Tick += (_, _) =>
        {
            if (unchecked((uint)(Environment.TickCount - lastChange)) >= 350) Save();
        };
        view.ZoomFactorChanged += (_, _) => Schedule();
        window.LocationChanged += (_, _) => Schedule();
        window.SizeChanged += (_, _) => Schedule();
        window.StateChanged += (_, _) => Schedule();
        window.Closing += (_, _) => Save();
        window.Closed += (_, _) => timer.Stop();
        Schedule();
    }

    private static void Remember(Window window, string slot, WindowState state, double zoom)
    {
        IntPtr handle = new WindowInteropHelper(window).Handle;
        if (handle == IntPtr.Zero) return;
        var screen = Screen.FromHandle(handle);
        var work = screen.WorkingArea;
        var frame = new NativeRect();
        if (state == WindowState.Normal && window.WindowState == WindowState.Normal && GetWindowRect(handle, out frame))
        {
            frame.Left -= work.Left;
            frame.Right -= work.Left;
            frame.Top -= work.Top;
            frame.Bottom -= work.Top;
        }
        else
        {
            var placement = new NativePlacement { Size = Marshal.SizeOf<NativePlacement>() };
            if (!GetWindowPlacement(handle, ref placement)) return;
            frame = placement.Normal;
            // Normal WINDOWPLACEMENT for a regular window uses workspace coordinates.
            frame.Left -= screen.Bounds.Left;
            frame.Right -= screen.Bounds.Left;
            frame.Top -= screen.Bounds.Top;
            frame.Bottom -= screen.Bounds.Top;
        }

        // A minimized or maximized window may retain restore bounds from a previous monitor.
        // Keep the new monitor and fit its restoration rectangle to the current work area.
        var fitted = Fit(new Placement {x = frame.Left, y = frame.Top, width = frame.Right - frame.Left, height = frame.Bottom - frame.Top}, work);
        var value = new Placement
        {
            monitor = screen.DeviceName, x = fitted.Left - work.Left, y = fitted.Top - work.Top,
            width = fitted.Width, height = fitted.Height, workX = work.Left, workY = work.Top,
            maximized = state == WindowState.Maximized, updated = DateTime.UtcNow.Ticks,
            zoom = zoom >= 0.25 && zoom <= 5.0 ? zoom : 1.0,
        };
        if (Layout.TryGetValue(slot, out var former) && former != null && former.monitor == value.monitor &&
            former.x == value.x && former.y == value.y && former.width == value.width && former.height == value.height &&
            former.workX == value.workX && former.workY == value.workY && former.maximized == value.maximized &&
            Math.Abs(former.zoom - value.zoom) < 0.0001) return;
        Layout[slot] = value;
        if (Layout.Count > 128)
            foreach (var old in Layout.OrderByDescending(row => row.Value?.updated ?? 0L).Skip(128).Select(row => row.Key).ToArray())
                Layout.Remove(old);
        Write(LayoutPath, Layout);
    }

    private static bool IsRunning(string area)
    {
        try
        {
            if (!Mutex.TryOpenExisting("Local\\Kulinna.Toolkit.Windows.Isolated." + area, out var mutex)) return false;
            using (mutex) return true;
        }
        catch (UnauthorizedAccessException) { return true; }
    }

    private static string StandaloneClosedPath(string area) => Path.Combine(Root, "standalone-" + area + "-closed.json");

    internal static void RememberStandaloneApps()
    {
        if (Program.IsolatedArea != null) return;
        var session = new StandaloneSession {areas = Areas.Where(IsRunning).ToArray(), updated = DateTime.UtcNow.Ticks};
        Write(StandalonePath, session);
    }

    internal static void MarkStandaloneClosed(string area)
    {
        if (endingWindowsSession || !Areas.Contains(area)) return;
        Write(StandaloneClosedPath(area), new StandaloneSession { updated = DateTime.UtcNow.Ticks });
    }

    internal static bool HasStandalone105() => Areas.Any(IsRunning);
    internal static System.Threading.Tasks.Task<bool>? RestoringStandalone105 { get; private set; }

    private static async System.Threading.Tasks.Task<bool> WaitForStandalone105(List<Process> children)
    {
        try
        {
            // A process handle alone does not mean WebView2 has a window. Leave
            // the dispatcher free and keep the launcher available on failure.
            for (int attempt = 0; attempt < 120; attempt++)
            {
                bool pending = false;
                foreach (var child in children)
                {
                    try
                    {
                        child.Refresh();
                        if (child.HasExited) continue;
                        pending = true;
                        if (child.MainWindowHandle != IntPtr.Zero && HasStandalone105()) return true;
                    }
                    catch (InvalidOperationException) { }
                    catch (System.ComponentModel.Win32Exception) { }
                }
                if (!pending) break;
                await System.Threading.Tasks.Task.Delay(100);
            }
            return false;
        }
        finally { foreach (var child in children) child.Dispose(); }
    }

    internal static void RestoreStandaloneApps()
    {
        var session = Read<StandaloneSession>(StandalonePath);
        if (session?.areas == null) return;
        string executable = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Kulinna.Toolkit.exe");
        var children = new List<Process>();
        foreach (var area in Areas.Where(area => session.areas.Contains(area) && !IsRunning(area)))
        {
            if ((Read<StandaloneSession>(StandaloneClosedPath(area))?.updated ?? 0) > session.updated) continue;
            try
            {
                var process = Process.Start(new ProcessStartInfo(executable, "--isolated " + area) {UseShellExecute = false});
                if (process != null) children.Add(process);
            }
            catch (System.ComponentModel.Win32Exception) { }
        }
        RestoringStandalone105 = children.Count == 0 ? null : WaitForStandalone105(children);
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct NativeRect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)]
    private struct NativePoint { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)]
    private struct NativePlacement
    {
        public int Size, Flags, Show;
        public NativePoint Min, Max;
        public NativeRect Normal;
    }

    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr window, out NativeRect rectangle);
    [DllImport("user32.dll")] private static extern bool GetWindowPlacement(IntPtr window, ref NativePlacement placement);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr window, IntPtr insertAfter,
        int left, int top, int width, int height, uint flags);
}
