import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultRoom, defaultConcert, validateRoom, validateConcertDraft, roomObjectBounds } from '../src/room/playroom.js';
import { keepFrameInside, wallSlot } from '../src/room/wallFrames.js';
import { guestbookProblems } from '../src/room/guestbook.js';

const artwork = 'data:image/webp;base64,YQ==';
function picture(objects, workId) {
  return {key:workId, id:'photo', artwork, workId, artTitle:'同一场合影',
    frame:'portrait', size:1.5, rotation:0, ...wallSlot(objects,'portrait',1.5)};
}

test('two same-name portrait prints avoid the window, each other and the old poster', () => {
  const room = structuredClone(defaultRoom);
  room.objects.push(picture(room.objects,'one'));
  room.objects.push(picture(room.objects,'two'));
  const [a,b] = validateRoom(room).objects.slice(-2);
  assert.equal(a.workId,'one');
  assert.equal(b.workId,'two');
  const width = roomObjectBounds(a).width * a.size;
  assert.ok(a.x-width/2 > 390 && a.x+width < b.x && b.x+width/2 < 685);
  assert.deepEqual(defaultRoom.objects, room.objects.slice(0,-2));
});

test('frames respect rotated bounds and refuse a filled wall', () => {
  const frame = {...picture([], 'moved'),x:900,y:75,rotation:30};
  keepFrameInside(frame);
  assert.ok(frame.x<860 && frame.y>110);
  const wall = Array.from({length:12},(_,i)=>({...frame,x:85+i%6*155,y:i<6?100:260}));
  assert.equal(wallSlot(wall,'portrait',1.5),null);
});

test('poster history keeps only five saved results and never assigns a palette to legacy scores', () => {
  const score = {name:'再来一次',grade:'属于我们的好演出',audience:80,quality:76};
  const entries = [score,{...score,light:'unknown',serial:3,sound:'basic'}];
  const record = {...score,light:'warm',sound:'basic',serial:5};
  const restored = validateConcertDraft({version:1,phase:'plan',plan:defaultConcert,
    history:[record,...entries,...entries,score]});
  assert.equal(restored.history.length,5);
  assert.deepEqual(restored.history[0], record);
  assert.deepEqual(restored.history.slice(1),Array(4).fill(score));
});

test('only requests require a song and field errors remain independent', () => {
  const draft = {kind:'点歌',message:'一起听',song:'  ',link:'',nickname:''};
  assert.deepEqual(Object.keys(guestbookProblems(draft,false)),['song','consent']);
  assert.deepEqual(guestbookProblems({...draft,kind:'留言'},true),{});
  assert.deepEqual(Object.keys(guestbookProblems({...draft,message:' ',link:'http://example.com'},true)),['song','message','link']);
});
