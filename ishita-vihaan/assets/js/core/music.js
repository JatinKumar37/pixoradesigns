// Music: plays ONLY after the guest taps the music button (never autoplays).
// If config.music.src is set (an mp3/m4a URL or an uploaded file) that track is used;
// otherwise an original instrumental (flute, santoor, tabla) is synthesised live with Web Audio —
// no third-party recording, so there are no copyright issues.
let actx,master,musicOn=false,mTimer,nIdx=0,nT=0,bar=0,bT=0,prevF=0,step=0;
const SA=293.66,E8=.4; // Sa = D4, one eighth = 0.4s (gentle 75 bpm)
const _=null;
// melody: [semitone from D5 (null = rest), length in eighths] - 16 bars
const TUNE=[
 [4,3],[7,1],[9,2],[7,2],  [4,2],[2,2],[4,4],  [12,3],[11,1],[9,2],[7,2],  [7,4],[_,2],[7,1],[9,1],
 [12,3],[11,1],[9,2],[7,2], [9,2],[7,2],[4,4],  [2,2],[4,2],[5,2],[7,2],  [2,6],[_,2],
 [14,3],[12,1],[11,2],[9,2], [11,2],[12,2],[14,4], [16,3],[14,1],[12,2],[9,2], [12,4],[11,2],[9,2],
 [7,2],[9,2],[11,2],[12,2], [14,4],[12,2],[11,2], [12,3],[9,1],[7,2],[4,2],  [4,2],[2,2],[0,4]
];
// chord per bar (semitones from D4): D Bm G A | D F#m G A | Bm G D A | G A D D
const CH={D:[0,4,7],Bm:[-3,2,6],G:[-7,-1,2],A:[-5,-1,4],Fm:[-8,-3,1]};
const PROG=['D','Bm','G','A','D','Fm','G','A','Bm','G','D','A','G','A','D','D'];
const ARP=[0,1,2,3,2,1,2,1];
function initAudio(){
  actx=new (window.AudioContext||window.webkitAudioContext)();
  master=actx.createGain();master.gain.value=0;
  const comp=actx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;master.connect(comp);comp.connect(actx.destination);
  // soft hall reverb from a generated impulse
  const len=actx.sampleRate*3,ir=actx.createBuffer(2,len,actx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
  const rv=actx.createConvolver();rv.buffer=ir;const rg=actx.createGain();rg.gain.value=.55;rv.connect(rg);rg.connect(master);actx._fx=rv;
  const nb=actx.createBuffer(1,actx.sampleRate*.5,actx.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;actx._noise=nb;
}
const hz=st=>SA*Math.pow(2,st/12);
function flute(f,t,dur){
  const o=actx.createOscillator(),o2=actx.createOscillator(),g=actx.createGain(),lp=actx.createBiquadFilter();
  o.type='sine';o2.type='triangle';
  [o,o2].forEach(x=>{x.frequency.setValueAtTime(prevF||f,t);x.frequency.exponentialRampToValueAtTime(f,t+.09)});
  const vib=actx.createOscillator(),vg=actx.createGain();vib.frequency.value=4.8;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.005,t+Math.min(.6,dur*.7));vib.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);
  const m=actx.createGain();m.gain.value=.22;o2.connect(m);lp.type='lowpass';lp.frequency.value=2600;
  // breath
  const n=actx.createBufferSource(),nbp=actx.createBiquadFilter(),ng=actx.createGain();n.buffer=actx._noise;nbp.type='bandpass';nbp.frequency.value=f*2;nbp.Q.value=2;ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(.018,t+.05);ng.gain.exponentialRampToValueAtTime(.002,t+Math.min(dur,.5));n.connect(nbp);nbp.connect(ng);ng.connect(g);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.09);g.gain.setValueAtTime(.11,t+Math.max(.1,dur-.12));g.gain.linearRampToValueAtTime(0,t+dur+.08);
  o.connect(lp);m.connect(lp);lp.connect(g);g.connect(master);const sd=actx.createGain();sd.gain.value=.6;g.connect(sd);sd.connect(actx._fx);
  [o,o2,vib].forEach(x=>{x.start(t);x.stop(t+dur+.15)});n.start(t);n.stop(t+Math.min(dur,.5)+.05);prevF=f}
