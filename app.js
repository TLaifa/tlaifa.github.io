'use strict';
const el=id=>document.getElementById(id);
const seek=el('seek'), pose=el('pose'), play=el('play'), lab=el('lab');
let anim=0, playing=false, prev=0, bucket=0, speed=.5;
const pad=n=>String(n).padStart(2,'0');
const url=n=>'motion/'+pad(n)+'.webp';
const sprites=[];
function loadFrames(){
 if(sprites.length)return;
 for(let i=0;i<55;i++){
   let img=new Image();img.decoding='async';img.src=url(i);sprites.push(img);
 }
}
function display(n){
 seek.value=n;
 seek.parentElement.style.setProperty('--pos',(n/54*100)+'%');
 const [x,y]=motion.poses[n];
 const gap=(n>=18&&n<=27);
 if(pose.getAttribute('src')!==url(n))pose.src=url(n);
 pose.style.left=(46+(x-.525)*39)+'%';
 pose.alt='Jump 355 at frame '+n+', '+(gap?'reconstructed from the poses on either side':'an observed pose in the synthetic sequence')+'.';
 el('shadow').style.left=(47+(x-.525)*39)+'%';
 el('shadow').style.opacity=String(Math.min(.92,Math.max(.4,1-(y-.78)*.8)));
 el('frames').firstChild.nodeValue=pad(n)+' ';
 el('poseText').textContent=gap?'Reconstructed frame':'Observed frame';
 el('poseText').classList.toggle('observed',!gap);
 seek.setAttribute('aria-valuetext','Frame '+n+' of 54, '+el('poseText').textContent);
}
function tick(t){
 if(!playing)return;
 bucket+=Math.min(100,t-prev)*speed*30/1000;
 prev=t;
 if(bucket>=1){display((+seek.value+Math.floor(bucket))%55);bucket%=1}
 anim=requestAnimationFrame(tick)
}
function setPlaying(on){
 playing=on;
 cancelAnimationFrame(anim);
 play.setAttribute('aria-label',on?'Pause jump':'Play jump');
 el('playGlyph').setAttribute('d',on?'M6 5h4v14H6zm8 0h4v14h-4z':'M7 4.7v14.6L20 12z');
 if(on){loadFrames();prev=performance.now();bucket=0;anim=requestAnimationFrame(tick)}
}
play.onclick=()=>setPlaying(!playing);
seek.oninput=()=>{setPlaying(false);display(+seek.value)};
el('speed').onclick=()=>{
 speed=speed===.5?1:speed===1?.25:.5;
 el('speed').textContent=speed+'×';
 el('speed').setAttribute('aria-label','Change playback speed, currently '+speed+' times');
};
el('trails').onclick=()=>{
 const off=document.querySelector('.ghosts').classList.toggle('off');
 el('trails').setAttribute('aria-pressed',String(!off));
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false)});
window.addEventListener('load',()=>{if(!navigator.connection?.saveData)setTimeout(loadFrames,320)});
display(22);
document.querySelectorAll('[data-set]').forEach(button=>{
 button.onclick=()=>{
   const index=+button.dataset.set;
   document.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   const set=motion.results[index];
   [...el('bars').children].forEach((row,i)=>{
    row.style.setProperty('--bar',String(100*set[i]/motion.results[0][0])+'%');
    row.querySelector('b').textContent=set[i].toFixed(2);
   });
   el('conclusion').textContent=index?
    'The higher jumps stayed airborne longer than any training example. The same two extra frames reduced mean joint error from 3.91 cm to 2.26 cm.':
    'On standard jumps, that extra information reduced mean joint error from 2.29 cm to 0.95 cm.';
 };
});
function showLab(hard){
 setPlaying(false);
 const frame=document.createElement('iframe');
 frame.title='Compare four reconstruction methods, '+(hard?'higher jump 342':'standard jump 355');
 frame.src='compare.html'+(hard?'#clip342':'');
 el('labContents').replaceChildren(frame);
 lab.showModal(); el('close').focus();
}
document.querySelectorAll('[data-compare]').forEach(b=>b.onclick=()=>showLab(b.dataset.compare==='4'));
el('close').onclick=()=>lab.close();
lab.addEventListener('close',()=>el('labContents').replaceChildren());
lab.addEventListener('click',e=>{if(e.target===lab&&e.target.getBoundingClientRect().left>e.clientX)lab.close()});
window.addEventListener('message',ev=>{
 if(ev.origin===location.origin&&ev.source===el('labContents').firstChild?.contentWindow&&ev.data==='close-study')lab.close();
});
const g=el('case').getContext('2d');
g.lineCap='round';g.lineJoin='round';
function drawCase(joints,offset,c){
 const points=joints.map(([x,y,z])=>[offset+(x+.55*z)*.0101,326-y*.0103+z*.00135]);
 g.strokeStyle='#768672';g.globalAlpha=.3;g.lineWidth=1.7;
 for(let i=0;i<4;i++){g.beginPath();g.moveTo(offset-76,226+i*10);g.lineTo(offset+114,226+i*10);g.stroke()}
 for(let i=0;i<5;i++){g.beginPath();g.moveTo(offset-68+i*46,222);g.lineTo(offset-90+i*46,262);g.stroke()}
 g.strokeStyle=g.fillStyle=c;
 for(const [a,b] of motion.links){
  g.globalAlpha=([6,7,8,12,13,14,16].includes(b))?.52:1;
  g.lineWidth=(a===0&&b===1)?22:10;
  g.beginPath();g.moveTo(...points[a]);g.lineTo(...points[b]);g.stroke();
 }
 g.globalAlpha=1;
 g.beginPath();g.arc(...points[2],14.8,0,Math.PI*2);g.fill();
 for(const i of [4,7,10,13,0,1]){g.beginPath();g.arc(...points[i],6.2,0,Math.PI*2);g.fill()}
}
drawCase(motion.case[0],112,'#77c3fb');drawCase(motion.case[1],405,'#c0f95a');
const nav=[...document.querySelectorAll('nav a')];
function navActive(){
 const y=window.scrollY+window.innerHeight*.36;
 let i=window.scrollY+window.innerHeight>=document.body.scrollHeight-4?2:y>=el('about').offsetTop?2:y>=el('results').offsetTop?1:0;
 nav.forEach((a,k)=>k===i?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
window.addEventListener('scroll',navActive,{passive:true});
navActive();
