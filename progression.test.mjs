import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,normalizeJourney,unlocked,nextLevel,stageOf,goalMet,settleJourney} from './progression.js';
const pass={harvests:10,tended:3,suns:7,solar:3,hits:0};
test('new and malformed saves cannot unlock later chapters or award a plant',()=>{
 for(const value of [undefined,null,{cleared:[2],dew:100},{cleared:'all',dew:Infinity}]){
  const j=normalizeJourney(value);assert.deepEqual(j.cleared,[]);assert.equal(stageOf(j),-1);assert.equal(nextLevel(j),0);assert.equal(unlocked(j,1),false);
 }
 assert.equal(normalizeJourney({cleared:[0],dew:Infinity}).dew,0);
});
test('three consecutive first clears unlock the seedling, new leaves, then blossom',()=>{
 let j=normalizeJourney();
 for(let id=0;id<3;id++){
  assert.equal(unlocked(j,id),true);const r=settleJourney(j,id,pass);j=r.journey;
  assert.equal(r.first,true);assert.equal(r.dew,4);assert.equal(stageOf(j),id);assert.equal(j.dew,(id+1)*4);
 }
 assert.deepEqual(j.cleared,[0,1,2]);assert.deepEqual(j.stamps,[0,1,2]);
});
test('replay gives two drops without duplicating first-clear rewards or stamps',()=>{
 let r=settleJourney(normalizeJourney(),0,pass);r=settleJourney(r.journey,0,pass);
 assert.equal(r.first,false);assert.equal(r.dew,2);assert.equal(r.journey.dew,6);assert.deepEqual(r.journey.cleared,[0]);assert.deepEqual(r.journey.stamps,[0]);
});
test('goals require the intended activity, and collisions can invalidate third level',()=>{
 assert.equal(goalMet(LEVELS[0],{...pass,tended:1}),false);
 assert.equal(goalMet(LEVELS[1],{...pass,solar:1}),false);
 assert.equal(goalMet(LEVELS[1],{...pass,suns:3}),false);
 assert.equal(goalMet(LEVELS[2],{...pass,hits:2}),true);
 assert.equal(goalMet(LEVELS[2],{...pass,hits:3}),false);
 let j=settleJourney(normalizeJourney(),0,pass).journey;j=settleJourney(j,1,pass).journey;
 const failed=settleJourney(j,2,{...pass,hits:3});assert.equal(failed.dew,0);assert.deepEqual(failed.journey,j);
});
test('locked-level settlement and idle free play cannot farm growth',()=>{
 const fresh=normalizeJourney();assert.equal(settleJourney(fresh,2,pass).dew,0);assert.equal(settleJourney(fresh,null,pass).dew,0);
 const j=settleJourney(fresh,0,pass).journey;
 assert.equal(settleJourney(j,null,{...pass,harvests:2}).dew,0);assert.equal(settleJourney(j,null,{...pass,harvests:3}).dew,1);
});
test('seedling names remain plain data and survive normalization',()=>{
 const j=normalizeJourney({cleared:[0],dew:4,name:'  小雨  '});assert.equal(j.name,'小雨');assert.equal(normalizeJourney({...j,name:' '}).name,'小晴');
});
