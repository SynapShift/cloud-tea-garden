// Progression rules are shared by the game and the regression checks.
export const LEVELS = [
  {id:0,name:'第一场小雨',description:'轮流照顾茶树，让第一批嫩芽长出来。',goal:'收获 6 次，并给至少 2 丛茶浇水',harvests:6,tended:2,suns:0,solar:0,maxHits:null,storms:false,sunlight:false,stamp:'收获达到 9 次'},
  {id:1,name:'追着阳光跑',description:'接住阳光，再用一次收获把它留进茶里。',goal:'接住 4 颗阳光，完成 2 次阳光收获',harvests:0,tended:0,suns:4,solar:2,maxHits:null,storms:false,sunlight:true,stamp:'接住至少 6 颗阳光'},
  {id:2,name:'乌云来做客',description:'看一眼乌云的路线，再去照顾你的茶。',goal:'收获 8 次，碰到乌云不超过 2 次',harvests:8,tended:0,suns:0,solar:0,maxHits:2,storms:true,sunlight:true,stamp:'达成目标，且一次也没碰到乌云'}
];
export function normalizeJourney(value) {
  const d=value&&typeof value==='object'?value:{};
  const validIds=arr=>Array.isArray(arr)?[...new Set(arr.filter(n=>Number.isInteger(n)&&n>=0&&n<LEVELS.length))]:[];
  // Only consecutive clears open the next stop; malformed saves cannot skip a chapter.
  const raw=validIds(d.cleared),cleared=[];
  for(let i=0;i<LEVELS.length&&raw.includes(i);i++)cleared.push(i);
  return {cleared,stamps:validIds(d.stamps).filter(n=>cleared.includes(n)),dew:cleared.length?(Number.isFinite(d.dew)?Math.max(0,Math.min(1000000000,Math.floor(d.dew))):0):0,name:typeof d.name==='string'?d.name.trim().slice(0,12)||'小晴':'小晴'};
}
export function unlocked(journey,id){return Number.isInteger(id)&&id>=0&&id<LEVELS.length&&(id===0||journey.cleared.includes(id-1));}
export function nextLevel(journey){return LEVELS.find(l=>!journey.cleared.includes(l.id))?.id??2;}
export function stageOf(journey){return !journey.cleared.includes(0)?-1:journey.dew>=12?2:journey.dew>=6?1:0;}
export const STAGES=['小茶苗','枝叶舒展','第一朵茶花'];
export function goalMet(level,stats){return stats.harvests>=level.harvests&&stats.tended>=level.tended&&stats.suns>=level.suns&&stats.solar>=level.solar&&(level.maxHits===null||stats.hits<=level.maxHits);}
export function stamped(level,stats){return goalMet(level,stats)&&(level.id===0?stats.harvests>=9:level.id===1?stats.suns>=6:stats.hits===0);}
export function settleJourney(current,id,stats){
  const journey=normalizeJourney(current);
  if(id===null){const dew=journey.cleared.includes(0)&&stats.harvests>=3?1:0;journey.dew+=dew;return {journey,cleared:false,first:false,dew,stamp:false};}
  const level=LEVELS[id];
  if(!level||!unlocked(journey,id)||!goalMet(level,stats))return {journey,cleared:false,first:false,dew:0,stamp:false};
  const first=!journey.cleared.includes(id),dew=first?4:2,stamp=stamped(level,stats);
  if(first)journey.cleared.push(id);
  if(stamp&&!journey.stamps.includes(id))journey.stamps.push(id);
  journey.dew+=dew;
  return {journey,cleared:true,first,dew,stamp};
}
