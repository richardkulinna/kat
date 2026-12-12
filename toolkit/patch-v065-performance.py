"""Load the embedded PDF worker once, on first use, including offline."""

import ast
import base64
import hashlib
import zlib


def change(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Unexpected startup anchor: {old[:70]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    # The pinned 0.21.1 source contains a single-quoted JS string whose
    # escapes are also valid Python string escapes. Verify the decoded bytes
    # against the original worker blob from Chromium before packaging.
    start = bundle.index("var vNe,wNe=K(()=>{vNe=")
    end = bundle.index("'});var bNe,fhe,Tc,x3=", start) + 1
    literal = bundle[start + len("var vNe,wNe=K(()=>{vNe="):end]
    worker = ast.literal_eval(literal).encode("utf-8")
    if hashlib.sha256(worker).hexdigest() != "1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa":
        raise ValueError("Unexpected embedded PDF worker bytes")
    compressor = zlib.compressobj(9, wbits=-15)
    packed = base64.b64encode(compressor.compress(worker) + compressor.flush()).decode("ascii")
    # Keep binary data out of the editor's script. The HTML remains completely
    # standalone. Nm/ire initialize and use the bundled fflate raw inflater.
    before, script, whitespace = header.rpartition("<script>")
    if not script or whitespace.strip() or "function ire(t,e){return cwt(t,{i:2}" not in bundle:
        raise ValueError("Missing Toolkit script or bundled inflater")
    header = before + '<script type="application/octet-stream" id="toolkit-pdf-worker">' + packed + '</script>\n' + script + whitespace
    loader = '''function toolkitPdfWorkerBytes(){
  const packed = document.getElementById("toolkit-pdf-worker").textContent;
  let bytes;
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(packed);
  else {
    const binary = atob(packed);
    bytes = new Uint8Array(binary.length);
    for (let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
function toolkitPdfWorkerURL(){
  Nm();
  return URL.createObjectURL(new Blob([ire(toolkitPdfWorkerBytes())], {type:"text/javascript"}));
}
async function toolkitInflatePdfWorker(){
  const stream = new Blob([toolkitPdfWorkerBytes()]).stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Blob([await new Response(stream).arrayBuffer()], {type:"text/javascript"});
}'''
    # Also keep the notice readable without unpacking the worker.
    notice = worker[:worker.index(b"*/") + 2].decode("utf-8")
    bundle = bundle[:start] + notice + "\n" + loader + bundle[end + len("});"):]
    bundle = change(bundle, 'gNe();wNe();sf.workerSrc=URL.createObjectURL(new Blob([vNe],{type:"text/javascript"}));', 'gNe();')
    # An explicit workerSrc override (including "") must still win.
    bundle = change(bundle, 'sf=class{static#e=null;static#t=[];static#n="";static#r="";',
                    'sf=class{static#e=null;static#t=[];static#n="";static#r;')
    bundle = change(bundle, 'static get workerSrc(){return this.#r}',
                    '''static get workerSrc(){return this.#r??=toolkitPdfWorkerURL()}
static #toolkitWorker;
static async prepareToolkitWorker(){
  if (this.#r !== undefined || typeof DecompressionStream !== "function") return;
  try {
    const blob = await (this.#toolkitWorker ??= toolkitInflatePdfWorker());
    this.#r ??= URL.createObjectURL(blob);
  } catch { /* Older engines use the synchronous bundled inflater in workerSrc. */ }
}''')
    # Decode in parallel with the initial file read. Keep the existing
    # generation check after both operations so that a closed file stays closed.
    bundle = change(bundle,
                    'let n=this.#o,r=new Uint8Array(await e.slice(0,bNe).arrayBuffer());if(n!==this.#o)return 0;',
                    'let n=this.#o,[first]=await Promise.all([e.slice(0,bNe).arrayBuffer(),sf.prepareToolkitWorker()]),r=new Uint8Array(first);if(n!==this.#o)return 0;')
    return header, bundle
