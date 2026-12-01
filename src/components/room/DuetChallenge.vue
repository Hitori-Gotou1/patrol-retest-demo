<script setup>
import '../../styles/review-folio.css';
import { computed, nextTick, ref } from 'vue';
import { duetQuestions,relaySymbols } from '../../data/adventures.js';
import { duetRound,judgeDuet,relayCode } from '../../room/adventureGames.js';
import { useLocalDraft } from '../../composables/useLocalDraft.js';
import { recordActivity } from '../../room/activityLog.js';
const phases=['intro','a','handoff','b','result','relay-brief','relay-input','relay-result','relay-finished'];
const relayPrompt = '先由提示员看这张卡，再合上提示，把顺序告诉操作员。';
const operatorPrompt = '操作员，根据朋友的提示按顺序输入。';
const failedRelay = '有一处没有对上。可以再沟通一次，或请提示员重看。';
const initial=()=>({version:1,seed:Date.now(),phase:'intro',names:['朋友 A','朋友 B'],a:[],b:[],relayRound:0,relayInput:[],relayPrevious:[],attempts:0,reviews:0});
const cleanAnswers=(v,max=5)=>(Array.isArray(v)?v:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<4).slice(0,max);
function validate(v) {
  if (!v || v.version !== 1) throw new Error('invalid duet');
  const phase = phases.includes(v.phase) ? v.phase : 'intro';
  const seed = Number.isSafeInteger(v.seed) ? v.seed : 1;
  const relayRound = Math.max(0, Math.min(2, Math.floor(v.relayRound) || 0));
  const length = relayCode(seed, relayRound).length;
  const previous = cleanAnswers(v.relayPrevious, length);
  const keepPrevious = phase === 'relay-input' && v.relayPrevious?.length === length && previous.length === length;
  return { version:1, seed, phase,
    names:[0,1].map(i => String(v.names?.[i] || `朋友 ${i ? 'B' : 'A'}`).slice(0,12)), a:cleanAnswers(v.a), b:cleanAnswers(v.b),
    relayRound, relayInput:cleanAnswers(v.relayInput, length), relayPrevious:keepPrevious ? previous : [],
    attempts:Math.max(0,Math.min(999,Math.floor(v.attempts)||0)), reviews:Math.max(0,Math.min(999,Math.floor(v.reviews)||0)) };
}
const {state,saved}=useLocalDraft('hitori-room:duet:v1',initial(),validate);
const message = ref(state.value.phase === 'relay-input'
  ? (state.value.relayPrevious.length ? failedRelay : operatorPrompt)
  : '找一位旁边的朋友，把手机轮流交给对方。');
