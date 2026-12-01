<script setup>
import {computed,ref,onBeforeUnmount} from 'vue';
import {onBeforeRouteLeave} from 'vue-router';
import {cast} from '../../data/playroom.js';
import {shopProducts,shopEffects,shopDecorations} from '../../data/playground.js';
import {newShop,shopOrder,deliverOrder,buyDecoration,shopTimeout,validateShop} from '../../room/shopGame.js';
import {useLocalDraft} from '../../composables/useLocalDraft.js';
import {useInteractionAudio} from '../../composables/useInteractionAudio.js';
import {recordActivity} from '../../room/activityLog.js';
import ShopGoods from './ShopGoods.vue';
import ShopTuner from './ShopTuner.vue';
import RoomProp from './RoomProp.vue';
const {state,saved}=useLocalDraft('hitori-room:shop:v1',newShop(),validateShop),audio=useInteractionAudio('shop');
const order=computed(()=>shopOrder(state.value.seed+state.value.day*17,state.value.index));
const member=computed(()=>cast.find(c=>c.id===order.value.member));
const product=ref('guitar'),effect=ref('clean'),cents=ref(order.value.offset),message=ref('先看看客人的纸条，再开始配货。');
const selectedProduct = computed(() => shopProducts.find(item => item.id === product.value));
const selectedEffect = computed(() => shopEffects.find(item => item.id === effect.value));
const asset=path=>`${import.meta.env.BASE_URL}${path}`;
let last=0;const timer=setInterval(()=>{const now=performance.now();if(state.value.phase==='serving'&&state.value.timed&&!document.hidden){state.value.elapsed+=last?Math.min(1.2,(now-last)/1000):0;const index=state.value.index;state.value=shopTimeout(state.value);if(index!==state.value.index){cents.value=order.value.offset;message.value='这一单的时间到了，先照顾下一位客人。';}}last=now;},250);
function open(){state.value.phase='serving';last=performance.now();}
function pause(){if(state.value.phase==='serving')state.value.phase='paused';audio.stop();last=0;}
function hidden(){if(document.hidden)pause();}
function deliver(){const result=deliverOrder(state.value,{product:product.value,effect:effect.value,cents:cents.value});const index=state.value.index;state.value=result.state;message.value=result.message;if(index!==state.value.index)cents.value=order.value.offset;if(state.value.phase==='closed')recordActivity('shop',`第 ${state.value.day} 天营业结束 · ${state.value.completed} 单`,`${state.value.seed}:${state.value.day}`);}
function nextDay(){state.value={...state.value,day:state.value.day+1,index:0,mistakes:0,elapsed:0,phase:'ready'};cents.value=order.value.offset;message.value='新的一天，客人已经在路上了。';}
async function tone(reference){if(!audio.enabled.value&&!await audio.setEnabled(true))return;const frequencies=[82.41,110,146.83,196,246.94,329.63];const hz=frequencies[['E₂','A₂','D₃','G₃','B₃','E₄'].indexOf(order.value.note)];await audio.play('guitar',hz*2**((reference?0:cents.value)/1200));}
document.addEventListener('visibilitychange',hidden);onBeforeRouteLeave(pause);onBeforeUnmount(()=>{clearInterval(timer);pause();document.removeEventListener('visibilitychange',hidden);});
</script>
<template><section class="room-panel shop-room" aria-labelledby="shop-title"><header class="activity-title"><p class="pg-kicker">街角乐器店 · 配货柜台</p><h2 id="shop-title">欢迎光临，今天想听什么声音？</h2><p class="room-intro">按客人的单子挑货，拧准一根测试弦。</p></header>
<dl class="room-stats"><div><dt>营业日</dt><dd>{{state.day}}</dd></div><div><dt>已接待</dt><dd>{{Math.min(3,state.index)}} / 3</dd></div><div><dt>虚拟店币</dt><dd id="shop-coins">{{state.coins}}</dd></div><div><dt>累计完成</dt><dd>{{state.completed}}</dd></div></dl>
<div class="pg-toolbar"><label class="pg-small"><input v-model="state.timed" type="checkbox" :disabled="state.phase==='serving'"> 忙碌模式 · 每单 45 秒</label><button v-if="state.phase !== 'closed'" :id="state.phase === 'serving' ? undefined : 'shop-open'" :class="{ primary: state.phase !== 'serving' }" @click="state.phase === 'serving' ? pause() : open()">{{ { ready:'挂上营业牌', paused:'继续营业', serving:'暂停一下' }[state.phase] }}</button><span v-if="state.timed" class="pg-small">剩余 {{Math.max(0,45-Math.floor(state.elapsed))}} 秒</span></div>
<div v-if="state.phase !== 'closed'" class="shop-desk">
  <div class="shop-order">
    <div class="shop-slip">
      <div><p class="pg-kicker">{{ member.name }} · 第 {{ state.index + 1 }} 单</p>
        <h3>「想要 {{ shopProducts.find(p => p.id === order.product).label }}，还有{{ shopEffects.find(p => p.id === order.effect).request }}。」</h3>
        <p class="shop-test-note">测试弦 · {{ order.note }}</p>
      </div>
      <img :src="asset(member.image)" alt="" width="65" height="76">
    </div>
    <div class="shop-samples">
      <ShopGoods :kind="product"/><ShopGoods :kind="effect"/>
      <p aria-live="polite">当前配货 · <strong>{{ selectedProduct.label }} / {{ selectedEffect.label }}</strong></p>
    </div>
    <fieldset class="shop-stock" :disabled="state.phase !== 'serving'">
      <legend>柜台配货</legend>
      <div class="shop-trays" role="group" aria-label="货品格">
        <button v-for="item in shopProducts" :key="item.id" type="button" :data-product="item.id" :aria-pressed="product === item.id" @click="product = item.id">
          <ShopGoods :kind="item.id"/><span>{{ item.label }}</span>
        </button>
      </div>
      <div class="shop-pedals" role="group" aria-label="音色踏板">
        <button v-for="item in shopEffects" :key="item.id" type="button" :data-pedal="item.id" :aria-pressed="effect === item.id" @click="effect = item.id">
          <ShopGoods :kind="item.id"/><span>{{ item.label }}</span>
        </button>
      </div>
    </fieldset>
  </div>
  <section class="shop-calibration" aria-labelledby="shop-calibration-title">
    <h3 id="shop-calibration-title">校弦与交单</h3>
    <ShopTuner :cents="cents" :note="order.note" :phase="state.phase"/>
    <fieldset class="shop-adjust" :disabled="state.phase !== 'serving'">
      <legend>本单核对 {{ state.mistakes }} / 4 次</legend>
      <label class="room-field">调音旋钮<input id="shop-tune" v-model.number="cents" type="range" min="-30" max="30" step="1"></label>
      <div class="pg-toolbar"><button type="button" @click="tone(true)">听标准音</button><button type="button" @click="tone(false)">听当前音</button></div>
      <button id="shop-deliver" class="primary" type="button" @click="deliver">核对并交给客人 →</button>
    </fieldset>
  </section>
