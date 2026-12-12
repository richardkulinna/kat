// node school.browser.mjs <built HTML> — local, first-run school workflow.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try {
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.setDefaultTimeout(7500);
  const html=readFileSync(process.argv[2]);
  const site="https://tools.kulinna.art/toolkit/studio/";
  await page.route("**/*",route=>route.request().url()===site
    ?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.goto(site,{timeout:35000});
  const el=selector=>page.locator(selector);
  const key=name=>page.keyboard.press(name);
  const focus=selector=>el(selector+":focus").waitFor();
  const close=async origin=>{
    await key("Escape");
    await el("#kt-hub70").waitFor({state:"detached"});
    await focus("#kt-open-"+origin);
  };
  await el("#kt-tour").getByRole("button",{name:"Alles überspringen"}).click();
  await el("#kt-open-boards").focus();
  await key("ArrowRight");
  await focus("#kt-open-notes");
  await key("Enter");
  const editor="#kt-hub70 textarea";
  await focus(editor);
  const homework="Bio-Referat\n- Quellen sammeln\n- Vortrag üben";
  await page.keyboard.insertText(homework);
  await key("Control+z");
  assert.equal(await el(editor).inputValue(),"");
  await key("Control+y");
  assert.equal(await el(editor).inputValue(),homework);
  await key("Control+s");
  await page.keyboard.insertText(" Tippfehler");
  await key("Control+z");
  assert.equal(await el(editor).inputValue(),homework);
  assert.equal(await el(".nt-status").innerText(),"Lokal gespeichert");
  await el('[data-nt="tasks"]').click();
  await focus("[data-card]");
  assert.equal(await el("[data-card]").count(),2);
  const lane=count=>el(".b70-plane").getByText("In Arbeit · "+count,{exact:true}).waitFor();
  for(const [command,count] of [["ArrowRight",1],["Control+z",0],["Control+y",1]]){
    await key(command);await lane(count);
  }
  await el("#kt-hub70").getByText("Lokal gespeichert",{exact:true}).waitFor();
  await close("notes");
  await page.reload({timeout:35000});
  await el("#kt-open-boards").click();
  await focus("[data-card]");
  await lane(1);
  assert.match(await el("[data-card]:focus").innerText(),/Quellen sammeln/);
  await close("boards");
  await el("#kt-open-notes").click();
  await el('[data-nt="new"]').click();
  await page.keyboard.insertText("Matheaufgaben");
  await key("Control+f");
  await focus('#kt-hub70 input[type="search"]');
  await page.keyboard.insertText("Vortrag");
  await key("Enter");
  await focus(editor);
  assert.equal(await el(editor).inputValue(),homework);
  await close("notes");
  await page.setViewportSize({width:390,height:844});
  for(const [area,target] of [["flow",'select[name="recipe"]'],["forms","select"],["team","h3"]]){
    await el("#kt-open-"+area).click();
    await focus("#kt-hub70 "+target);
    assert.deepEqual(await el("#kt-hub70-close").evaluate(e=>{
      const s=getComputedStyle(e);
      return [s.animationName,s.transitionDuration,s.scrollBehavior];
    }),["none","0s","auto"]);
    await close(area);
  }
  assert.deepEqual(errors,[]);
  console.log("School workflow passed: notes, boards, reload, search and workspace keyboard focus.");
} finally {
  await browser.close();
}
