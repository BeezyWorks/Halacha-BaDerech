// node capture.mjs [tablet|chelakim|phone ...]   Real screens from the live app, into cap/: a picture and where things are in it.
import fs from 'node:fs';import {app} from './lib.mjs';import {paint,tap,waitFor} from './app.mjs';import {sleep} from './zen.mjs'
const want=process.argv.slice(2),z=await app({width:1024,height:1366,dpr:2.4}),T='tureiZahav',M='magenAvraham',B='mb',H='biurHalacha',E='baerHetev',S='shaareiTeshuvah',G='beurHaGra'
// Sheimos on screen (a film gets thrown out), then every labelled button, marker and panel in css px.
const LOOK=`(()=>{const box=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(n=>Math.round(n*10)/10)},W=innerWidth,Hh=innerHeight,vis=e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&b.bottom>0&&b.top<Hh&&b.right>0&&b.left<W}
 const w=document.createTreeWalker(document.body,4),bad=[];while(w.nextNode()){const r=document.createRange();r.selectNodeContents(w.currentNode);for(const m of w.currentNode.data.replace(/[\\u0591-\\u05bd\\u05bf-\\u05c7]/g,'').matchAll(/[\\u05d0-\\u05ea'׳]+/g))if(/^[ובכלמשה]{0,3}(יהוה|ה['׳]|אדני|אלה(ים|ינו|יך|יכם|יהם|יו|י)|אלוה|צבאות|שדי)$/.test(m[0])){try{r.setStart(w.currentNode,m.index);r.setEnd(w.currentNode,m.index+m[0].length)}catch{}const b=r.getBoundingClientRect();if(b.bottom>0&&b.top<Hh&&b.width)bad.push([m[0],b.x|0,b.y|0])}}
 const btn=[...document.querySelectorAll('[aria-label]')].filter(vis).map(e=>[e.getAttribute('aria-label'),...box(e)])
 const pan=e=>/(Maximize|Minimize|Restore|Open|Expand).*panel/i.test(e.getAttribute('aria-label')||'')
 const bs=[...document.querySelectorAll('[aria-label]')].filter(e=>pan(e)&&vis(e)),panels=[];for(const b of bs){let p=b;while(p.parentElement&&p.parentElement.getBoundingClientRect().width<W-1){const q=p.parentElement;const hs=bs.filter(x=>q.contains(x));const t=new Set(hs.map(x=>Math.round(x.getBoundingClientRect().y)+':'+(x.getBoundingClientRect().x/90|0)));if(hs.length>2)break;p=q}const k=box(p).join();if(!panels.some(x=>x.k===k))panels.push({k,box:box(p),t:p.textContent.slice(0,14)})}
 const sup=[...document.querySelectorAll('span,div')].filter(e=>!e.children.length&&/^\\u200a?[א-ת]{1,3}\\u200a?$/.test(e.textContent)&&parseFloat(getComputedStyle(e).fontSize)<16&&vis(e)).map(e=>[e.textContent.trim(),getComputedStyle(e).color,...box(e)]).slice(0,60)
 return JSON.stringify({w:W,h:Hh,bad,btn,panels,sup})})()`
