import {shuffled,clamp} from './playroom.js';
export function newJigsaw(size=3,seed=Date.now(),rotating=false){if(![3,4,5].includes(size))size=3;const tiles=shuffled(Array.from({length:size*size},(_,i)=>i),seed);if(tiles.every((id,i)=>id===i))[tiles[0],tiles[1]]=[tiles[1],tiles[0]];return {version:1,size,seed,rotating,tiles,rotations:tiles.map((_,i)=>rotating?(seed+i*7)%4:0),moves:0,hints:0};}
export const jigsawSolved=s=>s.tiles.every((id,i)=>id===i&&s.rotations[id]===0);
export function swapJigsaw(input,a,b){if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=input.tiles.length||b>=input.tiles.length||a===b)return input;const s=({...input,tiles:[...input.tiles],rotations:[...input.rotations]});[s.tiles[a],s.tiles[b]]=[s.tiles[b],s.tiles[a]];s.moves++;return s;}
export function rotateJigsaw(input,index){if(!input.rotating||!Number.isInteger(index)||index<0||index>=input.tiles.length)return input;const s=({...input,tiles:[...input.tiles],rotations:[...input.rotations]});s.rotations[s.tiles[index]]=(s.rotations[s.tiles[index]]+1)%4;s.moves++;return s;}
export function hintJigsaw(input){const target=input.tiles.findIndex((id,i)=>id!==i||input.rotations[id]!==0);if(target<0)return input;let s=input;if(s.tiles[target]!==target)s=swapJigsaw(s,target,s.tiles.indexOf(target));else s=({...s,tiles:[...s.tiles],rotations:[...s.rotations]});s.rotations[target]=0;s.hints++;return s;}
export function validateJigsaw(v){if(!v||v.version!==1||![3,4,5].includes(v.size)||!Number.isSafeInteger(v.seed)||!Array.isArray(v.tiles)||v.tiles.length!==v.size*v.size||new Set(v.tiles).size!==v.tiles.length||!v.tiles.every(n=>Number.isInteger(n)&&n>=0&&n<v.tiles.length)||!Array.isArray(v.rotations)||v.rotations.length!==v.tiles.length)throw new Error('invalid puzzle');return {...newJigsaw(v.size,v.seed,v.rotating===true),tiles:[...v.tiles],rotations:v.rotations.map(n=>Number.isInteger(n)?((n%4)+4)%4:0),moves:Math.floor(clamp(v.moves,0,99999)),hints:Math.floor(clamp(v.hints,0,99999))};}

// A hint repairs the first misplaced or turned piece. A second piece may
// also land correctly, but only if its orientation is right.
export function hintResult(before, after) {
  const changed = after.tiles.flatMap((id, slot) =>
    id !== before.tiles[slot] || after.rotations[id] !== before.rotations[id] ? [slot] : []);
  const fixed = changed.filter(slot => after.tiles[slot] === slot && after.rotations[slot] === 0);
  if (!fixed.length) return null;
  const to = fixed[0];
  return { from: before.tiles.indexOf(to), to, fixed, changed };
}
