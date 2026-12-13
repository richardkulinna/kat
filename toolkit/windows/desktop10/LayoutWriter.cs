using System;
using System.Threading.Tasks;

namespace Kulinna.Toolkit.Host;

// Only the last pending snapshot matters. The current write must finish before
// the next one starts so an older layout can never overwrite the new layout.
internal static class LayoutWriter
{
    private static readonly object Gate = new();
    private static Action? pending;
    private static Task? writer;

    internal static void Schedule(Action save)
    {
        lock (Gate)
        {
            pending = save;
            writer ??= Task.Run(Drain);
        }
    }

    private static void Drain()
    {
        while (true)
        {
            Action? save;
            lock (Gate)
            {
                save = pending;
                pending = null;
                if (save == null) { writer = null; return; }
            }
            save();
        }
    }

    internal static void Flush()
    {
        Task? active;
        lock (Gate) active = writer;
        active?.GetAwaiter().GetResult();
    }
}
