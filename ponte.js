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
const muda=f=>carga.then(()=>{const n={...docs};f(n);return poe('docs',n).then(()=>{docs=n;avisa()})});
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
const REGRA='3 ';
const poePlano=(c,p)=>{const jt=(k,v,ig)=>{c[k]=c[k]||[];(v||[]).forEach(x=>{if(!c[k].some(y=>ig(x,y)))c[k].push(x)})},mf=(x,y)=>x.id===y.id||x.chave===y.chave&&x.valor===y.valor,do_=[...(p.fixos||[]),...(p.maisFixos||[])];
 // o plano pode trocar contas fixas soltas por uma só
 const nn=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();if(p.tira){c.fixos=(c.fixos||[]).filter(f=>!p.tira.includes(nn(f.nome)));c.pltira=p.id}
 // conta fixa que já era do dono do aparelho sai de Contas de casa, para o total não passar do teto
 const dele=(c.fixos||[]).filter(y=>!do_.some(x=>mf(x,y))).reduce((a,f)=>a+f.valor,0);
 c.pl=JSON.parse(JSON.stringify(p.pl));c.lim={...p.lim};const K='Contas de casa',w=c.pl.cat;if(dele&&w?.[K]){const r=w[K]-dele;w[K]=r<1000?0:r;if(w[K])c.lim[K]=w[K];else delete c.lim[K]}
 if(p.troca)c.fixos=(c.fixos||[]).map(f=>p.troca.includes(f.id)&&do_.find(x=>x.id===f.id)||f);
 jt('fixos',do_,mf);jt('regras',p.regras,(x,y)=>x.txt===y.txt&&x.s===y.s&&x.v===y.v);jt('pulo',p.pulo,(x,y)=>x===y);c.quit={...p.quit,...c.quit};
 c.metas=c.metas||[];(p.metas||[]).forEach(m=>{const g=c.metas.find(y=>y.id!==m.id&&nn(y.nome)===nn(m.nome));if(g){const x=c.metas.find(y=>y.id===m.id);if(x){g.tem+=x.tem||0;c.metas=c.metas.filter(y=>y!==x)}return}const i=c.metas.findIndex(y=>y.id===m.id);if(i<0)c.metas.push(m);else c.metas[i]={...c.metas[i],ate:m.ate}});if(p.id){c.plid=c.plfx=p.id;c.plrg=REGRA+p.id}};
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
const VER='0948d9bd78'; // mudou a versão: busca na hora, para pegar o que a antiga não sabia ler
let falha='',indo=null;const busca=()=>indo??=chama('dados').then(junta).then(()=>ls.s('ver',VER)).finally(()=>indo=null);
const mcp={async callTool(sv,tool,i={},o={}){await carga;const quer=o.cache?.refresh,liga=URLOK.test(ls.g('url'))&&ls.g('chave');
 if(quer||!snap){if(liga){falha='';await busca().catch(e=>{falha=e.message||'';if(!snap||quer&&e.code!=='rede')throw e})}else if(!snap)throw{code:'server_not_connected'}}
 else if(tool==='list_connections'&&liga&&(ls.g('ver')!==VER||Date.now()-(snap.em||0)>18e5))busca().then(()=>dispatchEvent(new Event('quantum-novo'))).catch(()=>{});
 const s=snap;if(tool==='list_connections')return{payload:{connections:s.connections}};if(tool==='get_balances')return{payload:{accounts:s.accounts}};if(tool==='get_credit_cards')return{payload:{creditCards:s.creditCards||[]}};if(tool==='get_investments')return{payload:{investments:s.investments||[]}};
 return{payload:{transactions:s.tx.filter(t=>t.date.slice(0,10)>=i.from&&t.date.slice(0,10)<=i.to).sort((a,b)=>a.date<b.date?1:-1),nextCursor:null}}}};
async function entrega(nome,blob){const f=new File([blob],nome,{type:blob.type});if(navigator.canShare?.({files:[f]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const caps={db,mcp,downloads:{save:({filename,data})=>entrega(filename,data)}};
window.claude={use:async n=>caps[n]||null};
window.QTM={falha:()=>falha,temIA:()=>!!ls.g('ia')&&QTM.ligada(),ia:m=>chama('ia',undefined,undefined,m),
 ligada:()=>URLOK.test(ls.g('url'))&&!!ls.g('chave'),
 async liga(url,chave){url=url.trim();chave=chave.trim();if(!URLOK.test(url))throw{message:'O endereço precisa começar com https://script.google.com/macros/s/ e terminar em /exec.'};await carga;const n=await chama('dados',url,chave);ls.s('url',url);ls.s('chave',chave);await junta(n)},
 marcas:a=>chama('marcas',undefined,undefined,{a}),
 desliga(){ls.s('url');ls.s('chave');ls.s('ia')},
 async copia(){await carga;const d=new Date(),p=n=>String(n).padStart(2,'0');await entrega(`quantum-dados-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.json`,new Blob([JSON.stringify({quantum:1,docs,snap})],{type:'application/json'}))},
 async traz(arq){const x=JSON.parse(await arq.text());if(x.quantum===1&&x.plano){await carga;const c=JSON.parse(docs.cfg||'{}');if(!c.renda)throw{message:'Traga primeiro a sua cópia, depois o plano.'};poePlano(c,x.plano);await poe('docs',{...docs,cfg:JSON.stringify(c)});return'plano'}if(x.quantum!==1||typeof x.docs!=='object')throw{message:'Este arquivo não é uma cópia do Quantum.'};await carga;await poe('docs',x.docs);if(x.snap)await poe('snap',x.snap)}};
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol)){const sw=navigator.serviceWorker,tinha=!!sw.controller;let ja=0,ult=0;
 // versão nova: confere ao abrir e ao voltar para o app, e troca sozinha quando ninguém está digitando
 const troca=()=>{if(ja)return;if(document.querySelector('dialog[open],#pg')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))return setTimeout(troca,4000);ja=1;location.reload()};
 if(tinha)sw.addEventListener('controllerchange',troca);
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{const ve=()=>{if(document.visibilityState==='visible'&&Date.now()-ult>6e4){ult=Date.now();r.update().catch(()=>{})}};ve();document.addEventListener('visibilitychange',ve);setInterval(ve,6e5)}).catch(()=>{})}
})();
