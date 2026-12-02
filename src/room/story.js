function traceStoryPath(story, path) {
  let id = story.start;
  const steps = [];
  if (!Array.isArray(path) || path.length > 30) throw new Error('剧情进度不正确');
  for (const index of path) {
    if (!Number.isInteger(index)) throw new Error('剧情进度不正确');
    const choice = story.nodes[id]?.choices?.[index];
    if (!choice || !story.nodes[choice.next]) throw new Error('剧情进度不正确');
    steps.push({ from: id, index, to: choice.next });
    id = choice.next;
  }
  return { id, steps };
}

export function storyNode(story, path) {
  const { id } = traceStoryPath(story, path);
  return { id, ...story.nodes[id] };
}
export function storyEndings(story) { return Object.values(story.nodes).filter(node => node.ending).map(node => node.ending); }

export function validateStoryProgress(value, stories) {
  if (!value || value.version !== 1 || !value.progress || typeof value.progress !== 'object') throw new Error('剧情记录无法读取');
  const progress = {};
  for (const story of stories) {
    const saved = value.progress[story.id];
    let path = [];
    let steps = [];
    if (saved) {
      try {
        steps = traceStoryPath(story, saved.path).steps;
        path = [...saved.path];
      } catch { /* An obsolete path cannot supply footprints. */ }
    }
    const footprints = [];
    const seenChoices = new Set();
    const remembered = Array.isArray(saved?.footprints) ? saved.footprints : [];
    for (const step of [...remembered, ...steps]) {
      if (typeof step?.from !== 'string' || typeof step.to !== 'string' || !Number.isInteger(step.index)) continue;
      const { from, index, to } = step;
      if (!Object.hasOwn(story.nodes, from) || !Object.hasOwn(story.nodes, to) || story.nodes[from].choices?.[index]?.next !== to) continue;
      const key = `${from}/${index}`;
      if (seenChoices.has(key)) continue;
      seenChoices.add(key);
      footprints.push({ from, index, to });
    }
    const knownEndings = storyEndings(story);
    const endings = [...new Set((Array.isArray(saved?.endings) ? saved.endings : []).filter(ending => knownEndings.includes(ending)))];
    progress[story.id] = { path, endings, footprints };
  }
  return { version: 1, progress, lastStory: stories.some(story => story.id === value.lastStory) ? value.lastStory : stories[0].id };
}
