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
    const k='site-reloaded-for:'+own;if(sessionStorage.getItem(k)===pending){pending=null;return;}sessionStorage.setItem(k,pending);
    /* refresh the HTTP cache's copy of this page first, so the reload gets the new one even where reload alone would not */
    setTimeout(()=>{fetch(own,{cache:'reload'}).catch(()=>{}).then(()=>location.reload());},600);}
  setTimeout(check,5000);setInterval(check,3*60000);setInterval(tryReload,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(check,1500);});
  window.SelfUpdate={check,files};
})();
