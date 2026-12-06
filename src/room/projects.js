import {defaultPattern,validatePattern,arrangementPosition} from './pattern.js';
import {newLightShow,validateLightShow} from './creativeTools.js';
import {defaultTone,validateTone} from './effects.js';
import {rasterData} from '../services/safeMedia.js';
export const defaultProject={version:1,name:'今晚，四种颜色一起',pattern:defaultPattern,lights:newLightShow(),tone:defaultTone,useTone:false,backdrop:'',poster:'',artworkSources:{},cycles:4};

export function validateProject(v) {
  if (!v || v.version !== 1 || typeof v.name !== 'string' || !v.name.trim() || v.name.length > 60) {
    throw new Error('演出项目需要60字以内的名称。');
  }
  const artworkSources = {};
  for (const [slot, limit] of [['backdrop', 1500000], ['poster', 180000]]) {
    if (!v[slot]) continue;
    if (!rasterData(v[slot], limit)) throw new Error('项目画面格式无法读取。');
    const source = v.artworkSources?.[slot];
    const id = typeof source?.id === 'string' && /^[\w-]{1,100}$/.test(source.id) ? source.id : '';
    const title = typeof source?.title === 'string' ? source.title.trim().slice(0, 90) : '';
    if (id || title) artworkSources[slot] = { ...(id && { id }), ...(title && { title }) };
  }
  const pattern = validatePattern(v.pattern), lights = validateLightShow(v.lights);
  lights.bpm = pattern.bpm;
  return {
    version: 1, name: v.name.trim(), pattern, lights, tone: validateTone(v.tone || defaultTone),
    useTone: v.useTone === true, backdrop: v.backdrop || '', poster: v.poster || '', artworkSources,
    cycles: Number.isInteger(v.cycles) && v.cycles >= 1 && v.cycles <= 16 ? v.cycles : 4
  };
}

export function projectArtworkSource(project, slot, works) {
  const saved = project.artworkSources?.[slot];
  if (!project[slot] || saved?.title) return saved;
  const matches = works.filter(work => work.preview === project[slot]);
  const original = saved?.id ? matches.find(work => work.id === saved.id) : matches.length === 1 ? matches[0] : null;
  return original ? { id: original.id, title: original.title } : saved;
}
export function parseProject(text){if(new TextEncoder().encode(text).length>2200000)throw new Error('项目文件不能超过2.2MB。');try{return validateProject(JSON.parse(text));}catch(error){throw new Error('无法载入演出项目：'+error.message);}}
export function projectPosition(elapsed,project){return arrangementPosition(elapsed,project.pattern,project.cycles);}
