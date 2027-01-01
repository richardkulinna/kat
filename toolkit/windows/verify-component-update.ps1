[CmdletBinding(DefaultParameterSetName = 'Synthetic')]
param(
    [Parameter(Mandatory = $true, ParameterSetName = 'Synthetic')][string]$HostExe,
    [Parameter(Mandatory = $true, ParameterSetName = 'Published')][string]$BaselineSetup,
    [Parameter(Mandatory = $true, ParameterSetName = 'Published')][ValidatePattern('^[a-fA-F0-9]{64}$')][string]$BaselineSetupSha256,
    [Parameter(Mandatory = $true, ParameterSetName = 'Published')][string]$TargetHtml,
    [Parameter(ParameterSetName = 'Published')][switch]$ExpectIncompatible,
    [Parameter(Mandatory = $true)][Version]$Version,
    [ValidateSet(1,2,3,4,5)][int]$Bridge = 5
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
Add-Type -ReferencedAssemblies 'System.Net.Http.dll' -TypeDefinition @'
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

public sealed class ToolkitComponentProbe : HttpMessageHandler
{
    public string Folder;
    public string Current;
    public string Latest;
    public bool CorruptPatch;
    public bool CorruptFull;
    public bool Incompatible;
    public readonly ConcurrentQueue<string> Requests = new ConcurrentQueue<string>();

    private const BindingFlags Members = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;

    static object[] Args(ConstructorInfo ctor,string cache,HttpClient client){var a=new object[ctor.GetParameters().Length];a[0]=cache;a[1]=client;return a;}
    public static object CreateService(Assembly assembly, string cache, HttpClient client)
    {
        Type service = assembly.GetType("Kulinna.Toolkit.Host.UpdateService", true);
        return service.GetConstructors(Members)[0].Invoke(Args(service.GetConstructors(Members)[0],cache,client));
    }

    public static string Entry(object service, string bundled)
    {
        return (string)service.GetType().GetMethod("GetEntryFile", Members).Invoke(service, new object[] {bundled});
    }

    public static string Dispatch(object service, string request)
    {
        var task = (Task<string>)service.GetType().GetMethod("HandleMessageAsync", Members).Invoke(service, new object[] {request});
        return task.GetAwaiter().GetResult();
    }

    public static bool MatchesRestartReadiness(object service, string requested, bool expected)
    {
        var method = service.GetType().GetMethod("IsPreparedForRestart", Members);
        // The Published mode also verifies hosts released before automatic restart.
        if (method == null) return true;
        var task = (Task<bool>)method.Invoke(service, new object[] {requested});
        return task.GetAwaiter().GetResult() == expected;
    }

    public static bool SupportsClosedUpdate(object service)
    {
        return service.GetType().GetMethod("InstallAfterExit", Members) != null;
    }

    public sealed class ProgressCollector<T> : IProgress<T>
    {
        public readonly List<T> Values = new List<T>();
        public void Report(T value) { Values.Add(value); }
    }

    public static bool InstallClosedUpdate(object service, string bundled, Version target)
    {
        var method = service.GetType().GetMethod("InstallAfterExit", Members);
        var state = method.GetParameters()[2].ParameterType.GetGenericArguments()[0];
        var type = typeof(ProgressCollector<>).MakeGenericType(state);
        var collector = Activator.CreateInstance(type);
        var task = (Task)method.Invoke(service, new object[] {bundled, target, collector});
        task.GetAwaiter().GetResult();
        bool transferred = false;
        foreach (var progress in (System.Collections.IEnumerable)type.GetField("Values").GetValue(collector))
        {
            int received = (int)state.GetProperty("Received", Members).GetValue(progress);
            int total = (int)state.GetProperty("Total", Members).GetValue(progress);
            if (received < 0 || total < received) throw new InvalidDataException("Invalid update progress.");
            transferred |= received > 0;
        }
        return transferred;
    }

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken token)
    {
        const string origin = "https://tools.kulinna.art";
        string url = req.RequestUri.AbsoluteUri;
        Requests.Enqueue(url);
        var response = new HttpResponseMessage(HttpStatusCode.NotFound) { RequestMessage = req };
        if (url == origin + "/toolkit/updates/windows.json")
        {
            response.StatusCode = HttpStatusCode.OK;
            response.Content = new StringContent("{\"version\":\"" + Latest + "\"}", Encoding.UTF8, "application/json");
        }
        else
        {
            string root = origin + "/toolkit/components/v" + Latest + "/";
            if (url == root + "manifest.json" || url == root + "from-" + Current + ".gz" || url == root + "interface.gz")
            {
                string name = url.Substring(root.Length);
                var body = File.ReadAllBytes(Path.Combine(Folder, name));
                if (CorruptPatch && name.StartsWith("from-")) body[0] ^= 1;
                if (CorruptFull && name == "interface.gz") body[0] ^= 1;
                if (Incompatible && name == "manifest.json")
                {
                    var manifest = Regex.Replace(Encoding.UTF8.GetString(body), "\"bridge\"\\s*:\\s*\\d+", "\"bridge\":99");
                    body = Encoding.UTF8.GetBytes(manifest);
                }
                response.StatusCode = HttpStatusCode.OK;
                response.Content = new ByteArrayContent(body);
                response.Content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(
                    name.EndsWith(".json") ? "application/json" : "application/gzip");
            }
        }
        return Task.FromResult(response);
    }
}
'@

