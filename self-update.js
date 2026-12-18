/* Site-wide self-update.
   GitHub Pages lets browsers cache a page for ten minutes and Safari often keeps it longer, so every page
   includes this script. It watches the page itself and every same-origin script and stylesheet the page
   loads, checks their etags a few seconds after load, every three minutes, and whenever the tab comes back,
   and reloads once when anything has changed. A page may define window.selfUpdateHold = () => true to
   postpone the reload while something is in progress; it then happens at the next quiet moment.
   Include with: <script src="self-update.js" defer></script> */
(function(){
  if(location.protocol==='file:')return;
  const own=location.pathname.endsWith('/')?location.pathname+'index.html':location.pathname;
  function files(){const s=new Set([own]);for(const el of document.querySelectorAll('script[src],link[rel="stylesheet"][href]')){try{const u=new URL(el.src||el.href,location.href);if(u.origin===location.origin)s.add(u.pathname);}catch(e){}}return [...s];}
  let tag=null,pending=null,busy=false;
  async function tagOf(){const out=[];for(const f of files()){try{const r=await fetch(f+'?v='+Date.now(),{method:'HEAD',cache:'no-store'});out.push(r.ok?(r.headers.get('etag')||r.headers.get('last-modified')||'x'):'?');}catch(e){out.push('?');}}return out.join('|');}
  async function check(){if(document.hidden||busy)return;busy=true;try{const t=await tagOf();if(t.includes('?'))return;if(tag===null){tag=t;return;}if(t!==tag)pending=t;tryReload();}finally{busy=false;}}
  function tryReload(){if(!pending)return;try{if(typeof window.selfUpdateHold==='function'&&window.selfUpdateHold())return;}catch(e){}
    const k='site-reloaded-for:'+own;if(sessionStorage.getItem(k)===pending){pending=null;return;}sessionStorage.setItem(k,pending);setTimeout(()=>location.reload(),600);}
  setTimeout(check,5000);setInterval(check,3*60000);setInterval(tryReload,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(check,1500);});
  window.SelfUpdate={check,files};
})();
