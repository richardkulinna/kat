type Transform={rotation:number};
interface Page {
 drawText(text:string,options:object):void;
 drawLine(options:object):void;
 drawRectangle(options:object):void;
 drawImage(image:unknown,options:object):void;
}
type Operation={x:number;y:number;width:number;height:number;transform?:Transform} & (
 | {kind:"text";text:string;size:number;bold:boolean;font:string;color:string}
 | {kind:"rule";deltaY?:number;thickness:number;dash?:number[];color:string}
 | {kind:"cell-fill";color:string}
 | {kind:"art";image:unknown;opacity:number}
 | {kind:"watermark"|"logo"}
);
export function paint(pdf:{addPage(size:number[]):Page},plan:{pages:Operation[][]},faces:Record<string,{bold:unknown;normal:unknown}>,companyLogo:unknown,watermark:unknown,rgb:unknown,degrees:(degrees:number)=>unknown,toolkitInvoicePage:{width:number;height:number},toolkitInvoicePoint:(x:number,y:number,t?:Transform)=>[number,number],toolkitInvoicePdfColor:(rgb:unknown,color:string)=>unknown) {
  for (const operations of plan.pages) {
    const {width: pageWidth, height: pageHeight} = toolkitInvoicePage;
    const page = pdf.addPage([pageWidth, pageHeight]);
    for (const operation of operations) {
      const {x, y, width, height, transform} = operation;
      const [left, top] = toolkitInvoicePoint(x, y, transform);
      const rotate = degrees(-(transform?.rotation ?? 0));
      if (operation.kind === "text") {
        page.drawText(operation.text, {x: left, y: pageHeight - top, size: operation.size, rotate,
          font: faces[operation.font][operation.bold ? "bold" : "normal"], color: toolkitInvoicePdfColor(rgb, operation.color)});
      } else if (operation.kind === "rule") {
        const [right, endY] = toolkitInvoicePoint(x + width, y + (operation.deltaY ?? 0), transform);
        page.drawLine({start: {x: left, y: pageHeight - top}, end: {x: right, y: pageHeight - endY},
          thickness: operation.thickness, color: toolkitInvoicePdfColor(rgb, operation.color),
          ...(operation.dash && {dashArray:operation.dash})});
      } else if (operation.kind === "cell-fill") {
        const [boxX,boxY] = toolkitInvoicePoint(x,y + height,transform);
        page.drawRectangle({x:boxX,y:pageHeight - boxY,width,height,rotate,color:toolkitInvoicePdfColor(rgb,operation.color)});
      } else {
        const image = operation.kind === "art" ? operation.image : operation.kind === "watermark" ? watermark : companyLogo;
        const [imageX, imageY] = toolkitInvoicePoint(x, y + height, transform);
        page.drawImage(image, {x: imageX, y: pageHeight - imageY, width, height, rotate,
          ...(operation.kind === "art" && {opacity:operation.opacity})});
      }
    }
  }
}
