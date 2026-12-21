// Exercise the native updater's unmodified WinVerifyTrust policy. A real signature
// from an untrusted key must fail even when both packages have the same publisher.
using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using Kulinna.Toolkit;

if (!OperatingSystem.IsWindows() || args.Length != 1)
    throw new PlatformNotSupportedException("Run verify-test-signature.ps1 on Windows with the SDK installed.");

var folder = Directory.CreateTempSubdirectory("toolkit-signature-");
try
{
    var current = Path.Combine(folder.FullName, "current.dll");
    var candidate = Path.Combine(folder.FullName, "candidate.dll");
    foreach (var target in new[] {current, candidate})
        File.Copy(Assembly.GetExecutingAssembly().Location, target);

    using var key = RSA.Create(2048);
    var request = new CertificateRequest("CN=Toolkit disposable CI fixture", key,
        HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
    request.CertificateExtensions.Add(new X509BasicConstraintsExtension(false, false, 0, true));
    request.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.DigitalSignature, true));
    request.CertificateExtensions.Add(new X509EnhancedKeyUsageExtension(
        new OidCollection { new Oid("1.3.6.1.5.5.7.3.3") }, true));
    var now = DateTimeOffset.UtcNow;
    using var cert = request.CreateSelfSigned(now.AddMinutes(-5), now.AddMinutes(15));
    var pfx = Path.Combine(folder.FullName, "fixture.pfx");
    var secret = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    File.WriteAllBytes(pfx, cert.Export(X509ContentType.Pfx, secret));
    var command = new ProcessStartInfo(args[0]) { UseShellExecute = false };
    foreach (var value in new[] {"sign", "/fd", "SHA256", "/f", pfx, "/p", secret, current, candidate})
        command.ArgumentList.Add(value);
    using var signer = Process.Start(command) ?? throw new IOException("SignTool could not start.");
    if (!signer.WaitForExit(30000) || signer.ExitCode != 0)
        throw new IOException("SignTool failed to sign test fixtures.");
    File.Delete(pfx);
    foreach (var output in new[] {current, candidate})
    {
        using var embedded = X509Certificate.CreateFromSignedFile(output);
        if (!embedded.Equals(cert)) throw new InvalidDataException("Unexpected Authenticode signer.");
    }
    try
    {
        NativeTrust.SamePublisher(current, candidate);
        throw new InvalidOperationException("Untrusted self-signed packages were accepted.");
    }
    catch (InvalidDataException)
    {
        Console.WriteLine("Two Authenticode test signatures confirmed. NativeTrust rejected the untrusted publisher.");
    }
}
finally
{
    folder.Delete(true);
}
