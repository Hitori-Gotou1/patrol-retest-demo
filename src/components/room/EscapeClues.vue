<script setup>
import { computed, ref } from 'vue';

const props = defineProps({ view: { type:String, required:true } });
const matchedColor = ref('');
const compared = computed(() => props.view === 'compare');
const swatches = {
  pink: { name:'粉', color:'#e5a0ba', member:'一里', number:2 },
  yellow: { name:'黄', color:'#e5c67c', member:'虹夏', number:4 },
  blue: { name:'蓝', color:'#99b9d4', member:'凉', number:1 },
  red: { name:'红', color:'#d9918b', member:'喜多', number:3 }
};
const papers = [
  {
    id:'poster', heading:'STARRY · 彩排海报背面', title:'灯光依次走过四种颜色',
    order:['pink','yellow','blue','red'], value:'member', note:'这像是储物箱密码的读取顺序。'
  },
  {
    id:'ticket', heading:'STARRY · 排练票根背面', title:'灯色与号码',
    order:['blue','red','pink','yellow'], value:'number', note:'可以按海报里的顺序读票根。'
  }
];
const visiblePapers = computed(() => compared.value ? papers : papers.filter(paper => paper.id === props.view));

function match(color) {
  if (compared.value) matchedColor.value = matchedColor.value === color ? '' : color;
}
</script>

<template>
  <div class="escape-documents">
    <div class="clue-papers" :class="{ 'is-compared': compared }">
      <article v-for="paper in visiblePapers" :key="paper.id" :class="'clue-' + paper.id">
        <div v-if="paper.id === 'poster'" class="tape" aria-hidden="true"></div>
        <header><p>{{ paper.heading }}</p><h3>{{ paper.title }}</h3></header>
        <ol class="clue-colors" :aria-label="paper.title">
          <li v-for="color in paper.order" :key="color">
            <component :is="compared ? 'button' : 'span'" class="clue-swatch"
              :type="compared ? 'button' : undefined" :aria-pressed="compared ? matchedColor === color : undefined"
              :data-clue-color="color" :style="{ '--clue-color': swatches[color].color }" @click="match(color)">
              <span class="clue-color-name"><i aria-hidden="true"></i>{{ swatches[color].name }}</span> <strong>{{ swatches[color][paper.value] }}</strong>
            </component>
          </li>
        </ol>
        <p>{{ paper.note }}</p>
      </article>
    </div>
  </div>
</template>

<style scoped>
.escape-documents { container-type:inline-size; min-width:0; }
.clue-papers { display:grid; gap:14px; }
.clue-poster,.clue-ticket { position:relative; min-width:0; color:#382a35; padding:clamp(10px,3.5cqi,17px); }
.clue-poster { background:#f8e2c8; border:1px solid #b98d90; box-shadow:3px 4px #b896a3; }
.clue-ticket { --swatch-paper:#f9f7e9; background:#e6e7d0; border:1px solid #9a9983; border-inline:4px dotted #94868b; }
.tape { position:absolute; width:46px; height:17px; transform:rotate(-14deg); left:3px; top:-6px; background:#c9ad91b0; }
.clue-papers header { border-bottom:1px solid #927880; padding-bottom:8px; }
.clue-papers h3 { margin:0; color:inherit; font-size:1.1rem; }
.clue-papers p { font-size:.8125rem; line-height:1.55; margin:7px 0 0; }
.clue-colors {
  display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,max(44px,3.45rem)),1fr));
  gap:6px; list-style:none; padding:0; margin:12px 0;
}
.clue-swatch,.clue-papers button.clue-swatch {
  position:relative; display:grid; place-content:center; justify-items:center; gap:3px;
  width:100%; min-height:56px; padding:11px 4px 5px; border:1px solid #a68a8e;
  color:#312433; background:var(--swatch-paper,#fff7e8); font:inherit; line-height:1.25; text-align:center;
  transform:none; transition:none;
}
.clue-swatch::before { content:''; position:absolute; inset:0 0 auto; height:6px; background:var(--clue-color); }
.clue-color-name { display:flex; align-items:center; gap:5px; font-size:.875rem; font-weight:750; }
.clue-color-name i { width:.65rem; height:.65rem; display:block; background:currentColor; }
[data-clue-color="pink"] i { border-radius:50%; }
[data-clue-color="yellow"] i { clip-path:polygon(50% 0,100% 100%,0 100%); }
[data-clue-color="red"] i { transform:rotate(45deg) scale(.78); }
.clue-poster strong { font-size:.9375rem; }
.clue-ticket strong { font:750 1.55rem/1 var(--mono,monospace); }
.clue-papers button.clue-swatch[aria-pressed="true"] { box-shadow:inset 0 0 0 3px #312433; border-color:#312433; }
.clue-papers button.clue-swatch[aria-pressed="true"]::before { inset:2px 2px auto; }
.clue-papers button.clue-swatch:focus-visible { outline:2px solid #853475; outline-offset:2px; z-index:1; }
@container (min-width:574px) {
  .clue-papers.is-compared { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
</style>
