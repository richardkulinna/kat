param(
    [Parameter(Mandatory = $true)][string]$HostExe,
    [Parameter(Mandatory = $true)][Version]$Version,
    [ValidateSet(1,2)][int]$Bridge = 2
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
Add-Type -ReferencedAssemblies 'System.Net.Http.dll' -TypeDefinition @'
using System;
using System.Collections.Concurrent;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

public sealed class ToolkitComponentProbe : HttpMessageHandler
{
    public string Folder;
    public string Current;
    public string Latest;
    public bool CorruptPatch;
    public readonly ConcurrentQueue<string> Requests = new ConcurrentQueue<string>();

    private const BindingFlags Members = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;

    public static object CreateService(Assembly assembly, string cache, HttpClient client)
    {
        Type service = assembly.GetType("Kulinna.Toolkit.Host.UpdateService", true);
        return service.GetConstructors(Members)[0].Invoke(new object[] {cache,client,null,null,null});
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
    $assembly = [Reflection.Assembly]::LoadFrom((Resolve-Path -LiteralPath $HostExe).Path)
    $current = $Version.ToString(3)
    $latest = [Version]::new($Version.Major, $Version.Minor, $Version.Build + 1).ToString(3)
    $bundled = Join-Path $fixture 'index.html'
    $next = Join-Path $fixture 'next.html'
    $components = Join-Path $fixture 'components'
    $random = [Random]::new(700)
    $data = [byte[]]::new(24576)
    $random.NextBytes($data)
    $fixtureHtml = "<meta name=`"kulinna-version`" content=`"$current`"><main>" + [Convert]::ToBase64String($data) + "</main>"
    [IO.File]::WriteAllText($bundled, $fixtureHtml)
    [IO.File]::WriteAllText($next, $fixtureHtml.Replace("content=`"$current`"", "content=`"$latest`"").Replace('<main>',"<main>Updated interface. "))
    & python (Join-Path $PSScriptRoot 'component-package.py') $next $components --baseline $bundled --bridge $Bridge
    if ($LASTEXITCODE) { throw 'Component fixture packaging failed.' }
    $expected = (Get-FileHash -LiteralPath $next).Hash
    foreach ($corrupt in @($false, $true)) {
        $probe = [ToolkitComponentProbe]::new()
        $probe.Folder = $components
        $probe.Current = $current
        $probe.Latest = $latest
        $probe.CorruptPatch = $corrupt
        $cache = Join-Path $fixture "cache-$corrupt"
        $client = [System.Net.Http.HttpClient]::new($probe)
        try {
            $service = [ToolkitComponentProbe]::CreateService($assembly, $cache, $client)
            if ([ToolkitComponentProbe]::Entry($service, $bundled) -ne $bundled) { throw 'Unexpected cached interface before download.' }
            $check = [ToolkitComponentProbe]::Dispatch($service, '{"type":"kulinna.update","action":"check","requestId":"check-fixture"}') | ConvertFrom-Json
            if ($check.state -ne 'available' -or ($probe.Requests.ToArray() -match '\.gz$')) { throw 'Update check downloaded a component prematurely.' }
            $install = '{"type":"kulinna.update","action":"install","requestId":"install-fixture","version":"' + $latest + '"}'
            $stage = [ToolkitComponentProbe]::Dispatch($service, $install) | ConvertFrom-Json
            if ($stage.state -ne 'staged' -or $stage.current -ne $current) { throw "Component stage failed: $($stage.state) $($stage.message)." }
            $requests = @($probe.Requests.ToArray())
            if (!($requests -match '/from-') -or [bool]($requests -match '/interface.gz$') -ne $corrupt) { throw 'Wrong delta/fallback download selection.' }
            $restart = [ToolkitComponentProbe]::Entry($service, $bundled)
            if ($restart -eq $bundled -or (Get-FileHash -LiteralPath $restart).Hash -ne $expected) { throw 'Restart did not activate the exact prepared interface.' }
            [IO.File]::AppendAllText($restart, ' damaged')
            if ([ToolkitComponentProbe]::Entry($service, $bundled) -ne $bundled) { throw 'Damaged cached interface did not fall back to the bundled copy.' }
        } finally { $client.Dispose() }
    }
    Write-Host 'Windows component updater downloaded only the delta, rejected a corrupted delta, fell back to the verified interface, activated only at restart, and rejected a damaged cache.'
} finally { Remove-Item -LiteralPath $fixture -Recurse -Force }
