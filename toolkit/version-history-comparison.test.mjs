import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('./toolkit-v036-history-ui.js', import.meta.url), 'utf8');
const {toolkitVersionChanges: compare, toolkitVersionContent: content} = runInNewContext(`${source}\n({toolkitVersionChanges,toolkitVersionContent});`);
const change = (current, previous, workspace = 'text') => JSON.parse(JSON.stringify(compare(content(current, workspace).entries, content(previous, workspace).entries)));

test('marks removed, returning and moved content relative to restoring the selected backup', () => {
  assert.deepEqual(change('A\nbleibt\nverschoben\nheute', 'verschoben\nA\nbleibt\ngestern'), [
    {type:'removed', text:'heute'}, {type:'moved', text:'verschoben'}, {type:'added', text:'gestern'},
  ]);
  assert.deepEqual(change('Buchstabe A', 'Buchstabe B'), [{type:'removed', text:'Buchstabe A'}, {type:'added', text:'Buchstabe B'}]);
  assert.deepEqual(change('gleich\ngleich', 'gleich\ngleich'), []);
});

test('recognizes slides objects and cells moved without changing their content', () => {
  const slides = x => ({deck:{slides:[{id:'one',objects:[{id:'textbox',type:'text',x,y:200,text:'Beispiel'}]}]}});
  assert.deepEqual(change(slides(200), slides(100), 'slides'), [{type:'moved', text:'Objekt · Beispiel'}]);
  assert.deepEqual(change({cells:[[10,'Wert']]}, {cells:[[80,'Wert']]}, 'data'), [{type:'moved', text:'Zeile 2, Spalte 1 · Wert'}]);
});
