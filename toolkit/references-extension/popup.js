// Runs in Chromium's isolated world only after the user opens the popup.
function collectPage() {
  const values = key => Array.from(document.querySelectorAll('meta[name="'+key+'"],meta[property="'+key+'"]'))
    .slice(0,100).map(el=>el.content.trim().slice(0,600)).filter(Boolean);
  const first = (...keys) => keys.flatMap(values)[0] || "";
  const url = new URL(location.href);
  if (!["http:","https:"].includes(url.protocol)) return null;
  const authors = values("citation_author");
  return {
    title:first("citation_title","og:title","dc.title") || document.title.slice(0,600),
    authors:authors.length ? authors.join("\n") : first("author","dc.creator"),
    year:first("citation_publication_date","citation_date","article:published_time","dc.date").match(/\b\d{4}\b/)?.[0] || "",
    doi:first("citation_doi","prism.doi").replace(/^https?:\/\/doi\.org\//i,""),
    url:url.origin+url.pathname
  };
}
const form=document.querySelector("form");
const statusLine=document.querySelector("[role=status]");
const clean=value=>value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g," ").trim();
form.onsubmit=event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  const fields=[["TI",data.title],...data.authors.split("\n").map(author=>["AU",author]),["PY",data.year],["DO",data.doi],["UR",data.url]];
  const lines=fields.filter(([,v])=>clean(v)).map(([key,v])=>key+"  - "+clean(v));
  const content=["TY  - "+(data.doi.trim()?"JOUR":"ELEC"),...lines,"ER  - ",""].join("\r\n");
  const a=document.createElement("a");
  a.download="quelle.ris";
  a.href=URL.createObjectURL(new Blob([content],{type:"application/x-research-info-systems"}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
(async()=>{
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:collectPage});
    if(!result)throw new Error();
    for(const [key,value] of Object.entries(result))form.elements.namedItem(key).value=value;
    form.querySelector("button").disabled=false;
  } catch {
    statusLine.textContent="Diese Seite kann nicht gelesen werden. Öffne eine normale Webseite in einem Tab.";
  }
})();
