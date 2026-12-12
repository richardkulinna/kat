// Test the actual popup with a local fixture standing in for Chromium activeTab.
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
 const p=await browser.newPage();
 const site="https://fixture.invalid/";
 const outside=[];
 await p.route("**/*",route=>{
   const url=route.request().url();
   if(!url.startsWith(site+"popup.")){outside.push(url);return route.abort();}
   const name=url.slice(site.length);
   return route.fulfill({body:readFileSync(new URL("./references-extension/"+name,import.meta.url)),contentType:{"popup.html":"text/html","popup.js":"text/javascript","popup.css":"text/css"}[name]});
 });
 await p.addInitScript(()=>{
   if(top!==window)return;
   chrome.tabs={query:async()=>[{id:1}]};
   chrome.scripting={executeScript:async({func})=>{
     document.head.insertAdjacentHTML("beforeend",'<meta name="citation_title" content="Hafen"><meta name="citation_author" content="Wolff, Nora"><meta name="citation_doi" content="10.1234/abc"><meta name="citation_date" content="2022-01-01">');
     history.replaceState(null,"","/article?secret=test#id");
     const result=func();
     return [{result}];
   }};
 });
 await p.goto(site+"popup.html");
 p.setDefaultTimeout(10000);
 await p.waitForSelector("button:enabled");
 const [download]=await Promise.all([p.waitForEvent("download"),p.getByRole("button").click()]);
 const ris=readFileSync(await download.path(),"utf8");
 assert.match(ris,/AU  - Wolff, Nora/);
 assert.match(ris,/TI  - Hafen/);
 assert.match(ris,/DO  - 10.1234\/abc/);
 assert.match(ris,/PY  - 2022/);
 assert.doesNotMatch(ris,/secret|#id/);
 assert.deepEqual(outside,[]);
 console.log("Popup metadata, RIS download, URL privacy and no third-party requests passed.");
} finally { await browser.close(); }
