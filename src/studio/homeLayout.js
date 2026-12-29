// The same coordinates in metres drive models, targeting and the guide.
// The window and the door are wall targets, not furniture on the floor.
const items = {
  projector:[-2.589,2,.489,.52,.553],
  window:[0,-2.72,2.82,.08,1.68],
  recorder:[-.28,-2.22,1.87,.78,1.36],
  guitar:[1.15,-1.83,.6,.55,1.28,-.3],
  couch:[-2.15,-1.29,1.18,2.18,.97],
  closet:[2.36,-.32,1.03,2.58,2.48],
  notebook:[-.75,.64,1.12,.73,.43],
  board:[-1.19,2.63,1.85,.17,1.36],
  crane:[2.078,2.42,1.067,.592,1.22],
  door:[.45,2.71,1.05,.14,2.12],
};

export const home = {
  items,
  labels: {crane:'抓娃娃机',projector:'星空灯',board:'照片墙',window:'窗外',recorder:'录音桌',guitar:'电吉他',couch:'床边',closet:'壁橱',notebook:'练习本',door:'去排练室'},
  presets: {
    start:['全景',-.135,2.34,.033,-.175],
    recorder:['录音桌',-.21,-.052,.038,-.097],
    window:['窗边',.206,-1.07,.132,.235],
    guitar:['吉他工房',.844,-.63,-.162,-.55],
    closet:['壁橱',-.36,-.33,-Math.PI/2,-.233],
    couch:['床边',-.54,-.38,1.138,-.509],
    notebook:['练习本',-.75,1.33,.0,-1.011],
    projector:['星空灯',-1.14,1.9,1.64,.321],
    board:['照片墙',-1.25,-.045,-3.119,.053],
    door:['房门',.46,-.34,-3.052,-.138],
    crane:['抓娃娃机',1.516,.685,-2.839,-.164],
  },
  anchors: {
    crane:[2.08,.716,2.07],guitar:[1.375,.416,-1.721],
    projector:[-2.35,1.861,2],
    board:[-1.19,1.076,2.58],window:[1.07,1.61,-2.7], recorder:[-.735,.988,-2.18], closet:[1.81,1.16,-.54],
    notebook:[-.419,.435,.71], couch:[-1.85,.62,-.766], door:[.81,.97,2.59],
  },
  bottom:{ crane:.593,projector:1.727,window:.93,board:.95 },
  obstacles: [
    items.recorder, items.couch, items.guitar, items.closet, items.notebook,
    [-.35,-1.48,.54,.56], [-2.61,1.65,.51,1.74], [2.12,2.43,1.4,.65],
  ],
  stageY:()=>0,
  bounds:[-2.59,2.59,-2.43,2.42],
  seat:{x:-1.91,z:-.71,yaw:-1.32,pitch:-.02},
  stand:[-1.24,-.62],
  nook:{x:2.54,z:-1.059,yaw:Math.PI/2,pitch:.112},
  previousNook:{x:2.32,z:-.96},
  skyView:{yaw:-Math.PI/2,pitch:1.12},
  nookExit:[1.45,-.89],
  landmarks: {
    start:[1.61,.94],crane:[2.15,2.25], board:[-1.22,2.19], recorder:[-.67,-2.05], window:[1.01,-2.34], guitar:[1.79,-1.22], closet:[2.13,-.1],
    projector:[-2.063,1.122],couch:[-2.07,-.83], notebook:[-.75,.65], door:[.83,1.93],
  },
  modes:['海边黄昏','星夜宅录'],
};

export const slides=['关灯','海上星鲸','银河列车'];
export const validSlide=value=>value===1||value===2?value:0;
