export const svgLabelFont = 'sans-serif';

const graphemes = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
  : null;
let paint;

const splitGraphemes = text => graphemes ? Array.from(graphemes.segment(text), part => part.segment) : Array.from(text);

function labelMeasurer(fontSize, fontFamily, fontWeight = 400) {
  paint ??= document.createElement('canvas').getContext('2d');
  paint.font = fontWeight + ' ' + fontSize + 'px ' + fontFamily;
  return value => paint.measureText(value).width;
}

export function layoutSvgLabel(text, width, fontSize) {
  const measure = labelMeasurer(fontSize, svgLabelFont);
  let widest = measure(text);
  let lines = [text];
  if (widest <= width) return { lines, fontSize };

  // Measure both rows so a break preserves the whole label and fits the available width.
  const glyphs = splitGraphemes(text);
  let left = '';
  for (let i = 1; i < glyphs.length; i++) {
    left += glyphs[i - 1];
    const right = text.slice(left.length);
    const rowWidth = Math.max(measure(left), measure(right));
    if (rowWidth < widest) {
      widest = rowWidth;
      lines = [left, right];
    }
  }
  return { lines, fontSize: Math.min(fontSize, fontSize * width / widest) };
}

const closingPunctuation = /^[，。！？、；：）」』】》〉〕…,.!?;:%)\]}]/u;
const openingPunctuation = /[（「『【《〈〔(\[{]$/u;
const phraseEnd = /[，。！？、；：,.!?;:]$/u;

export function layoutPhotoCaption(text, fontFamily) {
  return layoutPosterTitle(text, 640, 30, fontFamily, 600, 2);
}

export function layoutPosterTitle(text, width, fontSize, fontFamily, fontWeight, maxLines = 3) {
  const title = text.trim();
  const measure = labelMeasurer(fontSize, fontFamily, fontWeight);
  const fullWidth = measure(title);
  if (fullWidth <= width) return { lines:[title], fontSize };

  const cuts = [];
  let cursor = 0;
  for (const glyph of splitGraphemes(title)) {
    cursor += glyph.length;
    if (cursor < title.length) cuts.push(cursor);
  }
  const candidates = [];
  function consider(boundaries) {
    const lines = boundaries.map((end, index) => title.slice(boundaries[index - 1] ?? 0, end).trim());
    if (lines.some((line, index) => !line
      || (index > 0 && closingPunctuation.test(line))
      || (index < lines.length - 1 && openingPunctuation.test(line)))) return;

    const widths = lines.map(measure);
    const widest = Math.max(...widths);
    let score = widest - Math.min(...widths);
    for (const cut of boundaries.slice(0, -1)) {
      const left = title.slice(0, cut), right = title.slice(cut);
      if (phraseEnd.test(left.trimEnd())) score -= fontSize * (maxLines === 2 ? 7 : 1);
      if (/[A-Za-z0-9]$/.test(left) && /^[A-Za-z0-9]/.test(right)) score += 3 * fontSize;
    }
    candidates.push({ lines, widest, score });
  }
  for (const [index, first] of cuts.entries()) {
    consider([first, title.length]);
    if (maxLines > 2) for (const second of cuts.slice(index + 1)) consider([first, second, title.length]);
  }
  const fitted = candidates.filter(candidate => candidate.widest <= width)
    .sort((a, b) => a.lines.length - b.lines.length || a.score - b.score)[0];
  if (fitted) return { lines:fitted.lines, fontSize };

  const smallest = candidates.sort((a, b) => a.widest - b.widest || a.score - b.score)[0];
  return smallest ? { lines:smallest.lines, fontSize:fontSize * width / smallest.widest }
    : { lines:[title], fontSize:fontSize * width / fullWidth };
}
