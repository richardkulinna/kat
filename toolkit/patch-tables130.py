"""Preserve format in the same editor transaction as insertion, including edge handles."""
from pathlib import Path

def apply(header, bundle):
    root = Path(__file__).parent
    edits = {
        't.insert(t.mapping.map(n+c),l.createAndFill())':
            't.insert(t.mapping.map(n+c),l.createAndFill(inherit130(r.nodeAt(e.map[s-Number(i>0)]),false)))',
        'h=d?.createAndFill();h&&a.push(h)':
            'h=d?.createAndFill(inherit130(r.nodeAt(e.map[u-(i>0?e.width:0)]),true));h&&a.push(h)',
        'Du(r.type.schema).row.create(null,a)':
            'Du(r.type.schema).row.create({height86:r.child(Math.max(0,i-1)).attrs.height86},a)',
        'const toolkitWriterDragExclusions = "a, button':
            'const toolkitWriterDragExclusions = "td, th, a, button',
        'if(change.kind==="insert")sizes.splice(at,0,null);':
            'if(change.kind==="insert"&&at<=sizes.length)sizes.splice(at,0,sizes[Math.max(0,at-1)]??null);',
        'case "insert": if (index >= at) coordinates[axis]++; break;':
            '''case "insert":
        if (index >= at) coordinates[axis]++;
        if (index === Math.max(0,at-1)) {
          const clone = coordinates.slice();
          clone[axis] = at;
          return [[coordinates.join(":"),format],[clone.join(":"),structuredClone(format)]];
        }
        break;''',
        'function toolkitInstallTableCommands() {':
            (root/'tables130.js').read_text() + '\nfunction toolkitInstallTableCommands() {',
    }
    for old,new in edits.items():
        if bundle.count(old)!=1:
            raise ValueError(f'Tables 130 missing unique marker {old}')
        bundle=bundle.replace(old,new,1)
    return header.replace('</head>','<style data-kt-base>'+ (root/'tables130.css').read_text()+'</style></head>',1),bundle
