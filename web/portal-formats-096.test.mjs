import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withToolsSite} from './tools-site.mjs';

test('Sternwarte program TXT and CSV downloads contain the same three events', async () => {
  const app = withToolsSite(null,{});
  const rows = {};
  for (const ext of ['txt','csv']) {
    const url = 'https://tools.kulinna.art/muster/programm.' + ext;
    const head = await app.fetch(new Request(url,{method:'HEAD'}));
    assert.equal(head.body,null);
    const file = await app.fetch(new Request(url));
    assert.equal(file.headers.get('content-disposition'),'attachment; filename="programm.'+ext+'"');
    assert.equal(head.headers.get('content-type'),file.headers.get('content-type'));
    const lines = (await file.text()).trim().split('\r\n');
    assert.equal(lines.length,4);
    rows[ext] = lines.slice(1).map(l=>l.split(ext==='csv'?';':' · '));
  }
  assert.deepEqual(rows.txt,rows.csv);
  assert.deepEqual(rows.txt[0],['20.00 Uhr','Einführung unter der Kuppel']);
});