</div>
<div v-else class="pg-result shop-closed">
  <ShopTuner :cents="cents" phase="closed"/>
  <h3>今天的小牌翻到「休息中」。</h3><p>累计完成 {{ state.completed }} 单。</p><button class="primary" @click="nextDay">准备下一天</button>
</div><p class="pg-status" role="status">{{message}}</p>
<h3>给小店添一点温度</h3><svg class="shop-counter" viewBox="0 0 700 230" role="img" aria-label="用店币布置的乐器店柜台"><rect width="700" height="230" fill="#e6d5cf"/><rect x="0" y="170" width="700" height="60" fill="#ad8d9d"/><path d="M140 160H560V220H140Z" fill="#74596b"/><text x="350" y="198" text-anchor="middle" fill="#eddbc6" font-size="18" letter-spacing="4">AFTER SCHOOL MUSIC</text><g transform="translate(95,125)"><RoomProp kind="guitar"/></g><g v-if="state.decorations.includes('plant')" transform="translate(200,120)"><RoomProp kind="plant"/></g><g v-if="state.decorations.includes('poster')" transform="translate(360,80)"><RoomProp kind="poster"/></g><g v-if="state.decorations.includes('lamp')" transform="translate(615,105)"><RoomProp kind="lamp" lit/></g></svg><div class="pg-grid"><article v-for="d in shopDecorations" :key="d.id" class="shop-decoration"><span aria-hidden="true">{{{plant:'♧',poster:'▤',lamp:'☼'}[d.id]}}</span><h4>{{d.label}}</h4><button :disabled="state.coins<d.cost||state.decorations.includes(d.id)" @click="state=buyDecoration(state,d.id)">{{state.decorations.includes(d.id)?'已摆好':`${d.cost} 枚店币 · 添置`}}</button></article></div><p class="pg-small">{{saved?'营业进度与装饰自动保存在本机。':'本机存档暂不可用。'}} 店币仅用于本站玩法。试听会开启互动音效，可用小屋的声音控制关闭。</p></section></template>
<style scoped>
.shop-desk { display:grid; grid-template-columns:minmax(0,1.33fr) minmax(280px,1fr); gap:clamp(12px,2.5vw,26px); align-items:start; }
.shop-counter { display:block; width:100%; max-height:230px; margin:18px 0; }
.shop-stock,.shop-adjust { margin:0; min-width:0; padding:12px; border:1px solid #af9383; }
.shop-stock { background:#e3c7a5; }
.shop-stock legend,.shop-adjust legend { font-size:.8125rem; font-weight:700; }
.shop-trays,.shop-pedals { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
.shop-pedals { grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:9px; padding-top:9px; border-top:1px solid #b19376; }
.shop-stock button { display:grid; justify-items:center; align-content:center; gap:2px; padding:4px 3px; min-height:44px; color:#563a4d; background:#faebd0; border:1px solid #b19376; box-shadow:inset 0 3px 6px #8d6a4b44; font-size:.8125rem; line-height:1.25; overflow-wrap:anywhere; }
.shop-stock button[aria-pressed=true] { border-color:#78465b; box-shadow:inset 0 0 0 1px #78465b; background:#f7dcc5; }
.shop-stock button[aria-pressed=true] span { text-decoration:underline; text-decoration-thickness:2px; text-underline-offset:3px; }
.shop-stock button:focus-visible { outline:2px solid #58304e; outline-offset:2px; }
.shop-stock button svg { width:min(100%,111px); height:auto; }
.shop-pedals button svg { width:min(100%,70px); }
.shop-order { container-type:inline-size; min-width:0; }
.shop-slip { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:9px 12px; background:#fff8e8; border:1px solid #bda087; }
.shop-slip h3 { margin:0; font-size:1.0625rem; line-height:1.45; overflow-wrap:anywhere; }
.shop-slip img { width:62px; height:74px; object-fit:contain; flex:none; }
.shop-test-note { margin:4px 0 0; color:#694c57; font-size:.8125rem; }
.shop-samples { display:grid; grid-template-columns:32px 32px minmax(0,1fr); gap:0 5px; align-items:center; min-height:38px; padding:4px 9px; background:#f2e6d1; border:1px solid #bda087; border-top:0; border-bottom-style:dashed; font-size:.8125rem; }
.shop-samples svg { width:100%; height:auto; }
.shop-samples p { margin:0; }
.shop-calibration { background:#fff7e7; border:1px solid #bda087; padding:12px 15px; min-width:0; }
.shop-calibration h3 { margin:0 0 8px; font-size:1rem; }
.shop-adjust { padding:5px 0 0; border:0; }
.shop-adjust .pg-toolbar { margin:4px 0; }
.shop-adjust button, .shop-room > .pg-toolbar button { min-height:44px; }
.shop-adjust #shop-deliver { width:100%; }
.shop-closed .shop-meter { max-width:270px; margin-inline:auto; }
.shop-decoration { border:1px solid #c9aebd; padding:15px; text-align:center; }
.shop-decoration>span { font-size:29px; color:#815a70; }
.shop-decoration h4 { font-size:14px; }
@media(max-width:760px) {
  .shop-desk { grid-template-columns:minmax(0,1fr); }
  .shop-stock { padding:7px 8px 8px; }
  .shop-calibration { padding:9px 10px; }
  .shop-room>.room-stats { gap:7px 15px; }
}
@container (max-width:19rem) {
  .shop-trays { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
</style>
