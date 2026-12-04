param([Parameter(Mandatory = $true)][string]$HostExe)

$ErrorActionPreference = 'Stop'
$hostPath = (Resolve-Path -LiteralPath $HostExe).Path
if (-not ('KulinnaExplorerThumbnailProbe' -as [type])) {
    Add-Type -ReferencedAssemblies 'System.dll', 'System.Drawing.dll', 'System.IO.Compression.dll' -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

public static class KulinnaExplorerThumbnailProbe
{
    private sealed class FixtureStream : IStream
    {
        private readonly MemoryStream data;
        private readonly string name;
        public FixtureStream(byte[] bytes, string name) { data = new MemoryStream(bytes, false); this.name = name; }
        public void Read(byte[] buffer, int count, IntPtr read)
        {
            int actual = data.Read(buffer, 0, count);
            if (read != IntPtr.Zero) Marshal.WriteInt32(read, actual);
        }
        public void Seek(long offset, int origin, IntPtr result)
        {
            long actual = data.Seek(offset, (SeekOrigin)origin);
            if (result != IntPtr.Zero) Marshal.WriteInt64(result, actual);
        }
        public void Stat(out System.Runtime.InteropServices.ComTypes.STATSTG stat, int flags)
        {
            stat = new System.Runtime.InteropServices.ComTypes.STATSTG { cbSize = data.Length, pwcsName = flags == 1 ? null : name, type = 2 };
        }
        public void Write(byte[] buffer, int count, IntPtr written) { throw new NotSupportedException(); }
        public void SetSize(long size) { throw new NotSupportedException(); }
        public void CopyTo(IStream target, long count, IntPtr read, IntPtr written) { throw new NotSupportedException(); }
        public void Commit(int flags) { throw new NotSupportedException(); }
        public void Revert() { throw new NotSupportedException(); }
        public void LockRegion(long offset, long count, int kind) { throw new NotSupportedException(); }
        public void UnlockRegion(long offset, long count, int kind) { throw new NotSupportedException(); }
        public void Clone(out IStream stream) { throw new NotSupportedException(); }
    }

    [DllImport("gdi32.dll")]
    private static extern bool DeleteObject(IntPtr handle);

    private static Bitmap Render(Type provider, byte[] bytes, string name, bool shouldRender)
    {
        object instance = Activator.CreateInstance(provider);
        var fixture = new FixtureStream(bytes, name);
        if ((int)provider.GetMethod("Initialize").Invoke(instance, new object[] { fixture, 0u }) != 0)
            throw new InvalidOperationException("The thumbnail provider rejected the fixture stream.");
        object[] args = { 160u, IntPtr.Zero, 0u };
        int status = (int)provider.GetMethod("GetThumbnail").Invoke(instance, args);
        IntPtr bitmap = (IntPtr)args[1];
        try
        {
            if (!shouldRender && status != 0 && bitmap == IntPtr.Zero) return null;
            if (!shouldRender || status != 0 || bitmap == IntPtr.Zero)
                throw new InvalidOperationException("Unexpected thumbnail result: " + status + " for " + (name ?? "unnamed stream"));
            using (var imported = Image.FromHbitmap(bitmap)) return new Bitmap(imported);
        }
        finally { if (bitmap != IntPtr.Zero) DeleteObject(bitmap); }
    }

    private static void AssertBadge(Bitmap plain, Bitmap actual, string iconPath)
    {
        if (plain.Size != actual.Size) throw new InvalidOperationException("The badge changed the thumbnail size.");
        int size = Math.Min(96, Math.Max(6, Math.Min(plain.Width, plain.Height) * 30 / 100));
        int padding = Math.Max(1, size / 10);
        var badge = new Rectangle(plain.Width - size - padding, plain.Height - size - padding, size, size);
        using (var expected = new Bitmap(plain))
        {
            byte[] ico = File.ReadAllBytes(iconPath);
            int entry = 6;
            while (entry < 6 + BitConverter.ToUInt16(ico, 4) * 16 && (ico[entry] != size || ico[entry + 1] != size)) entry += 16;
            if (entry >= 6 + BitConverter.ToUInt16(ico, 4) * 16) throw new InvalidOperationException("The approved icon has no fixture frame: " + iconPath);
            using (var stream = new MemoryStream(ico, BitConverter.ToInt32(ico, entry + 12), BitConverter.ToInt32(ico, entry + 8)))
            using (var frame = Image.FromStream(stream))
            using (var layer = Graphics.FromImage(expected))
            {
                layer.InterpolationMode = InterpolationMode.HighQualityBicubic;
                layer.DrawImage(frame, badge, 0, 0, frame.Width, frame.Height, GraphicsUnit.Pixel);
            }
            int pixels = 0, matching = 0, changedOutside = 0;
            for (int y = 0; y < plain.Height; y++)
            for (int x = 0; x < plain.Width; x++)
            {
                Color original = plain.GetPixel(x, y), rendered = actual.GetPixel(x, y), target = expected.GetPixel(x, y);
                if (!badge.Contains(x, y)) { if (original.ToArgb() != rendered.ToArgb()) changedOutside++; continue; }
                if (Math.Abs(original.R - target.R) + Math.Abs(original.G - target.G) + Math.Abs(original.B - target.B) < 60) continue;
                pixels++;
                if (Math.Abs(rendered.R - target.R) + Math.Abs(rendered.G - target.G) + Math.Abs(rendered.B - target.B) < 70) matching++;
            }
            if (pixels < 40 || matching * 10 < pixels * 7 || changedOutside != 0)
                throw new InvalidOperationException("Wrong thumbnail badge for " + iconPath + ". Matched " + matching + "/" + pixels + " pixels; changed outside the badge: " + changedOutside);
        }
    }

    private static byte[] Png()
    {
        using (var bitmap = new Bitmap(140, 140))
        using (var stream = new MemoryStream())
        {
            using (var graphics = Graphics.FromImage(bitmap)) graphics.Clear(Color.Beige);
            bitmap.Save(stream, ImageFormat.Png);
            return stream.ToArray();
        }
    }

    private static byte[] Zip(byte[] png, bool pdf)
    {
        using (var bytes = new MemoryStream())
        {
            using (var zip = new ZipArchive(bytes, ZipArchiveMode.Create, true))
            {
                using (var stream = zip.CreateEntry("thumbnail.png").Open()) stream.Write(png, 0, png.Length);
                if (pdf) { zip.CreateEntry("original.pdf"); zip.CreateEntry("project.json"); }
            }
            return bytes.ToArray();
        }
    }

    public static void Verify(string hostPath)
    {
        Type provider = Assembly.LoadFrom(hostPath).GetType("Kulinna.Toolkit.Host.DocumentThumbnail", true);
        string art = Path.Combine(Path.GetDirectoryName(hostPath), "Icons", "Files");
        byte[] unnamed = Encoding.UTF8.GetBytes("{\"title\":\"Thumbnail fixture\"}");
        byte[] invoice = Encoding.UTF8.GetBytes("{\"title\":\"Thumbnail fixture\",\"kind\":\"kulinna-invoice-archive\"}");
        Console.WriteLine("Rendering an unnamed invoice archive.");
        using (var plain = Render(provider, unnamed, null, true))
        using (var thumb = Render(provider, invoice, null, true))
            AssertBadge(plain, thumb, Path.Combine(art, "krech-archive.ico"));
        Console.WriteLine("Rendering an embedded PNG in the legacy Code format.");
        byte[] png = Png();
        byte[] embedded = Encoding.UTF8.GetBytes("{\"explorerThumbnail\":\"data:image/png;base64," + Convert.ToBase64String(png) + "\"}");
        using (var plain = Render(provider, embedded, "example.txt", true))
        using (var thumb = Render(provider, embedded, @"C:\fixture\example.kulinnacode", true))
            AssertBadge(plain, thumb, Path.Combine(art, "kcode.ico"));
        Console.WriteLine("Rendering the embedded PNG in an unnamed PDF project archive.");
        using (var plain = Render(provider, Zip(png, false), null, true))
        using (var thumb = Render(provider, Zip(png, true), null, true))
            AssertBadge(plain, thumb, Path.Combine(art, "kpdf.ico"));
        Console.WriteLine("Verifying that malformed content declines the thumbnail.");
        Render(provider, Encoding.UTF8.GetBytes("{broken"), "example.kwrite", false);
    }
}
'@
}
[KulinnaExplorerThumbnailProbe]::Verify($hostPath)
Write-Host 'Windows GDI rendered the expected badges for a native alias, an unnamed invoice archive and a PDF project. A damaged document declined a thumbnail.'
