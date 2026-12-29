// Index in the finish catalogue is also the permanent plate number. Append
// new colours at the end so old bedroom photos keep their original finish.
export const finishes=[
  {name:'黑金原色',title:'Midnight',ink:'#393348',light:'#ffcf79',deep:'#251738'},
  {name:'海上星鲸',title:'Stargazer',ink:'#149bb9',light:'#92f7ff',deep:'#132449'},
  {name:'樱色回声',title:'Hanami',ink:'#ea4681',light:'#ffcdcf',deep:'#532034'},
  {name:'落日海岸',title:'Sundown',ink:'#ff9944',light:'#ffde81',deep:'#61263b'},
  {name:'青池流金',title:'Goldfish',ink:'#32c7ac',light:'#9af5cf',deep:'#0c3843'},
  {name:'枫糖木纹',title:'Amber',ink:'#9a3b17',light:'#ffbb5c',deep:'#3c1720'}
];
export const metalNames=['暖金','亮银'],guardNames=['象牙白','曜石黑','不装'];
export const plate=id=>'HC-'+String(id+1).padStart(3,'0');
export const finishId=(paint,metal,guard)=>paint*6+metal*3+guard;
export function validSpec(id){
  return Number.isInteger(id)&&id>=0&&id<finishes.length*6?id:0;
}
export function parts(id){
  const n=validSpec(id);
  return {paint:Math.floor(n/6),metal:Math.floor(n/3)%2,guard:n%3};
}
const key='hitori:studio:guitar:1';
export function readSpec(){
  try{return validSpec(JSON.parse(localStorage.getItem(key)));}
  catch{return 0;}
}
export function saveSpec(id){
  try{localStorage.setItem(key,String(validSpec(id)));return true;}
  catch{return false;}
}

// Low E at the top when the headstock points right. Each note is only
// produced on a player's gesture, never as a scheduled arpeggio.
export const strings=['E2','A2','D3','G3','B3','E4'];
export const tuning=[40,45,50,55,59,64];
export const stringColors=['#ffd98c','#ff99af','#86e9ff','#a3ffd2','#d3adff','#ffb970'];
export function sweep(from,to){
  if(from===to)return [];
  if(from<0)return [to];
  const step=Math.sign(to-from);
  return Array.from({length:Math.abs(to-from)},(_,i)=>from+step*(i+1));
}
