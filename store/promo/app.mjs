import {sleep} from './zen.mjs'
// Real pointer tap on the element a JS expression returns.
export const tap=async(z,expr)=>{const p=JSON.parse(await z.ev(`(()=>{const e=${expr};if(!e)return 'null';const b=e.getBoundingClientRect();return JSON.stringify([b.x+b.width/2,b.y+b.height/2])})()`));if(!p)throw new Error('no element: '+expr)
 await z.send('input.performActions',{context:z.context,actions:[{type:'pointer',id:'m',parameters:{pointerType:'touch'},actions:[{type:'pointerMove',x:Math.round(p[0]),y:Math.round(p[1])},{type:'pointerDown',button:0},{type:'pause',duration:50},{type:'pointerUp',button:0}]}]})}
export const waitFor=async(z,expr,ms=15000)=>{const s=Date.now();while(Date.now()-s<ms){if(await z.ev(`!!(${expr})`))return;await sleep(100)}throw new Error('timeout: '+expr)}
export const byText=t=>`[...document.querySelectorAll('div,span')].find(e=>!e.children.length&&e.textContent.trim()==='${t}'&&e.getBoundingClientRect().height)`
// A background tab only animates and lays out when it is painted, so paint it.
export const paint=async(z,n=4)=>{for(let i=0;i<n;i++){for(let j=0;j<4;j++){await z.ev('window.__tick&&__tick(),1');await sleep(14)}await z.shot()}}
// Scrolls until the text sits at y and stays there.
export const settle=async(z,needle,y)=>{
 await paint(z,4)
 await z.ev(`window.scr=()=>[...document.querySelectorAll('div')].filter(e=>/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+100).sort((a,b)=>b.scrollHeight-a.scrollHeight)[0];window.find=()=>[...scr().querySelectorAll('div,span')].filter(e=>/${needle}/.test(e.textContent.replace(/[\\u0591-\\u05C7]/g,''))).pop();window.off=()=>{const e=find();return e?Math.round(e.getBoundingClientRect().top-${y}):99999};1`)
 // a real wheel scroll, so the app stops holding its opening section in place
 for(let i=0;i<3;i++){await z.send('input.performActions',{context:z.context,actions:[{type:'wheel',id:'w',actions:[{type:'scroll',x:190,y:500,deltaX:0,deltaY:120}]}]});await paint(z,1)}
 let good=0
 for(let i=0;i<70;i++){const d=+await z.ev('off()');if(Math.abs(d)<3){if(++good>4)return}else{good=0;await z.ev(`scr().scrollTop+=${d===99999?700:d}`)}await paint(z,1)}
 throw new Error('could not settle on '+needle)}
export async function openAmida(z,needle,home){
 await z.nav('https://siddur.one/');await waitFor(z,byText('אשכנז'));await paint(z,6)
 await z.ev(`(()=>{const o=JSON.parse(localStorage.getItem('siddur-app-store'));Object.assign(o.state.userPreferences,{theme:'light',location:{latitude:40.7128,longitude:-74.006},lastSeenRegion:'abroad',nusach:'ashkenaz'});localStorage.setItem('siddur-app-store',JSON.stringify(o))})()`)
 await z.nav('https://siddur.one/');await waitFor(z,byText('אשכנז'));await paint(z,14);await home?.()
 await z.nav('https://siddur.one/davening/mincha');await waitFor(z,`document.body.innerText.length>800`);await paint(z)
 await settle(z,needle,230)
 for(let i=0;i<4;i++){await z.ev('scr().scrollTop+=350');await paint(z,1)} // so what follows is loaded too
 await settle(z,needle,230);await paint(z,6)
 await z.ev(`window.S=scr();const f=find;window.find=()=>f();1`)
}
