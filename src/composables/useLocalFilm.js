import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';

function durationLabel(seconds) {
  if (!Number.isFinite(seconds)) return '时长未知';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const pad = n => String(n).padStart(2, '0');
  return (hours ? hours + ':' : '') + pad(Math.floor(total / 60) % 60) + ':' + pad(total % 60);
}

export function useLocalFilm() {
  const video = ref(null), fileInput = ref(null), chooseButton = ref(null);
  const film = shallowRef(null), videoStatus = ref('');
  let cancelProbe;

  function pauseVideo() { video.value?.pause(); }
  function hidden() { if (document.hidden) pauseVideo(); }
  function release() {
    pauseVideo();
    if (film.value) URL.revokeObjectURL(film.value.url);
    film.value = null;
  }
  function selectFile({ target }) {
    const file = target.files?.[0];
    target.value = '';
    if (!file) return;
    cancelProbe?.();
    if (!file.type.startsWith('video/') && !/\.(mp4|webm|ogv|mov|m4v)$/i.test(file.name)) {
      videoStatus.value = '请选择 MP4 或 WebM 等视频文件。';
      return;
    }
    const probe = document.createElement('video');
    const url = URL.createObjectURL(file);
    videoStatus.value = '正在读取视频…';
    function detach() {
      cancelProbe = undefined;
      probe.removeEventListener('loadedmetadata', ready);
      probe.removeEventListener('error', failed);
      probe.removeAttribute('src');
      probe.load();
    }
    function discard() {
      detach();
      URL.revokeObjectURL(url);
    }
    function failed() {
      discard();
      videoStatus.value = '无法读取视频信息，请选择浏览器支持的 MP4 或 WebM 文件。';
    }
    function ready() {
      const { videoWidth: width, videoHeight: height, duration } = probe;
      if (!width || !height) return failed();
      detach();
      release();
      film.value = { url, title: file.name, width, height, duration: durationLabel(duration) };
      videoStatus.value = '';
    }
    // The current player and its playback position stay untouched until commit.
    cancelProbe = discard;
    probe.preload = 'metadata';
    probe.addEventListener('loadedmetadata', ready);
    probe.addEventListener('error', failed);
    probe.src = url;
  }
  async function endFilm() {
    cancelProbe?.();
    release();
    videoStatus.value = '';
    await nextTick();
    chooseButton.value?.focus();
  }
  onMounted(() => {
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', pauseVideo);
  });
  onBeforeUnmount(() => {
    cancelProbe?.();
    release();
    document.removeEventListener('visibilitychange', hidden);
    window.removeEventListener('pagehide', pauseVideo);
  });
  return { video, fileInput, chooseButton, film, videoStatus, selectFile, endFilm, pauseVideo };
}
