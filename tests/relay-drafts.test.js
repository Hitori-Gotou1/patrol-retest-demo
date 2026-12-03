import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRelayProgress } from '../src/room/relayDrafts.js';

test('relay migration preserves folded stories and keeps an ambiguous shared draft available', () => {
  const migrated = validateRelayProgress({
    version: 1, mode: 'local', index: 1, nickname: '一里',
    local: [['已经折好。'], [], []], bylines: [['一里']],
    line: '这句的原篇目未保存。'
  });
  assert.deepEqual(migrated.selection, { mode: 'local', storyId: 'rainy-road' });
  assert.deepEqual(migrated.local['before-show'], [{ line: '已经折好。', nickname: '一里' }]);
  assert.deepEqual(migrated.drafts, { local: {}, public: {} });
  assert.equal(migrated.unassigned, '这句的原篇目未保存。');
  assert.deepEqual(validateRelayProgress(migrated), migrated);
});

test('relay progress reloads the chapter and public parent for each mode and story', () => {
  const drafts = {
    local: { 'before-show': { line: '本机未折。', chapter: 2 }, 'rainy-road': { line: '雨夜。', chapter: 1 } },
    public: { 'before-show': { line: '公开草稿。', chapter: 3, parentIssue: 17 } }
  };
  const result = validateRelayProgress({ version: 2, drafts });
  assert.deepEqual(result.drafts, drafts);
  assert.deepEqual(validateRelayProgress(JSON.parse(JSON.stringify(result))), result);
});
