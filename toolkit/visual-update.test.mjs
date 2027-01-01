import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

import {toolkitSyncedDefaults} from '../web/toolkit-preferences-schema.mjs';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');

test('App folders expose their contents without loading sidebar scenes', async () => {
  const visual = await read('visual/visual.js');
  assert.match(visual, /rail-members/);
  assert.doesNotMatch(visual, /ktScene|kt-peek|ktLiveRail118/);
  assert.equal(toolkitSyncedDefaults.motion, 'full');
  assert.equal(toolkitSyncedDefaults.appIconStyle, 'glass');
});

test('CI builds the versioned Toolkit with the visual shell and white Write paper', async t => {
  if (!process.env.CI || (process.env.GITHUB_WORKFLOW && process.env.GITHUB_WORKFLOW !== 'Studio Web')) return t.skip('requires the CI build step');
  const html = await read('kulinna-toolkit.html');
  const version = (await read('build-toolkit.py')).match(/^version = "([0-9.]+)"$/m)[1];
  assert.ok(html.includes('name="kulinna-version" content="'+version+'"'));
  for (const file of ['visual/visual.js','visual/writer.css','visual/ribbon.js']) {
    assert.ok(html.includes(await read(file)), file);
  }
  assert.doesNotMatch(html, /ktScene|kt-peek|ktLiveRail118|folder-menu86/);
  assert.ok(html.includes('background-color:#fff!important'));
});
