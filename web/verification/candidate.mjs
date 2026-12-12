import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export const repo = 'richardkulinna/kat';
export const branch = 'ci/toolkit-web-063';
export const workflow = '.github/workflows/web.yml';
export const digest = '40f0817f2eaffdf90787b167bb2fada54d9cf0f6ed9cf6385efc84bff8736dff';
const file = 'kulinna-toolkit.html';
const check = (v, message) => { if (!v) throw new Error(message); };
export function validate(run, artifact, sha, id, attempt) {
  check(/^[0-9a-f]{40}$/.test(sha) && Number.isSafeInteger(id) && id>0 &&
    Number.isSafeInteger(attempt) && attempt>0,'Invalid identity');
  assert.deepEqual([run.id,run.run_attempt,run.repository.full_name,run.head_repository.full_name,
    run.head_sha,run.head_branch,run.event,run.path,run.status,run.conclusion],
    [id,attempt,repo,repo,sha,branch,'push',workflow,'completed','success']);
  check(Number.isSafeInteger(artifact.id) && artifact.id>0 && /^sha256:[a-f0-9]{64}$/.test(artifact.digest),'Invalid artifact');
  assert.deepEqual([artifact.name,artifact.expired,artifact.workflow_run.id,artifact.workflow_run.head_sha],
    [`web-${sha}-${attempt}`,false,id,sha]);
  return {repository:repo,commit:sha,run:id,attempt,artifact:artifact.id,archive:artifact.digest,sha256:digest};
}
export function checkBytes(bytes,expected=digest) {
  check(createHash('sha256').update(bytes).digest('hex')===expected,'Content digest mismatch');
}
export function checkReview(record,approved) {
  assert.deepEqual(approved,record);
}
// The caller must receive the approved record from a separate protected review.
// No decision is issued here. The output is a local handoff only.
async function verify([sha,run,attempt,approval,out]) {
  const gh=(...args)=>execFileSync('gh',args,{maxBuffer:40*1024*1024,env:{...process.env,GH_HOST:'github.com'}});
  const api=path=>JSON.parse(gh('api',`repos/${repo}/actions/${path}`));
  check(/^[a-f0-9]{40}$/.test(sha) && /^[1-9]\d*$/.test(run) && /^[1-9]\d*$/.test(attempt),'Expected commit, run and attempt');
  const records=api(`runs/${run}/artifacts?name=web-${sha}-${attempt}`);
  check(records.total_count===1 && records.artifacts.length===1,'Expected one artifact');
  const record=validate(api('runs/'+run),records.artifacts[0],sha,Number(run),Number(attempt));
  const zip=gh('api',`repos/${repo}/actions/artifacts/${record.artifact}/zip`);
  checkBytes(zip, record.archive.slice(7));
  const bytes=execFileSync('python3',['-c',`import io,sys,zipfile
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
 if z.namelist()!=["${file}"] or z.infolist()[0].file_size!=20806728: raise ValueError("Unexpected archive")
 sys.stdout.buffer.write(z.read("${file}"))`],{input:zip,maxBuffer:22*1024*1024});
  checkBytes(bytes);
  const {mkdtemp,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const tmp=await mkdtemp(join(tmpdir(),'candidate-'));
  try {
    const path=join(tmp,file);
    await writeFile(path,bytes,{flag:'wx'});
    gh('attestation','verify',path,'--repo',repo,'--signer-workflow',repo+'/'+workflow,
       '--source-ref','refs/heads/'+branch,'--source-digest',sha,'--deny-self-hosted-runners',
       '--predicate-type','https://slsa.dev/provenance/v1');
    console.log(JSON.stringify(record));
    if (approval || out) {
      check(approval && out,'Both a protected record and a fresh destination are required');
      checkReview(record,JSON.parse(await readFile(approval,'utf8')));
      await writeFile(out,bytes,{flag:'wx',mode:0o600});
      checkBytes(await readFile(out));
    }
  } finally { await rm(tmp,{recursive:true,force:true}); }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  await verify(process.argv.slice(2));
