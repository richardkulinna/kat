import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const catalog=JSON.parse(await readFile(new URL('catalog.json',import.meta.url),'utf8'));

// Inspect each real editor after the capture fixture has opened its document.
// Never change user drawings, transition diagrams, module marks or file icons.
export async function verifyActions(page,area) {
  const report=await page.evaluate(icons=>{
    const issues=[], symbols=new Set(), templates=new Map();
    for(const node of document.querySelectorAll('svg[data-handstrich]')){
      const id=node.dataset.handstrich;
      symbols.add(id);
      if(!templates.has(id)){
        const holder=document.createElement('template');
        holder.innerHTML=icons[id]||'';
        templates.set(id,holder.content.firstElementChild?.innerHTML);
      }
      const line=node.querySelector(':scope > [data-classic105]');
      const ink=node.querySelector(':scope > [data-ink105]');
      if(!line?.childElementCount||!ink || (node.checkVisibility() &&
        (getComputedStyle(line).display==='none'||getComputedStyle(ink).display!=='none')))issues.push('pair:'+id);
      if(ink?.innerHTML!==templates.get(id)||node.getAttribute('aria-hidden')!=='true'||node.getAttribute('focusable')!=='false')issues.push(id);
    }
    for(const button of document.querySelectorAll('button,[role=button]')){
      if(button.closest('[contenteditable=true],.slide-object,.home-cover, .preview-content')) continue;
      const key=button.dataset.uiIcon||'';
      if(key.startsWith('module:'))continue;
      if(button.querySelector('svg.lucide:not([data-handstrich])')) issues.push('old:'+button.outerHTML.slice(0,320));
      if(key && button.id!=='text-zoom-value' && !button.querySelector('[data-handstrich]') && button.checkVisibility()) issues.push('missing:'+button.id+':'+key);
    }
    return {issues,distinct:symbols.size};
  },catalog);
  console.log(area,report.distinct,'Klassisch + Handstrich');
  assert.deepEqual(report.issues,[],area);
}