$fixture = Join-Path ([IO.Path]::GetTempPath()) ('kat-component-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $fixture
try {
    $current = $Version.ToString(3)
    $bundled = Join-Path $fixture 'index.html'
    $components = Join-Path $fixture 'components'
    if ($PSCmdlet.ParameterSetName -eq 'Published') {
        $baseline = (Resolve-Path -LiteralPath $BaselineSetup).Path
        if ((Get-FileHash -LiteralPath $baseline).Hash -ne $BaselineSetupSha256) {
            throw 'The previously published installer does not match the pinned SHA-256.'
        }
        # The portable ZIP is an assembly resource. Trailing PE data may
        # put the ZIP directory beyond the search range of Python's ZipFile.
        # Read the pinned resource without invoking the setup entry point.
        $setup = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes($baseline))
        $payload = $setup.GetManifestResourceStream('Kulinna.Portable.zip')
        if (!$payload) { throw 'Missing portable archive in published setup.' }
        $zip = Join-Path $fixture 'baseline.zip'
        try {
            $output = [IO.File]::Create($zip)
            try { $payload.CopyTo($output) } finally { $output.Dispose() }
        } finally { $payload.Dispose() }
        $extract = @'
from pathlib import Path
from sys import argv
from zipfile import ZipFile
with ZipFile(argv[1]) as archive:
    for name in archive.namelist():
        if name == "index.html" or (Path(name).name == name and name.endswith((".exe", ".dll"))):
            Path(argv[2], name).write_bytes(archive.read(name))
'@
        $extractScript = Join-Path $fixture 'extract.py'
        [IO.File]::WriteAllText($extractScript, $extract)
        & python $extractScript $zip $fixture
        if ($LASTEXITCODE) { throw 'Published Toolkit host extraction failed.' }
        $HostExe = Join-Path $fixture 'Kulinna.Toolkit.exe'
        $next = (Resolve-Path -LiteralPath $TargetHtml).Path
    } else {
        $latestFixture = [Version]::new($Version.Major, $Version.Minor, $Version.Build + 1).ToString(3)
        $next = Join-Path $fixture 'next.html'
        $random = [Random]::new(700)
        $data = [byte[]]::new(24576)
        $random.NextBytes($data)
        $fixtureHtml = "<meta name=`"kulinna-version`" content=`"$current`"><main>" + [Convert]::ToBase64String($data) + "</main>"
        [IO.File]::WriteAllText($bundled, $fixtureHtml)
        [IO.File]::WriteAllText($next, $fixtureHtml.Replace("content=`"$current`"", "content=`"$latestFixture`"").Replace('<main>',"<main>Updated interface. "))
    }
    $hostPath = (Resolve-Path -LiteralPath $HostExe).Path
    $assembly = if ($PSCmdlet.ParameterSetName -eq 'Published') {
        [Reflection.Assembly]::Load([IO.File]::ReadAllBytes($hostPath))
    } else {
        [Reflection.Assembly]::LoadFrom($hostPath)
    }
    & python (Join-Path $PSScriptRoot 'component-package.py') $next $components --baseline $bundled --bridge $Bridge
    if ($LASTEXITCODE) { throw 'Component fixture packaging failed.' }
    $manifest = Get-Content -Raw -LiteralPath (Join-Path $components 'manifest.json') | ConvertFrom-Json
    $latest = $manifest.version
    if (!$ExpectIncompatible -and -not ($manifest.patches | Where-Object from -eq $current)) {
        throw "The previous interface is not Toolkit $current or the release has no worthwhile delta."
    }
    $expected = (Get-FileHash -LiteralPath $next).Hash
    $cache = Join-Path $fixture "offline"
    $client = [System.Net.Http.HttpClient]::new()
    $live = [ToolkitComponentProbe]::CreateService($assembly, (Join-Path $fixture "live"), $client)
    if ((Get-FileHash repair.zip).Hash -ne "55f4b3d0b3147e978b8a5e28679eb436982324f30a54c18a6ecbe424b49ebfe9"){throw 'zip'}
    Expand-Archive repair.zip (Join-Path $fixture "live")
    if ((Get-FileHash ([ToolkitComponentProbe]::Entry($live, $bundled))).Hash -ne '3bfddbb17c427786b1fa54647cc9350956a2b3dc7317676ad85091afc22f39fb'){throw 'prior'}
    $check = [ToolkitComponentProbe]::Dispatch($live, '{"type":"kulinna.update","action":"check","requestId":"check-fixture"}') | ConvertFrom-Json
    if ($check.state -ne 'available' -or $check.version -ne '0.129.0'){throw 'No offer'}
    [ToolkitComponentProbe]::InstallClosedUpdate($live,$bundled,[version]"0.129.0")
    if ((Get-FileHash ([ToolkitComponentProbe]::Entry($live, $bundled))).Hash -ne $expected){throw 'Wrong target'}
    Write-Host "Live update from repair to 0.129 succeeded"
    Expand-Archive -LiteralPath offline.zip -DestinationPath $cache
    $offline = [ToolkitComponentProbe]::CreateService($assembly, $cache, $client)
    $entry = [ToolkitComponentProbe]::Entry($offline, $bundled)
    if ((Get-FileHash $entry).Hash -ne $expected) { throw 'Offline cache failed' }
    Write-Host "Verified offline cache"
} finally { Remove-Item -LiteralPath $fixture -Recurse -Force }
