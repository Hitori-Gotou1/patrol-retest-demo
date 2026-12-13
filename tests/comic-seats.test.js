import test from 'node:test';
import assert from 'node:assert/strict';
import { newComic, validateComic } from '../src/room/creativeTools.js';
import { seatComic } from '../src/room/comicSeats.js';
import { comicDialogue } from '../src/room/comicDialogue.js';

function invite(objects, id) {
  const actor = {id, key:'actor-'+id, scale:1, autoSeat:true};
  const seats = seatComic(objects, actor);
  assert.ok(seats);
  objects.push(actor);
  for (const item of objects) Object.assign(item, seats.get(item.key));
}

test('four-person dialogue follows the third actor through reflow and reload', () => {
  for (const [third,fourth] of [['ryo','kita'], ['kita','ryo']]) {
    const comic = newComic(), panel = comic.panels[0];
    invite(panel.objects,third);
    panel.speaker = panel.objects[2].key;
    invite(panel.objects,fourth);
    const saved = validateComic(comic).panels[0];
    assert.deepEqual(saved.objects.map(o => o.x), [94,369,232,506]);
    assert.equal(comicDialogue(saved).tail.x,232);
    assert.equal(saved.objects.find(o => o.key===saved.speaker).id, third);
  }
});

test('manual and legacy positions stay pinned, including scaled characters', () => {
  const comic = newComic();
  const [one,two] = comic.panels[0].objects;
  delete one.autoSeat;
  delete two.autoSeat;
  one.x = 94;
  two.x = 295;
  two.scale = 1.5;
  const objects = validateComic(comic).panels[0].objects;
  const original = structuredClone(objects);
  invite(objects,'ryo');
  assert.deepEqual(objects.slice(0,2), original);
  assert.ok(objects[2].x >= 295 + 53 * 2.5 + 10);
});

test('an impossible addition does not mutate an existing composition', () => {
  const objects = [90,300,510].map(x => ({x,y:265,key:String(x),scale:1.5}));
  const original = structuredClone(objects);
  assert.equal(seatComic(objects,{key:'new',autoSeat:true,scale:1}),null);
  assert.deepEqual(objects,original);
});
