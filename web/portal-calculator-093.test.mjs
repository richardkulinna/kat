import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withToolsSite} from './tools-site.mjs';

test('Print job CSV streams 100,000 rows and uses the same cent rounding as the preview',async () => {
  const app = withToolsSite(null,{});
  const endpoint = 'https://tools.kulinna.art/muster/druckauftraege.csv';
  const head = await app.fetch(new Request(endpoint,{method:'HEAD'}));
  assert.equal(head.body,null);
  const csv = await app.fetch(new Request(endpoint));
  assert.match(csv.headers.get('content-disposition'),/attachment/);
  const rows = (await csv.text()).trim().split('\r\n');
  assert.equal(rows.length,100001);
  assert.equal(rows[1],'1;120;1,35;162,00;19;30,78;192,78');
  for(const n of [500,501,9999,100000]) {
    const [id,count,unit,net,rate,tax,total] = rows[n].split(';').map(value=>Number(value.replace(',','.')));
    assert.equal(id,n);
    assert.equal(Math.round(unit * 100) * count, Math.round(net * 100));
    assert.equal(Math.round(net * 100 * rate / 100),Math.round(tax * 100));
    assert.equal(Math.round((tax+net)*100),Math.round(total*100));
  }
});
