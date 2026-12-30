import {normalizeJourney} from './progression.js';

const defaults={lang:'zh',stars:0,best:0,owned:['cup0','bg0'],cup:'cup0',bg:'bg0',decor:null,sound:false};
const copy=value=>JSON.parse(JSON.stringify(value));

export function normalizeSave(value,catalog,extraOwned=[]){
 const d=value&&typeof value==='object'?value:{};
 const valid=new Map(catalog.map(item=>[item.id,item]));
 const equipped=Object.entries(d).filter(([type,id])=>valid.get(id)?.type===type).map(([,id])=>id);
 const owned=[...new Set([...defaults.owned,...(Array.isArray(d.owned)?d.owned:[]),...extraOwned,...equipped])].filter(id=>valid.has(id));
 const result={...defaults,...d,owned,lang:d.lang==='en'?'en':'zh',stars:Number.isFinite(d.stars)&&d.stars>=0?Math.floor(d.stars):0,best:Number.isFinite(d.best)&&d.best>=0?Math.floor(d.best):0,journey:normalizeJourney(d.journey)};
 for(const type of ['cup','bg','decor'])if(valid.get(result[type])?.type!==type)result[type]=defaults[type];
 return result;
}

export function createSaveStore({key,catalog,storage,locks,onError=()=>{}}){
 const ownershipKey=key+'-owned';
 let cached=normalizeSave(null,catalog),pendingWrite=false;
 const disk=()=>storage??globalThis.localStorage;
 function readJSON(name,fallback){
  try{const raw=disk().getItem(name);return raw?JSON.parse(raw):fallback;}
  catch{onError('read');return fallback;}
 }
 function read(){
  if(pendingWrite)return copy(cached);
  const record=readJSON(key,cached),ledger=readJSON(ownershipKey,[]);
  cached=normalizeSave(record,catalog,[...cached.owned,...(Array.isArray(ledger)?ledger:[])]);
  return copy(cached);
 }
 async function change(mutate){
  const run=()=>{
   const draft=read(),result=mutate(draft);
   cached=normalizeSave(draft,catalog,cached.owned);
   try{
    // Keep ownership independently, so an older tab cannot erase a purchase
    // simply by writing a stale whole-save snapshot.
    disk().setItem(ownershipKey,JSON.stringify(cached.owned));
    disk().setItem(key,JSON.stringify(cached));
    pendingWrite=false;
   }catch{pendingWrite=true;onError('write');}
   return {save:copy(cached),result,persisted:!pendingWrite};
  };
  // All updated tabs serialize balance/ownership mutations on the same origin.
  const coordinator=locks??globalThis.navigator?.locks;
  return coordinator?.request?coordinator.request(key+'-write',run):run();
 }
 return {read,change,ownershipKey};
}

export function equipItem(draft,item){
 if(!draft.owned.includes(item.id)){
  if(draft.stars<item.price)return 'insufficient';
  draft.stars-=item.price;draft.owned.push(item.id);
 }
 draft[item.type]=item.id;
 return 'equipped';
}

// Support recovery for the player's confirmed first-row purchases. This never
// changes balance, equipped items, chapter progress, or growth.
export function restoreFirstRowOwnership(draft){
 draft.owned=[...new Set([...draft.owned,'cup0','cup1','cup2','decor1'])];
}
