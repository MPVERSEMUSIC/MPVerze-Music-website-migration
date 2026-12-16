(()=>{

'use strict';
const $=id=>document.getElementById(id), rating=$('tri-rating');
const labels=['LEFT · SONG','CENTER · EST. POWER','RIGHT · BASS'];
const dials=labels.map((label,i)=>{
 const box=document.createElement('div');box.className='dial';
 const title=document.createElement('div');title.className='label';title.textContent=label;
 const c=document.createElement('canvas');c.width=600;c.height=364;c.setAttribute('aria-label',label);
 const out=document.createElement('output');out.setAttribute('aria-live','off');box.append(title,c,out);$('tri-meters').append(box);
 return {c,out,value:0};
});
const marks=[-40,-30,-20,-12,-6,-3,0];
const amp=()=>Math.max(1,Math.min(5000,Number(rating.value)||100));
function draw(i,v,reading){
 const {c,out}=dials[i],g=c.getContext('2d'),x=300,y=326,r=253;
 const angle=n=>-Math.PI/2+(n-.5)*1.98;
 const xy=(n,len)=>[x+Math.cos(angle(n))*len,y+Math.sin(angle(n))*len];
 const bg=g.createLinearGradient(0,0,0,364);bg.addColorStop(0,'#d19848');bg.addColorStop(.44,'#ffe6a9');bg.addColorStop(1,'#c58e48');g.fillStyle=bg;g.fillRect(0,0,600,364);
 function arc(a,b,color,w){g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.arc(x,y,r,angle(a),angle(b));g.stroke()}
 arc(0,1,'#483827',4);if(i===2)arc(.85,1,'#ba3624',12);
 const scale=i===1?[0,.1,.25,.5,.75,1]:marks;
 g.textAlign='center';g.font='21px Georgia';
 scale.forEach(t=>{const n=i===1?Math.sqrt(t):(t+40)/40;g.beginPath();g.lineWidth=3;g.strokeStyle='#443020';g.moveTo(...xy(n,r));g.lineTo(...xy(n,r-13));g.stroke();g.fillStyle='#32251b';g.fillText(i===1?String(+(t*amp()).toFixed(1)):String(t),...xy(n,r+16))});
 g.font='bold 31px Georgia';g.fillText(i===1?'W':i===2?'BASS':'VU',300,194);
 g.font='18px system-ui';g.fillText(i===1?'estimated / channel':'dBFS · RMS',300,224);
 g.beginPath();g.strokeStyle='#4b1814';g.lineWidth=5;g.moveTo(x,y);g.lineTo(...xy(Math.min(1,v),r+4));g.stroke();g.beginPath();g.arc(x,y,13,0,Math.PI*2);g.fillStyle='#382721';g.fill();
 out.value=reading;
}
const files={
  "BRe147rzQn8": "BRe147rzQn8.json",
  "PHK6Y_Bm8DU": "PHK6Y_Bm8DU.json",
  "KXhXU-bqEfM": "KXhXU-bqEfM.json",
  "kUqTSc4kW8E": "kUqTSc4kW8E.json",
  "RLapsFxliiU": "RLapsFxliiU.json",
  "Np5S3GI8erg": "Np5S3GI8erg.json",
  "UVKNu18_bIc": "UVKNu18_bIc.json",
  "tbiTGX6jnW0": "tbiTGX6jnW0.json",
  "4ojhXBWTasY": "4ojhXBWTasY.json",
  "Hft7W_3zvWc": "Hft7W_3zvWc.json",
  "iWi28pNtvfY": "iWi28pNtvfY.json",
  "faGSdNLKUag": "faGSdNLKUag.json",
  "kZb1b-uBWzA": "kZb1b-uBWzA.json",
  "j4QvU1bW714": "j4QvU1bW714.json",
  "XFm0YkYVV3Y": "XFm0YkYVV3Y.json",
  "pXZlMB9tI9o": "leonida-levels.json",
  "LKhU4JzPaWw": "LKhU4JzPaWw.json",
  "tgdb0rF1gwE": "tgdb0rF1gwE.json",
  "FiqJTdy5KsU": "FiqJTdy5KsU.json",
  "CzfK5AeyCsY": "CzfK5AeyCsY.json",
  "CfBWubm1t60": "CfBWubm1t60.json",
  "JJ2F4XIS9fM": "JJ2F4XIS9fM.json",
  "vRFF-f0ycC8": "vRFF-f0ycC8.json",
  "5qHsITOJrzI": "5qHsITOJrzI.json",
  "C9awTnGvI_A": "C9awTnGvI_A.json",
  "QPfjbKPVdMk": "QPfjbKPVdMk.json",
  "sytdfEICRvk": "sytdfEICRvk.json"
};
const cache=new Map(), pending=new Set();
let timer;
function update(){
 clearTimeout(timer);
 const trackId=queue[current]?.id;
 const supported=Object.prototype.hasOwnProperty.call(files,trackId);
 const levels=cache.get(trackId);
 if(supported&&!cache.has(trackId)&&!pending.has(trackId)){
  pending.add(trackId);
  fetch('assets/'+files[trackId]).then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>cache.set(trackId,data)).catch(()=>cache.set(trackId,null))
   .finally(()=>{pending.delete(trackId);update()});
 }
 const active=supported&&ready&&!document.hidden&&deck.classList.contains('playing')&&player.getVideoData().video_id===trackId;
 const duration=active&&player.getDuration();
 const mismatch=levels&&duration>0&&Math.abs(duration-levels.length/10)>1.5;
 const frame=active&&!mismatch&&levels&&levels[Math.floor(player.getCurrentTime()*10)];
 const watts=frame?Math.min(1,2*10**(frame[0]/100))*amp():0;
 const readings=frame?[frame[0]/10,watts,frame[1]/10]:[0,0,0];
 readings.forEach((v,i)=>draw(i,frame?(i===1?Math.sqrt(watts/amp()):Math.max(0,Math.min(1,(v+40)/40))):0,
 (frame?v.toFixed(1):'—')+(i===1?' W':' dBFS')));
 $('tri-clip').classList.toggle('hot',!!frame?.[2]);
 $('tri-status').textContent=mismatch?'Meter unavailable for this edit.':supported?(levels?'Master audio levels':levels===null?'Meter data unavailable.':'Loading meter…'):'Audio levels unavailable for this track.';
 if(active&&levels&&!mismatch&&!document.hidden)timer=setTimeout(update,100);
}
new MutationObserver(update).observe(deck,{attributes:true,attributeFilter:['class']});
new MutationObserver(update).observe(label,{childList:true});
rating.addEventListener('input',update);
document.addEventListener('visibilitychange',update);
document.addEventListener('mpv-playback',update);
update();
})();
