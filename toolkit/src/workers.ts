type Note = {title:string; text:string};
type Search = {rows: Note[]; query:string; show:(matches:Note[])=>void};

// Notes are immutable snapshots. Keep the partitions in memory only while
// searching, so subsequent keystrokes need transfer only the query.
const source = `
let index = [];
onmessage = ({data:{rows,query}}) => {
  if (rows) index = rows.map(row => row.toLocaleLowerCase());
  const hits = [];
  index.forEach((value,i) => {if (value.includes(query)) hits.push(i)});
  postMessage(hits);
}`;

export function noteSearch() {
  let pool: Worker[] = [];
  let active: Search | undefined, latest: Search | undefined;
  let indexed: Note[] | undefined;
  let timer = 0, disabled = false;
  function stop() {
    clearTimeout(timer);
    pool.forEach(worker => worker.terminate());
    pool = [];
    active = indexed = undefined;
  }
  function fallback() {
    stop();
    disabled = true;
    const job = latest;
    latest = undefined;
    if (job) job.show(job.rows.filter(row =>
      (row.title+" "+row.text).toLocaleLowerCase().includes(job.query)));
  }
  function run(job: Search) {
    clearTimeout(timer);
    active = job;
    try {
      if (!pool.length) {
        const url = URL.createObjectURL(new Blob([source], {type:"text/javascript"}));
        try {
          for (let i=0;i<Math.min(job.rows.length >= 1024 ? 4 : 2,navigator.hardwareConcurrency || 1);i++)
            pool.push(new Worker(url));
        } finally { URL.revokeObjectURL(url); }
      }
      const stride = Math.ceil(job.rows.length / pool.length);
      const results: Note[][] = [];
      let pending = pool.length;
      timer = window.setTimeout(fallback, 4000);
      pool.forEach((worker,i) => {
        worker.onerror = worker.onmessageerror = () => {
          if (active === job) fallback();
        };
        worker.onmessage = ({data}: MessageEvent<number[]>) => {
          if (active !== job) return;
          results[i] = data.map(n=>job.rows[i*stride+n]);
          if (--pending) return;
          clearTimeout(timer);
          indexed = job.rows;
          active = undefined;
          if (latest && latest !== job) return run(latest);
          timer = window.setTimeout(stop, 30000);
          if (latest === job) {
            latest = undefined;
            job.show(results.flat());
          }
        };
        const rows = indexed === job.rows ? undefined :
          job.rows.slice(i*stride,(i+1)*stride).map(r=>r.title+" "+r.text);
        worker.postMessage({rows,query:job.query});
      });
    } catch { fallback(); }
  }
  return (rows:Note[], query:string, show:Search["show"]) => {
    latest = undefined;
    if (!query) return show(rows);
    latest = {rows,query,show};
    if (disabled || (rows.length<64 && rows.reduce((n,r)=>n+r.title.length+r.text.length,0)<65536)) {
      const job = latest;
      latest = undefined;
      return show(job.rows.filter(row => (row.title+" "+row.text).toLocaleLowerCase().includes(query)));
    }
    if (!active) run(latest);
  };
}
