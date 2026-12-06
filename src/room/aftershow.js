export const aftershowDraftKey = 'hitori-room:aftershow:v1';
export const inkOrder = ['pink', 'yellow', 'blue', 'red'];
export const aftershowViews = ['audience', 'guitar', 'drums', 'wing'];
export const aftershowPhases = ['stage', 'press', 'train'];
export const titleLimit = 18;
export const offsetLimit = 18;

export const aftershowMoments = ['灯光还没亮满', '鞋尖轻轻点地', '所有人吸一口气', '下一拍就要落下', '一拍没有落下', '鼓棒给出提示', '两个人接住节奏', '四个人一起落下'];
export const aftershowSceneDescriptions = {
  audience: [
    '四个人站在同一束暖光里。', '台前的鞋尖先挪了半步。', '她们把乐器举到同一条线上。', '四个人都在等第一个和弦。',
    '一里的手先停住，其余三个人也把这一拍留空。', '靠后的虹夏抬起鼓棒，其他人仍然留着那一拍。', '凉和喜多先把身体转向鼓声。', '拨弦、鼓面和麦克风在同一个瞬间接上。'
  ],
  guitar: [
    '指尖捏着粉色拨片，离琴弦还有一点距离。', '鞋尖在地板上点过一下，拨片还没有碰到弦。', '前臂抬起时，六根弦在灯下各有一条线。', '拨片几乎贴上第一根弦。',
    '拨片停在弦外，弦依然是直的。', '听到鼓棒的提示，手腕放下来一点。', '一里的拇指松开了刚才一直捏紧的拨片。', '拨片划过琴弦，六条亮线一起颤了一下。'
  ],
  drums: [
    '鼓棒悬在鼓面上，镲片还没有晃动。', '右鼓棒略低，用手腕默默数拍。', '两支鼓棒一高一低，预备把合奏带进来。', '棒尖缩短了和鼓面的距离。',
    '左棒停下来，虹夏把落点留给一里。', '左鼓棒抬高，右棒斜向镲片，把下一拍给大家看。', '右棒回到鼓面上方，左手开始跟进。', '鼓面上的圈和镲片一起振开。'
  ],
  wing: [
    '幕布挡住半个舞台，凉和喜多站在光的边缘。', '音箱边只看得见一里的鞋尖挪了挪。', '喜多把身体侧向凉，留出一点位置。', '两人的肩膀朝向台前，眼睛还看着自己的位置。',
    '远处的一里停了，凉把眼睛移向喜多。', '帘边看得见虹夏举手，凉和喜多还没有转回去。', '两人隔着音箱对看了一眼，才一同朝向台前。', '她们一同转回，边幕外的四个人接成一拍。'
  ]
};

function bounded(value, min, max, fallback = 0) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
}

function validView(view) {
  return aftershowViews.includes(view) ? view : 'audience';
}

export function plateOffset(value) {
  return { x: bounded(value?.x, -offsetLimit, offsetLimit), y: bounded(value?.y, -offsetLimit, offsetLimit) };
}

export function aftershowTitle(value) {
  return typeof value === 'string' ? Array.from(value.replace(/[\n\r\t]/g, ' ')).slice(0, titleLimit).join('') : '';
}

export function newPoster(view = 'audience', beat = 8) {
  return {
    view, beat, title: '', impressions: [],
    offsets: Object.fromEntries(inkOrder.map(ink => [ink, plateOffset()])),
    activeInk: inkOrder[0]
  };
}

export const defaultTrainPoster = {
  ...newPoster(),
  title: '散场以后',
  impressions: inkOrder.map(ink => ({ ink, ...plateOffset() }))
};

export const defaultAftershowDraft = {
  version: 1, phase: 'stage', view: 'audience', beat: 1,
  poster: newPoster(), selectedFrame: null, trainMemento: null, progress: 0, flipped: false
};

function validatePoster(source) {
  const poster = newPoster(validView(source?.view), bounded(source?.beat, 1, 8, 8));
  poster.title = aftershowTitle(source?.title);
  if (inkOrder.includes(source?.activeInk)) poster.activeInk = source.activeInk;
  for (const ink of inkOrder) poster.offsets[ink] = plateOffset(source?.offsets?.[ink]);
  const seen = new Set();
  if (Array.isArray(source?.impressions)) {
    for (const layer of source.impressions) {
      if (!inkOrder.includes(layer?.ink) || seen.has(layer.ink)) continue;
      poster.impressions.push({ ink: layer.ink, ...plateOffset(layer) });
      seen.add(layer.ink);
      if (seen.size === inkOrder.length) break;
    }
  }
  return poster;
}

function validFrame(frame) {
  return aftershowViews.includes(frame?.view) && Number.isInteger(frame?.beat) && frame.beat >= 1 && frame.beat <= 8
    ? { view: frame.view, beat: frame.beat }
    : null;
}

export function chooseTrainMemento({ poster, selectedFrame }) {
  if (poster.impressions.length) return { kind: 'printed', poster: validatePoster(poster) };
  if (selectedFrame) return { kind: 'storyboard', ...selectedFrame };
  return { kind: 'display' };
}

function validateTrainMemento(source) {
  if (source?.kind === 'display') return { kind: 'display' };
  if (source?.kind === 'storyboard') {
    const frame = validFrame(source);
    if (frame) return { kind: 'storyboard', ...frame };
  }
  if (source?.kind === 'printed') {
    const poster = validatePoster(source.poster);
    if (poster.impressions.length) return { kind: 'printed', poster };
  }
  return null;
}

export function validateAftershowDraft(draft) {
  const poster = validatePoster(draft?.poster);
  const phase = aftershowPhases.includes(draft?.phase) ? draft.phase : 'stage';
  const view = validView(draft?.view);
  const beat = bounded(draft?.beat, 1, 8, 1);
  let selectedFrame = validFrame(draft?.selectedFrame);
  if (draft?.selectedFrame === undefined) {
    // 旧存档没有主动选择标记，只有非默认机位或拍数能确认曾选过镜头。
    if (view !== 'audience' || beat !== 1) selectedFrame = { view, beat };
    else if (poster.view !== 'audience' || poster.beat !== 8) selectedFrame = { view: poster.view, beat: poster.beat };
  }
  const progress = bounded(draft?.progress, 0, 100);
  const trainMemento = validateTrainMemento(draft?.trainMemento)
    ?? (phase === 'train' ? chooseTrainMemento({ poster, selectedFrame }) : null);
  return {
    version: 1, phase, view, beat, poster, selectedFrame, trainMemento,
    progress, flipped: progress === 100 && draft?.flipped === true
  };
}

export function nextUnprintedInk(poster) {
  const stamped = new Set(poster.impressions.map(layer => layer.ink));
  const currentIndex = inkOrder.indexOf(poster.activeInk);
  const ordered = [...inkOrder.slice(currentIndex + 1), ...inkOrder.slice(0, currentIndex + 1)];
  return ordered.find(ink => !stamped.has(ink)) ?? poster.activeInk;
}
