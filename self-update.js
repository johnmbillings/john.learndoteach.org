/* Site-wide self-update.
   GitHub Pages lets browsers cache a page for ten minutes and Safari often keeps it longer, so every page
   includes this script. It watches the page itself and every same-origin script and stylesheet the page
   loads, checks their etags a few seconds after load, every three minutes, and whenever the tab comes back,
   and reloads once when anything has changed. The deploy also stamps each page with its commit (a
   site-build meta tag) and publishes the same stamp in version.txt; a page whose stamp differs from the
   server's is one the browser served from its cache after a newer deploy, and it reloads at its first
   check rather than waiting for the deploy after that. A page may define window.selfUpdateHold = () => true
   to postpone the reload while something is in progress; it then happens at the next quiet moment.
   Include with: <script src="self-update.js" defer></script> */
(function(){
  if(location.protocol==='file:')return;
  const own=location.pathname.endsWith('/')?location.pathname+'index.html':location.pathname;
  function files(){const s=new Set([own]);for(const el of document.querySelectorAll('script[src],link[rel="stylesheet"][href]')){try{const u=new URL(el.src||el.href,location.href);if(u.origin===location.origin)s.add(u.pathname);}catch(e){}}return [...s];}
  let tag=null,pending=null,busy=false;
  async function tagOf(){const out=[];for(const f of files()){try{const r=await fetch(f+'?v='+Date.now(),{method:'HEAD',cache:'no-store'});out.push(r.ok?(r.headers.get('etag')||r.headers.get('last-modified')||'x'):'?');}catch(e){out.push('?');}}return out.join('|');}
  const built=(document.querySelector('meta[name="site-build"]')||{}).content||'';
  async function stale(){/* the stamp this page was built with against the one the server has now */
    if(!built)return false;try{const r=await fetch('/version.txt?v='+Date.now(),{cache:'no-store'});if(!r.ok)return false;const v=(await r.text()).trim();return v&&v!==built?'build:'+v:false;}catch(e){return false;}}
  async function check(){if(document.hidden||busy)return;busy=true;try{const s=await stale();if(s){pending=s;tryReload();return;}
    const t=await tagOf();if(t.includes('?'))return;if(tag===null){tag=t;return;}if(t!==tag)pending=t;tryReload();}finally{busy=false;}}
  function tryReload(){if(!pending)return;try{if(typeof window.selfUpdateHold==='function'&&window.selfUpdateHold())return;}catch(e){}
    /* first a plain reload; if the browser hands back its old copy again (Safari can), load the page under a one-off
       address it has never cached; after that, give up for this tab so a broken server can't cause a reload loop */
    const k='site-reloaded-for:'+own,k2='site-fresh-for:'+own;let bust=false;
    if(sessionStorage.getItem(k)!==pending)sessionStorage.setItem(k,pending);
    else if(sessionStorage.getItem(k2)!==pending){sessionStorage.setItem(k2,pending);bust=true;}
    else{pending=null;return;}
    setTimeout(()=>{try{sessionStorage.setItem('site-just-reloaded','1');}catch(e){}
      if(bust){const u=new URL(location.href);u.searchParams.set('fresh',Date.now().toString(36));location.replace(u.href);return;}
      /* refresh the HTTP cache's copy of this page first, so the reload gets the new one even where reload alone would not */
      fetch(own,{cache:'reload'}).catch(()=>{}).then(()=>location.reload());},600);}
  /* tidy the one-off address back to the page's own */
  try{const u=new URL(location.href);if(u.searchParams.has('fresh')){u.searchParams.delete('fresh');history.replaceState(history.state,'',u.pathname+u.search+u.hash);}}catch(e){}
  /* a small note after a self-reload, so it is visible that it happened */
  try{if(sessionStorage.getItem('site-just-reloaded')){sessionStorage.removeItem('site-just-reloaded');const show=()=>{const n=document.createElement('div');n.textContent='Updated'+(built?' \u00b7 '+built.slice(0,7):'');
    n.style.cssText='position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483647;font:12px/1 system-ui,sans-serif;letter-spacing:.04em;color:#fff;background:rgba(20,22,40,.82);padding:7px 12px;border-radius:999px;pointer-events:none;opacity:0;transition:opacity .4s';
    document.body.appendChild(n);requestAnimationFrame(()=>n.style.opacity=1);setTimeout(()=>{n.style.opacity=0;setTimeout(()=>n.remove(),500);},2600);};
    if(document.body)show();else document.addEventListener('DOMContentLoaded',show);}}catch(e){}
  setTimeout(check,5000);setInterval(check,3*60000);setInterval(tryReload,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(check,1500);});
  window.SelfUpdate={check,files};
})();
