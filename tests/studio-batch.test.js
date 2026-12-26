import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, MeshLambertMaterial, PlaneGeometry, Vector3 } from 'three';
import { batch } from '../src/studio/kit.js';

test('studio batching preserves shared indices, nested transforms and source geometry', () => {
  const root = new Group(), rack = new Group(), knob = new BoxGeometry();
  const material = new MeshLambertMaterial();
  rack.position.set(4, 2, -3);
  root.add(rack);
  for (const x of [-1, 1]) {
    const mesh = new Mesh(knob, material);
    mesh.position.x = x;
    rack.add(mesh);
  }
  batch(root);
  assert.equal(root.children.length, 1);
  const g = root.children[0].geometry;
  assert.equal(g.index.count, 72);
  assert.equal(g.attributes.position.count, 48);
  assert.equal(g.attributes.uv.count, 48);
  g.computeBoundingBox();
  assert.deepEqual(g.boundingBox.getCenter(new Vector3()).toArray(), [4, 2, -3]);
  knob.computeBoundingBox();
  assert.deepEqual(knob.boundingBox.getCenter(new Vector3()).toArray(), [0, 0, 0]);
});

test('mixed indexed and unindexed parts keep triangle order and material identity', () => {
  const root = new Group(), material = new MeshLambertMaterial();
  const tile = new PlaneGeometry();
  root.add(new Mesh(tile, material), new Mesh(tile.toNonIndexed(), material));
  batch(root);
  const [mesh] = root.children;
  assert.equal(mesh.material, material);
  assert.deepEqual([...mesh.geometry.index.array], [...tile.index.array, 4, 5, 6, 7, 8, 9]);
});

test('only local static paint is folded into vertex colours, leaving live lights editable', () => {
  const root = new Group(), tile = new PlaneGeometry();
  const pink = new MeshLambertMaterial({color:'#ff478c'});
  const blue = new MeshLambertMaterial({color:'#225ad3'});
  const lamp = pink.clone();
  for (const [x, material] of [[1,pink],[2,blue],[20,pink],[3,lamp]]) {
    const mesh = new Mesh(tile, material);
    mesh.position.set(x,0,1);
    root.add(mesh);
  }
  batch(root, new Set([pink,blue]));
  assert.equal(root.children.length, 3);
  assert.ok(root.children.some(mesh => mesh.material === lamp));
  const near = root.children.find(mesh => mesh.geometry.attributes.position.count === 8);
  assert.ok(near.material.vertexColors);
  const rgb = near.geometry.attributes.color;
  assert.deepEqual([...rgb.array.slice(0,3)], pink.color.toArray().map(Math.fround));
  assert.deepEqual([...rgb.array.slice(12,15)], blue.color.toArray().map(Math.fround));
  assert.ok(tile.attributes.uv);
});