const relayHeading = ref(null), feedbackRevision = ref(0);
const questions=computed(()=>duetRound(state.value.seed).map(id=>duetQuestions.find(q=>q.id===id))),index=computed(()=>Math.min(4,state.value.phase==='a'?state.value.a.length:state.value.b.length)),question=computed(()=>questions.value[index.value]),result=computed(()=>judgeDuet(questions.value,state.value.a,state.value.b)),code=computed(()=>relayCode(state.value.seed,state.value.relayRound));
const relayPapers = computed(() => {
  const papers = [];
  if (state.value.relayPrevious.length) {
    papers.push({ id:'previous', title:'上一次输入 · 未接通', symbols:state.value.relayPrevious.map(id => relaySymbols[id]) });
  }
  papers.push({ id:'current', title:'本次输入', symbols:Array.from({ length:code.value.length }, (_, i) => relaySymbols[state.value.relayInput[i]]) });
  return papers;
});
function begin(){state.value.a=[];state.value.b=[];state.value.phase='a';message.value='先由第一位朋友独立选择。完成后会盖住答案。';}
function answer(choice){if(state.value.phase==='a'){state.value.a.push(choice);if(state.value.a.length===5){state.value.phase='handoff';message.value='第一位的答案已盖好，请把手机交给另一位。';}}else if(state.value.phase==='b'){state.value.b.push(choice);if(state.value.b.length===5){state.value.phase='result';message.value='两个人的选择，都值得好好听见。';recordActivity('duet',`默契问答 · ${result.value.matches} / 5 个相同选择`,`${state.value.seed}:quiz`);}}}
function focusRelay() { nextTick(() => relayHeading.value?.focus()); }
function relayBrief() {
  state.value.relayInput = [];
  state.value.relayPrevious = [];
  state.value.phase = 'relay-brief';
  message.value = relayPrompt;
  focusRelay();
}
function relay() {
  state.value.relayRound = 0;
  state.value.attempts = 0;
  state.value.reviews = 0;
  relayBrief();
}
function coverRelay() {
  state.value.relayInput = [];
  state.value.relayPrevious = [];
  state.value.phase = 'relay-input';
  message.value = operatorPrompt;
  focusRelay();
}
function reviewRelay() {
  state.value.reviews++;
  relayBrief();
}
function check() {
  feedbackRevision.value++;
  const missing = code.value.length - state.value.relayInput.length;
  if (missing) {
    message.value = `还需要输入 ${missing} 个符号。`;
    return;
  }
  state.value.attempts++;
  if (state.value.relayInput.every((symbol, i) => symbol === code.value[i])) {
    state.value.relayPrevious = [];
    state.value.phase = 'relay-result';
    message.value = '接通了！这串提示，被两个人好好地传到了最后。';
    focusRelay();
  } else {
    state.value.relayPrevious = [...state.value.relayInput];
    state.value.relayInput = [];
    message.value = failedRelay;
  }
}
function relayNext() {
  if (state.value.relayRound === 2) {
    state.value.phase = 'relay-finished';
    recordActivity('duet', `三轮提示接力 · ${state.value.attempts} 次接通尝试`, `${state.value.seed}:relay`);
    focusRelay();
  } else {
    state.value.relayRound++;
    relayBrief();
  }
}
function reset(){const names=[...state.value.names];state.value=initial();state.value.names=names;message.value='新的一轮，可以交换角色再试试。';}
</script>
<template><section class="room-panel review-folio duet-room" aria-labelledby="duet-title"><div class="play-heading"><div><p class="play-eyebrow">双人挑战</p><h2 id="duet-title">不同的答案，也能合奏。</h2><p class="room-intro">同屏或传递手机即可玩。默契问答会盖住第一位的选择；提示接力则由一人读提示，另一人操作。</p></div></div>
  <template v-if="state.phase==='intro'"><div class="room-fields"><label v-for="(_,i) in state.names" :key="i" class="room-field">第 {{i+1}} 位朋友<input v-model="state.names[i]" maxlength="12"></label></div><div class="duet-modes"><button id="duet-quiz" type="button" @click="begin"><strong>默契问答</strong><p>各自回答五个关于小屋的问题，最后一起揭晓。</p><small>轮流操作 · 约两分钟 →</small></button><button id="duet-relay" type="button" @click="relay"><strong>提示接力</strong><p>一人记下符号顺序，合上提示，再指导另一人接通。</p><small>三轮合作 · 可交换角色 →</small></button></div></template>
  <div v-else-if="state.phase==='a'||state.phase==='b'" class="duet-question">
    <div class="duet-papers" aria-label="两位朋友的答题纸">
      <div v-for="(name,i) in state.names" :key="i" class="duet-paper" :class="{ writing:(state.phase==='a')===(i===0) }">
        <strong>{{ name }}</strong><small>{{ (state.phase==='a')===(i===0) ? '正在作答' : state.phase==='b' ? '纸面朝下' : '等一等' }}</small>
      </div>
    </div>
    <p class="adventure-kicker">第 {{ index + 1 }} / 5 题</p>
    <h3>{{ question.question }}</h3>
    <div class="duet-options">
      <button v-for="(option,i) in question.options" :key="option" type="button" :data-choice="i" @click="answer(i)">{{ option }}</button>
    </div>
  </div>
  <div v-else-if="state.phase==='handoff'" class="duet-cover">
    <div class="duet-papers" aria-label="答题交接">
      <div class="duet-paper" aria-label="第一位朋友的答题纸已盖住"><strong>{{ state.names[0] }}</strong><small>纸面朝下</small></div>
      <div class="duet-paper writing"><strong>{{ state.names[1] }}</strong><small>轮到你了</small></div>
    </div>
    <button id="duet-handoff" type="button" class="primary" @click="state.phase='b';message='轮到第二位，按自己的心情选就好。'">我是 {{ state.names[1] }}，准备好了</button>
  </div>
  <div v-else-if="state.phase==='result'" class="duet-results">
    <header class="duet-open-heading"><h3>把两张答案展开</h3><strong class="adventure-score">{{ result.matches }} / 5</strong></header>
    <article v-for="(q,i) in questions" :key="q.id" class="duet-question-leaf" :data-match="state.a[i]===state.b[i]">
      <h3>{{ q.question }}</h3>
      <span class="duet-agreement">{{ state.a[i]===state.b[i] ? '同一拍 ✓' : '两种心情' }}</span>
      <div class="duet-pair">
        <div v-for="(name,side) in state.names" :key="side" class="duet-answer">
          <h4>{{ name }}</h4>
          <p>{{ q.options[(side===0 ? state.a : state.b)[i]] || '未选择' }}</p>
        </div>
      </div>
    </article>
    <div class="room-actions"><button type="button" @click="reset">换一组问题</button><button type="button" class="primary" @click="relay">再一起玩提示接力 →</button></div>
  </div>
  <div v-else-if="state.phase==='relay-brief'" class="duet-cover relay-card">
    <p class="adventure-kicker">提示员 · 第 {{ state.relayRound+1 }} / 3 轮</p>
    <h3 ref="relayHeading" tabindex="-1">提示员，先看这张小卡。</h3>
    <p>记住顺序，或一边读一边告诉操作员。<br>合上提示后，符号就会被盖住。</p>
    <div class="relay-code">
      <span v-for="(symbol,i) in code" :key="i" :data-clue-symbol="symbol" :style="{ background:relaySymbols[symbol].color }">
        <strong>{{ relaySymbols[symbol].symbol }}</strong><small>{{ relaySymbols[symbol].label }}</small>
      </span>
    </div>
    <button id="relay-cover" type="button" class="primary" @click="coverRelay">合上提示，交给操作员 →</button>
  </div>
  <div v-else-if="state.phase==='relay-input'" class="relay-console">
    <p class="adventure-kicker">操作员 · 第 {{ state.relayRound+1 }} / 3 轮</p>
    <h3 ref="relayHeading" tabindex="-1">把听见的提示，接到这里。</h3>
    <div class="relay-papers" :class="{ 'has-previous':relayPapers.length > 1 }">
      <section v-for="paper in relayPapers" :key="paper.id" :class="`relay-paper relay-${paper.id}`" :aria-labelledby="`relay-${paper.id}-title`">
        <div class="relay-paper-heading">
          <h4 :id="`relay-${paper.id}-title`">{{ paper.title }}</h4>
          <span v-if="paper.id === 'current'" :aria-label="`已输入 ${state.relayInput.length} 个，共 ${code.length} 个符号`">{{ state.relayInput.length }} / {{ code.length }}</span>
        </div>
        <ol :class="paper.id === 'current' ? 'relay-slots' : 'relay-previous-slots'" class="relay-symbol-row" role="list">
          <li v-for="(symbol,i) in paper.symbols" :key="i" :style="symbol && { '--relay-symbol-color':symbol.color }">
            <b aria-hidden="true">{{ symbol?.symbol || '·' }}</b>
            <small v-if="symbol">{{ symbol.label }}</small>
            <span v-else class="visually-hidden">空</span>
          </li>
        </ol>
      </section>
    </div>
    <p class="relay-feedback room-status" role="status" aria-atomic="true"><span :key="feedbackRevision">{{ message }}</span></p>
    <div class="relay-buttons" role="group" aria-label="输入接力符号">
      <button v-for="symbol in relaySymbols" :key="symbol.id" type="button" :data-symbol="symbol.id" :disabled="state.relayInput.length>=code.length" :style="{ background:symbol.color }" @click="state.relayInput.push(symbol.id)">
        <strong aria-hidden="true">{{ symbol.symbol }}</strong><span>{{ symbol.label }}</span>
      </button>
    </div>
    <div class="room-actions">
      <button id="relay-check" type="button" class="primary" @click="check">检查连接</button>
      <button type="button" :disabled="!state.relayInput.length" @click="state.relayInput.pop()">退回一个</button>
      <button type="button" @click="reviewRelay">请提示员重看一次</button>
    </div>
  </div>
  <div v-else-if="state.phase==='relay-result'" class="adventure-result"><span>✦</span><h3 ref="relayHeading" tabindex="-1">这一串，接通了。</h3><p>换一位提示员，或者继续保持现在的搭档。</p><button id="relay-next" type="button" class="primary" @click="relayNext">{{state.relayRound===2?'看看这次合作的纪念 →':'继续下一轮 →'}}</button></div>
  <div v-else class="adventure-result"><span>✦</span><h3 ref="relayHeading" tabindex="-1">三段提示，一起传到了最后。</h3><p>完成三轮接力，共检查 {{state.attempts}} 次，重看 {{state.reviews}} 次。<br>不必一遍成功，愿意认真听对方说，也是合作的一部分。</p><button type="button" class="primary" @click="reset">交换角色，再玩一次</button></div>
  <div v-if="state.phase!=='intro'" class="play-toolbar"><button type="button" @click="reset">回到双人挑战首页</button></div><p v-if="state.phase !== 'relay-input'" class="room-status" role="status">{{message}}</p><p class="play-footer-note">{{saved?'本轮保存在当前设备，可稍后接着玩。':'浏览器无法保存，本次仍可完成挑战。'}} 本板块为本地轮流操作，不建立网络房间。揭晓前请尊重彼此的选择，不提前看对方的屏幕。</p>
