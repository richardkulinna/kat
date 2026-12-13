using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace Kulinna.Toolkit.Host;

internal sealed class ClosedUpdateProgress
{
    internal string Status { get; }
    internal int Received { get; }
    internal int Total { get; }

    internal ClosedUpdateProgress(string status, int received = 0, int total = 0)
    {
        Status = status;
        Received = received;
        Total = total;
    }
}

internal static class ClosedUpdateRunner
{
    private const string MutexName = "Local\\Kulinna.Toolkit.ComponentUpdate";
    private const string FailureEnvironment = "KULINNA_TOOLKIT_UPDATE_FAILURE";

    private static string Executable => Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Kulinna.Toolkit.exe");

    internal static bool NativeStarted { get; set; }
    internal static string Isolated { get; private set; } = "-";

    internal static string? TakeFailure()
    {
        string? value = Environment.GetEnvironmentVariable(FailureEnvironment);
        Environment.SetEnvironmentVariable(FailureEnvironment, null);
        return value is { Length: > 0 and <= 600 } ? value : null;
    }

    internal static bool TryStart(string version, string? isolated)
    {
        if (!TryVersion(version, out _)) return false;
        int parentId;
        using (var parent = Process.GetCurrentProcess()) parentId = parent.Id;
        string arguments = "--apply-update " + version + " " + parentId;
        if (isolated != null) arguments += " " + isolated;
        try
        {
            using var child = Process.Start(new ProcessStartInfo(Executable, arguments) { UseShellExecute = false });
            return child != null;
        }
        catch (Exception error) when (error is Win32Exception || error is InvalidOperationException) { return false; }
    }

    internal static bool HandleArguments(string[] args)
    {
        if (args.Length == 2 && args[0] == "--native-probe")
        {
            Environment.ExitCode = 1;
            try
            {
                if (typeof(ClosedUpdateRunner).Assembly.GetName().Version!.ToString(3) == args[1] &&
                    !string.IsNullOrEmpty(Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString()))
                    Environment.ExitCode = 84;
            }
            catch (Exception) { }
            return true;
        }
        if (args.Length == 0 || args[0] != "--apply-update") return false;
        if (args.Length is 3 or 4 && TryVersion(args[1], out var version) &&
            int.TryParse(args[2], out int parentId) && parentId > 0 &&
            (args.Length == 3 || SuiteWindow.IsEditor(args[3])))
        {
            Run(version!, parentId, args.Length == 4 ? args[3] : null);
        }
        return true;
    }

    internal static bool WaitForUpdater()
    {
        using var mutex = new Mutex(false, MutexName);
        if (!Enter(mutex)) return false;
        mutex.ReleaseMutex();
        return true;
    }

    internal static bool TryVersion(string text, out Version? version) =>
        Version.TryParse(text, out version) && version.Build >= 0 && version.Revision == -1 &&
        version.ToString(3) == text;

    private static bool Enter(Mutex mutex)
    {
        try { return mutex.WaitOne(TimeSpan.FromSeconds(150)); }
        catch (AbandonedMutexException) { return true; }
    }

    private static void WaitForParentExit(int parentId)
    {
        try
        {
            using var parent = Process.GetProcessById(parentId);
            if (!string.Equals(parent.ProcessName, "Kulinna.Toolkit", StringComparison.OrdinalIgnoreCase)) return;
            if (!parent.WaitForExit(30000)) throw new TimeoutException("Das vorige Toolkit-Fenster wurde nicht beendet.");
        }
        catch (ArgumentException) { }
    }

    private static void Run(Version target, int parentId, string? isolated)
    {
        Isolated = isolated ?? "-";
        string? failure = null;
        using (var mutex = new Mutex(false, MutexName))
        {
            if (Enter(mutex))
            {
                try { failure = RunProgress(target, parentId); }
                catch (Exception error) { failure = error.Message; }
                finally { mutex.ReleaseMutex(); }
            }
            else failure = "Ein anderes Toolkit-Update konnte nicht rechtzeitig abgeschlossen werden.";
        }

        if (NativeStarted) return;
        try
        {
            var launch = new ProcessStartInfo(Executable, isolated == null ? "" : "--isolated " + isolated)
            {
                UseShellExecute = false,
            };
            if (!string.IsNullOrWhiteSpace(failure))
                launch.EnvironmentVariables[FailureEnvironment] = failure.Length <= 600 ? failure : failure.Substring(0, 600);
            using var restarted = Process.Start(launch);
        }
        catch (Exception error) when (error is Win32Exception || error is InvalidOperationException)
        {
            MessageBox.Show("Öffne das Toolkit erneut.\n\n" + error.Message, "Kulinna Toolkit",
                MessageBoxButton.OK, MessageBoxImage.Warning);
        }
    }

    private static string? RunProgress(Version target, int parentId)
    {
        string? failure = null;
        bool finished = false;
        var app = new Application { ShutdownMode = ShutdownMode.OnExplicitShutdown };
        var ink = new SolidColorBrush(Color.FromRgb(242, 242, 238));
        var label = new TextBlock
        {
            Text = "Update wird vorbereitet …", Foreground = ink, Margin = new Thickness(0, 0, 0, 12),
        };
        var bar = new ProgressBar
        {
            IsIndeterminate = true, Height = 6, Minimum = 0,
            Foreground = new SolidColorBrush(Color.FromRgb(251, 12, 127)),
            Background = new SolidColorBrush(Color.FromRgb(53, 61, 77)),
        };
        var view = new StackPanel { Margin = new Thickness(22) };
        view.Children.Add(label);
        view.Children.Add(bar);
        var window = new Window
        {
            Title = "Kulinna Toolkit aktualisieren", Content = view, Width = 350,
            Background = new SolidColorBrush(Color.FromRgb(16, 19, 27)),
            SizeToContent = SizeToContent.Height, ResizeMode = ResizeMode.NoResize,
            WindowStyle = WindowStyle.ToolWindow, WindowStartupLocation = WindowStartupLocation.CenterScreen,
        };
        window.Closing += (_, args) => args.Cancel = !finished;
        app.Startup += async (_, _) =>
        {
            var progress = new Progress<ClosedUpdateProgress>(state =>
            {
                label.Text = state.Total == 0 ? state.Status :
                    state.Status + " " + (100L * state.Received / state.Total) + " %";
                bar.IsIndeterminate = state.Total == 0;
                if (state.Total > 0)
                {
                    bar.Maximum = state.Total;
                    bar.Value = state.Received;
                }
            });
            try
            {
                await Task.Run(() => WaitForParentExit(parentId));
                window.Show();
                await DesktopUpdates.InstallAfterExit(target, progress);
            }
            catch (Exception error) { failure = error.Message; }
            finally
            {
                finished = true;
                app.Shutdown();
            }
        };
        app.Run();
        return failure;
    }
}
