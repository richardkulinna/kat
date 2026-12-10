"""Preserve common Excel validations and elapsed-hour cells on Data round trips."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    matches = source.count(old)
    if matches != 1:
        raise ValueError(f"Expected one Office compatibility anchor, found {matches}: {old[:120]}")
    return source.replace(old, new)


def apply(header, bundle):
    marker = "async function i7e(t){"
    bundle = replace(bundle, marker, (ROOT / "toolkit-v054-office.js").read_text() + "\n" + marker)
    anchors = (
        ('title:S,cells:b,formats:v,formulaCache:k,date1904:u,workbookSheet:S,',
         'title:S,cells:b,formats:v,formulaCache:k,validations:toolkitOfficeReadValidations(w),date1904:u,workbookSheet:S,'),
        ('workbookHidden:t.workbookHidden,date1904:t.date1904===!0,selected:',
         'workbookHidden:t.workbookHidden,validations:t.validations??[],date1904:t.date1904===!0,selected:'),
        ('...t.date1904&&{date1904:!0},...t.formats?.size',
         '...t.date1904&&{date1904:!0},...t.validations?.length&&{validations:t.validations},...t.formats?.size'),
        ('e.workbookHidden:void 0,date1904:e.date1904===!0,title:FV(e.title)',
         'e.workbookHidden:void 0,validations:toolkitOfficeValidations(e.validations),date1904:e.date1904===!0,title:FV(e.title)'),
        ('</sheetData>\n    ${o?', '</sheetData>\n    ${toolkitOfficeWriteValidations(t.validations)}\n    ${o?'),
        ('p="";d>=14&&d<=17',
         'p="",elapsed=toolkitOfficeElapsedFormat(d,h);elapsed?p=elapsed:d>=14&&d<=17'),
        ('["percent","decimal","date","datetime","time","EUR","GBP","USD"].includes(t?.number)',
         '["percent","decimal","date","datetime","time","elapsedMinutes","elapsedSeconds","EUR","GBP","USD"].includes(t?.number)'),
        ('function V8(t,e,n){if(typeof t!="number"||!e?.number)return null;',
         'function V8(t,e,n){if(typeof t!="number"||!e?.number)return null;if(e.number==="elapsedMinutes"||e.number==="elapsedSeconds")return toolkitOfficeDisplayElapsed(t,e.number);'),
        ('datetime:"dd.mm.yyyy hh:mm:ss",time:"hh:mm:ss"},l=',
         'datetime:"dd.mm.yyyy hh:mm:ss",time:"hh:mm:ss",elapsedMinutes:"[h]:mm",elapsedSeconds:"[h]:mm:ss"},l='),
    )
    for old, new in anchors:
        bundle = replace(bundle, old, new)
    return header, bundle
