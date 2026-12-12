;(() => {
  const ink='#0f1728', paper='#f8fafb', muted='#8291a7', base='#19263a';
  const blue='#0c7ffb', red='#fc4d4d', green='#04dea6', violet='#7d67fc', gold='#fba529';
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const rect=(x,y,w,h,fill=paper,r=0,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const dot=(x,y,r,fill=paper,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const path=(d,stroke=paper,w=1,f='none',more='')=>`<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${f}" ${more}/>`;
  const text=(x,y,t,size=9,col=ink,weight=500,font='Arial, sans-serif',more='')=>`<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${col}" ${more}>${t}</text>`;
  const mono=(x,y,t,c,s=9)=>text(x,y,t,s,c,500,'Consolas, monospace');
  const group=(html,cls='',extra='')=>`<g class="${cls}" ${extra}>${html}</g>`;
  const rows=(x,y,widths,c=muted,h=2,s=7)=>widths.map((w,i)=>rect(x,y+s*i,w,h,c,.8)).join('');
  const serif='Georgia, "Times New Roman", serif';
  const grid=(x,y,w,h,n,m,color=muted)=>group(path(many(n+1,i=>`M${x+w*i/n} ${y}v${h}`)+many(m+1,i=>`M${x} ${y+h*i/m}h${w}`),color,.6),'','opacity=".32"');
  const ring=(x,y,r,c,width=1)=>dot(x,y,r,'none',`stroke="${c}" stroke-width="${width}"`);
  const wave=(x,y,w)=>`M${x} ${y}c${w*.22} -29 ${w*.53} 26 ${w*.72} 1s${w*.25} -13 ${w*.36} -15`;
  const scenes={
    writer:()=>rect(40,20,225,172,'#37577f',3,'transform="rotate(-5 140 85)"')+
      rect(49,12,222,178,paper,3)+text(67,33,'01   /   Atlantik',8,blue,700)+
      text(67,67,'Die offene See',30,ink,500,serif,'letter-spacing="-1"')+
      rect(67,82,80,74,'#b1daff')+dot(122,100,10,paper)+
      path('M67 124L87 113L104 121L126 113L147 115V155H67Z','none',0,blue)+
      many(5,i=>path(wave(67,130+i*6,74),'#154983',1.8))+
      rows(160,84,[91,83,92,76,87,56], '#606e81',2.4,8)+
      group(rect(160,132,76,2.4,blue,1),'kts-write')+
      group(rect(237,128,1.5,11,blue),'kts-caret')+
      group(path('M238 93L276 55L284 63L246 101L234 105Z',ink,1.2,blue)+path('M238 93L246 101L234 105Z',ink,1,paper)+path('M270 61l8 8',paper,2),'kts-pen'),
    slides:()=>rect(14,17,45,27,red,2)+rect(17,20,39,21,ink,1)+dot(43,30,7,red)+rows(20,25,[11,8],paper,2,4)+
      many(3,i=>rect(15,51+32*i,43,25,base,2)+rows(19,56+32*i,[13,10,14],muted,1.5,4)+
        (i===1?dot(46,63+32*i,6,'#fc9e97'):rect(38,56+32*i,15,15,i?'#6c3648':'#d85152')))+
      rect(70,17,232,121,'#fde7df',3)+
      group(path('M165 138L222 17H302V138Z','none',0,red)+
        many(9,i=>path(`M${184+i*10} 138L${239+i*7} 17`,ink,2.5)),'kts-fold')+
      text(83,41,'01   /   06',8,ink,600)+text(82,77,'Form',33,ink,800,'Arial, sans-serif','letter-spacing="-2"')+
      text(83,103,'Räume und',10,ink,700)+text(83,115,'Perspektiven',10,ink,700)+
      group(dot(248,79,31,ink)+path('M241 67L259 79L241 91Z','none',0,paper),'kts-pulse'),
    data:()=>rect(15,19,288,118,base,3)+grid(15,19,120,118,3,6)+
      many(3,i=>text(32+i*40,32,'ABC'[i],8,green,600))+
      many(5,i=>[i+1,[12,18,14,22,32][i],[28,31,29,39,44][i]].map((v,j)=>mono(31+j*40,52+i*19.7,v,paper)).join(''))+
      group(rect(55,58.4,80,59,green,0,'fill-opacity=".16" stroke="'+green+'" stroke-width="1.5"')+rect(132,114.4,6,6,green),'kts-pulse')+
      text(151,47,'+ 24 %',22,green,700)+grid(152,64,137,58,1,3)+
      [22,30,24,39,46,57].map((h,i)=>rect(155+i*23,122-h,15,h,green,1.4,`class="kts-bars" style="animation-delay:-${i*.24}s" opacity="${.47+.1*i}"`)).join('')+
      path('M162 91L185 80L208 85L231 65L254 57L277 41',paper,1.8,'none','pathLength="100" class="kts-draw"')+dot(277,41,3,paper,'class="kts-end"'),
    design:()=>grid(20,14,280,128,14,8)+
      group(many(14,i=>`<ellipse cx="149" cy="78" rx="74" ry="31" transform="rotate(${i*12.86} 149 78)" fill="none" stroke="${i%3?violet:'#cfbfff'}" stroke-width="2.25"/>`),'kts-spin')+
      rect(75,4,148,148,'none',0,'stroke="#aa9aff" stroke-width=".7" stroke-dasharray="3 3"')+
      path('M27 118C66 -2 179 158 286 35',paper,1.5)+path('M42 70L27 118M235 93L286 35','#bcb0ff',1)+
      [[75,4],[223,4],[75,152],[223,152],[27,118],[286,35]].map(([x,y])=>rect(x-2.7,y-2.7,5.4,5.4,paper,0,'stroke="'+violet+'"')).join('')+
      dot(42,70,3,violet)+dot(235,93,3,violet)+
      group(path('M232 91l8 23 4-9 10-2Z',ink,1,paper),'kts-pen'),
    motion:()=>path('M36 87Q98 -48 160 52T284 21',gold,1.4,'none','stroke-dasharray="4 4"')+
      [36,160,284].map((x,i)=>ring(x,[87,52,21][i],7,gold,1.5)).join('')+
      group(dot(-17,0,12,gold,'opacity=".15"')+dot(-9,0,15,gold,'opacity=".36"')+dot(0,0,18,gold)+path('M-4 -8L8 0L-4 8Z','none',0,ink),'kts-ball')+
      many(28,i=>rect(24+10*i,100,1,i%4?4:8,muted))+rect(24,113,272,18,base,2)+
      rect(36,113,248,18,gold,2,'opacity=".2"')+many(5,i=>path(`M${36+i*62} 117l5 5-5 5-5-5Z`,'none',0,gold))+
      group(path('M0 101V139',paper,1.5)+path('M-4 97H4V102L0 106L-4 102Z','none',0,paper),'kts-playhead'),
    pdf:()=>rect(36,13,181,160,paper,3)+text(53,42,'Exposé',24,ink,600,serif)+text(187,37,'01',9,red,700)+
      rows(53,55,[145,127,144,122,107,137,144,80,113,121,115], '#7a8495',2.5,8)+
      group(rect(52,68,124,8,red,1,'opacity=".42"'),'kts-write')+
      path('M65 107Q112 102 151 107Q139 112 57 111',red,1.4,'none','class="kts-draw" pathLength="100"')+
      path('M182 72H225',red,1.3,'none','stroke-dasharray="2 3"')+dot(182,72,3,red)+
      group(rect(201,53,95,52,'#ffd9d6',4)+dot(216,68,8,red)+text(213,71,'A',9,paper,700)+rows(231,65,[50,35],ink,2,5)+rows(211,83,[70,57], '#823f4c',2,6),'kts-note'),
    text:()=>rect(13,17,294,121,base,5)+
      many(3,i=>dot(26+i*9,28,2.4,i===0?blue:muted))+many(6,i=>mono(24,51+i*14,i+1,muted))+
      mono(42,51,'&lt;style&gt;','#84c4ff')+mono(51,65,'button {',paper)+mono(59,79,'color: #0c7ffb;','#84c4ff')+mono(51,93,'}',paper)+mono(42,107,'&lt;/style&gt;','#84c4ff')+
      mono(42,121,'&lt;button&gt;Los&lt;/button&gt;',paper)+group(rect(152,111,1.5,11,blue),'kts-blink')+
      rect(171,36,124,90,paper,3)+dot(233,66,16,'#9ccfff')+path('M181 84L210 56L233 80L249 66L285 90H181Z','none',0,blue)+
      rect(206,98,54,18,ink,9)+text(224,110,'Los',9,paper,700)+
      group(path('M249 104l6 17 3-7 7-2Z',paper,1,ink),'kts-pen'),
    references:()=>rect(34,28,247,108,'#342b62',4,'transform="rotate(-5 158 79)"')+
      rect(39,20,243,111,paper,4)+text(51,83,'“',72,violet,700,serif)+
      text(95,57,'Die Grenzen meiner',15,ink,600,serif)+text(95,75,'Sprache bedeuten die',15,ink,600,serif)+
      text(95,93,'Grenzen meiner Welt.',15,ink,600,serif)+
      group(rect(95,98,139,1.8,violet),'kts-write')+
      group(rect(124,109,173,29,violet,4)+text(136,127,'Wittgenstein, 1922, § 5.6',11,paper,600),'kts-note'),
    invoice:()=>rect(48,12,224,153,paper,3)+
      text(64,39,'Rechnung',19,ink,700)+mono(212,37,'2026-03',ink,9)+
      rect(64,50,192,15,'#ffdea9')+text(69,61,'Leistung',8,ink,700)+text(223,61,'Netto',8,ink,700)+
      text(69,79,'Konzept',9)+text(213,79,'450,00 €',9)+
      text(69,94,'Gestaltung',9)+text(213,94,'750,00 €',9)+
      path('M64 103H256','#b7bfc6',.7)+
      group(rect(126,110,156,32,gold,3)+text(137,130,'Netto',10,ink,600)+text(175,132,'1.200,00 €',18,ink,700),'kts-note')+
      group(dot(53,114,19,ink)+ring(53,114,16,gold,1.5)+path('M44 114l6 6 12-13',gold,2.8,'none','pathLength="100" class="kts-draw"'),'kts-pulse')
  };
  window.ktScene=area=>typeof area==='string' && Object.hasOwn(scenes,area) ?
    `<svg xmlns="http://www.w3.org/2000/svg" class="kts-scene kts-${area}" width="320" height="155" viewBox="0 0 320 155" aria-hidden="true" focusable="false">${rect(0,0,320,155,ink)}${scenes[area]()}</svg>`:'';
})();
