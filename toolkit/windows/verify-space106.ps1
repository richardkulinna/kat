param([Parameter(Mandatory = $true)][string]$HostAssembly)
$ErrorActionPreference = 'Stop'
$assembly = [Reflection.Assembly]::LoadFrom((Resolve-Path $HostAssembly).Path)
$type = $assembly.GetType('Kulinna.Toolkit.Host.DocumentFiles', $true)
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;

public static class Space106Fixture {
    const BindingFlags Flags = BindingFlags.Static | BindingFlags.NonPublic;
    public static void Check(Type host, string root) {
        string target = Path.Combine(root,"test.kproject");
        string staged = Path.Combine(root,"test.part");
        File.WriteAllText(target,"original");
        File.WriteAllText(staged,"partial");
        var length = (Action<string,long>)host.GetMethod("CheckLength106",Flags).CreateDelegate(typeof(Action<string,long>));
        var publish = (Action<string,string,bool,Action>)host.GetMethod("PublishFile106",Flags).CreateDelegate(typeof(Action<string,string,bool,Action>));
        try {
            length(staged,524288000);
            throw new Exception("Short download accepted");
        } catch (IOException) {}
        if(File.ReadAllText(target)!="original")throw new Exception("Original was changed");
        // Simulate history storage failure after a successfully flushed 500 MiB download.
        var block = new byte[524288];
        using (var file = File.Create(staged)) {
            for(int i=0;i<1000;i++) {
                block[0]=(byte)(i%251);
                file.Write(block,0,block.Length);
            }
            file.Flush(true);
        }
        using(var proc=Process.GetCurrentProcess()) {
            long before = proc.PrivateMemorySize64;
            long during = 0;
            length(staged,524288000);
            try {
                publish(staged,target,true,delegate {
                    proc.Refresh();
                    during = proc.PrivateMemorySize64;
                    throw new IOException("ERROR_DISK_FULL",unchecked((int)0x80070070));
                });
                throw new Exception("Metadata failure ignored");
            } catch (IOException e) {
                if(e.InnerException==null || e.InnerException.HResult!=unchecked((int)0x80070070)) throw;
            }
            string[] backups=Directory.GetFiles(root,"Sicherung-*.kproject");
            if(backups.Length!=1 || File.ReadAllText(backups[0])!="original")throw new Exception("Missing original checkpoint");
            using(var file=File.OpenRead(target)) {
                if(file.Length!=524288000)throw new Exception("Missing new version");
                for(int i=0;i<1000;i++) {
                    file.Position=i*524288;
                    if(file.ReadByte()!=i%251)throw new Exception("Incorrect payload");
                }
            }
            Console.WriteLine("Native commit private bytes before={0}, inside={1}, delta={2}",before,during,during-before);
            File.WriteAllText(staged,"confirmed");
            publish(staged,target,true,delegate {});
            if(File.ReadAllText(target)!="confirmed" || Directory.GetFiles(root,"Sicherung-*").Length!=1)
                throw new Exception("Checkpoint cleanup failed");
        }
    }
}
'@
$root = Join-Path ([IO.Path]::GetTempPath()) ('KulinnaSpace106-' + [Guid]::NewGuid().ToString('N'))
try {
    [void][IO.Directory]::CreateDirectory($root)
    [Space106Fixture]::Check($type,$root)
    Write-Host 'PASS truncated download, ERROR_DISK_FULL on history commit, recovery and subsequent save.'
} finally {
    if (Test-Path -LiteralPath $root) { Remove-Item -LiteralPath $root -Recurse -Force }
}
