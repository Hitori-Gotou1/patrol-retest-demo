import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseTrainMemento, defaultAftershowDraft, newPoster, validateAftershowDraft } from '../src/room/aftershow.js';

test('the train distinguishes a deliberate storyboard from the display poster', () => {
  assert.deepEqual(chooseTrainMemento(defaultAftershowDraft), { kind: 'display' });
  const selectedFrame = { view: 'audience', beat: 1 };
  assert.deepEqual(chooseTrainMemento({ ...defaultAftershowDraft, selectedFrame }), { kind: 'storyboard', ...selectedFrame });
  const train = validateAftershowDraft({ ...defaultAftershowDraft, phase: 'train', beat: 8 });
  assert.equal(train.trainMemento.kind, 'display');
  assert.equal(train.poster.impressions.length, 0);
});

test('a legacy train arrival recovers its known frame without any impressions', () => {
  const arrived = validateAftershowDraft({ phase: 'train', view: 'drums', beat: 6, progress: 100, flipped: true });
  assert.deepEqual(arrived.trainMemento, { kind: 'storyboard', view: 'drums', beat: 6 });
  assert.equal(arrived.poster.impressions.length, 0);
  assert.equal(arrived.flipped, true);
  assert.equal(validateAftershowDraft({ phase: 'train', progress: 100 }).trainMemento.kind, 'display');
});

test('a real print takes priority and the boarded copy survives later poster edits', () => {
  const poster = newPoster('guitar', 7);
  poster.title = '回家听晚风';
  poster.impressions.push({ ink: 'pink', x: 5, y: -3 });
  const draft = { ...defaultAftershowDraft, phase: 'train', poster, selectedFrame: { view: 'drums', beat: 6 } };
  draft.trainMemento = chooseTrainMemento(draft);
  poster.title = '下一张';
  poster.impressions.pop();
  const { trainMemento } = validateAftershowDraft(draft);
  assert.equal(trainMemento.kind, 'printed');
  assert.equal(trainMemento.poster.title, '回家听晚风');
  assert.deepEqual(trainMemento.poster.impressions, [{ ink: 'pink', x: 5, y: -3 }]);
});
