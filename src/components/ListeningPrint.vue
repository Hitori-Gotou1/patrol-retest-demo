<script setup>
defineProps({ songId: { type: String, required: true } });
</script>

<template>
  <!-- 导听内页上的四幅双色小画，曲号与歌名由旁边的文字提供。 -->
  <svg viewBox="0 0 88 88" fill="none" stroke="currentColor" aria-hidden="true" class="listening-print">
    <template v-if="songId === 'seishun-complex'">
      <circle cx="42" cy="42" r="31" fill="#fff6de" stroke="none"/>
      <path d="M-8 36 96 92M-6 23 94 76M3 15l94 50" stroke-width="2"/>
      <path d="M14 83 46 4h21L45 35l30-8-49 60 15-36Z" fill="currentColor"/>
      <path d="m27 65 15-23 18-5-20 23 7-13Z" fill="var(--song-color)" stroke="none"/>
      <path d="M12 12v14m-7-7h14M77 46v11m-6-5h12" stroke-width="3"/>
    </template>
    <template v-else-if="songId === 'guitar-loneliness-blue-planet'">
      <circle cx="44" cy="46" r="27" fill="currentColor"/>
      <circle cx="39" cy="40" r="22" fill="#fff6de" stroke="none"/>
      <path d="M18 41q3-14 14-19l12 9-5 5 7 3-5 5-9-5-8 6ZM50 55l3-13 9 2-6 9Z" fill="var(--song-color)" stroke="none"/>
      <ellipse cx="44" cy="46" rx="46" ry="11" transform="rotate(-28 44 46)" stroke-width="2"/>
      <path d="M10 17v10m-5-5h10M66 5v16m-8-8h16M73 63v12m-6-6h12" stroke-width="2"/>
      <circle cx="15" cy="79" r="3" fill="currentColor"/>
    </template>
    <template v-else-if="songId === 'that-band'">
      <path d="M0 63 88 20v54L0 84Z" fill="#fff6de" stroke="none"/>
      <g transform="rotate(-9 44 44)">
        <rect x="10" y="20" width="68" height="55" rx="3" fill="currentColor"/>
        <path d="M34 21v-5h20v5" stroke-width="4"/>
        <path d="M15 32h58v36H15Z" fill="var(--song-color)"/>
        <path v-for="n in 6" :key="n" :d="'M17 '+(29+n*6)+'h54'" stroke-opacity=".42"/>
        <path d="M19 26h8m19 0h24" stroke="var(--song-color)" stroke-dasharray="3 3" stroke-width="3"/>
        <path d="M31 59V42m6 19V38m7 17V45m7 18V36m6 22V42" stroke-width="3"/>
      </g>
      <path d="m9 17-6-6m14 3-2-9m60 2 5-6m-2 13 9-3" stroke-width="2"/>
    </template>
    <template v-else>
      <path d="M0 0h88v66L0 84Z" fill="currentColor"/>
      <path d="M13 36 38 16l12 25 26-20" stroke="var(--song-color)" stroke-width="2"/>
      <path v-for="[x,y] in [[13,36],[38,16],[50,41],[76,21]]" :key="x" :transform="'translate('+x+' '+y+')'" d="M0-9 2-2 8 0 2 2 0 9-2 2-8 0-2-2Z" fill="#fff6de" stroke="none"/>
      <path d="M6 9h2m48 5h2m10 29h2M31 38h2M16 51h2" stroke-width="2" stroke="#fff6de"/>
      <path d="M0 66h8v-6h13v9h5V56h10v6h12v-7h15v8h6v-7h5V45h11v16h3v27H0Z" fill="var(--song-color)" stroke="none"/>
      <path d="M-8 54q42 16 103-14M-8 46q42 16 103-14" stroke="var(--song-color)"/>
      <path d="M74 34v51M67 37h14" stroke="#fff6de" stroke-width="2"/>
    </template>
    <rect x=".5" y=".5" width="87" height="87" stroke-opacity=".32"/>
  </svg>
</template>

<style scoped>
.listening-print { width: 100%; display: block; color: #342736; background: var(--song-color); }
</style>
