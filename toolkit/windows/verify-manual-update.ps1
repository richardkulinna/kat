param(
    [Parameter(Mandatory = $true)][Reflection.Assembly]$HostAssembly,
    [Parameter(Mandatory = $true)][string]$AppHtml,
    [Parameter(Mandatory = $true)][string]$Cache,
    [Parameter(Mandatory = $true)][Version]$Version
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
Add-Type -ReferencedAssemblies 'System.Net.Http.dll' -TypeDefinition @'
using System.Collections.Concurrent;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

public sealed class ToolkitManualProbe : HttpMessageHandler
{
    public const string ManualUrl = "https://tools.kulinna.art/toolkit/updates/windows.json";
    public bool Redirect;
    public string Body = "";
    public readonly ConcurrentQueue<string> Requests = new ConcurrentQueue<string>();

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        string url = request.RequestUri.AbsoluteUri;
        Requests.Enqueue(url);
        var response = new HttpResponseMessage(HttpStatusCode.NotFound) { RequestMessage = request };
        if (url == ManualUrl)
        {
            response.StatusCode = Redirect ? HttpStatusCode.Redirect : HttpStatusCode.OK;
            if (Redirect) response.Headers.Location = new System.Uri("https://example.invalid/windows.json");
            response.Content = new StringContent(Body, Encoding.UTF8, "application/json");
        }
        else if (url == "https://tools.kulinna.art/toolkit/updates/latest.json")
        {
            response.StatusCode = HttpStatusCode.OK;
            response.Content = new StringContent("{\"tag_name\":\"v0.21.1\",\"assets\":[]}", Encoding.UTF8, "application/json");
        }
        return Task.FromResult(response);
    }
}
'@

$serviceType = $HostAssembly.GetType('Kulinna.Toolkit.Host.UpdateService', $true)
$member = [Reflection.BindingFlags]'Instance, Public, NonPublic'
$constructor = $serviceType.GetConstructors($member)[0]
$entry = $serviceType.GetMethod('GetEntryFile', $member)
$handle = $serviceType.GetMethod('HandleMessageAsync', $member)
$release = [Version]::new($Version.Major, $Version.Minor, $Version.Build + 1)

function Check-ManualVersion([string]$Body, [string]$ExpectedState, [string]$ExpectedVersion, [switch]$Redirect, [switch]$UsesLegacyFeed) {
    $handler = [ToolkitManualProbe]::new()
    $handler.Body = $Body
    $handler.Redirect = $Redirect.IsPresent
    $client = [System.Net.Http.HttpClient]::new($handler)
    try {
        $service = $constructor.Invoke([object[]]@($Cache, $client, $null, $null, $null))
        $null = $entry.Invoke($service, @($AppHtml))
        $request = '{"type":"kulinna.update","action":"check","requestId":"manual-probe"}'
        $reply = $handle.Invoke($service, @($request)).GetAwaiter().GetResult() | ConvertFrom-Json
        if ($reply.state -ne $ExpectedState -or $reply.version -ne $ExpectedVersion) {
            throw "Unexpected update status $($reply.state) for $ExpectedVersion, received $($reply.version)."
        }
        $requests = @($handler.Requests.ToArray())
        if ($requests.Count -lt 1 -or $requests[0] -ne [ToolkitManualProbe]::ManualUrl) {
            throw 'The first-party Windows version was not checked first.'
        }
        if (!$UsesLegacyFeed) {
            $extra = @($requests | Select-Object -Skip 1)
            $manifest = "https://tools.kulinna.art/toolkit/components/v$ExpectedVersion/manifest.json"
            if (($ExpectedState -eq 'manual-available' -and ($extra.Count -ne 1 -or $extra[0] -ne $manifest)) -or
                ($ExpectedState -ne 'manual-available' -and $extra.Count)) {
                throw 'A version check accessed more than the valid version and optional component manifest.'
            }
        }
        if ($requests -contains 'https://example.invalid/windows.json' -or ($requests -match '\.(exe|zip|gz)$')) {
            throw 'A release check attempted to access an unapproved site or download a package.'
        }
        if (Test-Path -LiteralPath $Cache) { throw 'A manual version check wrote to the update cache.' }
    } finally {
        $client.Dispose()
    }
}

Check-ManualVersion ('{"version":"' + $release.ToString(3) + '","url":"https://example.invalid/windows.json"}') 'manual-available' $release.ToString(3)
Check-ManualVersion ('{"version":"' + $Version.ToString(3) + '"}') 'current' $Version.ToString(3)
Check-ManualVersion '{"version":"0.1.0"}' 'current' $Version.ToString(3)
Check-ManualVersion '{"version":"0.30.0-rc1"}' 'current' '0.21.1' -UsesLegacyFeed
Check-ManualVersion '{"version":"9.9.9"}' 'current' '0.21.1' -Redirect -UsesLegacyFeed
Write-Host 'Manual Windows discovery reports only a strictly newer version, rejects invalid metadata and redirects, and fetches no package.'
