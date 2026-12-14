using System.Runtime.InteropServices;
using System.Text.Json;
using System.Diagnostics;

if (OperatingSystem.IsLinux())
    NativeLibrary.SetDllImportResolver(typeof(DocumentIndex).Assembly,
        (name, _, _) => name == "winsqlite3.dll" ? NativeLibrary.Load("libsqlite3.so.0") : IntPtr.Zero);
var root = Directory.CreateTempSubdirectory("index85-").FullName;
try
{
    static void Require(bool ok) { if (!ok) throw new Exception("Index test failed"); }
    const string input = """[["A",100],["📂",300],["C",300]]""";
    void Fail() => throw new IOException("simulated disk failure");
    Require(DocumentIndex.Read("A",input,root,Fail) == null);
    Require(DocumentIndex.Read("A",input,root)!.SequenceEqual(new[]{1,2,0}));
    var file = Directory.GetFiles(root,"*.sqlite").Single();
    var backup = File.ReadAllBytes(file);
    Require(System.Text.Encoding.UTF8.GetString(backup).Contains("migration_backup"));
    Require(DocumentIndex.Read("A","[[\"X\",2]]",root,Fail) == null);
    Require(File.ReadAllBytes(file).SequenceEqual(backup));
    Require(DocumentIndex.Read("A",input,root,Fail)!.SequenceEqual(new[]{1,2,0}));
    Require(DocumentIndex.Read("A","[[\"X\",2],[\"X\",3]]",root) == null);
    Require(DocumentIndex.Read("A","[[]]",root) == null);
    Require(DocumentIndex.Read("B","[]",root)!.Length == 0);
    Require(Directory.GetFiles(root,"*.sqlite").Length == 2);
    var sample = JsonSerializer.Serialize(Enumerable.Range(0,5000).Select(i => new object[]{Guid.NewGuid(),i}));
    var watch = Stopwatch.StartNew();
    Require(DocumentIndex.Read("A",sample,root)!.SequenceEqual(Enumerable.Range(0,5000).Reverse()));
    var cold = watch.Elapsed.TotalMilliseconds;
    watch.Restart();
    Require(DocumentIndex.Read("A",sample,root,Fail)!.Length == 5000);
    Console.WriteLine($"5000 records: import {cold:F1} ms, cached query {watch.Elapsed.TotalMilliseconds:F1} ms. Rollback OK.");
}
finally { Directory.Delete(root,true); }
