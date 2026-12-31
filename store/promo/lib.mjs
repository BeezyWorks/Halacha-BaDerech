// Shared by the capture scripts: the live app in a clean Zen profile, any preferences.
import {zen,sleep} from './zen.mjs';import {paint,waitFor} from './app.mjs'
export const SITE=process.env.SITE??'https://halacha.baderech.app'
export const prefs={theme:{matchSystem:false,mode:'dark',light:'light',dark:'dark'}}
export async function app(o){const z=await zen({now:'2026-12-31T14:00:00',...o})
 z.put=(k,v,version=0)=>z.ev(`localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(JSON.stringify({state:v,version}))}),1`)
 z.go=async(u,works,p={},n=14)=>{await z.put('halacha-preferences',{...prefs,...p},4);await z.put('halacha-commentary',{enabledWorks:{oc:works},remaInRashi:p.rashi??true});await z.nav(SITE+u);await waitFor(z,'document.body.innerText.length>300');await sleep(500);await paint(z,n)}
 z.size=(width,height,d)=>z.send('browsingContext.setViewport',{context:z.context,viewport:{width,height},devicePixelRatio:d})
 await z.nav(SITE+'/');return z}
