// Shared: a clean, throwaway Zen profile at phone size with the app's clock pinned.
export async function zen({width=390,height=693,dpr=1080/390,now}={}){
 const ws=new WebSocket(`ws://127.0.0.1:${process.env.ZEN_PORT??9222}/session`);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(new Error('Zen is not listening'))})
 let id=0;const pend=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=pend.get(m.id);if(p){pend.delete(m.id);m.type==='error'?p[1](new Error(m.error+': '+m.message)):p[0](m.result)}}
 ws.onclose=e=>{for(const p of pend.values())p[1](new Error('Zen closed the connection '+e.code+' '+e.reason));pend.clear()}
 const send=(method,params={})=>new Promise((r,j)=>{pend.set(++id,[r,j]);ws.send(JSON.stringify({id,method,params}))})
 await send('session.new',{capabilities:{}})
 let uc,context
 const close=async()=>{if(context)await send('browsingContext.close',{context}).catch(()=>{});if(uc)await send('browser.removeUserContext',{userContext:uc}).catch(()=>{});await send('session.end').catch(()=>{});ws.close()}
 try{
  uc=(await send('browser.createUserContext')).userContext
  context=(await send('browsingContext.create',{type:'tab',background:true,userContext:uc})).context
  await send('browsingContext.setViewport',{context,viewport:{width,height},devicePixelRatio:dpr})
  await send('emulation.setTimezoneOverride',{contexts:[context],timezone:'America/New_York'})
  if(now)await send('script.addPreloadScript',{contexts:[context],functionDeclaration:`()=>{const R=Date,off=new R('${now}-04:00').getTime()-R.now();class D extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}window.Date=D;let q=new Map,n=0;window.requestAnimationFrame=f=>(q.set(++n,f),n);window.cancelAnimationFrame=i=>q.delete(i);window.__tick=()=>{const c=q;q=new Map;const t=performance.now();for(const f of c.values())try{f(t)}catch(e){console.error(e)}}}`})
 }catch(e){await close();throw e}
 return {send,close,context,userContext:uc,
  nav:url=>send('browsingContext.navigate',{context,url,wait:'complete'}),
  ev:async x=>{const r=await send('script.evaluate',{expression:x,target:{context},awaitPromise:true,userActivation:true});if(r.type==='exception')throw new Error(r.exceptionDetails.text);return r.result.value},
  shot:async()=>Buffer.from((await send('browsingContext.captureScreenshot',{context})).data,'base64')}
}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms))
