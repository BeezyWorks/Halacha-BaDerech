// node sound.mjs   The score, fully synthesized (no samples, nothing to license): a low, swung E minor groove at 96 bpm, cut to the picture.
import fs from 'node:fs'
const R=44100,LEN=38.75,N=Math.round(R*LEN),B=.625,BAR=2.5,DROP=3.75,END=33.75,TAU=Math.PI*2
const bus=()=>[new Float32Array(N),new Float32Array(N)],dry=bus(),wet=bus()
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/1073741823.5-1,hz=m=>440*2**((m-69)/12)
const add=(t,d,f,pan=0,send=.12)=>{const s=Math.round(t*R),n=Math.round(d*R),o=dry;for(let i=0;i<n&&s+i<N;i++){if(s+i<0)continue;const v=f(i/R,i),l=v*Math.sqrt(.5*(1-pan)),r=v*Math.sqrt(.5*(1+pan));o[0][s+i]+=l;o[1][s+i]+=r;if(o===dry){wet[0][s+i]+=l*send;wet[1][s+i]+=r*send}}}
// upright bass: a plucked string, a woody body, a little finger noise, and a slide into the note if asked
const bass=(t,m,d=.5,g=.5,from=m)=>{const f1=hz(m),f0=hz(from);let ph=0,lp=0;add(t,d+.12,x=>{const f=f1+(f0-f1)*Math.exp(-x*26);ph+=f/R;const e=Math.min(1,x/.006)*Math.exp(-x*(2.1+f/90))*(x>d?Math.exp(-(x-d)*45):1);let v=0;for(let k=1;k<9;k++)v+=Math.sin(TAU*k*ph+k*k*.12)*Math.exp(-x*k*1.7)/k**.8*(k===1?.62:k<5?1.35:1);lp+=.2*(rnd()-lp);return g*(Math.tanh(e*v*1.15)*.62+lp*.5*Math.exp(-x*70))},0,.05)}
const kick=(t,g=.55)=>add(t,.3,x=>.62*g*Math.exp(-x*13)*Math.sin(TAU*(44*x+3.4*(1-Math.exp(-x*38)))),0,.02)
// finger snap: two very short resonant ticks
const snap=(t,g=.3)=>{for(const[o,f,k]of[[0,1850,.5],[.009,2350,1]]){let a=0,b=0;const w=TAU*f/R,r=.965;add(t+o,.12,(x,i)=>{const y=(i<60?rnd():0)+2*r*Math.cos(w)*a-r*r*b;b=a;a=y;return g*k*y*.3*Math.exp(-x*32)},.12,.75)}}
const brush=(t,g,d=.09,pan=.3)=>{let p=0,q=0;add(t,d,x=>{const n=rnd(),h=n-p;p=n;q+=.55*(h-q);return 1.8*g*q*Math.min(1,x/.012)*Math.exp(-x*2.6/d)},pan,.2)}
const ride=(t,g)=>add(t,.7,x=>g*Math.exp(-x*6.5)*(Math.sin(TAU*3170*x+2.4*Math.sin(TAU*4513*x))+.6*Math.sin(TAU*5290*x+1.8*Math.sin(TAU*7411*x))+.3*rnd()*Math.exp(-x*60)),-.35,.22)
// electric piano: a tine over a soft fundamental
const ep=(t,ms,d,g=.09)=>ms.forEach((m,k)=>{const f=hz(m);add(t+k*.009,d+.25,x=>{const e=Math.min(1,x/.003)*Math.exp(-x*1.9)*(x>d?Math.exp(-(x-d)*16):1);return 1.75*g*e*(1+.16*Math.sin(TAU*4.6*x+k))*Math.sin(TAU*f*x+1.5*Math.exp(-x*4)*Math.sin(TAU*f*x)+.28*Math.exp(-x*16)*Math.sin(TAU*14*f*x))},(k-1.5)*.24,.34)})
// a low reed, breathy, for the tune
const reed=(t,m,d,g=.1,from=m)=>{const f1=hz(m),f0=hz(from);let ph=0,lp=0;add(t,d+.12,x=>{const f=(f1+(f0-f1)*Math.exp(-x*22))*(1+.006*Math.min(1,x/.35)*Math.sin(TAU*5.2*x));ph+=f/R;const e=Math.min(1,x/.045)*(x>d?Math.exp(-(x-d)*28):1);lp+=.3*(rnd()-lp);const s=Math.sin(TAU*ph)+.42*Math.sin(TAU*3*ph)+.17*Math.sin(TAU*5*ph)+.06*Math.sin(TAU*7*ph);return 1.5*g*e*(s*.7+lp*.12)},.14,.5)}
const bell=(t,m,g=.05,pan=0)=>add(t,1.3,x=>1.5*g*Math.exp(-x*5)*Math.sin(TAU*hz(m)*x+1.1*Math.exp(-x*9)*Math.sin(TAU*3.5*hz(m)*x)),pan,.6)
const tock=(t,g=.16,f=950)=>add(t,.07,x=>g*Math.exp(-x*75)*Math.sin(TAU*(f*x+5*(1-Math.exp(-x*90)))),0,.35)
const SW=2/3,CH=[[55,59,62,66],[52,55,59,64],[55,60,64,71],[57,59,63,66]],RT=[28,36,33,35]
// a deep round sub under the plucked bass
const sub=(t,m,d,g=.4)=>add(t,d+.1,x=>.36*g*Math.min(1,x/.012)*(x>d?Math.exp(-(x-d)*40):1)*Math.tanh(1.5*Math.sin(TAU*hz(m)*x)),0,0)
const hat=(t,g)=>brush(t,g,.045,.25)
// low and unhurried: the bass answers itself, snaps on two and four
const riff=[[0,0,.8,1],[1+SW,7,.25,.7],[2,12,.4,.85],[2+SW,10,.28,.7],[3+SW,'n',.3,.8]]
const groove=(t0,c,o={})=>{const n=RT[(c+1)%4],r=RT[c]
 if(!o.nobass){for(const[b,m,d,g]of riff){const p=m==='n'?n+(n>r?-1:1):r+m;bass(t0+b*B,p+(p<31?12:0),d*B,.55*g,b===2?p+10:p)}sub(t0,r+(r<31?12:0),1.3*B,.34);sub(t0+2*B,r+(r<31?12:0),.5*B,.22)}
 if(!o.nodrums){kick(t0,.7);kick(t0+(1+SW)*B,.4);kick(t0+(2+SW)*B,.5);snap(t0+B,.4);snap(t0+3*B,.4);for(let b=0;b<4;b++){hat(t0+b*B,.14);hat(t0+(b+SW)*B,b%2?.24:.17)}}
 if(o.ride)for(let b=0;b<4;b++)ride(t0+b*B,.022)
 if(!o.nokeys){ep(t0+SW*B,CH[c],.5,.07);ep(t0+(3+SW)*B,CH[c].map(x=>x+(c===3?1:0)),.16,.05)}}