</section></template>
<style scoped>.duet-modes{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:25px}.duet-modes>button{display:flex;flex-direction:column;align-items:start;text-align:left;padding:28px;background:#eadce4;min-height:230px;gap:15px}.duet-modes>button:nth-child(2){background:#dfe4dc}.duet-modes>button>span{font:10px monospace;letter-spacing:2px}.duet-modes strong{font-size:27px}.duet-modes p{font-size:13px;margin:0}.duet-modes small{font-size:11px}.duet-question,.duet-cover,.relay-console{padding:30px;background:#f0e5dc;border:1px solid #cfb5c3}.duet-question h3,.duet-cover h3,.relay-console h3{font-size:26px;margin:18px 0}.duet-options{display:grid;gap:12px;margin-top:24px}.duet-options button{display:flex;justify-content:start;text-align:left;gap:20px;padding:18px}.duet-options button>span:first-child{font:11px monospace;color:#a67b94}.duet-options button>span:last-child{margin-left:auto}.duet-cover{text-align:center;min-height:300px}.duet-cover>span{font-size:50px;color:#ad7b98}.duet-cover p{font-size:14px;line-height:2}.duet-results article{padding:20px 0;border-bottom:1px solid #d6c1ca}.duet-results article h3{font-size:16px}.duet-results article>div{display:flex;gap:10px;flex-direction:column;font-size:13px}.duet-results article strong{font-size:11px;color:#a0718f}
.relay-code { display:flex; justify-content:center; flex-wrap:wrap; gap:10px; margin:26px 0; }
.relay-code>span { display:flex; flex-direction:column; padding:14px 8px; align-items:center; color:#56425a; }
.relay-code strong { font-size:32px; }
.relay-code small { font-size:10px; }
@media(max-width:600px) {
  .duet-modes { grid-template-columns:1fr; gap:15px; }
  .duet-modes>button { min-height:180px; padding:22px; }
  .duet-question,.duet-cover { padding:19px; }
  .duet-question h3,.duet-cover h3 { font-size:22px; }
  .relay-code>span { padding:10px 6px; }
  .relay-code { gap:7px; }
}

.duet-room .duet-question,.duet-room .duet-cover,.duet-room .relay-console { color:#543a4d; background:#f3e2cf; padding:clamp(12px,2.5vw,22px); border:1px solid #bc9bab; }
.duet-room .duet-papers { padding:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; max-width:635px; margin:0 auto 12px; align-items:stretch; }
.duet-room .duet-paper { display:flex; flex-direction:column; gap:5px; min-width:0; justify-content:center; min-height:77px; padding:8px; border:1px solid #92738a; box-shadow:2px 3px #b18296; background:#e3ced8; color:#4d394f; text-align:center; }
.duet-room .duet-paper.writing { background:#fff3db; border-color:#9f7b70; box-shadow:2px 3px #ccb39c; }
.duet-paper small { font-size:11px; }
.duet-room .duet-options button { text-align:left; padding:8px; min-width:0; line-height:1.55; overflow-wrap:anywhere; }
.duet-room .duet-open-heading { display:flex; align-items:baseline; gap:10px; justify-content:space-between; border-bottom:2px solid #a27b89; background:#f2ddca; padding:9px 14px; }
.duet-room .duet-open-heading h3 { margin:0; }
.duet-open-heading .adventure-score { font-size:clamp(26px,5vw,42px); white-space:nowrap; }
.duet-room .duet-results .duet-question-leaf { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:5px 8px; padding:10px 0 12px; border-bottom:1px solid #c1a4a9; }
.duet-room .duet-question-leaf h3 { margin:0; font-size:clamp(14px,2.5vw,18px); }
.duet-agreement { color:#6d4b60; font-size:11px; flex:none; }
.duet-room .duet-results .duet-pair { grid-column:1/-1; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; position:relative; }
.duet-answer { position:relative; min-width:0; padding:9px; border:1px solid #c1a4a9; background:#fff4e1; overflow-wrap:anywhere; }
.duet-answer:nth-child(2) { background:#f1e0e4; }
.duet-answer h4 { margin:0 0 8px; color:#75526a; font-size:11px; }
.duet-answer p { margin:0; font-size:14px; line-height:1.6; }
.duet-question-leaf[data-match=true] .duet-answer:first-child::after { content:''; position:absolute; width:19px; height:8px; border-bottom:2px solid #8f5275; border-radius:50%; bottom:12px; right:-19px; }
.duet-room .relay-code>span { clip-path:polygon(0 0,100% 0,100% 42%,93% 50%,100% 58%,100% 100%,0 100%,0 58%,7% 50%,0 42%); border:1px solid #a48192; }
.duet-room .relay-code>span { min-width:0; flex:0 1 84px; min-height:68px; }
.duet-room [tabindex='-1'] { scroll-margin-top:114px; }
.duet-room [tabindex='-1']:focus-visible { outline:2px solid #704960; outline-offset:3px; }
.duet-room .relay-console h3 { margin:4px 0 12px; font-size:clamp(1.15rem,2.6vw,1.6rem); }
.relay-papers { display:grid; gap:8px; }
.relay-papers.has-previous { grid-template-columns:repeat(2,minmax(0,1fr)); }
.relay-paper { min-width:0; padding:7px 9px 9px; border:1px solid #b39498; background:#fff8e9; }
.relay-previous { background:#f1e3cf; }
.relay-paper-heading { display:flex; justify-content:space-between; flex-wrap:wrap; align-items:baseline; gap:2px 8px; margin-bottom:6px; border-bottom:1px dashed #b89d98; padding-bottom:4px; }
.relay-paper-heading h4 { margin:0; font-size:.875rem; }
.relay-paper-heading span { font:.75rem var(--mono,monospace); }
.relay-symbol-row { display:flex; flex-wrap:wrap; align-items:stretch; gap:4px; margin:0; padding:0; list-style:none; }
.relay-symbol-row li { flex:1 0 min(2.75rem, 100%); max-width:4.25rem; min-width:0; min-height:46px; display:grid; align-content:center; justify-items:center; padding:2px; border:1px solid #b191a1; border-top:4px solid var(--relay-symbol-color,#d0b6ae); background:#fffaf1; color:#442d43; text-align:center; overflow-wrap:anywhere; }
.relay-symbol-row b { font:1.44rem/1.1 system-ui,sans-serif; }
.relay-symbol-row small { font-size:.65625rem; line-height:1.35; }
.relay-console .relay-feedback { margin:8px 0; color:#613648; font-size:.875rem; line-height:1.55; }
.relay-buttons { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
.duet-room .relay-buttons>button { display:flex; justify-content:center; align-items:center; flex-wrap:wrap; gap:2px 7px; min-height:48px; padding:4px 6px; color:#442d43; line-height:1.3; font-size:.8125rem; }
.relay-buttons strong { font:1.55rem system-ui,sans-serif; }
.relay-console .room-actions { gap:6px; margin-top:8px; }
.relay-console .room-actions>button { min-height:44px; }
.relay-console button:focus-visible { outline:2px solid #704960; outline-offset:2px; }
@media(max-width:760px) {
  .relay-papers.has-previous { grid-template-columns:minmax(0,1fr); gap:5px; }
  .relay-buttons { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
@media(max-width:600px) {
  .duet-room .relay-code { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); }
  .duet-room .relay-code>span { padding-inline:3px; }
  .duet-room .duet-results .duet-pair { gap:14px; }
  .duet-question-leaf[data-match=true] .duet-answer:first-child::after { width:15px; right:-15px; }
}
</style>
