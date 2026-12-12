import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hintResult, hintJigsaw, newJigsaw, jigsawSolved } from '../src/room/jigsaw.js';

test('a hint reports only changed slots and counts upright tiles', () => {
  const puzzle = { ...newJigsaw(), tiles:[2,0,1,4,3,5,6,7,8] };
  const next = hintJigsaw(puzzle);
  assert.deepEqual(hintResult(puzzle,next), {from:1,to:0,fixed:[0],changed:[0,1]});
  const pair = hintJigsaw(next);
  assert.deepEqual(hintResult(next,pair).fixed,[1,2]);
  pair.rotations[4] = 1;
  const turned = hintJigsaw(pair);
  assert.deepEqual(hintResult(pair,turned).fixed,[3]);
  const done = hintJigsaw(turned);
  assert.deepEqual(hintResult(turned,done), {from:4,to:4,fixed:[4],changed:[4]});
  assert.equal(jigsawSolved(done),true);
  assert.equal(done.moves,3);
  assert.equal(done.hints,4);
  assert.equal(hintResult(done,hintJigsaw(done)),null);
});
