// node serve.mjs [port]   Plays the two films to a browser (/ upright, /wide 16:9), with the byte ranges iPhones ask for.
// Local only; `tailscale serve --bg --https=8798 8798` puts it on the tailnet.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path'
const films={'/':'halacha-promo.mp4','/wide':'halacha-promo-wide.mp4','/v1':'halacha-promo-v1.mp4','/wide-v1':'halacha-promo-wide-v1.mp4'},port=+(process.argv[2]??8798)
http.createServer((q,r)=>{const f=films[new URL(q.url,'http://x').pathname];if(!f){r.writeHead(404);return r.end()}
 const file=path.join(import.meta.dirname,f),size=fs.statSync(file).size,m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.range??'');let a=0,b=size-1
 if(m){if(m[1]){a=+m[1];if(m[2])b=Math.min(b,+m[2])}else a=Math.max(0,size-+m[2])}
 if(a>b){r.writeHead(416,{'content-range':`bytes */${size}`});return r.end()}
 r.writeHead(m?206:200,{'content-type':'video/mp4','accept-ranges':'bytes','cache-control':'no-cache','content-length':b-a+1,...(m&&{'content-range':`bytes ${a}-${b}/${size}`})})
 if(q.method==='HEAD')return r.end();fs.createReadStream(file,{start:a,end:b}).on('error',()=>r.destroy()).pipe(r)}).listen(port,'127.0.0.1')
