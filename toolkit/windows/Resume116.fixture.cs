// Offline-only HTTP handler. This file is not compiled into the shipping host.
using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;

namespace Kulinna.Toolkit.Host;
internal sealed class ClosedUpdateProgress
{
    internal ClosedUpdateProgress(string label, int done=0, int size=0) { }
}
internal static class ClosedUpdateRunner
{
    internal static bool NativeStarted { get; set; }
    internal static string Isolated => "-";
}

internal sealed partial class UpdateService
{
    private static void Assert116(bool ok, string detail)
    {
        if (!ok) throw new Exception(detail);
    }
    private sealed class Fixture : HttpMessageHandler
    {
        internal readonly byte[] Data = Enumerable.Range(0,120000).Select(i=>(byte)(i%251)).ToArray();
        internal string Mode = "";
        internal int Calls;
        internal bool First = true;
        internal const int Prefix = 45001;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken token)
        {
            Calls++;
            var offset=req.Headers.Range?.Ranges.Single().From??0;
            var expected=!First && Calls==2 && Mode!="weak" && Mode!="tamper";
            Assert116(offset==(expected?Prefix:0),"Unexpected range "+Mode+" "+offset);
            if(expected)Assert116(req.Headers.IfRange?.EntityTag?.Tag=="\"one\"","Missing If-Range");
            if(Mode=="redirect")return Task.FromResult(new HttpResponseMessage(HttpStatusCode.Redirect){
                RequestMessage=req,Headers={Location=new Uri("https://example.test/not-a-release")}});
            bool tail=offset>0 && Mode!="full";
            var status=tail?(Mode=="416"?416:206):200;
            var payload=First?Data[..Prefix]:tail?Data[Prefix..]:Data.ToArray();
            if((Mode=="bad-tail"&&tail)||Mode=="bad-full")payload[^1]^=1;
            var content=new ByteArrayContent(payload);
            if(tail && Mode=="wrong-size")content.Headers.ContentLength=payload.Length-1;
            if(tail && Mode=="wrong-encoding")content.Headers.ContentEncoding.Add("gzip");
            if(First)content.Headers.ContentLength=Data.Length;
            if(tail)content.Headers.ContentRange=new ContentRangeHeaderValue(
                Mode=="wrong-range"?Prefix+1:Prefix,Data.Length-1,Data.Length);
            var msg=new HttpResponseMessage((HttpStatusCode)status){Content=content,RequestMessage=req};
            msg.Headers.ETag=new EntityTagHeaderValue(tail&&Mode=="changed"?"\"two\"":"\"one\"",Mode=="weak");
            First=false;
            return Task.FromResult(msg);
        }
    }
    // Exercise the real component dispatcher, including replacement of a
    // partially written output. A valid transport hash cannot certify a patch.
    private sealed class Broken119 : HttpMessageHandler
    {
        internal byte[] Delta, Full;
        internal int Calls;
        internal Broken119(byte[] delta, byte[] full) { Delta=delta; Full=full; }
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken token)
        {
            string path=req.RequestUri!.AbsolutePath;
            Calls++;
            Assert116(path.EndsWith(Calls==1 ? "/from-0.109.0.gz" : "/interface.gz"),"Unexpected update route "+path);
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) {
                RequestMessage=req,Content=new ByteArrayContent(Calls==1 ? Delta : Full)
            });
        }
    }

    private static async Task Fallback119(string root)
    {
        static byte[] Pack(byte[] data)
        {
            using var compressed=new MemoryStream();
            using(var zip=new GZipStream(compressed,CompressionMode.Compress,true)) zip.Write(data);
            return compressed.ToArray();
        }
        static string Hash(byte[] bytes)=>Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();
        var oldBytes=Enumerable.Range(0,512).Select(i=>(byte)(i%239)).ToArray();
        var expected=oldBytes.Reverse().ToArray();
        var old=Path.Combine(root,"old119.html");
        var output=Path.Combine(root,"update119.html");
        File.WriteAllBytes(old,oldBytes);
        using var buffer=new MemoryStream();
        using(var writer=new BinaryWriter(buffer,System.Text.Encoding.ASCII,true))
        {
            writer.Write("KTDELTA1"u8);
            writer.Write(expected.Length);
            writer.Write((byte)0); writer.Write(1); writer.Write((byte)42);
            // Deliberately omit the next command after one byte of output.
        }
        var handler=new Broken119(Pack(buffer.ToArray()),Pack(expected));
        using var client=new HttpClient(handler);
        var service=new UpdateService(root,client){running=new Version(0,109,0),runningHtml=old};
        var release=new ComponentRelease{
            version="0.119.0",bridge=5,htmlSize=expected.Length,htmlSha=Hash(expected),
            fullSize=handler.Full.Length,fullSha=Hash(handler.Full),
            patches=new[]{new ComponentPatch{from="0.109.0",baseSha=Hash(oldBytes),size=handler.Delta.Length,sha=Hash(handler.Delta)}}
        };
        var version=new Version(0,119,0);
        using var stop=new CancellationTokenSource();
        stop.Cancel();
        try { await service.FetchComponent(release,version,root,output,stop.Token); throw new Exception("Cancellation ignored"); }
        catch(OperationCanceledException) { }
        Assert116(handler.Calls==0&&!File.Exists(output),"Canceled install wrote files");
        await service.FetchComponent(release,version,root,output,CancellationToken.None);
        Assert116(handler.Calls==2 && File.ReadAllBytes(output).SequenceEqual(expected),"Incorrect component fallback");
        Assert116(File.ReadAllBytes(old).SequenceEqual(oldBytes),"Old component changed during fallback");
        Console.WriteLine("0.109 to 0.119 cancel, truncated patch and verified full replacement OK");
    }

    public static async Task Main()
    {
        var root=Path.Combine(Environment.CurrentDirectory,"fixture");
        Directory.CreateDirectory(root);
        foreach(var mode in new[]{"normal","full","changed","416","wrong-range","wrong-size","wrong-encoding","bad-tail","weak","tamper","bad-full","redirect"})
        {
            string target=Path.Combine(root,"asset116"),url="https://tools.kulinna.art/toolkit/components/v0.116.0/"+mode+".gz";
            var handler=new Fixture{Mode=mode};
            using var client=new HttpClient(handler);
            var digest=Convert.ToHexString(SHA256.HashData(handler.Data)).ToLowerInvariant();
            async Task Attempt(){
                var service=new UpdateService(root,client);
                await service.Download(url,target,handler.Data.Length,digest,CancellationToken.None);
            }
            if(mode=="redirect"){
                try {await Attempt();throw new Exception("Untrusted redirect accepted");}
                catch(InvalidDataException){}
                Console.WriteLine(mode+" OK");continue;
            }
            try {await Attempt();throw new Exception("Accepted partial body");}catch(IOException){}
            if(mode=="tamper"){
                var part=Directory.GetFiles(Path.Combine(root,"Resume116"),"*.part").Single();
                var bytes=File.ReadAllBytes(part);bytes[0]^=1;File.WriteAllBytes(part,bytes);
            }
            if(mode=="bad-full"){
                try {await Attempt();throw new Exception("Corrupt full body accepted");}
                catch(InvalidDataException){}
            }else{
                await Attempt();
                Assert116(File.ReadAllBytes(target).SequenceEqual(handler.Data),"Wrong bytes");
            }
            Assert116(handler.Calls==(mode is "changed" or "416" or "wrong-range" or "wrong-size" or "wrong-encoding" or "bad-tail" or "bad-full" ? 3:2),"call count "+mode);
            Console.WriteLine(mode+" OK");
        }
        await Fallback119(root);
        var mock=new UpdateService(root,new HttpClient(new Fixture()));
        Assert116(!CanStage116,"Unsigned test host requested native installation");
        mock.running=new Version(0,116,0);
        mock.RememberApplied116("full",new Version(0,115,0),mock.running);
        Assert116(mock.Applied116.SequenceEqual(new[]{"full","0.115.0","0.116.0"}),"Missing route");
        mock.running=new Version(0,117,0);
        Assert116(mock.ReadApplied116()[0]=="","Old route leaked");
        Console.WriteLine("route and version OK");
    }
}
