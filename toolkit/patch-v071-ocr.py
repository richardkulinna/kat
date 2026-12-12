"""Install local OCR with opt-in, hash-pinned language packs."""
from pathlib import Path
import json


def apply(header,bundle):
    root=Path(__file__).parent
    dependencies={
      "core":["tesseract.js-core@6.0.0/tesseract-core-lstm.wasm.js","775a35df6f2ae100e02609443e6bd5cafcd07983dd6175454ca4a432a7730687"],
      "deu":["@tesseract.js-data/deu@1.0.0/4.0.0_best_int/deu.traineddata.gz","306c4280d0cbed46fbff727486bd43b92730181bae80f56941a091f363bdf28b"],
      "eng":["@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz","45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91"]
    }
    for value in dependencies.values():
        value[0]="https://cdn.jsdelivr.net/npm/"+value[0]
    anchor='function toolkitOpenAdvanced(area = document.body.dataset.activeWorkspace, options = {}) {'
    if bundle.count(anchor)!=1 or header.count('connect-src https://api.datacite.org/')!=1:
        raise ValueError("Unexpected OCR entry point")
    js=(root/'toolkit-v071-ocr.js').read_text().replace('/*dependencies*/',json.dumps(dependencies))
    header=header.replace('connect-src https://api.datacite.org/', 'connect-src '+' '.join(pair[0] for pair in dependencies.values())+' https://api.datacite.org/')
    search='return i(),Pe("pdf-search-results").hidden=!e.length,e.length}'
    if bundle.count(search)!=1:
        raise ValueError("Missing PDF search results")
    bundle=bundle.replace(search,'''i();
    const scan=!e.length&&Be?.searchQuery&&!toolkitIsWebsitePreview();
    if(scan){
        const row=Po("li"),button=Po("button","Scan? Aktuelle Seite erkennen");
        button.type="button";
        button.onclick=()=>toolkitOpenAdvanced("pdf",{panel:"local-ocr"});
        row.append(button);n.append(row);
    }
    Pe("pdf-search-results").hidden=!e.length&&!scan;
    return e.length;}''')
    bundle=bundle.replace('let i=bL();i&&bv(!0),Bn(i?', 'let i=bL();(i||!Pe("pdf-search-results").hidden)&&bv(!0),Bn(i?',1)
    return header,bundle.replace(anchor,js+'\n'+anchor)
