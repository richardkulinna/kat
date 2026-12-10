using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows;
using Microsoft.Web.WebView2.Core;

namespace Kulinna.Toolkit.Host;

internal static class ClipboardFiles
{
    internal static bool Paste(CoreWebView2? view)
    {
        if (view == null || !Program.IsEntry(view.Source)) return false;
        try
        {
            if (!Clipboard.ContainsFileDropList()) return false;
            var files = new List<object>();
            foreach (string input in Clipboard.GetFileDropList().Cast<string>().Take(64))
            {
                try
                {
                    if (input.Length < 3 || input[1] != ':' || input[2] != '\\') continue;
                    string path = Path.GetFullPath(input);
                    if (new DriveInfo(Path.GetPathRoot(path)).DriveType == DriveType.Network || !File.Exists(path)) continue;
                    if ((File.GetAttributes(path) & (FileAttributes.Directory | FileAttributes.ReparsePoint | FileAttributes.Offline)) != 0) continue;
                    files.Add(view.Environment.CreateWebFileSystemFileHandle(path, CoreWebView2FileSystemHandlePermission.ReadOnly));
                }
                catch (Exception error) when (error is IOException || error is UnauthorizedAccessException ||
                    error is ArgumentException || error is NotSupportedException || error is COMException) { }
            }
            if (files.Count == 0) return false;
            view.PostWebMessageAsJson("{\"type\":\"kulinna.clipboard-files\"}", files);
            return true;
        }
        catch (COMException) { return false; }
    }
}
