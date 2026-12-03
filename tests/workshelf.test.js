import test from 'node:test';
import assert from 'node:assert/strict';
import { saveWork, readWorks, readDrafts, restoreWork, removeWork, exportWorks, importWorks, worksKey, draftKey, maxWorks, compareWorks, comparisonValue } from '../src/room/workshelf.js';
import { defaultPhoto, defaultRoom } from '../src/room/playroom.js';
import { compareRoomVersions } from '../src/room/roomVersions.js';
import { photoThemes } from '../src/data/playroom.js';
import { defaultPattern } from '../src/room/pattern.js';

function storage() {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value) };
}
test('versions are deduplicated without replacing another saved version or the active draft', () => {
  const s=storage(); s.setItem(draftKey('photobooth'),JSON.stringify(defaultPhoto));
  const one=saveWork('photobooth',defaultPhoto,'',s);
  assert.equal(saveWork('photobooth',defaultPhoto,'',s).id,one.id);
  saveWork('photobooth',{...defaultPhoto,caption:'下一次的合影'},'',s);
  assert.equal(readWorks(s).length,2);
  assert.deepEqual(JSON.parse(s.getItem(draftKey('photobooth'))),defaultPhoto);
});
test('comparison keeps the selected direction and uses editor labels only for option fields', () => {
  const s = storage();
  const pink = saveWork('photobooth', defaultPhoto, '', s);
  const night = saveWork('photobooth', { ...defaultPhoto, theme: 'night' }, '', s);
  const [change] = compareWorks(night, pink);
  assert.deepEqual(change, { path: 'theme', before: 'night', after: 'pink' });
  assert.equal(comparisonValue(change.before, change.path, 'photobooth'), photoThemes.find(theme => theme.id === 'night').label);
  assert.equal(comparisonValue('future-theme', 'theme', 'photobooth'), 'future-theme');
  assert.equal(comparisonValue('night', 'caption', 'photobooth'), 'night');
  const written = '这几行都由读者填写。\n'.repeat(15);
  assert.equal(comparisonValue(written, 'panels[1].dialogue', 'comic'), written);
});
test('room locations follow instance IDs even when identical props change stacking order', () => {
  const [guitar] = defaultRoom.objects;
  const secondGuitar = { ...guitar, key: 'guitar-extra', x: 320 };
  const a = { ...defaultRoom, objects: [guitar, secondGuitar] };
  const b = { ...defaultRoom, objects: [secondGuitar, { ...guitar, x: 225 }] };
  const [move, stack] = compareRoomVersions(a, b);
  assert.equal(move.label, '电吉他 · 横向位置');
  assert.equal(move.movement, '向右移动 80');
  assert.deepEqual(move.objects.map(item => [item.key, item.x]), [['guitar', 145], ['guitar', 225]]);
  assert.equal(stack.label, '物品叠放顺序');
  assert.equal(compareRoomVersions(b, a)[0].movement, '向左移动 80');
  const c = { ...a, objects: [{ ...guitar, key: 'new-guitar', x: 225 }] };
  assert(!compareRoomVersions(a, c).some(change => change.objects));
});
test('restoring an older version first preserves the different active draft', () => {
  const s=storage(),one=saveWork('studio',defaultPattern,'',s),current={...defaultPattern,name:'尚未收好的新编曲',bpm:120};
  s.setItem(draftKey('studio'),JSON.stringify(current));
  assert.equal(restoreWork(one.id,s),'/room/studio');
  assert.deepEqual(JSON.parse(s.getItem(draftKey('studio'))),defaultPattern);
  assert(readWorks(s).some(work=>work.snapshot.name===current.name));
});
test('a failed backup prevents replacing the current draft during restore', () => {
  const s=storage(),one=saveWork('studio',defaultPattern,'',s),current={...defaultPattern,name:'还有一段没保存'};
  s.setItem(draftKey('studio'),JSON.stringify(current));
  const stored=s.setItem; s.setItem=(key,value)=>{if(key===worksKey)throw new Error('quota');stored(key,value);};
  assert.throws(()=>restoreWork(one.id,s),/未能写入/);
  assert.deepEqual(JSON.parse(s.getItem(draftKey('studio'))),current);
});
test('backup merging validates all entries before writing and leaves drafts untouched', () => {
  const source=storage(),dest=storage(); saveWork('photobooth',defaultPhoto,'',source);
  const backup=JSON.stringify(exportWorks(source));
  dest.setItem(draftKey('studio'),JSON.stringify(defaultPattern));
  assert.equal(importWorks(backup,dest),1); assert.equal(importWorks(backup,dest),0);
  const before=dest.getItem(worksKey),bad=exportWorks(source); bad.works.push({...bad.works[0],preview:'data:image/svg+xml,<svg onload=alert(1)>'});
  assert.throws(()=>importWorks(JSON.stringify(bad),dest),/预览/); assert.equal(dest.getItem(worksKey),before);
  assert.deepEqual(JSON.parse(dest.getItem(draftKey('studio'))),defaultPattern);
});
test('removal is reversible with the same backup contract and never clears editor drafts', () => {
  const s=storage(); s.setItem(draftKey('photobooth'),JSON.stringify(defaultPhoto));
  const saved=saveWork('photobooth',defaultPhoto,'',s),removed=removeWork(saved.id,s);
  assert.equal(readWorks(s).length,0); importWorks(JSON.stringify({version:1,works:[removed]}),s);
  assert.equal(readWorks(s)[0].id,saved.id); assert.equal(readDrafts(s).length,1);
});
test('corrupt storage and full shelves never silently discard saved work', () => {
  const corrupt=storage(); corrupt.setItem(worksKey,'broken data');
  assert.deepEqual(readWorks(corrupt),[]); assert.throws(()=>saveWork('studio',defaultPattern,'',corrupt),/原记录仍保留/); assert.equal(corrupt.getItem(worksKey),'broken data');
  const s=storage(); for(let i=0;i<maxWorks;i++)saveWork('studio',{...defaultPattern,name:`编曲 ${i}`},'',s);
  const before=s.getItem(worksKey); assert.throws(()=>saveWork('studio',{...defaultPattern,name:'多出来的一首'},'',s),/最多放/); assert.equal(s.getItem(worksKey),before);
});
test('invalid dates, unknown work kinds and blocked storage cannot produce broken entries', () => {
  const s=storage(); assert.throws(()=>saveWork('unknown',defaultPattern,'',s));
  const entry=saveWork('studio',defaultPattern,'',s),bad={version:1,works:[{...entry,at:1e20}]};
  assert.throws(()=>importWorks(JSON.stringify(bad),s),/无法读取/);
  const blocked={getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');}};
  assert.deepEqual(readWorks(blocked),[]); assert.deepEqual(readDrafts(blocked),[]); assert.throws(()=>saveWork('studio',defaultPattern,'',blocked));
});
