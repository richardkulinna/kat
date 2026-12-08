import {readFile, writeFile} from "node:fs/promises";

// Generate the first-view UI assets from the built, local Toolkit document.
const [htmlPath = "toolkit/kulinna-toolkit.html", outputPath = "toolkit/template-posters.json"] = process.argv.slice(2);
const {chromium} = await import(process.env.KULINNA_PLAYWRIGHT_MODULE || "playwright");
const anchor = "var VY=Iqe(";
const pageUrl = "https://toolkit-poster.invalid/";
const captureBridge = `
globalThis.toolkitTemplatePosterCapture = {
  records: () => Object.entries(DV).flatMap(([area, entries]) => entries.map(({id}) => [area, id])),
  async draw(area, id) {
    const record = DV[area].find(item => item.id === id);
    const dialog = document.getElementById("template-library");
    let frame = document.getElementById("toolkit-poster-capture");
    if (!frame) {
      for (const child of dialog.children) child.hidden = true;
      frame = toolkitPreviewElement("button", "template-choice");
      frame.id = "toolkit-poster-capture";
      frame.style.cssText = "width:416px;height:234px;padding:0;border:0;border-radius:0;display:block";
      dialog.append(frame);
      dialog.showModal();
    }
    toolkitSetTemplateWorkspace(frame, area);
    const media = toolkitPreviewElement("div", "toolkit-preview-media");
    toolkitSetTemplateWorkspace(media, area);
    media.style.cssText = "height:234px;border:0;background:#f3f5f7";
    const poster = toolkitPreviewElement("div", "toolkit-preview-poster");
    frame.replaceChildren(media);
    media.append(poster);
    if (area === "slides") {
      poster.classList.add("toolkit-preview-slide");
      wqe(nje(id, null), poster, 0, false);
    } else if (area === "writer") {
      poster.append(await toolkitWriterTemplateContent(record));
    } else if (area === "data") {
      const grid = await toolkitTemplateDataGrid(record);
      grid.style.minHeight = "100%";
      poster.append(grid);
    } else if (area === "references") {
      poster.append(await toolkitTemplateSourceList(record));
    } else if (area === "text") {
      const code = toolkitPreviewElement("pre", "", (await (await record.create(null)).text()).slice(0, 3600));
      poster.classList.add("toolkit-preview-code");
      poster.append(code);
    } else {
      const image = toolkitPreviewImage(await toolkitTemplateImage(area, record));
      if (area === "invoice") Object.assign(image.style, {width:"84%", height:"auto", marginInline:"auto"});
      poster.append(image);
    }
    await Promise.all([...poster.querySelectorAll("img")].map(image => image.decode()));
    await document.fonts.ready;
  },
};
`;
const html = await readFile(htmlPath, "utf8");
if (!html.includes(anchor)) throw new Error("Vorlagen-Galerie fehlt im gebauten HTML.");

const browser = await chromium.launch({
  ...(process.env.KULINNA_CHROMIUM && {executablePath: process.env.KULINNA_CHROMIUM}),
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext({locale: "de-DE", reducedMotion: "reduce",
    viewport: {width: 1220, height: 900}, deviceScaleFactor: 1});
  await context.route("**/*", route => route.request().url() === pageUrl
    ? route.fulfill({body: html.replace(anchor, captureBridge + "\n" + anchor), contentType: "text/html"})
    : route.abort());
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date("2026-12-16T12:00:00Z"));
  await page.goto(pageUrl, {waitUntil: "domcontentloaded"});
  await page.waitForFunction(() => !document.documentElement.hasAttribute("data-toolkit-booting"));
  const records = await page.evaluate(() => toolkitTemplatePosterCapture.records());
  if (!records.length) throw new Error("Keine Vorlagen gefunden.");
  const posters = {};
  for (const [area, id] of records) {
    await page.evaluate(([workspace, record]) => toolkitTemplatePosterCapture.draw(workspace, record), [area, id]);
    const png = await page.locator("#toolkit-poster-capture .toolkit-preview-poster").screenshot({animations: "disabled"});
    const source = await page.evaluate(async data => {
      const image = new Image();
      image.src = "data:image/png;base64," + data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", .78);
    }, png.toString("base64"));
    if (!source.startsWith("data:image/webp;")) throw new Error("WebP fehlt für " + id);
    posters[area + "/" + id] = source;
  }
  await writeFile(outputPath, JSON.stringify(posters, null, 2) + "\n");
  console.log(`${records.length} Vorschaubilder · ${outputPath}`);
} finally {
  await browser.close();
}
