"""Identify the visible document for Windows taskbar snapshots."""


def apply(header, bundle):
    replacements = (
        ('title:p?.title||"",documents:h,activeDirty:',
         'title:p?.title||"",previewDocument:document.body.dataset.overview||!p?null:p.id,documents:h,activeDirty:'),
        ('for(let d of["kulinna:workspace-changed","kulinna:documents","kulinna:close-state"])document.addEventListener(d,()=>l());',
         'for(let d of["kulinna:workspace-changed","kulinna:documents","kulinna:close-state","kulinna:overview"])document.addEventListener(d,()=>l());'),
    )
    for old, new in replacements:
        if bundle.count(old) != 1:
            raise ValueError(f'Expected a single Windows taskbar integration anchor: {old}')
        bundle = bundle.replace(old, new, 1)
    return header, bundle
