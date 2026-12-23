import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audible, readSlot, readTake, writeSlot } from '../src/studio/tapes.js';

const take = {
  title: '末班车', playing:['mic','drums'],
  levels: {guitar:100, drums:45, bass:0, mic:65},
  melody: [1,2,0,4,4,5,1,0], look:2
};
test('a local tape restores the mix, not the global mute or device volume', () => {
  const read = change => readTake(JSON.stringify({...take, ...change}));
  assert.deepEqual(read({muted:false,deviceVolume:0}),take);
  assert.equal(read({melody:null}).melody,null);
  for (const invalid of [
    {title:''}, {playing:[]}, {playing:['drums','drums']}, {playing:['none']},
    {playing:['bass']}, {look:-1}, {look:'0'}, {levels:{}}, {levels:{...take.levels,drums:-1}},
    {melody:[1,2]}, {melody:[1,2,3,4,5,4,3,6]}, {melody:'12345432'}
  ]) assert.equal(read(invalid),null);
  assert.equal(readTake('invalid'),null);
  assert.equal(audible({...take, playing:['mic'],melody:Array(8).fill(0)}),false);
  assert.equal(audible({...take, melody:Array(8).fill(0)}),true);
});

test('saving, replacing and erasing are independent, including stale tabs and bad data', t => {
  const data = new Map();
  const store = {
    getItem: k => data.get(k)??null, setItem: (k,v) => data.set(k,v), removeItem: k=>data.delete(k)
  };
  const old = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  for(let i=0;i<4;i++)assert.equal(writeSlot(i,null,{...take,title:'夜曲'+i}),'');
  assert.equal(data.size,4);
  const previous=readSlot(2);
  assert.equal(writeSlot(2,previous.raw,take),'');
  assert.match(writeSlot(2,previous.raw,null),/刷新/);
  assert.deepEqual(readSlot(2).take,take);
  assert.equal(writeSlot(2,readSlot(2).raw,null),'');
  assert.equal(readSlot(2).take,null);
  assert.equal(readSlot(3).take.title,'夜曲3');
  data.set([...data.keys()][0],'broken');
  assert.equal(readSlot(0).take,null);
  assert.notEqual(writeSlot(0,null,take),'');
  assert.equal(readSlot(0).raw,'broken');
  store.setItem=()=>{throw Error('quota');};
  assert.match(writeSlot(1,readSlot(1).raw,take),/无法写入/);
  assert.equal(readSlot(1).take.title,'夜曲1');
  store.getItem=()=>{throw Error('private mode');};
  assert.ok(readSlot(0).blocked);
  assert.notEqual(writeSlot(0,null,take),'');
});
