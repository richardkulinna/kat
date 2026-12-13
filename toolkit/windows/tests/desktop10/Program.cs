using Kulinna.Toolkit.Host;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Web.Script.Serialization;

var json = new JavaScriptSerializer { MaxJsonLength = 1000 };
var input = json.Serialize(new { dirtyCount = 1, activated = 1723999999000L, documents = new[] {new {title = "Prüfung", active = true}} });
var state = json.Deserialize<Dictionary<string, object>>(input);
if (state["dirtyCount"] is not 1 || state["activated"] is not 1723999999000L ||
    state["documents"] is not object[] {Length: 1} items ||
    items[0] is not Dictionary<string, object> doc || doc["active"] is not true || doc["title"] is not "Prüfung")
    throw new Exception("JSON bridge returned an incompatible type.");
try { json.DeserializeObject(new string('1', 1001)); throw new Exception("Size limit missing."); }
catch (ArgumentException) { }
try { json.DeserializeObject("{"); throw new Exception("Invalid JSON accepted."); }
catch (ArgumentException) { }
using var release = new ManualResetEventSlim();
using var started = new ManualResetEventSlim();
var writes = new List<int>();
LayoutWriter.Schedule(() => { started.Set(); release.Wait(); writes.Add(0); });
if (!started.Wait(TimeSpan.FromSeconds(5))) throw new Exception("Layout writer stalled.");
for (var index = 1; index <= 100; index++)
{
    int snapshot = index;
    LayoutWriter.Schedule(() => writes.Add(snapshot));
}
release.Set();
LayoutWriter.Flush();
LayoutWriter.Schedule(() => writes.Add(101));
LayoutWriter.Flush();
if (string.Join(",", writes) != "0,100,101") throw new Exception("Unexpected layout sequence.");
Console.WriteLine("Typed bridge messages, size limits, layout coalescing, shutdown and subsequent writes passed.");
