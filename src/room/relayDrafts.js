import { relaySeeds } from '../data/playground.js';

const legacyStoryOrder = ['before-show', 'rainy-road', 'lost-pick'];
const text = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';

function foldedParts(parts) {
  if (!Array.isArray(parts)) return [];
  return parts.filter(part => typeof part?.line === 'string' && part.line.trim() && part.line.length <= 100)
    .slice(0, 6).map(part => ({ line: part.line, nickname: text(part.nickname, 40) }));
}

export function validateRelayProgress(value) {
  if (!value || ![1, 2].includes(value.version)) throw new Error('无法读取接龙草稿。');
  const legacy = value.version === 1;
  const selection = legacy ? { mode: value.mode, storyId: legacyStoryOrder[value.index] } : value.selection;
  const progress = {
    version: 2,
    nickname: text(value.nickname, 40),
    selection: {
      mode: selection?.mode === 'local' ? 'local' : 'public',
      storyId: relaySeeds.some(seed => seed.id === selection?.storyId) ? selection.storyId : relaySeeds[0].id
    },
    local: {},
    drafts: { local: {}, public: {} },
    // v1 saved the visible selection alongside one shared line, so its origin is ambiguous.
    unassigned: text(legacy ? value.line : value.unassigned, 100)
  };

  for (const { id } of relaySeeds) {
    const index = legacyStoryOrder.indexOf(id);
    const lines = value.local?.[index];
    const parts = legacy && Array.isArray(lines)
      ? lines.map((line, i) => ({ line, nickname: value.bylines?.[index]?.[i] }))
      : value.local?.[id];
    progress.local[id] = foldedParts(parts);
    for (const mode of ['local', 'public']) {
      const draft = value.drafts?.[mode]?.[id];
      const line = text(draft?.line, 100);
      if (!line || !Number.isInteger(draft.chapter) || draft.chapter < 1 || draft.chapter > 6) continue;
      progress.drafts[mode][id] = { line, chapter: draft.chapter };
      if (mode === 'public') {
        progress.drafts.public[id].parentIssue =
          Number.isSafeInteger(draft.parentIssue) && draft.parentIssue >= 0 ? draft.parentIssue : null;
      }
    }
  }
  return progress;
}
