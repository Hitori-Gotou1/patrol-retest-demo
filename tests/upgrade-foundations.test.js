import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explainLoadError } from '../src/services/appRecovery.js';
import { renderFeaturedIndex, renderPublicShare, publicShareUrl } from '../src/services/sharePage.js';
import { renderCollectionPage } from '../src/services/collectionPage.js';
import { featuredWorks } from '../src/data/featuredWorks.js';
import { galleryCollectionExamples } from '../src/data/galleryCollections.js';
import {searchSite} from '../src/services/siteSearch.js';
import { galleryImages } from '../src/data/gallery.js';

test('route load errors distinguish version resource recovery without destructive actions',()=>{
  assert.equal(explainLoadError(new Error('Failed to fetch dynamically imported module')).kind,'version');
  assert.equal(explainLoadError(new Error('invalid page data')).kind,'page');
});
test('public curated pages are server readable, escape metadata and never embed private local state',()=>{
  const html=renderPublicShare({...featuredWorks[0],title:'测试 "><script>alert(1)</script>'});
  assert.match(html,/og:title/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>alert/);
  assert.match(html,/继续创作/);assert.doesNotMatch(html,/localStorage|workshelf|sync/);
  assert.throws(()=>publicShareUrl('../private'));
  assert.throws(()=>renderPublicShare({...featuredWorks[0],target:'javascript:alert(1)'}));
  const index=renderFeaturedIndex(featuredWorks.slice(0,1));
  assert.equal([...index.matchAll(/<a class="featured-work"/g)].length,1);
  assert.match(index,/<img src="\.\.\/assets\/live-ticket\.svg" alt="[^"]+" width="800" height="1000"/);
  assert.doesNotMatch(index,/<script|pink-frequency/);
});
test('static collections include real existing records and keep missing records out',()=>{
  for(const collection of galleryCollectionExamples){
    assert.ok(collection.imageIds.length);
    for(const id of collection.imageIds)assert.ok(galleryImages.some(image=>image.id===id),id);
    const html=renderCollectionPage(collection,galleryImages);
    assert.match(html,/og:image/);assert.match(html,/在小屋打开/);
    assert.match(html,new RegExp(collection.imageIds[0]));
  }
});

test('new collections and device pages are discoverable in global search',()=>{
  assert.ok(searchSite('主题合集').some(item=>item.to==='/collections'));
  assert.ok(searchSite('跨设备').some(item=>item.to==='/settings/device'));
});

test('search explains body-only and image-description hits in the original excerpt', () => {
  const note = searchSite('恢复社交电量', { kind:'note' }).find(item => item.id==='note-another-page-of-adventures');
  assert.equal(note.match.field,'正文');
  assert.ok(note.match.parts.some(part => part.marked && part.text==='恢复社交电量'));
  const photo = searchSite('昏暗的排练室', { kind:'image' }).find(item => item.id==='image-quiet-guitar');
  assert.equal(photo.match.field,'画面');
  assert.ok(photo.match.parts.some(part => part.marked && part.text==='昏暗的排练室'));
});

test('role matches keep the original description and distinguish actual fields', () => {
  const cloud = [
    { id: 'title-hit', title: 'Ryo 照片', alt: '书桌上的相片', characters: [] },
    { id: 'credit-hit', title: '排练间隙', creator: 'Ryo', tag: '同人插画', characters: ['ryo'] },
    { id: 'old-image', title: '一张旧照片', tag: '站主收藏', characters: ['ryo'] }
  ];
  const results = searchSite('ryo', { kind: 'image', cloud });
  assert.equal(results[0].id, 'image-title-hit');
  assert.deepEqual(results[0].match.fields, ['标题']);
  assert.ok(results[0].match.parts.some(part => part.marked && part.text === 'Ryo'));
  const scene = results.find(item => item.title === '开演之前');
  assert.deepEqual(scene.characterMatches, [{ id: 'ryo', label: '山田凉' }]);
  assert.equal(scene.caption, '蓝色舞台灯光下，四位成员聚在 Live House 的桌子旁');
  assert.equal(scene.match.hasMatch, false);
  const credit = results.find(item => item.id === 'image-credit-hit');
  assert.deepEqual(credit.match.fields, ['署名']);
  assert.deepEqual(credit.characterMatches, scene.characterMatches);
  assert.equal(results.find(item => item.id === 'image-old-image').caption, '站主收藏');
  const mixed = searchSite('ryo nijika', { kind: 'image' }).find(item => item.title === '开演之前');
  assert.deepEqual(mixed.characterMatches.map(character => character.id), ['nijika', 'ryo']);
});
