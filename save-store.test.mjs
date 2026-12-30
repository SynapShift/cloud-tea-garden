import test from 'node:test';
import assert from 'node:assert/strict';
import {createSaveStore,equipItem,normalizeSave,restoreFirstRowOwnership} from './save-store.js';
const catalog=[{id:'cup0',type:'cup',price:0},{id:'cup1',type:'cup',price:18},{id:'cup2',type:'cup',price:30},{id:'decor1',type:'decor',price:20},{id:'decor2',type:'decor',price:25},{id:'bg0',type:'bg',price:0},{id:'bg1',type:'bg',price:35}];
function setup(){
 const values=new Map([['save',JSON.stringify({stars:200,best:0,owned:['cup0','bg0'],cup:'cup0',bg:'bg0'})]]);
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 let queue=Promise.resolve();const locks={request:(_,run)=>{const out=queue.then(run);queue=out.catch(()=>{});return out;}};
 return {storage,values,store:()=>createSaveStore({key:'save',catalog,storage,locks})};
}
test('A -> B -> A is free, including with no stars left and after reopening',async()=>{
 const f=setup(),a=f.store();await a.change(d=>equipItem(d,catalog[1]));await a.change(d=>equipItem(d,catalog[2]));
 assert.equal(a.read().stars,152);await a.change(d=>{d.stars=0;});
 const reopened=f.store();const out=await reopened.change(d=>equipItem(d,catalog[1]));assert.equal(out.save.stars,0);assert.equal(out.save.cup,'cup1');assert.ok(out.save.owned.includes('cup2'));
});
test('stale tabs buy different items without losing ownership or balance',async()=>{
 const f=setup(),a=f.store(),b=f.store();a.read();b.read();
 await a.change(d=>equipItem(d,catalog[1]));await b.change(d=>equipItem(d,catalog[2]));
 assert.equal(b.read().stars,152);assert.ok(b.read().owned.includes('cup1'));
 await b.change(d=>equipItem(d,catalog[1]));assert.equal(b.read().stars,152);
});
test('simultaneous purchases of the same item charge only once',async()=>{
 const f=setup(),a=f.store(),b=f.store();
 await Promise.all([a.change(d=>equipItem(d,catalog[1])),b.change(d=>equipItem(d,catalog[1]))]);
 assert.equal(a.read().stars,182);assert.equal(a.read().owned.filter(id=>id==='cup1').length,1);
});
test('currency earned, settings and purchases do not overwrite one another',async()=>{
 const f=setup(),a=f.store(),b=f.store();
 await Promise.all([a.change(d=>equipItem(d,catalog[1])),b.change(d=>{d.stars+=7;d.lang='en';})]);
 await a.change(d=>{d.sound=true;});assert.equal(a.read().stars,189);assert.equal(a.read().lang,'en');assert.equal(a.read().sound,true);assert.ok(a.read().owned.includes('cup1'));
});
test('the separate ownership record survives an older tab overwriting owned',async()=>{
 const f=setup(),a=f.store();await a.change(d=>equipItem(d,catalog[1]));
 f.storage.setItem('save',JSON.stringify({stars:100,owned:['cup0','bg0'],cup:'cup0',bg:'bg0'}));
 const reopened=f.store();assert.ok(reopened.read().owned.includes('cup1'));await reopened.change(d=>equipItem(d,catalog[1]));assert.equal(reopened.read().stars,100);
});
test('legacy equipped items count as owned and malformed ownership is filtered',()=>{
 const d=normalizeSave({stars:20,owned:['missing'],cup:'cup2',bg:'bg0'},catalog);assert.ok(d.owned.includes('cup2'));assert.ok(d.owned.includes('cup0'));assert.ok(!d.owned.includes('missing'));
});
test('insufficient balance changes neither selection nor ownership',async()=>{
 const f=setup(),a=f.store();await a.change(d=>{d.stars=0;});const r=await a.change(d=>equipItem(d,catalog[1]));assert.equal(r.result,'insufficient');assert.equal(r.save.cup,'cup0');assert.ok(!r.save.owned.includes('cup1'));
});
test('failed storage writes retain purchases for this session and report the failure',async()=>{
 const errors=[],storage={getItem:()=>null,setItem:()=>{throw Error('blocked');}};
 const a=createSaveStore({key:'save',catalog,storage,locks:{},onError:kind=>errors.push(kind)});
 await a.change(d=>{d.stars=100;});await a.change(d=>equipItem(d,catalog[1]));await a.change(d=>equipItem(d,catalog[2]));await a.change(d=>equipItem(d,catalog[1]));assert.equal(a.read().stars,52);assert.ok(errors.includes('write'));
});
test('support recovery restores the confirmed first row without spending or changing other progress',async()=>{
 const f=setup(),a=f.store();await a.change(d=>{d.stars=12;d.cup='cup1';d.owned.push('cup1');d.journey={cleared:[0],stamps:[],dew:4,name:'Rainy'};});
 const before=a.read();const out=await a.change(restoreFirstRowOwnership);assert.equal(out.persisted,true);
 assert.equal(out.save.stars,12);assert.equal(out.save.cup,before.cup);assert.deepEqual(out.save.journey,before.journey);
 for(const id of ['cup0','cup1','cup2','decor1'])assert.ok(out.save.owned.includes(id));
 await a.change(restoreFirstRowOwnership);assert.equal(a.read().owned.filter(id=>id==='cup2').length,1);assert.equal(a.read().stars,12);
});
