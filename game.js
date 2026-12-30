import { drawTeaCup } from './cup-art.js?v=20261020-groups';
import { createSaveStore, equipItem, restoreFirstRowOwnership } from './save-store.js?v=20261020-groups';
import { t, setLanguage, getLanguage } from './i18n.js?v=20261020-groups';
import { LEVELS, unlocked, nextLevel, stageOf, STAGES, goalMet, settleJourney } from './progression.js';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d');
const KEY='cloud-tea-v1';
const catalog=[{id:'cup0',type:'cup',name:'白瓷小杯',price:0,color:'#fff8e4',desc:'最初的一杯，温温柔柔。'},{id:'cup1',type:'cup',name:'桃子茶杯',price:18,color:'#e9a58c',desc:'把落日也盛进茶里。'},{id:'cup2',type:'cup',name:'青瓷茶杯',price:30,color:'#83b9a5',desc:'像雨后的一片嫩叶。'},{id:'decor1',type:'decor',name:'林间风铃',price:20,color:'#b99058',desc:'茶园边，多一点风的声音。'},{id:'decor2',type:'decor',name:'小小蘑菇',price:25,color:'#d18b70',desc:'长在茶树旁的好邻居。'},{id:'decor3',type:'decor',name:'茶园木牌',price:25,color:'#a48560',desc:'给这片小天地留个名字。'},{id:'bg0',type:'bg',name:'晨光茶园',price:0,color:'#bddcd4',desc:'新的一天，茶叶正在醒来。'},{id:'bg1',type:'bg',name:'晚霞茶园',price:35,color:'#eab6a2',desc:'今天的晴朗，慢慢收藏。'}];
let noticeKey='',resultView=null,repairMessage='';
const saveStore=createSaveStore({key:KEY,catalog,onError:kind=>notify(kind==='read'?'暂时无法读取存档，仍可开始游玩。':'浏览器暂时无法保存进度，请保留当前页面。')});
let save=saveStore.read();
setLanguage(save.lang);
async function changeSave(mutate){const out=await saveStore.change(mutate);save=out.save;updateWallet();return out.result;}
function updateWallet(){const item=catalog.find(i=>i.id===save.cup)||catalog[0];$('footer-note').textContent=t('当前茶杯：{name}',{name:t(item.name)});$('wallet').textContent=t('{n} 星星',{n:save.stars});$('best').textContent=t('最好成绩 {n}',{n:save.best});$('sound').textContent=t(save.sound?'声音：开':'声音：关');$('sound').setAttribute('aria-label',t(save.sound?'关闭声音':'开启声音'));$('sound').setAttribute('aria-pressed',String(save.sound));}
let audio;function tone(freq=600,duration=.08){if(!save.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.7,audio.currentTime+duration);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}catch{}}
let W=1000,H=650,mode='home',elapsed=0,score=0,streak=0,harvests=0,suns=0,shield=0,bonus=0,nextSun=2,nextStorm=16,pointer=false,keys=new Set(),cloud={x:650,y:250},target={x:650,y:250},plants=[],orbs=[],storms=[],particles=[],floaters=[],last=0,ambient=0,settled=false,teaFlights=[],currentLevel=null,resultNext=null,solarHarvests=0,hits=0;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function layout(){const r=canvas.getBoundingClientRect(),oldW=W,oldH=H;W=r.width;H=r.height;const d=Math.min(devicePixelRatio||1,2);canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);cloud.x=cloud.x/oldW*W;cloud.y=cloud.y/oldH*H;target={...cloud};orbs.forEach(o=>{o.x*=W/oldW;o.y*=H/oldH});storms.forEach(o=>{o.x*=W/oldW;o.y*=H/oldH});plants.forEach((p,i)=>p.x=W*(.22+i*.28));draw();}
new ResizeObserver(layout).observe(canvas);
function resetPlants(){plants=Array.from({length:3},(_,i)=>({x:W*(.22+i*.28),water:60+i*7,growth:i*10,dry:0,tended:0}));}resetPlants();
function begin(id=null){
 if(id!==null&&!unlocked(save.journey,id))return;
 currentLevel=id;solarHarvests=0;hits=0;elapsed=0;score=0;streak=0;harvests=0;suns=0;bonus=0;shield=0;nextSun=2;nextStorm=id===2?8:16;orbs=[];storms=[];particles=[];floaters=[];teaFlights=[];pointer=false;settled=false;keys.clear();cloud={x:W*.5,y:H*.35};target={...cloud};resetPlants();mode='playing';$('cover').hidden=true;$('dialog').hidden=true;$('hud').hidden=false;$('hint').hidden=false;$('mission').hidden=false;$('shop').hidden=true;$('nursery').hidden=true;$('journey').hidden=true;$('pause').disabled=false;$('pause').textContent=t('暂停');$('collection').disabled=true;syncHud();tone(680);canvas.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
}
function stats(){return {harvests,suns,solar:solarHarvests,hits,tended:plants.filter(p=>p.tended>=.6).length};}
function syncHud(){
 $('score').textContent=score;$('time').textContent=Math.ceil(Math.max(0,60-elapsed));$('combo').textContent=`×${multiplier()}`;
 const level=LEVELS[currentLevel],s=stats();
 $('mission-title').textContent=level?t(level.name):t('随心的一杯茶');
 $('mission-progress').textContent=!level?t('收集阳光、照顾茶树，试着刷新自己的纪录'):currentLevel===0?t('收获 {h}/6 · 已浇水 {t}/2 丛',{h:Math.min(harvests,6),t:Math.min(s.tended,2)}):currentLevel===1?t('阳光 {s}/4 · 阳光收获 {h}/2',{s:Math.min(suns,4),h:Math.min(solarHarvests,2)}):t('收获 {h}/8 · 碰撞 {n}/2',{h:Math.min(harvests,8),n:hits});
 $('mission-title').textContent+=(level&&goalMet(level,s))?' · '+t('目标达成'):(level&&level.maxHits!==null&&hits>level.maxHits)?' · '+t('这次继续攒星星'):'';
 $('mission').classList.toggle('met',!!level&&goalMet(level,s));
 $('mission').classList.toggle('missed',!!level&&level.maxHits!==null&&hits>level.maxHits);
}
function multiplier(){return Math.min(4,1+Math.floor(streak/3));}
function renderPause(){
 $('dialog-title').textContent=t('小云歇一会');$('dialog-body').replaceChildren();
 const p=document.createElement('p');p.append(document.createTextNode(t('茶树和时间都在等你。')),document.createElement('br'),document.createTextNode(t('准备好了，就接着收集好天气。')));$('dialog-body').append(p);$('resume').textContent=t('继续照顾茶园');$('pause').textContent=t('已暂停');
}
function pause(){if(mode!=='playing')return;mode='paused';pointer=false;keys.clear();renderPause();$('dialog').hidden=false;$('resume').focus();}
async function finish(){
 if(settled)return;settled=true;mode='settling';pointer=false;keys.clear();$('pause').disabled=true;
 const earned=5+Math.floor(score/80);
 const {record,beforeStage,result}=await changeSave(draft=>{const record=score>draft.best,beforeStage=stageOf(draft.journey),result=settleJourney(draft.journey,currentLevel,stats());draft.journey=result.journey;draft.stars+=earned;draft.best=Math.max(draft.best,score);return {record,beforeStage,result};});
 mode='result';
 resultView={earned,record,beforeStage,result};
 renderResult();
 $('dialog').hidden=false;$('pause').disabled=true;$('collection').disabled=false;$('nursery').hidden=false;$('journey').hidden=false;renderJourney();$('resume').focus();tone(result.cleared?980:720,.25);
}
function renderResult(){
 const {earned,record,beforeStage,result}=resultView;
 const level=LEVELS[currentLevel],afterStage=stageOf(save.journey),firstSeed=beforeStage<0&&afterStage>=0;
 resultNext=result.cleared&&currentLevel<2?currentLevel+1:currentLevel;
 $('dialog-title').textContent=!level?t('泡好了一杯晴朗'):result.cleared?t('这场天气，收藏好了'):t('再下一场温柔的小雨');
 $('dialog-body').replaceChildren();
 const number=document.createElement('div');number.className='result-score';number.textContent=score;$('dialog-body').append(number);
 const summary=document.createElement('p');summary.textContent=t('收获 {h} 次 · 阳光 {s} 颗 · {n} 星星',{h:harvests,s:suns,n:earned});$('dialog-body').append(summary);
 function message(text,className=''){const p=document.createElement('p');p.className=className;p.textContent=text;$('dialog-body').append(p);}
 if(level){message(result.cleared?t('关卡完成')+(result.stamp?' · '+t('获得晴朗印章'):''):currentLevel===2&&hits>2?t('乌云碰得有点多，下次看准路线再走。'):t('还差一点：{goal}。',{goal:t(level.goal)}));}
 else if(record)message(t('新的个人纪录！'));
 if(firstSeed)message(t('领到一株小茶苗！它叫{name}，你也可以给它取个名字。',{name:save.journey.name}),'growth-reward');
 else if(afterStage>beforeStage)message(t(afterStage===2?'{name}开出了第一朵茶花！':'{name}长出了舒展的新叶！',{name:save.journey.name}),'growth-reward');
 if(result.dew)message(t('露珠 +{n} · {progress}',{n:result.dew,progress:save.journey.dew>=12?t('茶花已经绽放，露珠继续珍藏'):t(save.journey.dew<6?'距离新叶还差 {n} 滴':'距离开花还差 {n} 滴',{n:(save.journey.dew<6?6:12)-save.journey.dew})}));
 else if(level&&!result.cleared)message(t('本局星星已留下，通关后再领露珠。'));
 else if(!level)message(afterStage<0?t('完成第一关，可以领回一株小茶苗。'):t('随心模式收获 3 次，可带回 1 滴露珠。'));
 if(result.cleared&&currentLevel===2)message(t('春茶的来信 · 第一章完成。可以重玩收集晴朗印章，或随心照顾茶园。'));
 $('resume').textContent=result.cleared&&currentLevel<2?t('下一关 · {name}',{name:t(LEVELS[currentLevel+1].name)}):level?t('再试这一关'):t('再收集一杯');
}
function home(){mode='home';pointer=false;keys.clear();$('dialog').hidden=true;$('cover').hidden=false;$('hud').hidden=true;$('hint').hidden=true;$('mission').hidden=true;$('pause').disabled=true;$('pause').textContent=t('暂停');$('collection').disabled=false;$('nursery').hidden=false;$('journey').hidden=false;resetPlants();renderJourney();$('start').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
$('start').onclick=()=>begin(nextLevel(save.journey));$('free-play').onclick=()=>begin(null);$('pause').onclick=pause;
$('resume').onclick=()=>{if(mode==='paused'){mode='playing';$('dialog').hidden=true;$('pause').textContent=t('暂停');canvas.focus({preventScroll:true});}else begin(resultNext);};$('home').onclick=home;
$('sound').onclick=async()=>{await changeSave(draft=>{draft.sound=!draft.sound;});tone();};document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('blur',()=>{pointer=false;keys.clear();pause();});
function move(e){const r=canvas.getBoundingClientRect();target.x=clamp(e.clientX-r.left,25,W-25);target.y=clamp(e.clientY-r.top-30,H*.2,H*.61);}
canvas.tabIndex=0;canvas.addEventListener('pointerdown',e=>{if(mode!=='playing')return;pointer=true;move(e);canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(pointer)move(e);});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>pointer=false);
document.addEventListener('keydown',e=>{if(e.code==='Escape'){pause();return;}if(mode==='playing'&&['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){if(e.target.tagName==='BUTTON')return;e.preventDefault();keys.add(e.code);}});document.addEventListener('keyup',e=>keys.delete(e.code));
function floating(text,x,y,color='#365d49'){floaters.push({text,x,y,life:1.3,color});}
function burst(x,y,color,count=12){for(let i=0;i<count;i++)particles.push({x,y,vx:rand(-65,65),vy:rand(-110,-25),life:rand(.4,1),color});}
function update(dt){ambient+=dt;if(mode!=='playing')return;elapsed+=dt;if(elapsed>=60){elapsed=60;syncHud();finish();return;}shield=Math.max(0,shield-dt);const dirX=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dirY=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));if(dirX||dirY){target.x=clamp(target.x+dirX*280*dt,25,W-25);target.y=clamp(target.y+dirY*230*dt,H*.2,H*.61);}cloud.x+=(target.x-cloud.x)*Math.min(1,dt*16);cloud.y+=(target.y-cloud.y)*Math.min(1,dt*16);const raining=(pointer||keys.has('Space'))&&shield<=0;
 for(const p of plants){const wet=raining&&Math.abs(cloud.x-p.x)<W*.115;if(wet)p.tended+=dt;p.water=clamp(p.water+(wet?36:-7)*dt,0,100);if(p.water>=20&&p.water<=84){p.growth+=dt*17;p.dry=0;}else if(p.water<20){p.dry+=dt;if(p.dry>3){p.growth=Math.max(0,p.growth-dt*10);if(streak){streak=0;floating(t('有茶树口渴啦'),p.x,H*.67,'#9b6540');}}}if(p.growth>=100){p.growth-=100;const points=20*multiplier()+(bonus?15:0);if(bonus){solarHarvests++;bonus--;}score+=points;streak++;harvests++;floating(t('+{n} 嫩芽',{n:points}),p.x,H*.65);burst(p.x,H*.73,'#e8c575');teaFlights.push({x:p.x,y:H*.7,age:0});tone(600+multiplier()*110);}}
 if((currentLevel===null||LEVELS[currentLevel].sunlight)&&elapsed>=nextSun){const left=Math.random()<.5;orbs.push({x:left?-20:W+20,y:rand(H*.27,H*.53),vx:(left?1:-1)*W/rand(7,10),phase:rand(0,6)});nextSun=elapsed+rand(2.5,4);}
 for(const o of orbs){o.x+=o.vx*dt;if(Math.hypot(o.x-cloud.x,o.y+Math.sin(ambient*2+o.phase)*9-cloud.y)<40){o.dead=true;suns++;score+=5;bonus=Math.min(5,bonus+1);floating(t('阳光 +5'),cloud.x,cloud.y-30,'#916127');burst(o.x,o.y,'#edc267',8);tone(1000);}}
 orbs=orbs.filter(o=>!o.dead&&o.x>-45&&o.x<W+45);
 if((currentLevel===null||LEVELS[currentLevel].storms)&&elapsed>=nextStorm){const left=Math.random()<.5;storms.push({x:left?-65:W+65,y:rand(H*.28,H*.52),vx:(left?1:-1)*W/(elapsed>40?5.5:7),age:0});nextStorm=elapsed+rand(elapsed>40?4:6,elapsed>40?6:9);}
 for(const s of storms){s.age+=dt;if(s.age>1.1)s.x+=s.vx*dt;if(s.age>1.1&&shield===0&&Math.hypot(s.x-cloud.x,s.y-cloud.y)<53){hits++;shield=1.7;streak=0;bonus=0;floating(t('哎呀，歇一下'),cloud.x,cloud.y-45,'#745875');burst(cloud.x,cloud.y,'#b0a0ba');tone(180,.2);}}
 storms=storms.filter(s=>s.x>-90&&s.x<W+90);teaFlights.forEach(f=>f.age+=dt);teaFlights=teaFlights.filter(f=>f.age<1);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=110*dt;}particles=particles.filter(p=>p.life>0);for(const f of floaters){f.life-=dt;f.y-=dt*26;}floaters=floaters.filter(f=>f.life>0);
 updateHint();syncHud();}
function updateHint(){
 $('hint').textContent=shield>0?t('乌云过去就好，马上恢复下雨'):elapsed<8?t('按住拖动下雨 · 松手停雨'):elapsed<16?t('茶树太湿会歇一会 · 试着轮流浇水'):bonus?t('攒了 {n} 份阳光 · 下一次收获加分',{n:bonus}):currentLevel===0?t('轮流给茶树浇水，收获 6 次就过关'):currentLevel===1?t('接到阳光后，完成收获才算阳光收获'):t('接阳光加分 · 躲乌云保住连击');
}
function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function line(x1,y1,x2,y2,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function round(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function leaf(x,y,size,angle,color){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-size,-size,size*.15,-size*1.8,size*.5,-size*1.5);ctx.bezierCurveTo(size*.9,-size*.8,size*.6,-size*.2,0,0);ctx.fill();ctx.restore();}
function cloudShape(x,y,scale=1,dark=false,face=true){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.shadowColor='#47695120';ctx.shadowBlur=15;ctx.shadowOffsetY=7;const c=dark?'#8d819c':'#fffcf1';ellipse(0,5,43,21,c);ellipse(-23,-3,21,23,c);ellipse(2,-15,26,29,c);ellipse(26,0,21,22,c);ctx.shadowBlur=0;ctx.shadowOffsetY=0;if(face){ellipse(-11,6,2.1,3,dark?'#eee5f0':'#466755');ellipse(12,6,2.1,3,dark?'#eee5f0':'#466755');if(!dark){ellipse(-20,13,5,2.5,'#edc5ae');ellipse(22,13,5,2.5,'#edc5ae');ctx.strokeStyle='#63806a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(1,11,4,0,Math.PI);ctx.stroke();}}ctx.restore();}
function cup(x,y,s){drawTeaCup(ctx,save.cup,x,y,s);}
function draw(){ctx.clearRect(0,0,W,H);const sunset=save.bg==='bg1';const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,sunset?'#edd0ba':'#d3e9e2');sky.addColorStop(.7,sunset?'#f4dfbc':'#ecf0d6');sky.addColorStop(1,'#d3dfb4');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);ellipse(W*.79,H*.2,36,36,sunset?'#f2bb7c':'#f7e4a2');ellipse(W*.79,H*.2,49,49,'#fff3ce35');
 for(let i=0;i<4;i++){const x=((i*W*.31+ambient*(i%2?2:4))%(W+200))-80;cloudShape(x,H*(.15+(i%2)*.1),.7,false,false);}ctx.fillStyle='#a9c9ae';ctx.beginPath();ctx.moveTo(0,H*.6);ctx.bezierCurveTo(W*.2,H*.34,W*.45,H*.74,W*.72,H*.47);ctx.bezierCurveTo(W*.87,H*.35,W,H*.47,W,H*.49);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();ctx.fillStyle='#c1d3a8';ctx.beginPath();ctx.moveTo(0,H*.69);ctx.bezierCurveTo(W*.3,H*.48,W*.62,H*.8,W,H*.55);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
 for(let row=0;row<3;row++){for(let j=0;j<15;j++){const x=j*W/13-20+(row%2)*20,y=H*(.59+row*.055)+Math.sin(j*.6)*H*.025;ellipse(x,y,W*.045,H*.021,row%2?'#a3bf8e':'#aac597');}}ctx.fillStyle='#d4d5aa';ctx.beginPath();ctx.moveTo(W*.64,H*.63);ctx.bezierCurveTo(W*.5,H*.77,W*.77,H*.84,W*.73,H);ctx.lineTo(W*.96,H);ctx.bezierCurveTo(W*.84,H*.8,W*.57,H*.77,W*.67,H*.63);ctx.fill();ellipse(W*.48,H*.84,W*.58,H*.12,'#c2d0a0');
 const scale=Math.min(Math.max(W/700,.75),1.22);for(let i=0;i<3;i++){const p=plants[i],y=H*.78,bob=Math.sin(ambient*1.4+i)*2;ellipse(p.x,y+30*scale,58*scale,13*scale,'#6e8f5428');ctx.save();ctx.translate(p.x,y+bob);ctx.scale(scale,scale);line(0,10,0,-43,'#617f47',5);const stressed=p.water<20,wet=p.water>84;for(let k=0;k<9;k++){const a=k*2.4,px=Math.cos(a)*25,py=-12-Math.abs(Math.sin(a))*20;line(0,5,px,py,'#6e8d50',2);leaf(px,py,28,a*.45,stressed?'#9aab68':k%2?'#729958':'#87aa60');}leaf(0,-35,18,-.4,'#bfd488');if(p.growth>65){leaf(0,-49,13,-.4,'#e2e6a3');leaf(0,-49,12,.9,'#d4df91');}ctx.restore();if(mode!=='home'){const width=Math.min(105,W*.23);round(p.x-width/2,y+48*scale,width,5,3,'#849b6845');round(p.x-width/2,y+48*scale,width*p.growth/100,5,3,'#5e8552');const label=stressed?t('口渴啦'):wet?t('雨水太多'):p.growth>75?t('快长好啦'):t('嫩芽生长中');ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillStyle=stressed||wet?'#79582f':'#476341';ctx.fillText(label,p.x,y+72*scale,Math.min(105,W*.24));for(let d=0;d<3;d++){ellipse(p.x+(d-1)*11,y+89*scale,3,4,p.water>20+d*22?'#699ca0':'#aaba90');}}}
 // A quiet foreground: a tea tray, grasses and the chosen keepsake.
 ellipse(W*.90,H*.98,Math.min(76,W*.09),6,'#a19e6f');cup(W*.90,H*.94,Math.min(.9,W/500));
 for(let i=0;i<12;i++){const x=(i*137%W),y=H*.97;line(x,y,x-4,y-12,'#8ca16c',2);line(x,y-4,x+6,y-15,'#8ca16c',2);if(i%3===0){ellipse(x-4,y-16,3,4,'#fff1ca');}}
 if(save.decor==='decor1'){line(W*.1,0,W*.1,H*.21,'#998464',2);ellipse(W*.1,H*.22,12,14,'#bd9b63');line(W*.1,H*.24,W*.1+Math.sin(ambient)*5,H*.3,'#998464');round(W*.1-5+Math.sin(ambient)*5,H*.3,10,22,2,'#f8edcc');}if(save.decor==='decor2'){const x=W*.07,y=H*.88;round(x-4,y,8,22,3,'#fff0d2');ellipse(x,y,19,10,'#c58870');ellipse(x-6,y-3,3,2,'#f8e7c8');ellipse(x+7,y-1,3,2,'#f8e7c8');}if(save.decor==='decor3'){const x=W*.08,y=H*.87;round(x-2,y,4,40,2,'#8d7753');round(x-22,y-15,44,25,3,'#b49a70');ctx.font='10px serif';ctx.textAlign='center';ctx.fillStyle='#fff5dc';ctx.fillText(t('云朵茶园'),x,y+1,40);}
 if(mode==='home'){cloudShape(W*.67,H*.37+Math.sin(ambient)*6,Math.min(1.5,W/280));return;}
 for(const o of orbs){const y=o.y+Math.sin(ambient*2+o.phase)*9;ellipse(o.x,y,17,17,'#fff5c280');ellipse(o.x,y,11,11,'#edc774');ctx.strokeStyle='#fff7d6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x-2,y-2,5,Math.PI,Math.PI*1.5);ctx.stroke();}
 for(const s of storms){if(s.age<1.1){ctx.save();ctx.setLineDash([5,8]);line(0,s.y,W,s.y,'#8f809568',1);ctx.setLineDash([]);ctx.fillStyle='#65556d';ctx.font='12px sans-serif';ctx.textAlign=s.vx>0?'left':'right';ctx.fillText(t('乌云要飘过啦'),s.vx>0?18:W-18,s.y-13);ctx.restore();}else cloudShape(s.x,s.y,.95,true);}
 const rain=(pointer||keys.has('Space'))&&shield<=0&&mode==='playing';if(rain){const bottom=H*.73;for(let i=0;i<22;i++){const x=cloud.x+Math.sin(i*17)*28,y=cloud.y+25+((ambient*260+i*39)%Math.max(30,bottom-cloud.y-25));line(x,y,x-2,y+8,'#73a7aeaa',2);}}
 ctx.save();if(shield>0)ctx.globalAlpha=.5+Math.sin(ambient*30)*.2;cloudShape(cloud.x,cloud.y,Math.min(1,W/350));ctx.restore();if(bonus){ctx.fillStyle='#997139';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText(t('阳光 ×{n}',{n:bonus}),cloud.x,cloud.y-50);}
 for(const f of teaFlights){const t=f.age,x=f.x+(W*.90-f.x)*t,y=f.y+(H*.94-f.y)*t-Math.sin(t*Math.PI)*H*.23;leaf(x,y,12,ambient*3,'#668c50');}for(const p of particles){ctx.globalAlpha=clamp(p.life*2,0,1);ellipse(p.x,p.y,3,5,p.color);}ctx.globalAlpha=1;for(const f of floaters){ctx.globalAlpha=Math.min(1,f.life*2);ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);}ctx.globalAlpha=1;}
function frame(t){const dt=Math.min((t-last)/1000||0,.05);last=t;update(dt);draw();requestAnimationFrame(frame);}requestAnimationFrame(frame);
function drawPreview(canvas,id,scale){const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);drawTeaCup(c,id,canvas.width/2,canvas.height*.6,scale,{steam:false});}
const collectionGroups=[
 {type:'cup',title:'茶杯',hint:'选一只茶杯，盛住收获的好天气。',active:'当前茶杯'},
 {type:'decor',title:'小装饰',hint:'选一件小装饰，摆在茶树旁。',active:'已摆放'},
 {type:'bg',title:'茶园背景',hint:'选一片晨光或晚霞，改变整座茶园的色调。',active:'当前背景'}
];
function renderShop(){
 const current=catalog.find(i=>i.id===save.cup)||catalog[0];
 $('cup-name').textContent=t('当前茶杯：{name}',{name:t(current.name)});drawPreview($('cup-preview'),current.id,1);
 $('repair-status').hidden=!repairMessage;$('repair-status').textContent=t(repairMessage);
 const preview=$('cup-preview-strip');preview.remove();
 $('items').replaceChildren();
 for(const group of collectionGroups){
  const section=document.createElement('section');section.className='collection-group';section.dataset.type=group.type;
  const heading=document.createElement('h3');heading.id='collection-'+group.type;heading.textContent=t(group.title);section.setAttribute('aria-labelledby',heading.id);
  const hint=document.createElement('p');hint.className='group-hint';hint.textContent=t(group.hint);section.append(heading,hint);
  if(group.type==='cup')section.append(preview);
  const grid=document.createElement('div');grid.className='item-grid';section.append(grid);
  for(const item of catalog.filter(item=>item.type===group.type)){
   const owned=save.owned.includes(item.id),equipped=save[item.type]===item.id;
   const div=document.createElement('article');div.className='item';div.dataset.item=item.id;div.classList.toggle('equipped',equipped);
   const swatch=document.createElement('div');swatch.className='swatch';swatch.style.color=item.color;swatch.setAttribute('aria-hidden','true');
   if(item.type==='cup'){
    const thumbnail=document.createElement('canvas');thumbnail.width=160;thumbnail.height=110;drawPreview(thumbnail,item.id,.85);swatch.append(thumbnail);
   }else{
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 56 40');icon.setAttribute('width','56');icon.setAttribute('height','40');
    icon.innerHTML=item.type==='bg'?'<circle cx="40" cy="10" r="7" fill="currentColor"/><path d="M2 36Q15 2 28 24Q42 9 54 36" fill="currentColor"/>':item.id==='decor2'?'<path d="M24 23h8v14h-8z" fill="#fff0d2"/><path d="M6 23a22 19 0 0 1 44 0z" fill="currentColor"/><circle cx="19" cy="15" r="3" fill="#fff0d2"/><circle cx="35" cy="12" r="3" fill="#fff0d2"/>':item.id==='decor3'?'<path d="M26 15h4v24h-4z" fill="#8d7753"/><rect x="6" y="5" width="44" height="23" rx="3" fill="currentColor"/><path d="M16 13h24m-20 6h16" stroke="#fff0d2" stroke-width="2"/>':'<path d="M28 2v12m-13 12q0-23 13-13q13-10 13 13zm13 0v11" fill="currentColor" stroke="currentColor" stroke-width="2"/>';swatch.append(icon);
   }
   const title=document.createElement('h4');title.textContent=t(item.name);const desc=document.createElement('p');desc.textContent=t(item.desc);
   const button=document.createElement('button');button.textContent=equipped?t(group.active):owned?t('已拥有 · 免费换上'):t('{n} 星星 · 解锁',{n:item.price});
   button.disabled=equipped||(!owned&&save.stars<item.price);
   button.onclick=async()=>{button.disabled=true;const outcome=await changeSave(draft=>equipItem(draft,item));renderShop();draw();if(outcome==='insufficient')notify('星星还不够，已拥有的物品可以免费换上。');else tone(780);};
   div.append(swatch,title,desc,button);grid.append(div);
  }
  $('items').append(section);
 }
}
$('collection').onclick=()=>{const show=$('shop').hidden;$('shop').hidden=!show;if(show){renderShop();$('shop').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}};$('close-shop').onclick=()=>{$('shop').hidden=true;$('collection').focus();};updateWallet();

function renderJourney(){
 const journey=save.journey,stage=stageOf(journey),id=nextLevel(journey),all=journey.cleared.length===3;
 $('start').replaceChildren(document.createTextNode(all?t('再访 · 乌云来做客'):t('开始 · {name}',{name:t(LEVELS[id].name)})));
 $('home-copy').replaceChildren();const line1=document.createTextNode(all?t('三场天气，开出一朵属于你的茶花。'):journey.cleared.length?t('{name}在等你带回下一场好天气。',{name:journey.name}):t('第一场小雨，正在等你。'));$('home-copy').append(line1,document.createElement('br'),document.createTextNode(all?t('重玩收集印章，或随心照顾茶园。'):id===0?t('通关领一株属于你的小茶苗。'):t(LEVELS[id].description)));
 $('journey-link').textContent=t('第一章 · 春茶的来信 {n}/3 ↓',{n:journey.cleared.length});
 $('level-list').replaceChildren();
 for(const level of LEVELS){const open=unlocked(journey,level.id),clear=journey.cleared.includes(level.id),li=document.createElement('li');li.className=clear?'cleared':open?'available':'locked';const b=document.createElement('button');b.className='level-entry';b.disabled=!open;b.setAttribute('aria-label',t('{name}，{status}',{name:t(level.name),status:t(clear?'已通关':open?'可挑战':'通关上一关解锁')}));const step=document.createElement('span');step.className='level-number';step.textContent=`0${level.id+1}`;const detail=document.createElement('span');detail.className='level-detail';const title=document.createElement('strong');title.textContent=t(level.name);const goal=document.createElement('span');goal.textContent=t(level.goal);const stamp=document.createElement('small');stamp.textContent=journey.stamps.includes(level.id)?t('晴朗印章已收藏'):t('印章挑战：{goal}',{goal:t(level.stamp)});detail.append(title,goal,stamp);const status=document.createElement('span');status.className='level-status';status.textContent=clear?t('再访 ↗'):open?t('出发 ↗'):t('待解锁');b.append(step,detail,status);b.onclick=()=>begin(level.id);li.append(b);$('level-list').append(li);}
 $('nursery-title').textContent=stage<0?t('留一个位置，等小茶苗来'):t('{name} · {stage}',{name:journey.name,stage:t(STAGES[stage])});
 $('sapling-story').textContent=stage<0?t('完成第一关，领回你的第一株茶苗。'):stage===0?t('刚搬来的小家伙，正在慢慢认识这座茶园。'):stage===1?t('新叶舒展开了，它记得你带回的每一场雨。'):t('一朵小小的茶花，是你们一起收集的晴朗。');
 $('growth-track').hidden=stage<0;$('growth-fill').style.width=`${Math.min(100,journey.dew/12*100)}%`;
 $('growth-caption').textContent=stage<0?t('不会枯萎，也不用每天来。慢慢长就好。'):stage===2?t('已经开花 · 珍藏了 {n} 滴露珠 · 离线也会好好的',{n:journey.dew}):t(stage===0?'{n} 滴露珠 · 再带回 {left} 滴，就能长出新叶':'{n} 滴露珠 · 再带回 {left} 滴，就能开出茶花',{n:journey.dew,left:(stage===0?6:12)-journey.dew});
 $('rename').hidden=stage<0;$('sapling-touch').disabled=stage<0;$('sapling-touch').setAttribute('aria-label',stage<0?t('通关第一关，领取小茶苗'):t('轻轻摸摸{name}',{name:journey.name}));drawSapling(stage);
}
function drawSapling(stage){
 const c=$('sapling').getContext('2d');c.clearRect(0,0,200,180);
 const oval=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
 oval(100,154,50,7,'#5d78551c');c.fillStyle=stage<0?'#d4c6ab':'#c69e79';c.beginPath();c.moveTo(64,117);c.lineTo(73,150);c.quadraticCurveTo(100,160,127,150);c.lineTo(136,117);c.fill();oval(100,117,36,9,stage<0?'#c0ad91':'#88785a');
 if(stage<0){oval(100,111,5,8,'#ede1c7');return;}
 const height=stage===0?35:stage===1?62:78;
 c.strokeStyle='#658354';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(100,119);c.quadraticCurveTo(95,95,100,117-height);c.stroke();
 for(let i=0;i<(stage===0?4:stage===1?8:10);i++){const side=i%2?1:-1,y=111-i*(stage===0?7:6);c.save();c.translate(99,y);c.rotate(side*.8);c.fillStyle=i%3?'#85a66a':'#a5bc7b';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(side*30,-4,side*34,-25,side*26,-25);c.bezierCurveTo(side*7,-27,side*2,-8,0,0);c.fill();c.restore();}
 if(stage===2){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval(101+Math.cos(a)*9,35+Math.sin(a)*9,8,8,'#fff8df');}oval(101,35,5,5,'#e9c16c');}
 oval(91,136,2,2,'#705d48');oval(109,136,2,2,'#705d48');c.strokeStyle='#705d48';c.lineWidth=1.5;c.beginPath();c.arc(100,139,4,0,Math.PI);c.stroke();
}
$('journey-link').onclick=()=>$('journey').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
$('rename').onclick=()=>{$('name-form').hidden=false;$('sapling-name').value=save.journey.name;$('sapling-name').focus();};
$('name-form').onsubmit=async e=>{e.preventDefault();const name=$('sapling-name').value.trim().slice(0,12);if(!name){$('sapling-response').textContent=t('给它留一个小名字吧。');return;}await changeSave(draft=>{draft.journey.name=name;});$('name-form').hidden=true;$('sapling-response').textContent=t('以后就叫{name}啦。',{name});renderJourney();$('rename').focus();};
$('sapling-touch').onclick=()=>{if(stageOf(save.journey)<0)return;const lines=[t('{name}轻轻晃了晃叶子，好像在说你好。',{name:save.journey.name}),t('不用急着长大，今天的风也很好。'),stageOf(save.journey)===2?t('小茶花轻轻点了点头。'):t('叶尖亮了一下，像在期待下一场小雨。')];$('sapling-response').textContent=lines[Math.floor(Math.random()*lines.length)];$('sapling-touch').classList.remove('waving');void $('sapling-touch').offsetWidth;$('sapling-touch').classList.add('waving');tone(820,.1);};
// Keep keyboard focus inside the blocking pause/result dialog.
$('dialog').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const buttons=[...$('dialog').querySelectorAll('button:not(:disabled)')],a=buttons[0],b=buttons.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus();}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus();}});
function notify(key){noticeKey=key;$('notice').textContent=t(key);}
function applyLanguage(){
 document.documentElement.lang=getLanguage()==='en'?'en':'zh-CN';document.title=t('云朵茶园 · 收集一杯好天气');
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
 document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
 $('sapling-name').placeholder=t('小晴');$('language').textContent=getLanguage()==='en'?'中文':'EN';$('language').setAttribute('aria-label',t(getLanguage()==='en'?'切换为中文':'切换为英文'));$('dialog-language').textContent=$('language').textContent;$('dialog-language').setAttribute('aria-label',$('language').getAttribute('aria-label'));
 updateWallet();$('pause').textContent=t(mode==='paused'?'已暂停':'暂停');$('sound').setAttribute('aria-label',t(save.sound?'关闭声音':'开启声音'));$('sound').setAttribute('aria-pressed',String(save.sound));
 if(noticeKey)notify(noticeKey);$('sapling-response').textContent='';floaters=[];
 renderJourney();if(!$('shop').hidden)renderShop();syncHud();updateHint();
 if(mode==='paused')renderPause();else if(mode==='result'&&resultView)renderResult();draw();
}
async function switchLanguage(e){const button=e.currentTarget,lang=getLanguage()==='zh'?'en':'zh';if(mode==='playing')pause();await changeSave(draft=>{draft.lang=lang;});setLanguage(save.lang);applyLanguage();button.focus();}
$('language').onclick=switchLanguage;$('dialog-language').onclick=switchLanguage;
window.addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;save=saveStore.read();setLanguage(save.lang);applyLanguage();});
applyLanguage();

async function recoverConfirmedPurchases(){
 const url=new URL(location.href);
 if(url.searchParams.get('restore')!=='first-row')return;
 const out=await saveStore.change(restoreFirstRowOwnership);save=out.save;updateWallet();
 repairMessage=out.persisted?'':'暂时无法保存修复结果，请允许站点存储后刷新重试。';
 if(out.persisted){notify('第一排收藏已补回，未扣除星星。现在可以免费切换。');setTimeout(()=>{if(noticeKey==='第一排收藏已补回，未扣除星星。现在可以免费切换。'){noticeKey='';$('notice').textContent='';}},5000);}
 if(out.persisted){url.searchParams.delete('restore');history.replaceState(history.state,'',url);}
 $('shop').hidden=false;renderShop();$('shop').scrollIntoView({behavior:'instant',block:'start'});
}
recoverConfirmedPurchases();
