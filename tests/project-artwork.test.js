import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultProject, parseProject, projectArtworkSource, validateProject } from '../src/room/projects.js';

const image = 'data:image/webp;base64,QmFja2Ryb3A=';
const original = { id: 'room-1', title: '给小屋换一种心情', preview: image };

test('an artwork copy and its original title survive project export and import', () => {
  const saved = validateProject({ ...defaultProject, backdrop: image, artworkSources: {
    backdrop: { id: original.id, title: original.title }, poster: { id: 'empty-slot', title: '已移除' }
  } });
  const restored = parseProject(JSON.stringify(saved));
  assert.equal(restored.backdrop, image);
  assert.equal(restored.artworkSources.poster, undefined);
  const renamed = { ...original, title: '后来的名称' };
  assert.deepEqual(projectArtworkSource(restored, 'backdrop', []), restored.artworkSources.backdrop);
  assert.equal(projectArtworkSource(restored, 'backdrop', [renamed]).title, original.title);
});

test('a legacy project recovers a title only for an unambiguous local image', () => {
  const project = validateProject({ ...defaultProject, backdrop: image, artworkSources: undefined });
  const other = { ...original, id: 'room-2', title: '另一件作品' };
  assert.deepEqual(projectArtworkSource(project, 'backdrop', [original]), { id: original.id, title: original.title });
  assert.equal(projectArtworkSource(project, 'backdrop', [original, other]), undefined);
  assert.equal(projectArtworkSource(project, 'backdrop', []), undefined);
  assert.equal(project.backdrop, image);
});
