interface Settings {
  header:unknown;footer:unknown;headerAlignment:string;footerAlignment:string;
  headerDistance:number;footerDistance:number;pageNumbers:boolean;pageNumberStart:number;
  lineNumbers:{distance:number}
}
interface DocumentView {settings:Settings;sheets:HTMLElement}
interface Line {page:number;top:number;number:number|string}
const toolkitWriterSheetPaint = new WeakMap<HTMLElement,unknown[]>();
export function paint(current:DocumentView, count:number, lineNumbers:Line[], ma:()=>unknown, qen:(s:Settings,i:number,n:number)=>HTMLElement) {
  const {settings, sheets} = current;
  const signature = [
    count, settings.header, settings.footer, settings.headerAlignment, settings.footerAlignment,
    settings.headerDistance, settings.footerDistance, settings.pageNumbers, settings.pageNumberStart, ma(),
  ];
  const prior = toolkitWriterSheetPaint.get(sheets);
  if (!lineNumbers.length && prior && prior.every((value, index) => value === signature[index])) return;
  const rendered = Array.from({length:count}, (_, index) => qen(settings, index, count));
  for (const {page, top, number} of lineNumbers) {
    const marker = document.createElement("span");
    marker.className = "writer-line-number";
    marker.textContent = String(number);
    marker.style.top = "calc(var(--page-top) + " + top + "px)";
    marker.style.right = "calc(100% - var(--page-left) + " + settings.lineNumbers.distance + "mm)";
    rendered[page]?.append(marker);
  }
  sheets.replaceChildren(...rendered);
  if (lineNumbers.length) toolkitWriterSheetPaint.delete(sheets);
  else toolkitWriterSheetPaint.set(sheets, signature);
}