add.clean=1
// the opening: one held low note, a heartbeat, two snaps, and a breath in before the drop
sub(0,40,3.2,.26);for(const b of[0,SW,2,2+SW,4])kick(b*B,b%2?.3:.42);snap(3*B,.4);snap(5*B,.45);reed(.1,71,1.5,.045,69);reed(1.95,66,1.3,.045,67);ep(1.95,CH[0],1.2,.05)
{let lp=0;add(2.75,.95,x=>{const k=x/.95;lp+=(.02+.4*k*k)*(rnd()-lp);return .34*k*k*lp},0,.4)}
kick(DROP,.9);ep(DROP,[52,55,59,62,66],1.5,.07);ride(DROP,.06)
for(let k=0;k<12;k++){const t=DROP+k*BAR,c=k%4
 if(k===5){sub(t,33,2,.3);bass(t,45,1.6,.5,43);ep(t,CH[2],1.1,.08);snap(t+3*B,.4);kick(t+2*B,.6);continue} // close on the page, a finger comes down
 groove(t,c,{nokeys:k===0,ride:k>=10})}
// each mefaresh arrives on its own note
;[64,67,71,74,78].forEach((n,k)=>{const t=DROP+k*B;bell(t,n,.085,[.5,-.5,.3,-.1,-.4][k]);bell(t+.02,n+12,.03,0);kick(t,.45)})
const tune=(t,g)=>{for(const[b,m,d,f]of[[0,71,1.2,69],[1+SW,74,.3],[2,73,.9],[3,71,.5],[3+SW,69,.3],[4,67,1.3,66],[5+SW,64,.3],[6,66,1.7,67]])reed(t+b*B,m,d*B,g,f)}
tune(8.75,.05);tune(26.25,.06)
// what fingers do on screen
;[[9.375,900],[10,820],[11.25,980],[11.875,1060],[13.75,900],[14.6875,820],[15,760],[16.25,900],[18.75,1000],[20,1000],[21.25,1000],[22.82,900],[25.625,900],[26.875,760]].forEach(([t,f])=>tock(t,.18,f));[[18.9,71],[20.05,74],[21.3,78],[23.28,81]].forEach(([t,n])=>{bell(t,n,.07);bell(t+.08,n+5,.04,.3)})
// panels and pages moving: short breaths of air
const air=(t,d,g,pan=0)=>{let lp=0;add(t,d,x=>{const k=x/d;lp+=(.05+.3*Math.sin(Math.PI*k))*(rnd()-lp);return g*Math.sin(Math.PI*k)**2*lp},pan,.4)}
for(const t of[13.75,15,16.25,17.45,23.35,25.6,26.85])air(t,.4,.22,.2);air(28.15,1.2,.2);[30,30.625,31.25,31.875].forEach((t,k)=>{air(t-.05,.35,.3,k%2?.6:-.6);kick(t,.6);bell(t,[64,67,71,76][k],.07,k%2?.4:-.4)})
air(32.9,.9,.3)
// the ending: one warm chord; the sun comes up on a climb, the rays open on the snap
kick(END,.9);sub(END,40,2.4,.34);bass(END,40,2.6,.6,38);ep(END,[52,55,59,62,66],3,.085);ride(END,.05);reed(END+.1,71,.9,.05,69)
;[64,66,67,71,74,78].forEach((n,k)=>bell(END+.42+k*.093,n,.05,.4-k*.16));snap(END+1.04,.42);[83,86,90].forEach((n,k)=>bell(END+1.04+k*.04,n,.035,(k-1)*.5));ep(END+1.25,[55,59,64,66,71],2.6,.05);bass(END+2.5,28+12,1.4,.4)
for(const c of[0,1])for(const k of c?[1687,1601,2053,2251]:[1557,1733,1999,2203]){const q=new Float32Array(k);let lp=0;for(let i=0,j=0;i<N;i++,j=(j+1)%k){const y=q[j];lp=lp*.42+y*.58;q[j]=wet[c][i]+lp*.77;dry[c][i]+=y*.17}}
let pk=0;for(let i=0;i<N;i++){const f=Math.min(1,(LEN-i/R)/.9);for(const c of[0,1]){dry[c][i]=Math.tanh(dry[c][i]*1.7)*f;pk=Math.max(pk,Math.abs(dry[c][i]))}}
const o=Buffer.alloc(44+N*4);o.write('RIFF',0);o.writeUInt32LE(36+N*4,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(2,22);o.writeUInt32LE(R,24);o.writeUInt32LE(R*4,28);o.writeUInt16LE(4,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(N*4,40)
for(let i=0;i<N;i++)for(const c of[0,1])o.writeInt16LE(Math.round(dry[c][i]/pk*28500),44+i*4+c*2)
fs.writeFileSync('out/sound.wav',o);console.log('peak',pk.toFixed(2))
