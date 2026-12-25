import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {stage,switchFeeds} from './kv.mjs';

const read = f=>JSON.parse(readFileSync(f,'utf8'));
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const config=read(new URL('./release.json',import.meta.url));
const {version,previous,previousWindows,windows}=config;
const html='toolkit/kulinna-toolkit.html';
const scratch=join(process.env.RUNNER_TEMP || '/tmp','toolkit-'+version);
const directory=join(scratch,'components');
const origin='https://tools.kulinna.art';
const run=(bin,args)=>execFileSync(bin,args,{stdio:'inherit'});
const wrangler=(...args)=>run('toolkit/deploy/node_modules/.bin/wrangler',
  ['versions',...args,'--config','wrangler.portal.jsonc']);
const assert=(condition,message)=>{if(!condition) throw Error(message)};
async function retry(fn){
  for(const ms of [0,5000,15000,30000,45000]){
    if(ms) await delay(ms);
    try{return await fn()}catch(err){if(ms===45000) throw err;console.warn(err.message)}
  }
}
async function request(path){
  const r=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(90000)});
  assert(r.ok,path+' HTTP '+r.status);
  return r;
}
async function digest(path,expected){
  const result=await request(path);
  assert(sha(new Uint8Array(await result.arrayBuffer()))===expected,'Bad hash '+path);
}
async function channel(key){
  return (await (await request('/toolkit/updates/'+key+'.json')).json()).version;
}
async function verifyLive(){
  const capture=read('web/site-media/apps/manifest.json');
  assert(await channel('browser')===version,'Browser channel pending');
  assert(await channel('windows')===(windows?version:previousWindows),'Unexpected Windows channel');
  await digest('/toolkit/studio/',capture.sourceSha256);
  const home=await (await request('/')).text();
  assert(home.includes('store-shelf') && home.includes(version),'Portal version mismatch');
  const revision=home.match(/apps\/documents\.svg\?v=([a-f0-9]+)/)?.[1];
  assert(revision,'Missing portal assets');
  for(const [name,image] of Object.entries(capture.images)){
    await digest('/assets/tools-portal/apps/'+name+'.webp?v='+revision,image.sha256);
  }
  if(windows) await digest('/toolkit/updates/v'+version+'/Kulinna%20Toolkit%20Setup.exe',windows.sha256);
}
async function active(){
  const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+process.env.CLOUDFLARE_ACCOUNT_ID+
    '/workers/scripts/kulinna-tools-portal/deployments',{headers:{authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN},signal:AbortSignal.timeout(30000)});
  assert(response.ok,'Unable to read current Worker deployment');
  const versions=(await response.json()).result.deployments[0].versions;
  assert(versions.length===1 && versions[0].percentage===100,'Refusing to overwrite a traffic split');
  return versions[0].version_id;
}
export async function rollOut({activate,restore,switchChannels,check}){
  let undo;
  try{
    await activate();
    undo=await switchChannels();
    await check();
  } catch(error){
    const failures=[error];
    for(const action of [undo,restore]){
      if(action) try{await action()}catch(e){failures.push(e)}
    }
    throw new AggregateError(failures,'Deployment failed. See restoration results.');
  }
}
async function publish(){
  assert(!windows?.manualUnsignedException,'Unsigned exceptions require manual release');
  assert(process.env.CLOUDFLARE_API_TOKEN,'Set CLOUDFLARE_API_TOKEN first');
  const from=await active();
  console.log('Previous Worker',from);
  assert(await channel('browser')===previous && await channel('windows')===previousWindows,
    'Live versions changed. Check release.json before publishing.');
  await stage({directory,html});
  await retry(()=>run('python',['toolkit/windows/verify-update-paths.py',html,
    ...readdirSync(join(scratch,'baselines')).map(name=>join(scratch,'baselines',name)),'--bridge','5']));
  const tag='kt-'+process.env.GITHUB_RUN_ID+'-'+process.env.GITHUB_RUN_ATTEMPT;
  wrangler('upload','--keep-vars','--tag',tag);
  const list=JSON.parse(execFileSync('toolkit/deploy/node_modules/.bin/wrangler',
    ['versions','list','--json','--config','wrangler.portal.jsonc'],{encoding:'utf8'}));
  const candidates=list.filter(v=>v.annotations?.['workers/tag']===tag);
  assert(candidates.length===1 && candidates[0].id,'Unidentified upload');
  const to=candidates[0].id;
  assert(await active()===from,'Concurrent deployment detected');
  await rollOut({
    activate:async()=>{
      wrangler('deploy',to+'@100%','--yes');
      await retry(async()=>assert(await active()===to,'Worker transition pending'));
      if(windows) await retry(()=>digest('/toolkit/updates/v'+version+'/Kulinna%20Toolkit%20Setup.exe',windows.sha256));
    },
    restore:async()=>{
      const current=await active();
      if(current===from)return;
      assert(current===to,'Another Worker has been deployed. Do not overwrite it.');
      wrangler('deploy',from+'@100%','--yes');
      await retry(async()=>assert(await active()===from,'Verify previous Worker'));
      console.log('Restored Worker',from);
    },
    switchChannels:()=>switchFeeds({version,previous:{browser:previous,'windows-setup':previousWindows},html,windows:!!windows}),
    check:()=>retry(verifyLive)
  });
}
function prepare(){
  const args=['toolkit/deploy/prepare.py','--version',version,'--previous',previous,'--out',scratch];
  if(windows){
    const checks=[[windows.verificationRun,'verify-toolkit-',windows.commit]];
    if(!windows.manualUnsignedException)checks.push([windows.signingRun,'toolkit-signed-windows.yml',windows.source]);
    else assert(version==='0.108.0' && windows.manualUnsignedException===version &&
      windows.verificationRun===51857782929 && windows.commit==='a9ff61b4744d508944570b465089ced4a7db924e','Unknown unsigned test');
    for(const [id,path,commit] of checks){
      assert(Number.isSafeInteger(id) && /^[a-f0-9]{40}$/.test(commit),'Invalid Windows proof');
      const result=JSON.parse(execFileSync('gh',['api','repos/richardkulinna/kat/actions/runs/'+id]));
      assert(result.head_sha===commit && result.conclusion==='success' &&
        result.path.startsWith('.github/workflows/'+path) && result.event!=='pull_request','Windows checks missing');
    }
    if(!windows.manualUnsignedException){
      const signed=join(scratch,'signed');
      run('gh',['run','download',String(windows.signingRun),'-n','Kulinna-Toolkit-'+version+'-Signed-Windows','-D',signed]);
      assert(sha(readFileSync(join(signed,'Kulinna-Toolkit-'+version+'-Setup-win-x64.exe')))===windows.sha256 &&
         sha(readFileSync(join(signed,'kulinna-toolkit.html')))===sha(readFileSync(html)),'Signed artifacts differ');
    }
    args.push('--windows-commit',windows.commit,'--setup-sha',windows.sha256);
  }
  run('python',args);
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const action={prepare,publish,check:verifyLive}[process.argv[2]];
  assert(typeof action==='function','Use prepare, publish or check');
  await action();
}
