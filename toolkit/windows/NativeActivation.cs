using System;

namespace Kulinna.Toolkit.Setup;

internal static class NativeActivation
{
    internal static void Commit(Action register, Action start, Action restore)
    {
        try
        {
            register();
            start();
        }
        catch
        {
            restore();
            throw;
        }
    }
}
