import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {english,t,setLanguage,getLanguage} from './i18n.js';
test('every source phrase in the game, progression and static labels has an English translation',()=>{
 const keys=new Set();
 for(const file of ['game.js','progression.js']){
  const source=readFileSync(new URL(file,import.meta.url),'utf8');
  for(const [,key] of source.matchAll(/'((?:\\.|[^'\\])*)'/g))if(/[\u4e00-\u9fff]/.test(key)&&key!=='中文')keys.add(key);
 }
 const html=readFileSync(new URL('index.html',import.meta.url),'utf8');
 for(const [,key] of html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g))keys.add(key);
 assert.ok(keys.size>100);assert.deepEqual([...keys].filter(key=>!Object.hasOwn(english,key)),[]);
});
test('English keeps all template parameters and contains no untranslated source text',()=>{
 for(const [zh,en] of Object.entries(english)){
  const params=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  assert.deepEqual(params(en),params(zh),zh);assert.ok(en.trim());assert.doesNotMatch(en,/[\u4e00-\u9fff]/,zh);
 }
});
test('switching translates templates without translating or interpreting user names',()=>{
 setLanguage('en');assert.equal(t('第一场小雨'),'The First Rain');assert.equal(t('{name} · {stage}',{name:'<小雨>',stage:'Little Seedling'}),'<小雨> · Little Seedling');
 assert.equal(t('{n} 星星',{n:12}),'12 stars');setLanguage('zh');assert.equal(t('{n} 星星',{n:12}),'12 星星');
 setLanguage('invalid');assert.equal(getLanguage(),'zh');
});
