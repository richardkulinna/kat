"""Extend the local invoice register without changing original invoice files."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    css=(root/"toolkit-v073-invoice.css").read_text(encoding="utf-8")
    js=(root/"toolkit-v073-invoice.js").read_text(encoding="utf-8")
    qr=(root/"toolkit-v073-qrcode.js").read_text(encoding="utf-8")
    anchor="  function paymentEvents(record) { return record.paymentEvents ?? []; }"
    if bundle.count(anchor)!=1:
        raise ValueError("Missing invoice register anchor")
    return header.replace("</head>","<style>"+css+"</style></head>",1),bundle.replace(anchor,qr+"\n"+js+"\n"+anchor,1)
