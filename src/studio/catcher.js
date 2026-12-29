// The back row sits on a riser. Distances throughout the machine are millimetres.
export const toys=[
  {name:'鼓点啾',ink:'#ffe484',line:'小小一声，也是今天的开场。',height:206},
  {name:'蜜桃兔',ink:'#ffb4cd',line:'耳朵竖起来，听见掌声了吗？',height:227},
  {name:'雨天蛙',ink:'#8ae9c9',line:'把雨打在窗台上的声音也录进去吧。',height:206},
  {name:'月亮鲸',ink:'#94deff',line:'今晚，我们游到星星那边。',height:184},
  {name:'黑胶猫',ink:'#d0bcff',line:'左耳是吉他，右耳是你的心跳。',height:211},
  {name:'枫叶狐',ink:'#ffb487',line:'散场以后，陪你绕远一点回家。',height:208}
];
export const validToy=i=>Number.isInteger(i)&&i>=0&&i<toys.length;
export const number=i=>String(i+1).padStart(2,'0');
export const spot=i=>({x:(i%3-1)*311,y:i<3?436:262,z:i<3?-130:122});
const shelfKey='hitori:studio:plush:1';
export function readShelf(){
  let data;
  try{data=JSON.parse(localStorage.getItem(shelfKey));}catch{ /* This visit only. */ }
  const owned=Array.isArray(data?.owned)?[...new Set(data.owned.filter(validToy))]:[];
  return {owned,bed:owned.includes(data?.bed)?data.bed:-1};
}
export function writeShelf({owned,bed}){
  try{
    const saved=readShelf();
    localStorage.setItem(shelfKey,JSON.stringify({owned:[...new Set([...saved.owned,...owned])],bed}));
    return true;
  }catch{return false;}
}

const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
export const grabTime=2480;
export function clawPose(slot,elapsed){
  const {x,y,z}=spot(slot);
  const down=ease(elapsed/690);
  const grip=ease((elapsed-640)/355);
  const lift=ease((elapsed-1020)/760);
  const carry=ease((elapsed-1650)/750);
  const g=toys[slot].height;
  // Close around the body before lifting. The tallest prize clears the
  // back row before the trolley moves across it.
  const end=900,hook=mix(end,y+g,down*(1-lift));
  return {x:mix(x,0,carry),z:mix(z,72,carry),hook,grip,
    bottom:mix(y,end-g,lift),
    swing:Math.sign(x)*.19*Math.sin(carry*Math.PI*2)*Math.sin(carry*Math.PI),
    tilt:.087*Math.sin(lift*Math.PI)};
}

// Only discrete changes are sent to Vue. The travel of the carriage, the
// lens and the prize turntable stay on the renderer's clock.
export function playCatcher(shelf,save,request,reduced){
  let selected=[4,1,3,5,0,2].find(i=>!shelf.owned.includes(i))??4;
  let view='pick',angle=0,side=0,sideGoal=0,temporary=false;
  let elapsed=0,previous=performance.now(),start=spot(selected),move=1,queued=false;
  const current={...start};
  const game={
    notify:null,
    status:()=>({selected,view,owned:[...shelf.owned],bed:shelf.bed,side:!!sideGoal,temporary,
      busy:view==='catch'||queued}),
    resume(){previous=performance.now();},
    portrait(i){
      if(!validToy(i)||queued||view==='catch')return;
      if(!shelf.owned.includes(i)){game.choose(i);return;}
      selected=i;
      award();
    },
    choose(i){
      if(view==='catch'||queued||!validToy(i)||selected===i)return;
      if(view==='prize'){
        if(!shelf.owned.includes(i))return;
        selected=i;angle=0;elapsed=400;move=1;Object.assign(current,spot(i));
        change();
        return;
      }
      start={...current};move=reduced?1:0;selected=i;
      if(reduced)Object.assign(current,spot(i));
      change();
    },
    action(key){
      if(view==='catch'||queued)return;
      if(view==='prize'){
        if(key==='back'){
          view='pick';angle=0;
          const next=toys.findIndex((_,i)=>!shelf.owned.includes(i));
          if(next!==-1)game.choose(next);
        }else if(key==='bed'){
          shelf.bed=shelf.bed===selected?-1:selected;
          temporary=!save(shelf);
        }else if(key==='front')angle=0;
        else if(key==='left'||key==='right')game.spin(key==='left'?-.42:.42);
        else return;
      }else if(key==='side')sideGoal=1-sideGoal;
      else if(key==='grab'){
        if(reduced){award();return;}
        if(move<1)queued=true;
        else{view='catch';elapsed=0;}
      }else if(['left','right','up','down'].includes(key)){
        game.choose(({left:(selected+5)%6,right:(selected+1)%6,up:selected%3,down:3+selected%3})[key]);
        return;
      }else return;
      change();
    },
    spin(dx){
      if(view!=='prize'||!Number.isFinite(dx))return;
      angle=(angle+dx)%(2*Math.PI);
      request();
    },
    frame(){
      const pose=clawPose(selected,view==='catch'?elapsed:0);
      if(view==='pick')Object.assign(pose,{x:current.x,z:current.z});
      return {view,selected,pose,angle,side:ease(side),rise:view==='prize'?ease(elapsed/400):0};
    },
    tick(now,reduce){
      // A long shader compilation must not swallow the whole pick-up.
      let dt=clamp((now-previous)/200)*200;
      previous=Math.max(previous,now);
      reduced=reduce;
      const d=sideGoal-side;
      side=reduced?sideGoal:side+Math.sign(d)*Math.min(Math.abs(d),dt/330);
      if(move<1){
        move=reduced?1:Math.min(1,move+dt/265);
        const goal=spot(selected);
        for(const key of ['x','y','z'])current[key]=mix(start[key],goal[key],ease(move));
        if(move===1&&queued){
          queued=false;view='catch';elapsed=0;dt=0;
          game.notify?.(game.status());
        }
      }
      if(view==='catch'){
        elapsed+=dt;
        if(reduced||elapsed>=grabTime)award();
      }else if(view==='prize')elapsed=reduced?400:elapsed+dt;
      return move<1||side!==sideGoal||view==='catch'||(view==='prize'&&elapsed<400);
    }
  };
  function change(){
    previous=performance.now();
    game.notify?.(game.status());
    request();
  }
  function award(){
    const fresh=!shelf.owned.includes(selected);
    if(fresh){
      shelf.owned.push(selected);
      temporary=!save(shelf);
    }
    elapsed=reduced||!fresh?400:0;
    view='prize';angle=0;move=1;queued=false;
    Object.assign(current,spot(selected));
    change();
  }
  return game;
}