const save=async n=>{await paint(z,3);fs.writeFileSync(`cap/${n}.png`,await z.shot());const d=JSON.parse(await z.ev(LOOK));fs.writeFileSync(`cap/${n}.json`,JSON.stringify(d));console.log(n,d.bad.length?'SHEIMOS '+JSON.stringify(d.bad):'clean',d.panels.map(p=>p.t.slice(0,9)+' '+p.box.map(Math.round)).join(' | '))}
const put=(n,j)=>fs.writeFileSync(`cap/${n}.json`,j)
const lab=(l,i=0)=>`[...document.querySelectorAll('[aria-label]')].filter(e=>e.getAttribute('aria-label')==='${l}'&&e.getBoundingClientRect().height)[${i}]`
const hit=async(l,i)=>{await tap(z,lab(l,i));await sleep(500);await paint(z,12)}
const P='/oc/690'
const D={
 async tablet(){const O=[T,M,B,H,E];for(let i=0;i<=5;i++){await z.go(P,O.slice(0,i));await save('p'+i)}
  await z.go(P,[T,M,B,H]);await save('c1');await z.go(P,[T,M,B]);await save('c2');await z.go(P,[T,M,B,S]);await save('c3');await z.go(P,[T,M,B,S,G]);await save('c4')
  await z.go(P,O);await hit('Maximize the panel',0);await save('m1');console.log(await z.ev(`JSON.stringify([...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).filter(x=>/panel/.test(x)))`))
  await z.go(P,O);await hit('Minimize the panel',1);await save('m2');await hit('Maximize the panel',1);await save('m3')
  await z.go(P,O);await hit('Minimize the panel',0);await hit('Minimize the panel',0);await save('m4')},
 async chelakim(){await z.go(P,[]);for(const[n,u,w]of[['yd','/yd/87',null],['eh','/eh/62',null],['cm2','/cm/87',null]].filter(x=>!process.env.ONLY||x[0].startsWith(process.env.ONLY))){await z.ev(`localStorage.removeItem('halacha-commentary'),1`);await z.nav(z.site+u);await waitFor(z,'document.body.innerText.length>300');await sleep(600);await paint(z,14);await save(n)}},
 async phone(){await z.size(390,844,6);await z.go(P,[]);await save('f0');await z.go(P,[T,M,B,H,E]);await save('f1')
  const sup=JSON.parse(fs.readFileSync('cap/f1.json')).sup;console.log(JSON.stringify(sup.slice(0,12)))
  // the markers tapped, by color and letter: a lone one of each
  for(const[n,c,l]of[['v1','rgb(231, 160, 77)','א'],['v2','rgb(106, 179, 253)','ב'],['v3','rgb(181, 155, 201)','ב']]){await z.go(P,[T,M,B,H,E]);const x=`[...document.querySelectorAll('span')].filter(e=>!e.children.length&&e.textContent.trim()==='${l}'&&getComputedStyle(e).color==='${c}'&&parseFloat(getComputedStyle(e).fontSize)<16)[0]`
   put(n+'t',await z.ev(`(()=>{const b=${x}.getBoundingClientRect();return JSON.stringify([b.x+b.width/2,b.y+b.height/2])})()`));await tap(z,x);await sleep(1200);await paint(z,24)
   // a headless tab skips the app's own smooth scroll to the comment: finish it by hand
   await z.ev(`(()=>{const h=[...document.querySelectorAll('div,span')].filter(e=>!e.children.length&&e.textContent.trim()==='${{v1:'ביאור הלכה',v2:'מגן אברהם',v3:'משנה ברורה'}[n]}').pop();let s=h;while(s&&!(s.scrollHeight>s.clientHeight+50&&/auto|scroll/.test(getComputedStyle(s).overflowY)))s=s.parentElement;s.scrollTop+=h.getBoundingClientRect().top-${n==='v2'?258:n==='v3'?290:340};return 1})()`)
   await save(n)}
  await z.go('/ahs-oc/690',[]);await save('a1')},
 // a held word and its definition card
 async word(){await z.size(390,844,6);await z.go(P,[T,M,B,H,E]);const W='עומד'
  const b=await z.ev(`(()=>{const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const k=w.currentNode.data.indexOf('${W}'),y=w.currentNode.parentElement.getBoundingClientRect().y;if(k>=0&&y>200){const r=document.createRange();r.setStart(w.currentNode,k);r.setEnd(w.currentNode,k+${W.length});const b=r.getBoundingClientRect();return JSON.stringify([b.x,b.y,b.width,b.height])}}})()`),p=JSON.parse(b);put('w1t',b)
  await z.send('input.performActions',{context:z.context,actions:[{type:'pointer',id:'t',parameters:{pointerType:'touch'},actions:[{type:'pointerMove',x:Math.round(p[0]+p[2]/2),y:Math.round(p[1]+p[3]/2)},{type:'pointerDown',button:0},{type:'pause',duration:800}]}]})
  await sleep(2500);await paint(z,14);await save('w1');await z.send('input.releaseActions',{context:z.context})},
}
z.site=(await import('./lib.mjs')).SITE
try{for(const k of want.length?want:Object.keys(D))await D[k]().catch(e=>console.log(k,'FAILED',e.message))}finally{await z.close()}
