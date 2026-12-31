// node film.mjs [t1,t2,...]   Draws film.html in three tabs at once, into out/part0..2 (WIDE=1: the 16:9 film, out/wpart0..2).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';import {zen} from './zen.mjs'
const root=import.meta.dirname,stills=process.argv[2]?.split(','),fps=60,WIDE=!!process.env.WIDE,view={width:WIDE?1920:1080,height:WIDE?1080:1920},dpr=WIDE?4/3:1,PARTS=stills?1:3
const type={'.html':'text/html; charset=utf-8','.png':'image/png','.json':'application/json','.ttf':'font/ttf'}
const srv=http.createServer((q,r)=>{const f=path.join(root,path.normalize(new URL(q.url,'http://x').pathname));fs.readFile(f,(e,b)=>{r.statusCode=e?404:200;r.setHeader('content-type',type[path.extname(f)]??'application/octet-stream');r.end(b)})}).listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r))
const z=await zen({...view,dpr}),tabs=[z.context]
export const enc=['-c:v','libx264','-crf','15','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
try{
 while(tabs.length<PARTS){const c=(await z.send('browsingContext.create',{type:'tab',background:true,referenceContext:z.context,userContext:z.userContext})).context;tabs.push(c);await z.send('browsingContext.setViewport',{context:c,viewport:view,devicePixelRatio:dpr})}
 const ev=async(context,x)=>{const r=await z.send('script.evaluate',{expression:x,target:{context},awaitPromise:true});if(r.type==='exception')throw new Error(r.exceptionDetails.text);return r.result.value}

 const frame=async(c,t)=>{await ev(c,`render(${t})`);return shoot(c)}
 const shoot=async c=>{return Buffer.from((await z.send('browsingContext.captureScreenshot',{context:c})).data,'base64')}
 await Promise.all(tabs.map(async c=>{await z.send('browsingContext.navigate',{context:c,url:`http://127.0.0.1:${srv.address().port}/film.html${WIDE?'?wide':''}`,wait:'complete'});await ev(c,'ready')}))
 if(stills)for(const[i,t]of stills.entries())fs.writeFileSync(`out/film-${String(i).padStart(2,'0')}.png`,await frame(tabs[0],+t))
 else{const n=Math.round(await ev(tabs[0],'DURATION')*fps),A=+(process.env.FROM??0) // FROM=frame redraws only the end, into tail0..2
  await Promise.all(tabs.map(async(c,k)=>{const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','png','-r',fps,'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',...enc,`out/${WIDE?'w':''}${A?'tail':'part'}${k}.mp4`],{stdio:['pipe','inherit','inherit']})
   for(let i=A+Math.round((n-A)*k/PARTS);i<A+Math.round((n-A)*(k+1)/PARTS);i++)if(!ff.stdin.write(await frame(c,i/fps)))await new Promise(r=>ff.stdin.once('drain',r))
   ff.stdin.end();await new Promise((r,j)=>ff.on('close',x=>x?j(new Error('ffmpeg '+x)):r()))}));console.log(n,'frames')}
}finally{for(const c of tabs.slice(1))await z.send('browsingContext.close',{context:c}).catch(()=>{});await z.close();srv.close()}
