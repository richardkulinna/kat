"""Public byte identity on resume and full download on changed validator."""
import sys,subprocess,tempfile,hashlib
from pathlib import Path
src=Path(sys.argv[1])
for path in [src/'interface.gz',min(src.glob('from-*.gz'),key=lambda p:p.stat().st_size)]:
    data=path.read_bytes()
    tag='"'+hashlib.sha256(data).hexdigest()+'"'
    url='https://tools.kulinna.art/toolkit/components/v'+sys.argv[2]+'/'+path.name
    with tempfile.TemporaryDirectory() as work:
        header=Path(work)/'headers'
        def get(start,guard,code):
            body=subprocess.check_output(['curl','-fsSL','--retry','3','--max-time','60','-D',str(header),
                '-H','Range: bytes='+str(start)+'-','-H','If-Range: '+guard,url])
            info=header.read_text().lower()
            assert ' '+str(code)+' ' in info and 'etag: '+tag in info,(code,info[:460])
            return body
        gap=len(data)//2
        assert data[:gap]+get(gap,tag,206)==data
        assert get(gap,'"out-of-date"',200)==data
        print(path.name,'verified',len(data))
