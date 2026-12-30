/* Guarda o app no aparelho para abrir sem internet. Os dados do banco não passam por aqui. */
const V='quantum-f30d24617b',A=["./", "index.html", "ponte.js", "outfit.woff2", "jakarta.woff2", "icone-180.png", "icone-192.png", "icone-512.png", "manifest.webmanifest"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('quantum-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./'):Response.error())))});
/* Notificação: a campainha chega vazia e o texto é buscado na ponte do dono, com a chave guardada neste aparelho. */
const guardado=()=>new Promise((ok,no)=>{const r=indexedDB.open('quantum');r.onupgradeneeded=()=>{r.transaction.abort()};r.onerror=()=>no(r.error);r.onsuccess=()=>{const d=r.result;try{const q=d.transaction('kv').objectStore('kv').get('av');q.onsuccess=()=>{d.close();ok(q.result)};q.onerror=()=>no(q.error)}catch(e){no(e)}}});
addEventListener('push',e=>e.waitUntil((async()=>{let L=[];
 try{const k=await guardado(),b=new AbortController(),t=setTimeout(()=>b.abort(),18000),r=await fetch(k.u,{method:'POST',body:JSON.stringify({chave:k.c,f:'avisos',i:k.i}),redirect:'follow',credentials:'omit',signal:b.signal});clearTimeout(t);L=(await r.json()).n||[]}catch{}
 if(!L.length)L=[{i:'novo',t:'Você tem um aviso no Quantum',c:'Toque para ver.'}];
 for(const a of L.slice(-4))await registration.showNotification(a.t||'Quantum',{body:String(a.c||'').replace(/:?\s*https?:\/\/\S+/g,'').replace(/\n{2,}/g,'\n').trim().slice(0,320),icon:'icone-192.png',badge:'icone-192.png',lang:'pt-BR',tag:'q'+a.i})
})()));
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const c=l.find(x=>x.url.startsWith(registration.scope));if(c){await c.focus?.();c.postMessage('avisos')}else await clients.openWindow('./#avisos')}))});
