import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {toolkitSyncedDefaults} from '../web/toolkit-preferences-schema.mjs';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');

test('Visual Update renders distinct previews for each editor without network access', async () => {
  const window = {};
  runInNewContext(await read('visual/scenes.js'), {window}, {timeout: 2000});
  const areas = ['writer','slides','data','design','motion','pdf','text','references','invoice'];
  const scenes = areas.map(area => window.ktScene(area));
  assert.equal(new Set(scenes).size, areas.length);
  for (const scene of scenes) {
    assert.match(scene, /^<svg[^>]*viewBox="0 0 320 155"/);
    assert.ok(scene.endsWith('</svg>'));
  }
  assert.equal(window.ktScene('unknown'), '');
  assert.equal(toolkitSyncedDefaults.motion, 'full');
  assert.equal(toolkitSyncedDefaults.appIconStyle, 'glass');
});

test('CI builds the versioned Toolkit with the visual shell and white Write paper', async t => {
  if (!process.env.CI || (process.env.GITHUB_WORKFLOW && process.env.GITHUB_WORKFLOW !== 'Studio Web')) return t.skip('requires the CI build step');
  const html = await read('kulinna-toolkit.html');
  const version = (await read('build-toolkit.py')).match(/^version = "([0-9.]+)"$/m)[1];
  assert.ok(html.includes('name="kulinna-version" content="'+version+'"'));
  for (const file of ['visual/visual.js','visual/writer.css','visual/scenes.js','visual/ribbon.js']) {
    assert.ok(html.includes(await read(file)), file);
  }
  assert.ok(html.includes('background-color:#fff!important'));
});
