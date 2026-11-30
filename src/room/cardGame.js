import {bandCards,cardStages} from '../data/playground.js';
import {shuffled,clamp} from './playroom.js';
const ids=bandCards.map(c=>c.id),deckIds=['practice','practice','solo','count','count','bass','bass','vocal','encourage','tune','box','rest','flyer','unison','improv','improv'];
const clone=s=>({...s,deck:[...s.deck],hand:[...s.hand],discard:[...s.discard],exhausted:[...s.exhausted],members:[...s.members]});
function draw(state,n){for(let i=0;i<n&&state.hand.length<8;i++){if(!state.deck.length){if(!state.discard.length)break;state.deck=shuffled(state.discard,state.seed+state.turn*7919+state.shuffle++);state.discard=[];}state.hand.push(state.deck.shift());}}
export function newCardBattle(seed=Date.now(),stage=0,hp=80){const s={version:1,seed,stage,hp,energy:3,block:0,progress:0,turn:1,deck:shuffled(deckIds,seed+stage),hand:[],discard:[],exhausted:[],members:[],shuffle:0,phase:'playing',plays:0,basic:false};draw(s,5);return s;}
export function cardIntent(s){return cardStages[s.stage].intents[(s.turn-1)%4];}
export function bandCardCost(id,s){const card=bandCards.find(c=>c.id===id);return card?Math.max(0,card.cost-(card.member==='band'?s.members.length:0)):99;}
export function playBandCard(input, index) {
  if (input.phase !== 'playing') return { state: input, message: '这一幕已经结束。' };
  const card = bandCards.find(entry => entry.id === input.hand[index]);
  if (!card || input.energy < bandCardCost(card.id, input) || input.plays >= 20) {
    return { state: input, message: '节奏点不够，或本回合已经打出太多牌。' };
  }
  const state = clone(input);
  state.hand.splice(index, 1);
  state.energy -= bandCardCost(card.id, input);
  state.plays++;
  let power = card.power || 0;
  if (card.member === 'band' && state.members.length >= 3) power += 10;
  else if (card.member !== 'band' && state.members.length && !state.members.includes(card.member)) power += 3;
  if (card.member !== 'band' && !state.members.includes(card.member)) state.members.push(card.member);
  state.progress += power;
  state.block += card.block || 0;
  state.hp = Math.min(100, state.hp + (card.heal || 0));
  (card.exhaust ? state.exhausted : state.discard).push(card.id);
  draw(state, card.draw || 0);
  if (state.progress >= cardStages[state.stage].target) state.phase = 'won';

  const effects = [];
  if (power) effects.push(`推进 ${power}`);
  if (state.block > input.block) effects.push(`防护 +${state.block - input.block}`);
  if (state.hp > input.hp) effects.push(`恢复 ${state.hp - input.hp}`);
  const drawn = state.hand.length - input.hand.length + 1;
  if (drawn > 0) effects.push(`抽 ${drawn} 张`);
  const result = effects.length ? `${card.name}：${effects.join('，')}。` : `已打出「${card.name}」。`;
  return { state, message: state.phase === 'won' ? result + '这一幕，接住了！' : result };
}
export function cardBasic(input){if(input.phase!=='playing'||input.basic||input.energy<1)return input;const s=clone(input);s.basic=true;s.energy--;s.progress+=6;if(s.progress>=cardStages[s.stage].target)s.phase='won';return s;}
export function endCardTurn(input){if(input.phase!=='playing')return input;const s=clone(input);s.hp=Math.max(0,s.hp-Math.max(0,cardIntent(s)-s.block));s.discard.push(...s.hand);s.hand=[];if(s.hp===0||s.turn>=8){s.phase='lost';return s;}s.turn++;s.energy=3;s.block=0;s.members=[];s.plays=0;s.basic=false;draw(s,5);return s;}
export function validateCardBattle(v){if(!v||v.version!==1||!Number.isSafeInteger(v.seed)||!cardStages[v.stage]||![v.deck,v.hand,v.discard,v.exhausted].every(a=>Array.isArray(a)&&a.length<=24&&a.every(id=>ids.includes(id))))throw new Error('invalid card battle');return {...newCardBattle(v.seed,v.stage),hp:Math.round(clamp(v.hp,0,100)),energy:Math.floor(clamp(v.energy,0,6)),block:Math.floor(clamp(v.block,0,200)),progress:Math.floor(clamp(v.progress,0,200)),turn:Math.floor(clamp(v.turn,1,8)),deck:[...v.deck],hand:v.hand.slice(0,8),discard:[...v.discard],exhausted:[...v.exhausted],members:(Array.isArray(v.members)?v.members:[]).filter(m=>['hitori','nijika','ryo','kita'].includes(m)).slice(0,4),shuffle:Math.floor(clamp(v.shuffle,0,1000)),phase:['playing','won','lost'].includes(v.phase)?v.phase:'playing',plays:Math.floor(clamp(v.plays,0,20)),basic:v.basic===true};}
