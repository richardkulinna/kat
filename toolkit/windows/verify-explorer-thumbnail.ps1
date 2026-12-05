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

    private static Rectangle BadgeRect(Size canvas)
    {
        int size = Math.Min(64, Math.Max(6, Math.Min(canvas.Width, canvas.Height) * 22 / 100));
        int padding = Math.Max(1, size / 10);
        return new Rectangle(padding, canvas.Height - size - padding, size, size);
    }

    private static void AssertBadge(Bitmap plain, Bitmap actual, string iconPath)
    {
        if (plain.Size != actual.Size) throw new InvalidOperationException("The badge changed the thumbnail size.");
        Rectangle badge = BadgeRect(plain.Size);
        int size = badge.Width;
        using (var expected = new Bitmap(plain))
        {
            byte[] ico = File.ReadAllBytes(iconPath);
            int entry = -1;
            int nearest = Int32.MaxValue;
            for (int candidate = 6; candidate < 6 + BitConverter.ToUInt16(ico, 4) * 16; candidate += 16)
            {
                int pixelsWide = (ico[candidate] == 0 ? 256 : ico[candidate]);
                int distance = Math.Abs(pixelsWide - size);
                if (distance >= nearest) continue;
                int offset = BitConverter.ToInt32(ico, candidate + 12);
                if (BitConverter.ToUInt64(ico, offset) != 0x0A1A0A0D474E5089UL) continue;
                entry = candidate;
                nearest = distance;
            }
            if (entry < 0) throw new InvalidOperationException("The approved app icon has no PNG frame: " + iconPath);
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
        string art = Path.Combine(Path.GetDirectoryName(hostPath), "Icons");
        byte[] unnamed = Encoding.UTF8.GetBytes("{\"title\":\"Thumbnail fixture\"}");
        byte[] invoice = Encoding.UTF8.GetBytes("{\"title\":\"Thumbnail fixture\",\"kind\":\"kulinna-invoice-archive\"}");
        Console.WriteLine("Rendering an unnamed invoice archive.");
        using (var plain = Render(provider, unnamed, null, true))
        using (var thumb = Render(provider, invoice, null, true))
            AssertBadge(plain, thumb, Path.Combine(art, "invoice.ico"));
        Console.WriteLine("Rendering an embedded PNG in the legacy Code format.");
        byte[] png = Png();
        byte[] embedded = Encoding.UTF8.GetBytes("{\"explorerThumbnail\":\"data:image/png;base64," + Convert.ToBase64String(png) + "\"}");
        using (var plain = Render(provider, embedded, "example.txt", true))
        using (var thumb = Render(provider, embedded, @"C:\fixture\example.kulinnacode", true))
            AssertBadge(plain, thumb, Path.Combine(art, "code.ico"));
        Console.WriteLine("Rendering the embedded PNG in an unnamed PDF project archive.");
        using (var plain = Render(provider, Zip(png, false), null, true))
        using (var thumb = Render(provider, Zip(png, true), null, true))
            AssertBadge(plain, thumb, Path.Combine(art, "pdf.ico"));
        Console.WriteLine("Rendering a local Markdown file and unnamed UTF-16 plain text.");
        Type textProvider = provider.Assembly.GetType("Kulinna.Toolkit.Host.PlainTextThumbnail", true);
        using (var markdown = Render(textProvider, Encoding.UTF8.GetBytes("# Ueberschrift\r\nBetrag und Lieferdatum\r\n"), "example.md", true))
        using (var other = Render(textProvider, Encoding.UTF8.GetBytes("Ein anderer Inhalt\r\nZwei Zeilen\r\n"), "example.md", true))
        using (var plain = new Bitmap(markdown))
        {
            Rectangle badge = BadgeRect(plain.Size);
            using (var graphics = Graphics.FromImage(plain)) graphics.FillRectangle(Brushes.White, badge);
            int ink = 0, differences = 0;
            for (int y = 0; y < badge.Y; y++)
            for (int x = 0; x < plain.Width; x++)
            {
                Color pixel = plain.GetPixel(x, y);
                if (pixel.R < 215 && pixel.G < 215 && pixel.B < 215) ink++;
                if (pixel.ToArgb() != other.GetPixel(x, y).ToArgb()) differences++;
            }
            if (ink < 40 || differences < 40)
                throw new InvalidOperationException("The Markdown preview did not draw the file contents: " + ink + " ink pixels; " + differences + " pixels changed with the input text.");
            Console.WriteLine("Markdown rendered " + ink + " ink pixels and changed " + differences + " pixels when the input changed.");
            AssertBadge(plain, markdown, Path.Combine(art, "code.ico"));
        }
        using (var utf16 = new MemoryStream())
        {
            byte[] bom = Encoding.Unicode.GetPreamble();
            byte[] sample = Encoding.Unicode.GetBytes("Textdatei mit Zeile eins\r\nund Zeile zwei.");
            utf16.Write(bom, 0, bom.Length);
            utf16.Write(sample, 0, sample.Length);
            using (var rendered = Render(textProvider, utf16.ToArray(), null, true)) { }
        }
        Render(textProvider, new byte[] { 137, 80, 78, 71, 0, 3 }, "broken.txt", false);
        Console.WriteLine("Verifying that malformed content declines the thumbnail.");
        Render(provider, Encoding.UTF8.GetBytes("{broken"), "example.kwrite", false);
    }
}
'@
}
[KulinnaExplorerThumbnailProbe]::Verify($hostPath)
Write-Host 'Windows GDI rendered the lower-left app marks and local Markdown and UTF-16 text. Binary and invalid documents declined a thumbnail.'
