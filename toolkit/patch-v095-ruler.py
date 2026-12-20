"""Omit the last Design/Present label if it would be cropped at the canvas edge."""
def apply(header,bundle):
    for old,new in [
        ('let o=e+"/"+i;if(r.dataset.scale===o)return;r.dataset.scale=o;let a=[];for(let s=0;s<e;s+=i)',
         'let end95=e-(6+7*String(Math.ceil(e)).length)/n,o=i+"/"+e+"/"+Math.ceil(end95/i);if(r.dataset.scale===o)return;r.dataset.scale=o;let a=[];for(let s=0;s<end95;s+=i)'),
        ('''if(axis.dataset.interval===String(interval))continue;
         axis.dataset.interval=String(interval);''',
         '''const end95=extent-(3+4*String(Math.ceil(extent)).length)*extent/axisSize;
         const scale95=[interval,extent,Math.ceil(end95/interval)].join("/");
         if(axis.dataset.scale95===scale95)continue;
         axis.dataset.scale95=scale95;
         axis.dataset.interval=String(interval);'''),
        ('for(let at=interval;at<extent;at+=interval){','for(let at=interval;at<end95;at+=interval){')
    ]:
        if bundle.count(old)!=1: raise ValueError(old)
        bundle=bundle.replace(old,new)
    return header,bundle
