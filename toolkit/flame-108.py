"""python flame-108.py switch.cpuprofile > switch.svg (sample-count flame graph)"""
from html import escape
import json,sys
from pathlib import Path
nodes={n['id']:n for n in json.loads(Path(sys.argv[1]).read_text())['nodes']}
def size(i):
    n=nodes[i]
    n['width']=0 if n['callFrame']['functionName']=='(idle)' else n.get('hitCount',0)+sum(map(size,n.get('children',[])))
    return n['width']
total=size(1)
rects=[]
def draw(i,x,depth):
    n=nodes[i]
    width=n['width']*1400/total
    if width<0.7:return
    f=n['callFrame']
    label=f['functionName'] or 'Zeile '+str(f['lineNumber']+1)
    rects.append((x,depth,width,label,n['width']))
    for j in sorted(n.get('children',[]),key=lambda j:-nodes[j]['width']):
        draw(j,x,depth+1)
        x+=nodes[j]['width']*1400/total
draw(1,0,0)
h=max(r[1] for r in rects)*22+68
print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 {h}" font-family="monospace" font-size="12"><style>g:hover rect{{fill:#9eece3}}</style><text x="8" y="20">Write ↔ Code · {total} aktive CPU-Stichproben · Breite einschließlich Unterfunktionen</text>')
for x,d,w,name,count in rects:
    y=h-22*(d+1)
    print(f'<g><title>{escape(name)} · {count/total:.1%}</title><rect x="{x}" y="{y}" width="{w-.4}" height="21" fill="hsl({(d*7+336)%360},88%,78%)"/>')
    if w>30:print(f'<text x="{x+4}" y="{y+15}">{escape(name[:int((w-8)/7.5)])}</text>')
    print('</g>')
print('</svg>')
