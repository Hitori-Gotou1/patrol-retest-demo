<script setup>
import members from '../data/characters.json' with { type: 'json' };
import { assetUrl } from '../data/site.js';

defineEmits(['returnToDeck']);
</script>

<template>
  <div class="cinema-closing">
    <p>即使步伐很小，<br>也有正在前进的声音。</p>
    <div class="walk-home" aria-hidden="true">
      <svg viewBox="0 0 600 180" preserveAspectRatio="none" fill="currentColor">
        <path d="M0 159V99h20V88h26v11h29V63h47v35h42V82h40v15h23V65h12v24h60V47h40v60h43V86h42V68h42v33h81V63h44v96Z" opacity=".45"/>
        <path d="M0 175v-44h54v-17h31V82h41v17h33v-9h26v38h51v-23h36v16h63V91h50v-8h23v44h80V97h34V71h54v20h24v84Z"/>
        <path d="M15 140h31m65-29h36M96 92h21m382 16h19m13-26h36m-23 14h22m-22 13h55m-71 15h71" stroke="#ffdc9c" stroke-width="5" stroke-dasharray="7 4"/>
        <path d="M85 151V26m-15 6h31m-31 8h31M510 158V14m-23 7h43m-43 9h43" stroke="currentColor" stroke-width="5"/>
        <path d="M-20 56Q33 50 85 32Q303 75 510 21Q555 27 620 27M-20 66Q55 53 85 40Q303 85 510 30Q566 46 620 42" stroke="currentColor" stroke-width="2" fill="none"/>
        <path d="M0 155h600v25H0Z" fill="#211b29"/>
        <path d="M0 155h600" stroke="#f5ceb4" stroke-width="2"/>
        <path d="M56 8l2 8 8 2-8 2-2 8-2-8-8-2 8-2ZM552 45l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM206 15l1 5 6 1-6 1-1 5-1-5-6-1 6-1Z" fill="#ffeacb"/>
      </svg>
      <div class="quartet">
        <img v-for="member in members" :key="member.id" :src="assetUrl(member.thumbnail)" alt=""
          :width="member.thumbnailSize.width" :height="member.thumbnailSize.height" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="closing-actions">
      <button type="button" @click="$emit('returnToDeck')">回到放映台 ↑</button>
      <RouterLink :to="{path:'/',hash:'#home'}">回到开场 ↑</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.cinema-closing {
  --sky: #453449;
  --dusk: #ed9d77;
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: 43% 1fr;
  gap: 10px 0;
  margin-top: 16px;
  padding-block: clamp(16px, 2vw, 24px);
  padding-left: clamp(22px, 3.5vw, 50px);
  color: var(--room-console-ink);
  background: var(--room-console);
  border: 1px solid var(--room-console-edge);
}
[data-mood="rain"] .cinema-closing { --sky: #32324c; --dusk: #888cce; }
[data-mood="stage"] .cinema-closing { --sky: #473053; --dusk: #d981a5; }
.cinema-closing p {
  margin: 0;
  max-width: none;
  font: 700 clamp(1.16rem, 2vw, 1.65rem)/1.5 var(--room-serif);
  letter-spacing: .05em;
}
.walk-home {
  position: absolute;
  z-index: -1;
  inset: 0 0 0 auto;
  width: 62%;
  color: #35283d;
  background: linear-gradient(var(--sky), var(--dusk) 85%);
  mask-image: linear-gradient(90deg, transparent, #000 25%);
}
.walk-home svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.quartet { display: flex; align-items: end; position: absolute; inset: 12% 14% 10% 18%; }
.quartet img { width: 25%; height: 100%; object-fit: contain; object-position: bottom; }
.quartet img:nth-child(2) { width: 29%; margin-inline: -2%; }
.closing-actions { grid-column: 1; display: flex; flex-wrap: wrap; gap: 8px; }
.closing-actions :is(a, button) {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  min-height: 44px;
  padding: 0 .95rem;
  margin: 0;
  font-size: .875rem;
  border: 1px solid var(--room-console-top);
}
.closing-actions button { background: var(--room-berry-light); border-color: transparent; color: #361e31; font-weight: 700; }
.closing-actions :is(a, button):hover { background: var(--room-paper); color: var(--room-ink); }
.closing-actions :focus-visible { outline-color: var(--room-berry-light); }
@media (max-width: 700px) {
  .cinema-closing { grid-template-columns: 1fr; gap: 0; padding: 0; margin-top: 16px; }
  .walk-home { position: relative; width: 100%; height: clamp(84px, 28vw, 124px); mask-image: none; grid-row: 1; }
  .quartet { inset-inline: 14% 12%; }
  .cinema-closing p { padding: 6px 8px 10px; font-size: clamp(.8rem, 3.8vw, 1rem); text-align: center; letter-spacing: 0; text-wrap: balance; }
  .cinema-closing br { display: none; }
  .closing-actions { justify-content: center; padding-bottom: 14px; }
}
</style>
