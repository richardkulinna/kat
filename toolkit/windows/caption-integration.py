"""Install the Windows caption movement fallback on the pinned Host source."""

from pathlib import Path


def apply(source: Path):
    def edit(file, before, after):
        path = source / "Kulinna.Toolkit.Host" / file
        content = path.read_text(encoding="utf-8")
        if content.count(before) != 1:
            raise ValueError(f"{file}: expected one caption anchor for {before[:90]}")
        path.write_text(content.replace(before, after), encoding="utf-8", newline="\n")

    edit("SuiteWindow.cs", '\t\t\tcase "minimize":\n\t\t\t\tSystemCommands.MinimizeWindow(this);',
         '''			case "move":
				if (!presentationFrame) WindowFrame.BeginCaptionDrag(this);
				break;
			case "minimize":
				SystemCommands.MinimizeWindow(this);''')

    edit("SuiteWindow.cs", "suiteWindow.taskbarDocuments = new TaskbarDocuments(",
         "source.AddHook(new WindowFrame.MoveTracker().TrackLiveMove);\n\t\t\t\t\tsuiteWindow.taskbarDocuments = new TaskbarDocuments(")

    edit("WindowFrame.cs", "\tinternal static void Focus(Window window)", '''	[StructLayout(LayoutKind.Sequential)]
	private struct CursorPosition
	{
		internal int X;
		internal int Y;
	}

	[DllImport("user32.dll")]
	private static extern short GetAsyncKeyState(int key);

	[DllImport("user32.dll")]
	private static extern int GetSystemMetrics(int index);

	[DllImport("user32.dll")]
	private static extern bool GetCursorPos(out CursorPosition position);

	[DllImport("user32.dll")]
	private static extern bool ReleaseCapture();

	[DllImport("user32.dll", EntryPoint = "PostMessageW")]
	private static extern bool PostCaptionMessage(IntPtr window, uint message, IntPtr hit, IntPtr position);

	// Keep native capture, snapping, maximized restore and monitor DPI handling.
	// In outline mode WM_MOVING supplies the proposed outer bounds in screen pixels.
	internal sealed class MoveTracker
	{
		private int lastX, lastY;
		private bool positioned;

		internal IntPtr TrackLiveMove(IntPtr hwnd, int message, IntPtr wParam, IntPtr lParam, ref bool handled)
		{
			const int Moving = 0x0216, EnterSizeMove = 0x0231, ExitSizeMove = 0x0232;
			const uint NoSize = 1, NoZOrder = 4, NoActivate = 16, NoOwnerZOrder = 0x0200;
			if (message == EnterSizeMove || message == ExitSizeMove) positioned = false;
			if (message != Moving || lParam == IntPtr.Zero || SystemParameters.DragFullWindows) return IntPtr.Zero;
			int left = Marshal.ReadInt32(lParam);
			int top = Marshal.ReadInt32(lParam, sizeof(int));
			if (!positioned || left != lastX || top != lastY)
			{
				lastX = left;
				lastY = top;
				positioned = SetWindowPos(hwnd, IntPtr.Zero, left, top, 0, 0,
					NoSize | NoZOrder | NoActivate | NoOwnerZOrder);
			}
			return IntPtr.Zero;
		}
	}

	internal static void BeginCaptionDrag(Window window)
	{
		const int swapMouseButtons = 23;
		const int leftButton = 1, rightButton = 2;
		const uint nonClientButtonDown = 0x00A1;
		const int captionHit = 2;

		int primaryButton = GetSystemMetrics(swapMouseButtons) == 0 ? leftButton : rightButton;
		IntPtr handle = new WindowInteropHelper(window).Handle;
		if (handle == IntPtr.Zero || window.WindowState == WindowState.Minimized ||
			(GetAsyncKeyState(primaryButton) & 0x8000) == 0 || !GetCursorPos(out var cursor)) return;

		// Coordinates in the non-client message are signed screen pixels, including secondary monitors.
		int packed = (cursor.X & 0xffff) | ((cursor.Y & 0xffff) << 16);
		ReleaseCapture();
		PostCaptionMessage(handle, nonClientButtonDown, new IntPtr(captionHit), new IntPtr(packed));
	}

	internal static void Focus(Window window)''')
