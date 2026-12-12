/* Four self-contained illustrations. All coordinates in cover space. */
window.atCovers = (() => {
  const ink = '#171213';
  const loop = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const n = v => Math.round(v*100)/100;
  const path = (d, extra='') => '<path d="'+d+'" '+extra+'/>';
  function print(title, lines, bg, size, art, serif=false) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="250" viewBox="0 0 340 250" style="display:block;width:100%;height:auto;overflow:hidden" role="img" aria-label="'+title+'"><rect width="340" height="250" fill="'+bg+'"/>'+art+
      '<g fill="'+ink+'" font-family="Arial, Helvetica, sans-serif"><text x="14" y="'+(serif?61:54)+'" font-size="'+size+'" letter-spacing="'+(serif?-3:-2.45)+'" font-weight="'+(serif?400:700)+'"'+(serif?' font-family="Georgia, Times New Roman, serif"':'')+'>'+title+'</text>'+
      lines.map((str,i)=>'<text x="267" y="'+(20+11*i)+'" font-size="9" font-weight="500" letter-spacing="-.15">'+str+'</text>').join('')+'<rect x="267" y="52" width="17" height="1"/></g></svg>';
  }

  function flora() {
    let seed = 231;
    const random = () => (seed = seed * 16807 % 2147483647)/2147483647;
    const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
    const pt = a => a.map(n).join(' ');
    const add = (a,x,y) => [a[0]+x,a[1]+y];
    const polar = (a,x,y) => [Math.cos(a)*x, Math.sin(a)*y];
    const L = (a,b) => 'M'+pt(a)+'L'+pt(b);
    const line = (d,w=.65,fill='none')=>path(d,'stroke-width="'+w+'" fill="'+fill+'"');
    const paper = '#ffedaf';
    let sketch = '<g stroke="#29231b" stroke-linecap="round" stroke-linejoin="round" fill="none">';
    sketch += line('M198 256C195 225 176 183 144 150L150 148C175 175 200 215 202 256Z',1,paper)+
      line('M201 254C201 229 214 210 246 189L244 187C220 200 197 225 199 250M200 243Q184 219 153 220Q182 221 199 246',.8,paper)+
      line('M199 254C198 224 173 174 148 151M197 238Q186 196 161 170M201 239Q211 212 231 201',.6);
    sketch += loop(24,i=>{let t=i/24,y=187+t*65,x=202-27*(1-t)**1.65;return line(L([x,y],[x+random()*3,y-3]),.38)});
    function leaf(x,y,angle,length,width) {
      let d='<g transform="translate('+x+' '+y+') rotate('+angle+')">';
      const spine = t=>-11*Math.sin(t*Math.PI)+2.5*Math.sin(t*Math.PI*2);
      const at = (t,h=0)=>[t*length,spine(t)+h];
      for(const s of [-1,1]){
        const edge=[[0,0]];
        for(let i=1;i<=8;i++){
          const t=i/9,w=Math.pow(Math.sin(t*Math.PI),.7)*width*(.72+random()*.42)*s;
          edge.push(at(t-.07,.42*w),at(t,.86*w),at(t+.075,w),at(t+.018,.46*w));
        }
        edge.push(at(1));
        d+=line('M'+edge.map(pt).join('L')+'Q'+pt(at(.48, -9))+' 0 0Z',.8,paper);
        for(let i=1;i<edge.length;i++){
          let b=edge[i],a=at(Math.max(.01,b[0]/length-.20));
          d+=line('M'+pt(a)+'Q'+pt(add(mix(a,b,.44),0,s*2))+' '+pt(b),i%4===3?.65:.35);
        }
      }
      d+=line('M'+Array.from({length:25},(_,i)=>pt(at(i/24))).join('L'),1);
      return d+'</g>';
    }
    sketch+=leaf(224,205,-14,105,14)+leaf(227,201,-52,65,10)+leaf(188,231,-157,87,12);
    const center=[146,147];
    const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    function petal(left,right,values,fill,bend,shade=1){
      let rim=[];
      for(let j=0;j<values.length-1;j++){
        const a=values[j],b=values[j+1];
        const steps=Math.ceil(near(a,b)/2.3);
        for(let i=0;i<steps;i++){
          const v=mix(a,b,i/steps);
          rim.push(add(v,(random()-.5)*1.45,(random()-.5)*1.38));
        }
      }
      rim.push(values[values.length-1]);
      let d=line('M'+pt(center)+'Q'+pt(left)+' '+rim.map(pt).join('L')+'Q'+pt(right)+' '+pt(center)+'Z',.95,fill);
      const border = (i) => rim[Math.max(0,Math.min(rim.length-1,i))];
      rim.forEach((v,i)=>{
        const curv=bend+(random()-.5)*13;
        const t = i/(rim.length-1);
        const mid = add(mix(center,v,.58),curv+(t-.5)*4, Math.sin(t*7)*4);
        const xy = u => mix(mix(center,mid,u),mix(mid,v,u),u);
        const end = random()<.08?.88:random()*.31+.16;
        const len = 1-(.035+random()**3*.25);
        const fold = i%13===0 || near(v,border(i+2))<2;
        d+=line('M'+pt(xy(.11))+'Q'+pt(xy(end*.56))+' '+pt(xy(end)),n((.25+random()*.33)*shade));
        if(random()>.19)d+=line('M'+pt(v)+'Q'+pt(xy((len+1)/2))+' '+pt(xy(fold?.64:len)),n(.19+random()*.21));
        if(i%3===0)d+=line('M'+pt(xy(.1))+'Q'+pt(xy(.2))+' '+pt(xy(.27+random()*.09)),.9);
      });
      return d;
    }
    sketch+=petal([130,80],[234,155],[[149,72],[162,67],[172,68],[181,63],[196,61],[203,56],[214,58],[219,64],[222,76],[231,84],[235,97],[230,107],[233,118]],'#ffe7a0',11);
    sketch+=petal([170,107],[247,190],[[228,116],[243,98],[251,96],[268,87],[280,89],[282,94],[294,97],[295,103],[289,106],[285,116],[268,130],[256,141],[246,146],[232,160],[221,162]],'#ffdf8a',9,1.35);
    sketch+=petal([90,124],[169,85],[[62,112],[64,100],[74,94],[86,85],[97,84],[103,81],[117,83],[131,76],[140,81],[150,80],[160,90],[162,103]],paper,-10);
    sketch+=petal([97,88],[82,194],[[65,103],[54,104],[50,111],[41,114],[38,125],[28,132],[24,140],[20,145],[22,154],[18,159],[22,169],[32,175],[35,181],[51,181],[63,176]],paper,-6);
    sketch+=petal([71,153],[164,176],[[66,171],[53,177],[49,186],[55,193],[58,202],[71,209],[81,207],[89,211],[103,210],[112,204],[118,202],[127,198],[130,190],[140,183],[148,170]],'#ffe9a4',5);
    sketch+=line('M159 157Q195 171 224 151Q256 137 280 109Q274 121 254 140Q238 152 232 158Q210 174 184 169Q166 166 159 157Z',.92,paper);
    sketch+=loop(29,i=>{let t=i/29;return line(L([177+54*t,163+5*Math.sin(t*3)-9*t],[183+55*t,167+6*Math.sin(t*3)-13*t]),.43)});
    sketch+='<g transform="translate(146 147) rotate(-17)">';
    sketch+=loop(84,i=>{
      const a=i/84*Math.PI*2, r=16+random()*19;
      const pos=polar(a,r,r*.62),q=polar(a-.23,r*.6,r*.47);
      return line('M0 0Q'+pt(q)+' '+pt(pos),.52)+'<ellipse cx="'+n(pos[0])+'" cy="'+n(pos[1])+'" rx="'+n(1+random())+'" ry=".85" stroke-width=".58" fill="'+(random()>.6?'#2a2314':paper)+'"/>';
    });
    sketch+=line('M-10 0Q-12 11 0 13Q10 10 11 0Z',1,paper);
    sketch+=loop(11,i=>line('M'+(i*2-10)+' 0l'+n((5-i)*.56)+' '+n(10+2*Math.sin(i/11*3)),.55));
    sketch+='<ellipse cx="0" cy="-2" rx="11" ry="7" stroke-width="1" fill="'+paper+'"/>';
    sketch+=loop(15,i=>line(L([0,-2],add(polar(i*.419,10,6),0,-2)),1));
    return sketch+'</g></g>';
  }
  const building = '<path fill="#ff951e" d="M0 183L225 74V161L0 231Z"/><path fill="#7e0e22" d="M225 74L340 151V250H225Z"/><path fill="#570c08" d="M0 225L225 145V250H0Z"/><path fill="#310909" d="M133 174L225 145V211Z"/><path fill="#ff4529" d="M133 174L340 240V250H133Z"/>';
  const grid = path(loop(9,i=>'M'+(19+i*37.75)+' 82V232')+loop(6,i=>'M19 '+(82+i*30)+'H321'),'stroke="#718674" stroke-width=".55" fill="none"');
  const points=[218,195,173,185,162,136,148,118,92].map((y,i)=>[19+i*37.75,y]);
  const chart=grid+path('M'+points.map(pt=>pt.join(' ')).join('L'),'fill="none" stroke="#122117" stroke-width="2.1"')+points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===8?5:3.3)+'" fill="'+(i%2||i===8?'#122117':'#e0efdc')+'" stroke="#122117" stroke-width="1.7"/>').join('');
  const optics = loop(24,i=>{
    const f=Math.pow(1-i/25,2.1);
    return '<ellipse cx="'+n(88+119*f)+'" cy="'+n(198-35*f)+'" rx="'+n(34+162*f)+'" ry="'+n(17+71*f)+'" transform="rotate(-10 '+n(88+119*f)+' '+n(198-35*f)+')" fill="'+(i%2?'#e7c6fb':'#1f1021')+'"/>';
  });
  return [
    print('Flora',['Pflanzen','Formen','Lebensräume'],'#ffedaf',66,flora(),true),
    print('Form',['Architektur','Objekt','Raum'],'#fc6454',60,building),
    print('Finanzplan',['Umsatz','Kosten','Ergebnis'],'#e0efdc',43,chart),
    print('Plakat',['Typografie','Plakatgestaltung','Visuelle Systeme'],'#e7c6fb',52,optics)
  ];
})();
