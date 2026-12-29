"""Linked standards review in Design, Present and invoice templates."""
import sys,runpy
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if "function plan125(" not in source:
    i=source.index('id="team-standards"')
    source="".join(runpy.run_path(str(Path(__file__).with_name('patch-v125-profiles.py')))["apply"](source[:i],source[i:]))
if '--legacy' in sys.argv:
    script=Path(__file__).with_name('invoice-102.browser.py').read_text().replace('src=Path(sys.argv[1]).read_text()','src=source')
    sys.argv=sys.argv[:2]+[str(out/'legacy')]
    exec(script);sys.exit()
anchor="  function paymentEvents(record) { return record.paymentEvents ?? []; }"
assert source.count(anchor)==1
source=source.replace(anchor,r'''
window.bill125={
 async add(){await UY.invoice; us("invoice");await load();selectSection("templates");editMaster("templates")},
 list:()=>available("templates"),
 async issue(){
   const form={...toolkitInvoiceTemplateForm("studio"),invoiceLayout:this.layout()};
   const fixed={id:"test-125",revision:1,modified:Date.now(),title:"Beleg 125",form,
      issue:{number:"TEST-125",gross:100,date:"2026-04-04"}};
   await write(s=>({...s,records:[...s.records,fixed]}));
 },
 issued:()=>JSON.stringify(register.records.filter(r=>r.issue)),
 layout:()=>targets125("brand125","invoice-template",document.querySelector("#invoice-panel-templates .invoice-standard-open") ?
 invoiceEditors125.get(document.querySelector("#invoice-panel-templates .invoice-standard-open").parentElement)?.id : null)[0]?.read()
};
'''+anchor)
anchor="function Kot(){toolkitWriter"
assert source.count(anchor)==1
source=source.replace(anchor,r'''
window.qa125={
 brand(alt){
   const profile=Xr({id:'brand125',name:'Kultur am Meer',basis:alt?'digital':'warm',headingFont:alt?'Montserrat':'Inter',
       bodyFont:alt?'Inter':'Georgia',subtitleFont:alt?'Montserrat':'Inter',revision:alt?'2.0':'1.0'});
   Ca={profiles:[profile],activeId:'brand125'};localStorage.setItem(Pne,JSON.stringify(Ca));vs.dispatchEvent(new Event('change'));
   return profile;
 },
 seed(area){
    const profile=this.brand(false);
    Rne(area).apply(profile);
    if(area==='design'){
      const d=Re.document;
      const l=d.layers.find(l=>l.type==='text');
      const layers=d.layers.map(v=>v===l?{...v,fill:'#79439d',font:'Courier New'}:v);
      ec({...d,layers,otherArtboards:[{...Dje(d),artboardId:'other125',artboardLabel:'Rückseite'}]});
    }else{
      en(()=>{
        let o=ze.slides[0].objects.find(L3);
        o.font='Courier New';o.color='#79439d';
        const second=ze.slides[1]?.objects.find(L3);if(second)second.styleLock103=true;
      });
    }
    this.brand(true);
 },
 state:area=>area==='design'?Re.document:ze,
 open:area=>document.querySelector(area?'[data-document-standard="'+area+'"]':'#team-standards-open').click(),
 undo:area=>area==='design'?rY('undo','redo'):xV(d0,h0),
 round:area=>area==='design'?Y6(Re.document):Sb(q6(ze).deck)
};
'''+anchor)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={"width":1366,"height":864},reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    origin="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin)
    p.set_default_timeout(4500)
    d=p.locator('#profiles125');apply=d.locator('[data-apply]')
    standards=p.locator('#team-standards')
    def compare(area):
        p.evaluate('area=>qa125.open(area)',area)
        expect(standards).to_be_visible()
        standards.locator('[data-compare125]').click()
        expect(d).to_be_visible()
        expect(apply).to_be_enabled()
    def state(area):
        return p.evaluate("a=>qa125.state(a)",area)
    def shot(name):
        p.wait_for_timeout(220)
        d.screenshot(path=out/(name+'.png'))
    def check(doc,area):
        assert doc['standard']['id']=='brand125' and doc['standard']['revision']=='2.0'
        if area=='design':
            l=next(o for o in doc['layers'] if o['type']=='text')
            assert l['fill']=='#79439d' and l['font']=='Courier New',l
            assert doc['otherArtboards'][0]['background']==doc['standard']['colors'][7]
        else:
            o=next(o for o in doc['slides'][0]['objects'] if o['type'] in ['text','artText'])
            assert o['color']=='#79439d' and o['font']=='Courier New',o
    try:
        for area in ('design','slides'):
            p.evaluate('a=>atExample(a)',area)
            p.wait_for_timeout(500)
            p.evaluate('a=>qa125.seed(a)',area)
            initial=state(area)
            compare(area)
            print(area,d.inner_text()[:245],flush=True)
            assert state(area)==initial
            shot(area)
            d.locator('[data-next]').click()
            expect(d.locator('nav span')).to_contain_text('2 von')
            d.locator('[data-cancel]').click()
            expect(d).to_have_count(0)
            assert state(area)==initial
            standards.locator('[data-compare125]').click()
            apply.click()
            expect(d).to_have_count(0)
            check(state(area),area)
            check(p.evaluate('a=>qa125.round(a)',area),area)
            if area=='slides':
                locked=next((x for x in initial['slides'][1]['objects'] if x.get('styleLock103')),None)
                if locked:assert locked in state(area)['slides'][1]['objects']
            p.evaluate("a=>qa125.undo(a)",area)
            assert state(area)==initial
            print(area,'cancel, apply, restore fields, undo passed',flush=True)
        p.evaluate("qa125.brand(false);bill125.add()")
        template=p.locator("#invoice-panel-templates")
        template.locator('[name=name]').fill('Kultur · Aufträge')
        template.locator('select[name=standard102]').select_option('brand125')
        template.locator('[name=headerFill]').fill('#aaff22')
        original=p.evaluate('bill125.layout()')
        assert original['headerFill']=='#aaff22'
        p.evaluate('bill125.issue()')
        issued=p.evaluate('bill125.issued()')
        assert 'TEST-125' in issued
        profile=p.evaluate('qa125.brand(true)')
        compare('invoice-template')
        shot('invoice')
        expect(d.locator('[data-proof] svg')).to_have_count(2)
        assert p.evaluate('bill125.layout()')==original
        p.set_viewport_size(dict(width=320,height=680))
        shot('small')
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth')
        apply.click()
        expect(d).to_have_count(0)
        after=p.evaluate('bill125.layout()')
        assert after['headerFill']=='#aaff22' and after['accent']==profile['colors'][0]
        assert p.evaluate('bill125.issued()')==issued
        p.set_viewport_size(dict(width=1366,height=864))
        template.get_by_role('button',name='Speichern',exact=True).click()
        p.wait_for_function('bill125.list().length===1')
        assert p.evaluate('bill125.list()[0].layout')==after
        assert p.evaluate('bill125.issued()')==issued
        print('invoice template only, local table color, save, 320px passed',flush=True)
        p.evaluate("qa125.open('')")
        expect(standards).to_be_visible()
        standards.locator('[name=revision]').fill('2.1')
        standards.locator('[data-standard-save]').click()
        standards.locator('[data-compare125]').click()
        expect(d).to_be_visible()
        expect(apply).to_be_enabled()
        expect(d.locator('[data-title]')).to_contain_text('2.1')
        expect(d.locator('select option')).to_have_count(2)
        design=state('design');present=state('slides')
        d.locator('select').select_option(index=1)
        p.evaluate('qa125.brand(false)')
        apply.click()
        expect(d.locator('[role=status]')).to_contain_text('geändert')
        assert state('design')==design and state('slides')==present
        p.keyboard.press('Escape')
        expect(d).to_have_count(0)
        expect(standards).to_be_visible()
        standards.locator('[data-standard-close]').click()
        p.evaluate("qa125.brand(true)")
        compare('')
        d.locator('select').select_option(index=0)
        apply.click()
        expect(d).to_have_count(0)
        check(state('design'),'design')
        assert state('slides')==present
        print('saved profile, shared profile, targeted commit, stale source and escape passed',flush=True)
        assert not errors,errors[:3]
    finally:
        if errors: print(errors[:3],flush=True)
        if p.locator('#profiles125:visible,#team-standards:visible').count():p.screenshot(path=out/'last.png')
        b.close()
