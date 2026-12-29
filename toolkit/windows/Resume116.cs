using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace Kulinna.Toolkit.Host;

internal sealed partial class UpdateService
{
    // Keep at most one recent prefix per asset and original URL. Do not retain
    // redirected, signed URLs. Never execute, unpack or register a partial file.
    private static string CacheKey116(string url, string digest, int size)
    {
        using var sha = SHA256.Create();
        var key = Encoding.UTF8.GetBytes(url + "\n" + digest + "\n" + size.ToString(System.Globalization.CultureInfo.InvariantCulture));
        return BitConverter.ToString(sha.ComputeHash(key)).Replace("-", "").ToLowerInvariant();
    }

    private static bool Strong116(EntityTagHeaderValue? value) =>
        value != null && !value.IsWeak && value.Tag.Length <= 256 && value.Tag != "*" &&
        value.Tag.All(c => c >= 33 && c <= 126);

    private static void Remove116(string path)
    {
        try { File.Delete(path); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    private static string? Validator116(string part, string metadata, int size)
    {
        try
        {
            var data = new FileInfo(part);
            var info = new FileInfo(metadata);
            if (!info.Exists || info.Length > 512 || !data.Exists || data.Length <= 0 || data.Length >= size ||
                (info.Attributes & FileAttributes.ReparsePoint) != 0 || (data.Attributes & FileAttributes.ReparsePoint) != 0 ||
                data.LastWriteTimeUtc < DateTime.UtcNow.AddDays(-7)) return null;
            var fields = File.ReadAllLines(metadata);
            if (fields.Length != 2 || !EntityTagHeaderValue.TryParse(fields[0], out var tag) ||
                !Strong116(tag) || !ComponentHash(fields[1]) || Sha256(part) != fields[1]) return null;
            return tag.Tag;
        }
        catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
    }

    private static void SavePrefix116(string archive, string part, string metadata, int size, EntityTagHeaderValue? tag)
    {
        if (!Strong116(tag)) return;
        try
        {
            var file = new FileInfo(archive);
            if (!file.Exists || file.Length <= 0 || file.Length >= size || (file.Attributes & FileAttributes.ReparsePoint) != 0) return;
            var hash = Sha256(archive);
            Remove116(metadata);
            Remove116(part);
            File.Move(archive, part);
            using var stream = new FileStream(metadata, FileMode.CreateNew, FileAccess.Write, FileShare.None);
            using var writer = new StreamWriter(stream, Encoding.ASCII);
            writer.WriteLine(tag!.Tag);
            writer.WriteLine(hash);
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    private async Task Receive116(string url, string archive, int size, string digest, CancellationToken token)
    {
        if (!ComponentHash(digest) || size <= 0 || size > 256 * 1024 * 1024)
            throw new InvalidDataException("Ungültige Angaben zum Update-Paket.");
        var cache = Directory.CreateDirectory(Path.Combine(Root, "Resume116"));
        if ((cache.Attributes & FileAttributes.ReparsePoint) != 0)
            throw new InvalidDataException("Der Downloadordner ist keine lokale Ablage.");
        string key = CacheKey116(url, digest, size);
        string part = Path.Combine(cache.FullName, key + ".part"), metadata = part + ".etag";
        using var gate = new FileStream(Path.Combine(cache.FullName, "transfer.lock"),
            FileMode.OpenOrCreate, FileAccess.Read, FileShare.None);
        // Keep a delta and its complete fallback, plus a native or manual package.
        int kept = 0;
        foreach (var old in cache.EnumerateFiles("*.part").OrderByDescending(item => item.LastWriteTimeUtc))
        {
            if (!ComponentHash(Path.GetFileNameWithoutExtension(old.Name)) || old.FullName == part) continue;
            if (++kept <= 2 && old.LastWriteTimeUtc >= DateTime.UtcNow.AddDays(-7)) continue;
            Remove116(old.FullName);
            Remove116(old.FullName + ".etag");
        }
        var validator = Validator116(part, metadata, size);
        if (validator == null) { Remove116(part); Remove116(metadata); }
        for (int attempt = 0; attempt < 2; attempt++)
        {
            token.ThrowIfCancellationRequested();
            long offset = validator == null ? 0 : new FileInfo(part).Length;
            using var response = await GetTrusted(url, token, offset, validator);
            int status = (int)response.StatusCode;
            if (status == 403 || status == 404 || status == 408 || status == 429 || status >= 500)
                throw new AssetUnavailableException(status);
            if (response.RequestMessage?.RequestUri?.Scheme != Uri.UriSchemeHttps)
                throw new InvalidDataException("Das Paket muss über HTTPS übertragen werden.");
            var headers = response.Content.Headers;
            var range = headers.ContentRange;
            bool partial = response.StatusCode == HttpStatusCode.PartialContent && offset > 0 &&
                range != null && string.Equals(range.Unit, "bytes", StringComparison.OrdinalIgnoreCase) &&
                range.From == offset && range.To == size - 1 && range.Length == size &&
                Strong116(response.Headers.ETag) && response.Headers.ETag!.Tag == validator;
            bool full = response.StatusCode == HttpStatusCode.OK && !headers.Contains("Content-Range");
            if (!partial && !full)
            {
                if (offset > 0 && (status == 206 || status == 416 || status == 412))
                {
                    Remove116(part); Remove116(metadata); validator = null; continue;
                }
                response.EnsureSuccessStatusCode();
                throw new InvalidDataException("Ungültige Teilantwort des Update-Servers.");
            }
            if (full) offset = 0;
            if ((headers.ContentLength.HasValue && headers.ContentLength.Value != size - offset) ||
                headers.ContentEncoding.Any(value => !string.Equals(value, "identity", StringComparison.OrdinalIgnoreCase)))
            {
                if (partial)
                {
                    Remove116(part); Remove116(metadata); validator = null; continue;
                }
                throw new InvalidDataException("Die Downloadgröße oder Kodierung stimmt nicht mit dem Release überein.");
            }

            using var remote = await response.Content.ReadAsStreamAsync();
            // The component fallback may reuse a previous, rejected archive path.
            if (File.Exists(archive)) File.Delete(archive);
            bool started = false;
            try
            {
                using var output = new FileStream(archive, FileMode.CreateNew, FileAccess.Write, FileShare.None);
                if (partial)
                {
                    using var prefix = new FileStream(part, FileMode.Open, FileAccess.Read, FileShare.Read);
                    await CopyLimited(prefix, output, (int)offset, token);
                    if (output.Length != offset) throw new InvalidDataException("Das gespeicherte Teilstück ist unvollständig.");
                    closedUpdateProgress?.Report(new ClosedUpdateProgress("Download wird fortgesetzt …", (int)offset, size));
                }
                Remove116(metadata); Remove116(part);
                started = true;
                await CopyLimited(remote, output, size - (int)offset, token, closedUpdateProgress == null ? null :
                    received => ReportDownloadProgress((int)offset + received, size));
                if (output.Length != size) throw new IOException("Der Update-Download wurde unterbrochen.");
            }
            catch (Exception error) when (error is IOException || error is HttpRequestException || error is OperationCanceledException)
            {
                if (started) SavePrefix116(archive, part, metadata, size, response.Headers.ETag);
                throw;
            }
            // On a changed representation or damaged resumed asset, retry once
            // from byte zero. Download checks the complete digest on every path.
            if (!partial || Sha256(archive) == digest) return;
            validator = null;
        }
        throw new InvalidDataException("Der Download konnte nicht sicher fortgesetzt werden.");
    }
}