function santoor(f,t,vel){
  const o=actx.createOscillator(),o2=actx.createOscillator(),g=actx.createGain(),g2=actx.createGain();
  o.type='sine';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*3.01;g2.gain.value=.12;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.032*vel,t+.004);g.gain.exponentialRampToValueAtTime(.0006,t+1.4);
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(master);const sd=actx.createGain();sd.gain.value=.5;g.connect(sd);sd.connect(actx._fx);
  o.start(t);o2.start(t);o.stop(t+1.5);o2.stop(t+1.5)}
function pad(tones,t,dur){
  tones.forEach(st=>[-6,6].forEach(dt=>{const o=actx.createOscillator(),lp=actx.createBiquadFilter(),g=actx.createGain();o.type='sawtooth';o.frequency.value=hz(st);o.detune.value=dt;
    lp.type='lowpass';lp.frequency.value=950;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+1.1);g.gain.setValueAtTime(.012,t+dur-.2);g.gain.linearRampToValueAtTime(0,t+dur+.9);
    o.connect(lp);lp.connect(g);g.connect(master);g.connect(actx._fx);o.start(t);o.stop(t+dur+1)}))}
function bass(f,t,vel){const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13*vel,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+1.5);o.connect(g);g.connect(master);o.start(t);o.stop(t+1.6)}
function tabla(kind,t,vel){
  if(kind==='d'){const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(78,t+.25);g.gain.setValueAtTime(.16*vel,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g);g.connect(master);o.start(t);o.stop(t+.5)}
  const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=kind==='n'?520:880;g.gain.setValueAtTime(.045*vel,t);g.gain.exponentialRampToValueAtTime(.001,t+(kind==='n'?.22:.12));o.connect(g);g.connect(master);const sd=actx.createGain();sd.gain.value=.3;g.connect(sd);sd.connect(actx._fx);o.start(t);o.stop(t+.3)}
const TAB=['d',null,null,'n','t',null,'d','n'];
function schedule(){const ahead=AHEAD();
  while(nT<ahead){const[st,len]=TUNE[nIdx];const dur=len*E8;if(st!==null)flute(hz(st+12),nT,dur*.95);else prevF=0;nT+=dur;nIdx=(nIdx+1)%TUNE.length}
  while(bT<ahead){const pos=step%8,b=Math.floor(step/8)%16,ch=CH[PROG[b]],round=Math.floor(step/128);
    if(pos===0){pad(ch,bT,8*E8);bass(hz(ch[0]-12+(ch[0]<-4?12:0)),bT,1)}
    if(pos===4)bass(hz(ch[0]-12+(ch[0]<-4?12:0)),bT,.55);
    const i=ARP[pos],tone=i===3?ch[0]+12:ch[i];santoor(hz(tone+12),bT,pos%2?.6:.9);
    if(step>=32&&TAB[pos])tabla(TAB[pos],bT,pos===0?1:.6);
    bT+=E8;step++}}

const AHEAD=()=>actx.currentTime+1.2;
let audioEl=null, timer=null, playing=false;
export const isPlaying=()=>playing;
export async function startMusic(src){
  if(src){
    if(!audioEl){audioEl=new Audio(src);audioEl.loop=true;audioEl.preload='auto';audioEl.volume=0;}
    await audioEl.play();playing=true;
    const t0=performance.now();(function fade(){const k=Math.min(1,(performance.now()-t0)/1500);audioEl.volume=.75*k;if(k<1&&playing)requestAnimationFrame(fade)})();
    return;
  }
  if(!actx)initAudio();
  await actx.resume();
  const t=actx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(.9,t+1.5);
  if(nT<t){nT=t+.1;bT=t+.1;}
  playing=true;schedule();clearInterval(timer);timer=setInterval(schedule,250);
}
export function stopMusic(){
  playing=false;
  if(audioEl){const a=audioEl,v0=a.volume,t0=performance.now();(function f(){const k=Math.min(1,(performance.now()-t0)/600);a.volume=v0*(1-k);if(k<1)requestAnimationFrame(f);else a.pause()})();}
  if(actx){const t=actx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(0,t+.6);
    clearInterval(timer);setTimeout(()=>{if(!playing){actx.suspend();nT=0;bT=0;nIdx=0;step=0;prevF=0;}},700);}
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&playing){stopMusic();document.dispatchEvent(new CustomEvent('music:paused'));} });
