<template>
  <!-- A single screen-printed layer between the curtain and the musicians. -->
  <svg class="backline" viewBox="0 0 960 340" fill="none" stroke="currentColor" aria-hidden="true">
    <g fill="#120f19" stroke-width="3">
      <path d="M24 298h912l24 29H0z"/><path d="M0 327h960v12H0z"/>
      <path d="M270 283h420l21 33H249z"/>
      <path d="M32 306h149m563 0h189M255 323h435" stroke-width="1"/>
    </g>
    <!-- Two amp stacks, vent cloth, control strips and patch leads. -->
    <g v-for="side in [0,1]" :key="side" :transform="side ? 'translate(960 0) scale(-1 1)' : undefined">
      <g transform="translate(49 145) skewY(4)">
        <rect width="174" height="154" rx="6" fill="#140f1c" stroke-width="3"/>
        <rect x="6" y="31" width="162" height="116" rx="3" fill="#251d27"/>
        <path v-for="n in 16" :key="n" :d="`M9 ${32+n*6.8}h156`" opacity=".28" stroke-width="2"/>
        <rect x="7" y="9" width="160" height="13" rx="2" fill="currentColor" opacity=".55"/>
        <path d="M17 16h101" stroke="#0e0b13" stroke-width="7" stroke-dasharray="5 8"/>
        <circle cx="152" cy="16" r="4" fill="#ff8362"/>
        <path d="M53 53h68l-8 13H45z" fill="currentColor" stroke="none"/>
        <path d="M129 16c-8 50 74 6 60 86s16 47 19 72" stroke="#090810" stroke-width="5"/>
      </g>
      <path d="M56 137h149v15M88 131v-6h66v9" stroke-width="4"/>
    </g>
    <!-- Stands, cymbals, toms and a star on the kick drum. -->
    <g stroke-width="4">
      <path d="M334 64v234m-38 6 38-51 35 51m239-176v173m-37-1 37-54 39 55M593 134l66-91m1 101v156m-24-4 24-33 21 34M457 177v-77h51v86"/>
      <g fill="currentColor">
        <path d="M243 62q62 4 83 12 12-9 20 4 38 10 71 28-99-16-174-44Zm315 35q45-35 89-45 6-14 18-5l81-17q-72 38-188 67Z"/>
        <path d="M611 150q54-17 103-4l-103 6m4 5 96-4" stroke-width="3"/>
      </g>
      <g fill="#211626" stroke-width="3">
        <path d="M336 180h78v79h-78zm-1 9h79m-79 61h79m-67-61v61m56-61v61m-61 9-5 40m70-40 5 40"/>
        <path d="M545 172h82v38h-82zm0 8h82m-82 22h82m-61-22v22m42-22v22"/>
        <path d="m388 114 80 13-11 61-81-13zm5 8 70 12m-62-11-8 46m57-38-8 46m52-50 81-10 7 62-80 9zm6 6 71-9m-55 8 5 43m36-48 6 43"/>
        <circle cx="480" cy="231" r="84"/>
        <circle cx="480" cy="231" r="75" fill="#100d18" stroke-width="2"/>
        <circle cx="480" cy="231" r="80" stroke-dasharray="6 30" stroke-width="7"/>
      </g>
      <path d="m499 179-2 35 37 4-37 16 5 35-23-24-48 35 31-49-24-15 34-2z" stroke="none" fill="currentColor"/>
      <circle cx="520" cy="274" r="8" fill="#0a0710" stroke-width="2"/>
    </g>
  </svg>
</template>

<style scoped>
.backline {
  position:absolute; left:50%; bottom:calc(var(--light-floor) + 6%);
  width:min(78%, 134cqh); translate:-50%; pointer-events:none;
  color:var(--rim); opacity:.82;
  transition:color var(--light-fade);
}
@media(max-width:600px) {
  .backline { width:min(114%, 128cqh); }
}
</style>
