import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
import { useInteractionAudio } from './useInteractionAudio.js';
import { useSoundPreferences } from './useSoundPreferences.js';

export function useChord() {
  const { preferences, effective } = useSoundPreferences();
  const gain = effective('effects');
  const { enabled, play: playSound, stop } = useInteractionAudio('theater-chord');
  const silentReason = computed(() => {
    if (preferences.muted) return '总静音已开启';
    if (!preferences.effectsEnabled) return '音效已关闭';
    if (!gain.value) return '音效音量为零';
    return '';
  });
  const playing = ref(false), stroke = ref(0), feedback = ref('');
  const message = computed(() => {
    if (feedback.value) return feedback.value;
    if (silentReason.value) return silentReason.value + '，可以静音练习。';
    if (!enabled.value) return '已记住上次设置，拨弦时恢复音效。';
    return '音效已开启，轻拨听一声和弦。';
  });
  let timer;
  function pause() {
    clearTimeout(timer);
    stop();
    playing.value = false;
    feedback.value = '';
  }
  async function play() {
    pause();
    if (document.hidden) return;
    const token = ++stroke.value;
    playing.value = true;
    timer = setTimeout(pause, 1800);
    if (silentReason.value) {
      feedback.value = silentReason.value + '，已静音扫弦。';
      return;
    }
    const success = await playSound('chord');
    if (token !== stroke.value || !playing.value) return;
    feedback.value = success ? 'Em 和弦响起。' : '和弦暂时无法播放，请再试一次。';
  }
  function hidden() { if (document.hidden) pause(); }
  watch(silentReason, pause);
  onMounted(() => document.addEventListener('visibilitychange', hidden));
  onUnmounted(() => { pause(); document.removeEventListener('visibilitychange', hidden); });
  return { playing, stroke, message, play };
}
