(() => {
  'use strict';
  const samples = JSON.parse(document.getElementById('preview-models').textContent);
  const apps = {
    writer: ['Write', '#76b4ff', '¶'], slides: ['Present', '#ff8980', '▤'],
    data: ['Data', '#4adcad', '▦'], design: ['Design', '#c4a4fd', '◇'],
    motion: ['Motion', '#ffc364', '▶'], pdf: ['PDF', '#ff8ba6', '▧'],
    text: ['Code', '#7bb7f8', '‹›'], references: ['References', '#7be1d8', '“'],
  };
  const enc = new TextEncoder();
  const app = document.getElementById('preview-app');
  const appBar = node('header', 'demo-appbar');
  const navigation = node('nav', 'demo-apps');
  navigation.setAttribute('aria-label', 'Apps');
  const filename = node('p', 'demo-filename');
  appBar.append(navigation, filename);
  const toolbar = node('div', 'demo-toolbar');
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Werkzeuge');
  const workspace = node('section', 'demo-workspace');
  workspace.setAttribute('aria-label', 'Arbeitsfläche');
  const footer = node('footer', 'demo-footer');
  app.append(appBar, toolbar, workspace, footer);
  const visited = new Map();
  let active;
  let currentView;
  const tabs = {};
  for (const [area, [title, color, glyph]] of Object.entries(apps)) {
    const button = action('', () => show(area), 'demo-app');
    button.setAttribute('aria-label', title);
    button.style.setProperty('--app-color', color);
    const icon = node('span', 'demo-app-icon', glyph);
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon, node('span', '', title));
    tabs[area] = button;
    navigation.append(button);
  }

  function node(tag, className = '', text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function action(label, use, className) {
    const button = node('button', className, label);
    button.type = 'button';
    button.onclick = use;
    return button;
  }
  function formatButton(label, title, apply) {
    const button = action(label, apply);
    button.title = title;
    button.setAttribute('aria-label', title);
    button.addEventListener('pointerdown', event => event.preventDefault());
    return button;
  }
  function field(label, value, onInput, type = 'text') {
    const wrap = node('label', 'demo-field');
    const input = node('input');
    input.type = type;
    input.value = value ?? '';
    input.addEventListener('input', () => onInput(input.value));
    wrap.append(node('span', '', label), input);
    return wrap;
  }
  function choose(label, choices, value, onChange) {
    const wrap = node('label', 'demo-field');
    const select = node('select');
    for (const [key, title] of choices) select.add(new Option(title, key));
    select.value = String(value);
    select.onchange = () => onChange(select.value);
    wrap.append(node('span', '', label), select);
    return wrap;
  }
  function edit(element, label, content, onChange) {
    element.contentEditable = 'plaintext-only';
    element.setAttribute('role', 'textbox');
    element.setAttribute('aria-label', label);
    element.textContent = content;
    element.addEventListener('input', () => onChange(element.innerText));
    return element;
  }
  function group(...controls) {
    const element = node('div', 'demo-tool-group');
    element.append(...controls);
    return element;
  }
  function show(area) {
    if (active === area) return;
    currentView?.leave?.();
    active = area;
    app.style.setProperty('--accent', apps[area][1]);
    for (const [id, control] of Object.entries(tabs)) control.setAttribute('aria-pressed', String(id === area));
    if (!visited.has(area)) visited.set(area, views[area](structuredClone(samples[area])));
    const view = visited.get(area);
    currentView = view;
    filename.textContent = samples[area].name;
    toolbar.replaceChildren(...view.tools);
    workspace.replaceChildren(view.body);
    footer.replaceChildren(view.status ?? '');
    view.enter?.();
  }
  function pack(sample, document = sample.document) {
    return {filename:sample.name, content:JSON.stringify(document), encoding:'text'};
  }

  const tags = {paragraph:'p', heading:'h1', bulletList:'ul', orderedList:'ol', listItem:'li',
    table:'table', tableRow:'tr', tableCell:'td', tableHeader:'th', blockquote:'blockquote',
    horizontalRule:'hr', pageBreak:'hr', hardBreak:'br'};
  const markTags = {bold:'strong', italic:'em', underline:'u', strike:'s'};
  const parsedBlocks = {P:'paragraph', DIV:'paragraph', UL:'bulletList', OL:'orderedList', LI:'listItem',
    TABLE:'table', TR:'tableRow', TD:'tableCell', TH:'tableHeader', BLOCKQUOTE:'blockquote', HR:'horizontalRule'};
  function writerView(sample) {
    const body = node('div', 'demo-scroller demo-write');
    const paper = node('article', 'demo-paper');
    paper.contentEditable = 'true';
    paper.setAttribute('aria-label', 'Dokumenttext');
    paper.setAttribute('role', 'textbox');
    paper.setAttribute('aria-multiline', 'true');
    const original = new WeakMap();
    function fromModel(model) {
      if (model.type === 'text') {
        let leaf = document.createTextNode(model.text);
        for (const mark of model.marks ?? []) {
          const tag = markTags[mark.type];
          if (!tag) continue;
          const style = node(tag);
          style.append(leaf);
          leaf = style;
        }
        return leaf;
      }
      const tag = model.type === 'heading' ? 'h' + (model.attrs?.level ?? 1) : tags[model.type];
      const element = node(tag || 'div');
      original.set(element, model);
      if (model.type === 'pageBreak') element.className = 'demo-page-break';
      for (const child of model.content ?? []) element.append(fromModel(child));
      return element;
    }
    function inline(container, marks = []) {
      return Array.from(container.childNodes).flatMap(child => {
        if (child.nodeType === Node.TEXT_NODE) return child.nodeValue ?
          [{type:'text', text:child.nodeValue, ...(marks.length ? {marks} : {})}] : [];
        if (child.nodeType !== Node.ELEMENT_NODE) return [];
        if (child.tagName === 'BR') return [{type:'hardBreak'}];
        const found = {B:'bold', STRONG:'bold', I:'italic', EM:'italic', U:'underline', S:'strike', STRIKE:'strike'}[child.tagName];
        return inline(child, found && !marks.some(mark => mark.type === found) ? [...marks, {type:found}] : marks);
      });
    }
    function blocks(container) {
      const result = [];
      let plain = [];
      function flush() {
        if (plain.length) result.push({type:'paragraph',content:plain});
        plain = [];
      }
      for (const item of container.childNodes) {
        if (item.nodeType === Node.TEXT_NODE) {
          if (item.nodeValue) plain.push({type:'text',text:item.nodeValue});
          continue;
        }
        if (item.nodeType !== Node.ELEMENT_NODE) continue;
        const prior = original.get(item);
        let type = /^H[1-6]$/.test(item.tagName) ? 'heading' : parsedBlocks[item.tagName];
        if (item.tagName === 'TBODY' || item.tagName === 'THEAD') { flush(); result.push(...blocks(item)); continue; }
        if (prior?.type === 'pageBreak') type = 'pageBreak';
        if (!type) { plain.push(...inline({childNodes:[item]})); continue; }
        flush();
        const attrs = {...prior?.attrs};
        if (type === 'heading') attrs.level = Number(item.tagName[1]);
        if (['left','center','right','justify'].includes(item.style.textAlign)) attrs.textAlign = item.style.textAlign;
        const resultItem = {type, ...(Object.keys(attrs).length ? {attrs} : {})};
        if (!['horizontalRule','pageBreak'].includes(type)) {
          let content = ['paragraph','heading'].includes(type) ? inline(item) : blocks(item);
          if (['listItem','tableHeader','tableCell'].includes(type) && content[0]?.type !== 'paragraph') {
            content.unshift({type:'paragraph'});
          }
          if (content.length) resultItem.content = content;
        }
        result.push(resultItem);
      }
      flush();
      return result;
    }
    paper.append(...sample.document.content.content.map(fromModel));
    body.append(paper);
    let bookmark;
    document.addEventListener('selectionchange', () => {
      const selection = document.getSelection();
      if (selection.rangeCount && paper.contains(selection.anchorNode)) bookmark = selection.getRangeAt(0).cloneRange();
    });
    function command(name, value) {
      paper.focus({preventScroll:true});
      if (bookmark) {
        const selection = document.getSelection();
        selection.removeAllRanges();
        selection.addRange(bookmark);
      }
      document.execCommand('styleWithCSS', false, false);
      document.execCommand(name, false, value);
    }
    const statuses = node('span');
    const updateStatus = () => statuses.textContent = paper.innerText.trim().split(/\s+/).filter(Boolean).length + ' Wörter';
    paper.addEventListener('input', updateStatus);
    return {body, tools:[
      group(choose('Absatz', [['p','Standard'],['h1','Überschrift 1'],['h2','Überschrift 2'],['blockquote','Zitat']], 'p',
        value => command('formatBlock', value))),
      group(formatButton('B','Fett',() => command('bold')), formatButton('I','Kursiv',() => command('italic')),
        formatButton('U','Unterstrichen',() => command('underline'))),
      group(formatButton('≡','Linksbündig',() => command('justifyLeft')),
        formatButton('≣','Zentriert',() => command('justifyCenter')),
        formatButton('•','Aufzählung',() => command('insertUnorderedList')),
        formatButton('1.','Nummerierung',() => command('insertOrderedList'))),
      group(formatButton('↶','Rückgängig',() => command('undo')),formatButton('↷','Wiederholen',() => command('redo'))),
    ],status:statuses, enter:updateStatus,
    snapshot:() => pack(sample, {...sample.document, content:{type:'doc',content:blocks(paper)}})};
  }

  function positioned(element, record, geometry, width, height) {
    const {x,y,w,h} = geometry;
    Object.assign(element.style,{left:x/width*100+'%',top:y/height*100+'%',width:w/width*100+'%',height:h/height*100+'%',
      rotate:(record.rotation ?? 0)+'deg',opacity:(record.opacity ?? 100)/100});
  }
  function slideView(sample) {
    const deck = sample.document.deck;
    let index = 0;
    let selected;
    const body = node('div', 'demo-split demo-slide-view');
    const navigator = node('nav', 'demo-list');
    navigator.setAttribute('aria-label','Folien');
    const canvas = node('div','demo-slide-canvas');
    const status = node('span');
    const bold = action('Fett', () => { if (selected) { selected.bold = !selected.bold; render(); } });
    const textColor = field('Textfarbe', '#16293f', value=>{ if(selected) { selected.color=value; render(); } }, 'color');
    const background = field('Folienfarbe', deck.slides[0].background,
      value=>{ deck.slides[index].background=value;canvas.style.background=value; }, 'color');
    function render() {
      const slide = deck.slides[index];
      const color = textColor.querySelector('input');
      color.disabled = !selected;
      color.value = selected?.color || '#16293f';
      bold.disabled = !selected;
      bold.setAttribute('aria-pressed',String(Boolean(selected?.bold)));
      background.querySelector('input').value = slide.background;
      status.textContent = 'Folie ' + (index + 1) + ' von ' + deck.slides.length;
      canvas.style.background = slide.background;
      canvas.replaceChildren();
      for (const record of slide.objects) {
        const item = node('div','demo-slide-object');
        positioned(item,record,record,1200,675);
        if (record.type === 'text') {
          edit(item,'Folientext',record.text,text=>{record.text=text;});
          Object.assign(item.style,{color:record.color,fontSize:record.size*0.88+'px',fontWeight:record.bold?'800':'400',
            fontStyle:record.italic?'italic':'normal',textAlign:record.align});
          item.classList.toggle('demo-active-object',record===selected);
          item.addEventListener('focus',()=>{
            selected=record;
            for (const other of canvas.children) other.classList.toggle('demo-active-object',other===item);
            color.value=record.color;color.disabled=false;
            bold.disabled=false;bold.setAttribute('aria-pressed',String(Boolean(record.bold)));
          });
        } else if (record.type === 'table' && Array.isArray(record.rows)) {
          const table=node('table','demo-slide-table');
          for (const row of record.rows) {
            const tr=node('tr');
            tr.append(...row.map(value=>node('td','',value)));
            table.append(tr);
          }
          item.append(table);
        } else {
          item.style.background=record.fill;
          item.style.borderRadius=(record.type==='ellipse'?999:(record.radius||0))+'px';
        }
        canvas.append(item);
      }
      for (const [position, button] of Array.from(navigator.children).entries())
        button.setAttribute('aria-current',position===index?'true':'false');
    }
    for (const [position, slide] of deck.slides.entries()) {
      navigator.append(action((position+1)+'. '+(slide.objects[0]?.text||'Folie'),()=>{
        index=position;selected=undefined;render();
      }));
    }
    body.append(navigator,canvas);
    render();
    return {body,tools:[group(bold,textColor),group(background)],status,snapshot:()=>pack(sample)};
  }

  function calculateCell(raw, key, trace = new Set()) {
    if (trace.has(key)) return NaN;
    const value = raw.get(key) || '';
    if (!value.startsWith('=')) return Number(value) || 0;
    const next = new Set(trace).add(key);
    const text=value.slice(1).toUpperCase();
    const sum=/^SUMME\(([A-Z])([1-9]\d?):\1([1-9]\d?)\)$/.exec(text);
    if (sum) {
      const start=Number(sum[2]), end=Number(sum[3]);
      return Array.from({length:Math.max(0,end-start+1)},(_,i)=>calculateCell(raw,sum[1]+(start+i),next))
        .reduce((previous,current)=>previous+current,0);
    }
    const rounded=/^RUNDEN\(([A-Z]\d+)\*([A-Z]\d+);2\)$/.exec(text);
    if (rounded) return Math.round(calculateCell(raw,rounded[1],next)*calculateCell(raw,rounded[2],next)*100)/100;
    const expression=/^([A-Z]\d+)([+*\-/])([A-Z]\d+)$/.exec(text);
    if (!expression) return NaN;
    const a=calculateCell(raw,expression[1],next), b=calculateCell(raw,expression[3],next);
    return expression[2]==='+'?a+b:expression[2]==='-'?a-b:expression[2]==='*'?a*b:a/b;
  }
  function dataView(sample) {
    const model = sample.document, rows = 12, cols = 'ABCDEFG';
    const raw = new Map(model.cells);
    const body = node('div','demo-split demo-data');
    const sheet = node('table','demo-grid'), chart = node('div','demo-chart'), names = new Map();
    const status=node('span','','Projektbudget');
    const german = new Intl.NumberFormat('de-DE',{maximumFractionDigits:2});
    const visible = key => {
      const value=raw.get(key)||'';
      if (!value.startsWith('=')) return value;
      const amount=calculateCell(raw,key);
      return Number.isFinite(amount)?german.format(amount):'#FEHLER';
    };
    function repaint(editing) {
      for (const [key,field] of names) if (key!==editing) field.textContent=visible(key);
      chart.replaceChildren(node('h2','',model.chart.title));
      const measures=Array.from({length:6},(_,i)=>i+2);
      const maximum=Math.max(1,...measures.flatMap(i=>[calculateCell(raw,'B'+i),calculateCell(raw,'C'+i)]).filter(Number.isFinite));
      for (const i of measures) {
        const item=node('div','demo-bar-item');
        item.append(node('span','',raw.get('A'+i)));
        for (const prefix of ['B','C']) {
          const bar=node('i','demo-bar demo-bar-'+prefix.toLowerCase());
          const value=calculateCell(raw,prefix+i);
          bar.style.setProperty('--bar',Number.isFinite(value)?Math.max(0,value/maximum*100)+'%':'0%');
          if (Number.isFinite(value)) bar.textContent=german.format(value);
          item.append(bar);
        }
        chart.append(item);
      }
    }
    const header=node('thead');
    const headerRow=node('tr');
    headerRow.append(node('th','', ''));
    for (const column of cols) headerRow.append(node('th','',column));
    header.append(headerRow);
    sheet.append(header);
    const bodyRows=node('tbody');
    for(let i=1;i<=rows;i++) {
      const row=node('tr');
      row.append(node('th','',String(i)));
      for(const column of cols) {
        const cell=node('td'), key=column+i;
        const field=edit(node('div'),'Zelle '+key,visible(key),value=>{
          raw.set(key,value.replace(/\s*\n.*$/u,''));
          repaint(key);
        });
        field.onfocus=()=>{field.textContent=raw.get(key)||'';status.textContent=key;};
        field.onblur=()=>repaint();
        field.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();field.blur();}});
        names.set(key,field);
        cell.append(field);row.append(cell);
      }
      bodyRows.append(row);
    }
    sheet.append(bodyRows);
    body.append(sheet,chart);
    repaint();
    const chartTitle=field('Diagrammtitel',model.chart.title,value=>{model.chart.title=value;repaint();});
    return {body,tools:[group(chartTitle)],status,snapshot:()=>pack(sample,{...model,cells:[...raw].filter(([,v])=>v!=='')})};
  }

  function svgNode(tag, attrs, text) {
    const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,val] of Object.entries(attrs)) if(val!==undefined) item.setAttribute(key,val);
    if (text!==undefined) item.textContent=text;
    return item;
  }
  function designPath(layer) {
    const point=p=>[layer.x+p.x*layer.width,layer.y+p.y*layer.height];
    const nodes=layer.nodes||[];
    if(!nodes.length)return '';
    const path=['M',...point(nodes[0])];
    const count=layer.closed?nodes.length+1:nodes.length;
    for(let i=1;i<count;i++){
      const before=nodes[i-1],after=nodes[i%nodes.length];
      path.push('C',...point(before.out||before),...point(after.in||after),...point(after));
    }
    if(layer.closed)path.push('Z');
    return path.join(' ');
  }
  function designView(sample) {
    const model=sample.document.document;
    let selected=0;
    const body=node('div','demo-split demo-design');
    const sidebar=node('div','demo-list');
    const artboard=svgNode('svg',{viewBox:`0 0 ${model.width} ${model.height}`,role:'img','aria-label':'Zeichenfläche'});
    const status=node('span');
    const content=field('Text','',value=>{model.layers[selected].text=value;render();});
    const fill=field('Farbe','#ffffff',value=>{
      const layer=model.layers[selected];
      layer.fill=value;
      if (layer.shapeStyle==='outline') layer.stroke=value;
      render();
    },'color');
    const move=(axis,step)=>{model.layers[selected][axis]+=step;render();};
    function render(){
      const layer=model.layers[selected];
      artboard.replaceChildren(svgNode('rect',{width:model.width,height:model.height,fill:model.background}));
      for (const [index,object] of model.layers.entries()) {
        const paint={fill:object.shapeStyle==='outline'?'none':object.fill,
          stroke:object.shapeStyle==='outline'?object.stroke:undefined,'stroke-width':object.strokeWidth};
        let shape;
        if(object.type==='path') shape=svgNode('path',{d:designPath(object),...paint});
        else if(object.type==='text') shape=svgNode('text',{x:object.x,y:object.y+object.size,'font-size':object.size,
          'font-weight':object.bold?'800':'400',...paint},object.text);
        else shape=svgNode('rect',{x:object.x,y:object.y,width:object.width,height:object.height,...paint});
        shape.onclick=()=>{selected=index;render();};
        artboard.append(shape);
      }
      artboard.append(svgNode('rect',{x:layer.x,y:layer.y,width:layer.width,height:layer.height,
        fill:'none',stroke:'#ee92ff','stroke-width':2,'pointer-events':'none'}));
      content.querySelector('input').hidden=layer.type!=='text';
      content.hidden=layer.type!=='text';
      if (layer.type==='text') content.querySelector('input').value=layer.text;
      fill.querySelector('input').value=layer.fill;
      status.textContent=layer.title;
      for(const [index,button] of Array.from(sidebar.children).entries()) button.setAttribute('aria-current',String(index===selected));
    }
    for(const [index,layer] of model.layers.entries())sidebar.append(action(layer.title,()=>{selected=index;render();}));
    body.append(sidebar,artboard);
    render();
    return {body,tools:[group(content,fill),group(formatButton('←','Ebene nach links',()=>move('x',-10)),
      formatButton('→','Ebene nach rechts',()=>move('x',10)),formatButton('↑','Ebene nach oben',()=>move('y',-10)),
      formatButton('↓','Ebene nach unten',()=>move('y',10)))],status,snapshot:()=>pack(sample)};
  }

  function motionView(sample) {
    const model=sample.document.project;
    const title=model.layers.find(layer=>layer.type==='text');
    const body=node('div','demo-motion');
    const stage=node('div','demo-motion-stage');
    const timeline=node('input','demo-timeline');
    timeline.type='range';timeline.min=0;timeline.max=model.duration;timeline.value=900;
    timeline.setAttribute('aria-label','Abspielposition');
    const status=node('span');
    let frame=0, time=900, last;
    const play=action('Abspielen',()=>{if(frame){stop();return;} if(time>=model.duration)time=0;last=undefined;frame=requestAnimationFrame(tick);play.textContent='Pause';});
    function stop(){cancelAnimationFrame(frame);frame=0;play.textContent='Abspielen';}
    function tick(now){
      time=Math.min(model.duration,time+(last===undefined?0:now-last));
      last=now;paint();
      if(time<model.duration) frame=requestAnimationFrame(tick); else stop();
    }
    function pose(layer){
      const frames=layer.keyframes;
      if(!frames?.length)return layer.transform;
      const index=frames.findIndex(key=>key.time>=time);
      if(index===0)return {...layer.transform,...frames[0].value};
      if(index<0)return {...layer.transform,...frames.at(-1).value};
      const a=frames[index-1],b=frames[index],part=(time-a.time)/(b.time-a.time);
      return Object.fromEntries(Object.entries(layer.transform).map(([key,original])=>{
        const start=a.value[key]??original,end=b.value[key]??original;
        return [key,start+(end-start)*part];
      }));
    }
    body.append(stage,timeline);
    stage.style.background=model.background;
    const items=model.layers.map(layer=>{
      const item=node('div','demo-motion-layer',layer.type==='text'?layer.text:undefined);
      if(layer.type==='ellipse')item.style.borderRadius='50%';
      stage.append(item);
      return item;
    });
    function paint(){
      timeline.value=time;
      status.textContent=(time/1000).toFixed(2).replace('.',',')+' s';
      for(const [i,layer] of model.layers.entries()){
        const item=items[i], t=pose(layer);
        positioned(item,{rotation:t.angle,opacity:t.opacity},{x:t.x-layer.w/2,y:t.y-layer.h/2,w:layer.w,h:layer.h},1280,720);
        item.style.scale=String(t.scale/100);
        if(layer.type==='text')Object.assign(item.style,{color:layer.color,fontSize:layer.fontSize*.9+'px'});
        else if(layer.style==='outline')item.style.border=layer.stroke+'px solid '+layer.color;
        else item.style.background=layer.color;
      }
    }
    timeline.oninput=()=>{stop();time=Number(timeline.value);paint();};
    const titleField=field('Text',title?.text,value=>{
      if(!title)return;title.text=value;items[model.layers.indexOf(title)].textContent=value;
    });
    const bg=field('Hintergrund',model.background,value=>{model.background=value;stage.style.background=value;},'color');
    paint();
    return {body,tools:[group(play),group(titleField,bg)],status,leave:stop,snapshot:()=>pack(sample)};
  }

  const crcTable=Array.from({length:256},(_,i)=>{
    for(let step=0;step<8;step++)i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  function zipper(entries) {
    const chunks=[], central=[];
    let offset=0, total=0;
    for(const [entry,bytes] of entries) {
      const name=enc.encode(entry), checksum=bytes.reduce((crc,b)=>(crc>>>8)^crcTable[(crc^b)&255],0xffffffff)^0xffffffff;
      const local=new Uint8Array(30+name.length), ld=new DataView(local.buffer);
      ld.setUint32(0,0x04034b50,true);ld.setUint16(4,20,true);ld.setUint32(14,checksum,true);
      ld.setUint32(18,bytes.length,true);ld.setUint32(22,bytes.length,true);ld.setUint16(26,name.length,true);local.set(name,30);
      const directory=new Uint8Array(46+name.length), cd=new DataView(directory.buffer);
      cd.setUint32(0,0x02014b50,true);cd.setUint16(4,20,true);cd.setUint16(6,20,true);
      cd.setUint32(16,checksum,true);cd.setUint32(20,bytes.length,true);cd.setUint32(24,bytes.length,true);
      cd.setUint16(28,name.length,true);cd.setUint32(42,offset,true);directory.set(name,46);
      chunks.push(local,bytes);central.push(directory);
      offset+=local.length+bytes.length;total+=directory.length;
    }
    const tail=new Uint8Array(22), end=new DataView(tail.buffer);
    end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);
    end.setUint32(12,total,true);end.setUint32(16,offset,true);
    return new Blob([...chunks,...central,tail]);
  }
  function pdfView(sample) {
    const project=sample.document;
    const body=node('div','demo-split demo-pdf');
    const list=node('nav','demo-list');
    list.setAttribute('aria-label','PDF-Seiten');
    const canvas=node('div','demo-pdf-sheet');
    const image=node('img');
    image.alt='Seite der Projektabnahme';
    canvas.append(image);
    const details=node('aside','demo-inspector');
    const editor=node('textarea');
    editor.setAttribute('aria-label','Kommentartext');
    let page=0, chosen;
    const status=node('span');
    const add=action('Kommentar hinzufügen',()=>{
      chosen={id:crypto.randomUUID(),kind:'note',x:.72,y:Math.min(.86,.19+project.pages[page].marks.length*.065),text:'Kommentar',color:'#f0af23'};
      project.pages[page].marks.push(chosen);render();editor.focus();editor.select();
    });
    editor.oninput=()=>{
      if(!chosen)return;
      chosen.text=editor.value;
      const button=canvas.querySelector('[aria-pressed=true]');
      if(button)button.title=chosen.text||'Kommentar';
    };
    function render(){
      image.src=sample.renderedPages[page];
      canvas.querySelectorAll('button').forEach(button=>button.remove());
      for(const item of project.pages[page].marks){
        const button=action('●',()=>{chosen=item;render();editor.focus();},'demo-pdf-note');
        button.title=item.text||'Kommentar';
        button.setAttribute('aria-label','Kommentar anzeigen');
        button.setAttribute('aria-pressed',String(item===chosen));
        Object.assign(button.style,{left:item.x*100+'%',top:item.y*100+'%'});
        canvas.append(button);
      }
      editor.disabled=!chosen;
      editor.value=chosen?.text||'';
      status.textContent='Seite '+(page+1)+' von '+project.pages.length;
      for(const [index,button] of Array.from(list.children).entries())button.setAttribute('aria-current',String(index===page));
    }
    for(let i=0;i<project.pages.length;i++)list.append(action('Seite '+(i+1),()=>{page=i;chosen=undefined;render();}));
    details.append(node('h2','','Kommentare'),editor);
    body.append(list,canvas,details);
    render();
    return {body,tools:[group(add)],status,async snapshot(){
      const pdf=Uint8Array.from(atob(sample.source),letter=>letter.charCodeAt(0));
      const bundle=zipper([['original.pdf',pdf],['project.json',enc.encode(JSON.stringify(project))]]);
      const data=new Uint8Array(await bundle.arrayBuffer());
      let string='';
      for(let i=0;i<data.length;i+=0x4000)string+=String.fromCharCode(...data.subarray(i,i+0x4000));
      return {filename:sample.name,content:btoa(string),encoding:'base64'};
    }};
  }

  function safeMarkup(source) {
    const doc = new DOMParser().parseFromString(source,'text/html');
    for(const el of doc.querySelectorAll('script,base,link,meta,form,iframe,frame,frameset,object,embed,portal'))el.remove();
    for(const el of doc.querySelectorAll('*'))for(const attr of [...el.attributes]){
      if (/^(on|src|href|action|poster|ping|xlink:)/i.test(attr.name))el.removeAttribute(attr.name);
    }
    const policy=doc.createElement('meta');
    policy.httpEquiv='Content-Security-Policy';
    policy.content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
    doc.head.prepend(policy);
    return '<!doctype html>'+doc.documentElement.outerHTML;
  }
  function codeView(sample) {
    const body=node('div','demo-split demo-code');
    const source=node('textarea','demo-code-editor');
    source.value=sample.document;
    source.spellcheck=false;
    source.setAttribute('aria-label','HTML-Quelltext');
    const preview=node('iframe','demo-html-live');
    preview.title='Live-Ansicht der Projektseite';
    preview.setAttribute('sandbox','');
    preview.referrerPolicy='no-referrer';
    const status=node('span');
    let timer;
    function compile(){
      clearTimeout(timer);
      preview.srcdoc=safeMarkup(source.value);
      status.textContent='HTML · '+source.value.split('\n').length+' Zeilen';
    }
    source.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(compile,140);});
    source.addEventListener('keydown',event=>{
      if(event.key!=='Tab'||event.shiftKey)return;
      event.preventDefault();
      source.setRangeText('  ',source.selectionStart,source.selectionEnd,'end');
      compile();
    });
    source.addEventListener('keydown',event=>{
      if(event.key!=='Escape')return;
      navigation.querySelector('[aria-pressed=true]')?.focus();
    });
    body.append(source,preview);
    compile();
    return {body,tools:[group(action('HTML-Ansicht aktualisieren',compile))],status,
      snapshot:()=>({filename:sample.name,content:source.value,encoding:'text'})};
  }

  function referencesView(sample) {
    const body=node('div','demo-split demo-references');
    const list=node('nav','demo-list');
    list.setAttribute('aria-label','Quellen');
    const detail=node('article','demo-reference-detail');
    const citation=node('div','demo-citation');
    const status=node('span');
    let index=0,style='kurz';
    function paintCitation(){
      const item=sample.document[index];
      const author=item.author?.map(person=>person.literal||[person.given,person.family].filter(Boolean).join(' ')).join(', ')||'';
      citation.textContent=(style==='mit-adresse'?[author,item.title,item.URL]:[author,item.title]).filter(Boolean).join(' · ');
      list.children[index].textContent=item.title||'Unbenannte Quelle';
    }
    const controls=[
      field('Titel','',value=>{sample.document[index].title=value;paintCitation();}),
      field('Autor oder Organisation','',value=>{sample.document[index].author=[{literal:value}];paintCitation();}),
      field('Adresse','',value=>{sample.document[index].URL=value;paintCitation();}),
      field('Veröffentlichungsjahr','',value=>{
        const item=sample.document[index],year=Number(value);
        if (Number.isInteger(year)&&year>0) item.issued={'date-parts':[[year]]};
        else delete item.issued;
      },'number'),
    ];
    function display(){
      const entry=sample.document[index];
      const values=[entry.title,entry.author?.map(person=>person.literal||person.family).join(', '),entry.URL,entry.issued?.['date-parts']?.[0]?.[0]];
      for(const [i,control] of controls.entries())control.querySelector('input').value=values[i]??'';
      status.textContent=sample.document.length+' Quellen';
      for(const [i,button] of Array.from(list.children).entries())button.setAttribute('aria-current',String(i===index));
      paintCitation();
    }
    for(const [i,entry] of sample.document.entries())list.append(action(entry.title,()=>{index=i;display();}));
    detail.append(node('h1','','Quelldaten'),...controls,node('h2','','Angabe'),citation);
    body.append(list,detail);
    display();
    return {body,tools:[group(choose('Darstellung',[['kurz','Kurzangabe'],['mit-adresse','Mit Adresse']],style,value=>{style=value;paintCitation();}))],
      status,snapshot:()=>pack(sample)};
  }

  const views = {writer:writerView,slides:slideView,data:dataView,design:designView,motion:motionView,
    pdf:pdfView,text:codeView,references:referencesView};
  show('writer');
  window.addEventListener('message',async event=>{
    const port=event.ports[0], {type,nonce}=event.data||{};
    if (!port || event.source!==window.parent || event.origin!==location.origin ||
        type!=='kulinna:preview-continue' || typeof nonce!=='string' || !/^[a-f0-9-]{36}$/.test(nonce)) return;
    try {
      const area=active;
      const payload=await currentView.snapshot();
      port.postMessage({...payload,area,nonce});
    } catch { port.postMessage({nonce,error:true}); }
    finally { port.close(); }
  });
})();
