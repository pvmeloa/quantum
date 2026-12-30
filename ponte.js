/* Quantum fora do Claude: guarda tudo neste aparelho e busca o banco pela sua ponte no Google.
   Nenhum dado ou chave fica no código do site. */
(()=>{
const ls={g:k=>{try{return localStorage.getItem('qtm_'+k)||''}catch{return''}},s:(k,v)=>{try{v?localStorage.setItem('qtm_'+k,v):localStorage.removeItem('qtm_'+k)}catch{}}};
const idb=new Promise((ok,no)=>{const r=indexedDB.open('quantum',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=(modo,f)=>idb.then(d=>new Promise((ok,no)=>{const t=d.transaction('kv',modo),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)}));
const le=k=>kv('readonly',s=>s.get(k)),poe=(k,v)=>kv('readwrite',s=>s.put(v,k));
let docs={},snap=null,ouve=[];
const carga=Promise.all([le('docs'),le('snap')]).then(([d,s])=>{docs=d||{};snap=s||null});
try{navigator.storage?.persist?.()}catch{}
const avisa=()=>{const e={docs:Object.entries(docs).map(([id,j])=>({id,data:()=>({j})})),metadata:{fromCache:false}};ouve.forEach(f=>f(e))};
const muda=f=>carga.then(()=>{const n={...docs};f(n);return poe('docs',n).then(()=>{docs=n;avisa();mexeu()})});
let mexeu=()=>{};
const db={collection:()=>({onSnapshot(f,erro){ouve.push(f);carga.then(avisa,erro)}}),doc:p=>{const id=p.split('/').pop();return{set:d=>muda(n=>n[id]=d.j),delete:()=>muda(n=>{delete n[id]})}}};

/* ---- ponte ---- */
const URLOK=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
async function chama(f,url=ls.g('url'),chave=ls.g('chave'),mais={}){
 if(!URLOK.test(url)||!chave)throw{code:'server_not_connected'};
 let r;try{r=await fetch(url,{method:'POST',body:JSON.stringify({chave,f,...mais}),redirect:'follow',credentials:'omit'})}catch{throw{code:'rede',message:'Sem internet, ou a ponte não respondeu.'}}
 let j;try{j=await r.json()}catch{throw{code:'ponte',message:'A ponte respondeu errado. Confira se ela foi implantada para “Qualquer pessoa”.'}}
 if(j.erro)throw{code:'ponte',message:j.erro};return j}
const chaveTx=t=>[t.date.slice(0,10),t.type,Math.round(Math.abs(t.amountInAccountCurrency??t.amount)*100),(t.description||'').toLowerCase().replace(/\s+/g,' ').trim()].join('|');
// junta o que veio agora com o histórico; se o banco trocou os códigos, leva junto as categorias já escolhidas
// muda quando o app aprende a aplicar o plano de outro jeito: refaz o que uma versão antiga deixou pela metade
const REGRA='5 ';
const poePlano=(c,p)=>{const jt=(k,v,ig)=>{c[k]=c[k]||[];(v||[]).forEach(x=>{if(!c[k].some(y=>ig(x,y)))c[k].push(x)})},mf=(x,y)=>x.id===y.id||x.chave===y.chave&&x.valor===y.valor,do_=[...(p.fixos||[]),...(p.maisFixos||[])];
 // o plano pode trocar contas fixas soltas por uma só
 const nn=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();if(p.tira){c.fixos=(c.fixos||[]).filter(f=>!p.tira.includes(nn(f.nome)));c.pltira=p.id}
 // conta fixa que já era do dono do aparelho sai de Contas de casa, para o total não passar do teto
 const dele=(c.fixos||[]).filter(y=>!do_.some(x=>mf(x,y))).reduce((a,f)=>a+f.valor,0);
 if(p.cart&&c.cart==null)c.cart=p.cart;c.pl=JSON.parse(JSON.stringify(p.pl));c.lim={...p.lim};const K='Contas de casa',w=c.pl.cat;if(dele&&w?.[K]){const r=w[K]-dele;w[K]=r<1000?0:r;if(w[K])c.lim[K]=w[K];else delete c.lim[K]}
 if(p.troca)c.fixos=(c.fixos||[]).map(f=>p.troca.includes(f.id)&&do_.find(x=>x.id===f.id)||f);
 jt('fixos',do_,mf);jt('regras',p.regras,(x,y)=>x.txt===y.txt&&x.s===y.s&&x.v===y.v);jt('pulo',p.pulo,(x,y)=>x===y);c.quit={...p.quit,...c.quit};
 c.metas=c.metas||[];(p.metas||[]).forEach(m=>{const g=c.metas.find(y=>y.id!==m.id&&nn(y.nome)===nn(m.nome));if(g){const x=c.metas.find(y=>y.id===m.id);if(x){g.tem+=x.tem||0;c.metas=c.metas.filter(y=>y!==x)}if(m.ate)g.ate=m.ate;return}const i=c.metas.findIndex(y=>y.id===m.id);if(i<0)c.metas.push(m);else c.metas[i]={...c.metas[i],ate:m.ate}});if(p.id){c.plid=c.plfx=p.id;c.plrg=REGRA+p.id}};
// plano deixado na ponte do dono: entra uma vez só; o que ele mudar depois no aparelho vale
async function planoNovo(p){if(!p?.id||!p.pl)return;const c=JSON.parse(docs.cfg||'{}');if(c.plid===p.id&&c.plrg===REGRA+p.id)return;if(!c.renda&&p.renda)c.renda=p.renda;if(!c.renda)return;poePlano(c,p);await muda(n=>{n.cfg=JSON.stringify({meta:0,regras:[],...c});if(p.ov)n.ov=JSON.stringify({...p.ov,...JSON.parse(n.ov||'{}')})});dispatchEvent(new Event('quantum-plano'))}
async function junta(novo){
 const ant=snap?.tx||[],contas=new Set(novo.accounts.map(a=>a.id)),bancos=new Set(novo.accounts.map(a=>a.institution)),velhaConta=Object.fromEntries((snap?.accounts||[]).map(a=>[a.id,a])),troca={};
 const equivale=t=>{const a=velhaConta[t.accountId];if(contas.has(t.accountId)||!a||!bancos.has(a.institution))return t.accountId;return novo.accounts.find(x=>x.institution===a.institution&&x.type===a.type)?.id||t.accountId};
 const ids=new Set(novo.transactions.map(t=>t.id)),porChave={};novo.transactions.forEach(t=>(porChave[t.accountId+'|'+chaveTx(t)]??=[]).push(t.id));
 const guarda=[];ant.forEach(t=>{const c=equivale(t);if(ids.has(t.id))return;if(contas.has(c)&&t.date.slice(0,10)>=novo.desde){const l=porChave[c+'|'+chaveTx(t)];if(l?.length)troca[t.id]=l.shift();return}guarda.push({...t,accountId:c})});
 const s={em:Date.now(),connections:novo.connections,accounts:[...(snap?.accounts||[]).filter(a=>!bancos.has(a.institution)),...novo.accounts],creditCards:novo.creditCards,investments:novo.investments,tx:[...novo.transactions,...guarda]};
 ls.s('ia',novo.ia?'1':'');await poe('snap',s);snap=s;
 if(Object.keys(troca).length&&(docs.ov||docs.cfg))await muda(n=>{if(n.ov){const o=JSON.parse(n.ov);n.ov=JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[troca[k]||k,v])))}if(n.cfg){const c=JSON.parse(n.cfg);if(c.pulo){c.pulo=c.pulo.map(k=>troca[k]||k);n.cfg=JSON.stringify(c)}}});
 await planoNovo(novo.plano);
}
const VER='8dc0188a87'; // mudou a versão: busca na hora, para pegar o que a antiga não sabia ler
let falha='',indo=null;const busca=()=>indo??=chama('dados').then(junta).then(()=>ls.s('ver',VER)).finally(()=>indo=null);
const mcp={async callTool(sv,tool,i={},o={}){await carga;const quer=o.cache?.refresh,liga=URLOK.test(ls.g('url'))&&ls.g('chave');
 if(quer||!snap){if(liga){falha='';await busca().catch(e=>{falha=e.message||'';if(!snap||quer&&e.code!=='rede')throw e})}else if(!snap)throw{code:'server_not_connected'}}
 else if(tool==='list_connections'&&liga&&(ls.g('ver')!==VER||Date.now()-(snap.em||0)>18e5))busca().then(()=>dispatchEvent(new Event('quantum-novo'))).catch(()=>{});
 const s=snap;if(tool==='list_connections')return{payload:{connections:s.connections}};if(tool==='get_balances')return{payload:{accounts:s.accounts}};if(tool==='get_credit_cards')return{payload:{creditCards:s.creditCards||[]}};if(tool==='get_investments')return{payload:{investments:s.investments||[]}};
 return{payload:{transactions:s.tx.filter(t=>t.date.slice(0,10)>=i.from&&t.date.slice(0,10)<=i.to).sort((a,b)=>a.date<b.date?1:-1),nextCursor:null}}}};
async function entrega(nome,blob){const f=new File([blob],nome,{type:blob.type});if(navigator.canShare?.({files:[f]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const caps={db,mcp,downloads:{save:({filename,data})=>entrega(filename,data)}};
window.claude={use:async n=>caps[n]||null};
/* ---- mesmos dados em todos os seus aparelhos, pela sua ponte: junta o que mudou aqui com o que mudou lá ---- */
let sinc=null,sT=0,sIndo=null,sEm=0,sErro='';const obj=x=>{try{const o=JSON.parse(x);return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch{return null}},ig=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// base = como estava na última vez que os dois ficaram iguais
function junta3(base,aqui,la){const n={};for(const id of new Set([...Object.keys(aqui),...Object.keys(la)])){const b=base[id],a=aqui[id],l=la[id];
  if(a===l||a===b){if(l!==undefined)n[id]=l;continue}if(l===b||l===undefined&&b===undefined){if(a!==undefined)n[id]=a;continue}
  const oa=obj(a),ol=obj(l),ob=obj(b)||{};if(!oa||!ol||id!=='cfg'&&id!=='ov'){if(a!==undefined)n[id]=a;else if(l!==undefined)n[id]=l;continue}
  const o={...ol};for(const k of new Set([...Object.keys(oa),...Object.keys(ob)]))if(!ig(oa[k],ob[k])){if(oa[k]===undefined)delete o[k];else o[k]=oa[k]}n[id]=JSON.stringify(o)}return n}
const limpo=d=>Object.fromEntries(Object.entries(d).filter(([k])=>!k.startsWith('i_')));
async function sincroniza(){if(!URLOK.test(ls.g('url'))||!ls.g('chave')||!navigator.onLine)return;await carga;sinc??=await le('sinc')||{rev:-1,base:{}};
 for(let i=0;i<4;i++){const r=await chama('le',undefined,undefined,{rev:sinc.rev});/* ponte vazia nunca apaga o que está aqui */if(r.docs&&!r.docs.cfg)sinc={rev:-1,base:{}};const la=r.docs||sinc.base,aqui=limpo(docs),n=junta3(sinc.base,aqui,la);
  if(!ig(Object.entries(n).sort(),Object.entries(aqui).sort())){const fica=Object.fromEntries(Object.entries(docs).filter(([k])=>k.startsWith('i_'))),t={...fica,...n};if(!ig(limpo(docs),aqui))continue;await poe('docs',t);docs=t;avisa()}
  if(ig(Object.entries(n).sort(),Object.entries(la).sort())){sinc={rev:r.rev,base:n};await poe('sinc',sinc);break}
  const g=await chama('grava',undefined,undefined,{rev:r.rev,docs:n});if(g.ok){sinc={rev:g.rev,base:n};await poe('sinc',sinc);break}}
 sEm=Date.now();sErro='';pend=0;dispatchEvent(new Event('quantum-sinc'))}
const sync1=()=>sIndo??=sincroniza().catch(e=>{sErro=e?.message||'Falhou.';dispatchEvent(new Event('quantum-sinc'))}).finally(()=>sIndo=null);
let pend=0;mexeu=()=>{pend=1;clearTimeout(sT);sT=setTimeout(()=>sIndo?sIndo.then(sync1):sync1(),1800)};
const viva=()=>{if(document.visibilityState!=='visible'||!URLOK.test(ls.g('url'))||!ls.g('chave'))return;if(pend||Date.now()-sEm>5e4)sync1();if(snap&&Date.now()-(snap.em||0)>18e5&&!indo)busca().then(()=>dispatchEvent(new Event('quantum-novo'))).catch(()=>{})};
setInterval(viva,6e4);document.addEventListener('visibilitychange',()=>setTimeout(viva,400));addEventListener('online',viva);setTimeout(viva,2500);
const idPush=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.endpoint)))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('');
async function assina(){const{k}=await chama('push',undefined,undefined,{op:'chave'}),b=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),r=await navigator.serviceWorker.ready,pm=r.pushManager,op={userVisibleOnly:true,applicationServerKey:b};
 let s=await pm.getSubscription();if(s){const v=s.options?.applicationServerKey;if(!v||String(new Uint8Array(v))!==String(b)){await s.unsubscribe();s=null}}s??=await pm.subscribe(op);
 const i=await idPush(s),velho=(await le('av'))?.i;await chama('push',undefined,undefined,{op:'liga',e:s.endpoint,i,velho,n:/iPhone/.test(navigator.userAgent)?'iPhone':'aparelho'});await poe('av',{u:ls.g('url'),c:ls.g('chave'),i})}
// o iPhone às vezes troca o endereço de notificação sozinho: ao abrir, liga de novo sem perguntar
setTimeout(async()=>{try{if(QTM.push.pode()&&QTM.ligada()&&Notification.permission==='granted'&&await le('av')&&!await QTM.push.ligado()){await assina();dispatchEvent(new Event('quantum-sinc'))}}catch{}},9000);
window.QTM={sinc:()=>({em:sEm,erro:sErro}),sincroniza:sync1,
 convida:()=>sync1().then(()=>{if(sErro)throw{message:sErro};return chama('convite',undefined,undefined,{u:ls.g('url')})}),
 // aparelho novo: troca o convite pela chave e começa com os dados que já estão na ponte
 async entra(h){let x;try{x=JSON.parse(atob(h.replace(/-/g,'+').replace(/_/g,'/')))}catch{}if(!x||!URLOK.test(x.u)||!x.c)throw{message:'Este link não está completo.'};const e=await chama('entra',x.u,'x',{c:x.c}),l=await chama('le',x.u,e.chave,{rev:-1});if(!l.docs?.cfg)throw{message:'O celular ainda não mandou os dados. Abra o Quantum nele e peça outro link.'};await carga;await poe('docs',l.docs);docs=l.docs;sinc={rev:l.rev,base:l.docs};await poe('sinc',sinc);ls.s('url',x.u);ls.s('chave',e.chave);avisa()},falha:()=>falha,temIA:()=>!!ls.g('ia')&&QTM.ligada(),ia:m=>chama('ia',undefined,undefined,m),
 ligada:()=>URLOK.test(ls.g('url'))&&!!ls.g('chave'),
 async liga(url,chave){url=url.trim();chave=chave.trim();if(!URLOK.test(url))throw{message:'O endereço precisa começar com https://script.google.com/macros/s/ e terminar em /exec.'};await carga;const n=await chama('dados',url,chave);ls.s('url',url);ls.s('chave',chave);sinc={rev:-1,base:{}};if(!JSON.parse(docs.cfg||'{}').renda){docs={};await poe('docs',docs)}await sincroniza().catch(()=>{});await junta(n)},
 // notificação: o aviso chega vazio pelo serviço da Apple ou do Google, e o texto vem da ponte
 push:{
  pode:()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window,
  async ligado(){if(!this.pode()||Notification.permission!=='granted')return false;const a=await le('av');if(!a)return false;const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();return!!s&&a.i===await idPush(s)},
  async liga(){const p=await Notification.requestPermission();if(p!=='granted')throw{code:'nao',message:'O aparelho não deixou. Libere em Ajustes do iPhone > Notificações > Quantum.'};await assina()},
  teste:async()=>chama('push',undefined,undefined,{op:'teste',i:(await le('av'))?.i}),
  async desliga(){const a=await le('av');await poe('av',null);try{await(await(await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()}catch{}if(a)await chama('push',a.u,a.c,{op:'desliga',i:a.i})},
  lista:()=>chama('avisos',undefined,undefined,{todos:1}).then(r=>r.n||[])},
 marcas:a=>chama('marcas',undefined,undefined,{a}),
 desliga(){QTM.push.desliga().catch(()=>{});sinc=null;poe('sinc',null);ls.s('url');ls.s('chave');ls.s('ia')},
 async copia(){await carga;const d=new Date(),p=n=>String(n).padStart(2,'0');await entrega(`quantum-dados-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.json`,new Blob([JSON.stringify({quantum:1,docs,snap})],{type:'application/json'}))},
 async traz(arq){const x=JSON.parse(await arq.text());if(x.quantum===1&&x.plano){await carga;const c=JSON.parse(docs.cfg||'{}');if(!c.renda)throw{message:'Traga primeiro a sua cópia, depois o plano.'};poePlano(c,x.plano);await poe('docs',{...docs,cfg:JSON.stringify(c)});return'plano'}if(x.quantum!==1||typeof x.docs!=='object')throw{message:'Este arquivo não é uma cópia do Quantum.'};await carga;await poe('docs',x.docs);if(x.snap)await poe('snap',x.snap)}};
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol)){const sw=navigator.serviceWorker,tinha=!!sw.controller;let ja=0,ult=0;
 // versão nova: confere ao abrir e ao voltar para o app, e troca sozinha quando ninguém está digitando
 const troca=()=>{if(ja)return;if(document.querySelector('dialog[open],#pg')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))return setTimeout(troca,4000);ja=1;location.reload()};
 if(tinha)sw.addEventListener('controllerchange',troca);
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{const ve=()=>{if(document.visibilityState==='visible'&&Date.now()-ult>6e4){ult=Date.now();r.update().catch(()=>{})}};ve();document.addEventListener('visibilitychange',ve);setInterval(ve,6e5)}).catch(()=>{})}
})();
