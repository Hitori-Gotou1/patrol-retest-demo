// The order of these entries matches the specials on the kitchen wall.
export const dishes=[
  {name:'月见荞麦面',jp:'月見そば',price:520,color:'#ffc458',toppings:'流心蛋 · 海苔 · 葱花'},
  {name:'天妇罗荞麦面',jp:'天ぷら',price:720,color:'#ff9473',toppings:'炸虾 · 鱼板 · 葱花'},
  {name:'稻荷荞麦面',jp:'きつね',price:530,color:'#a8d49d',toppings:'油豆腐 · 山菜 · 葱花'}
];
export const seats=['街角席','中间席','灯笼席'];
export const stools=['cornerSeat','couch','lanternSeat'];
export const seatX=[3.93,4.85,5.80];

// Each tray shows one of the three specials. Sitting down directly picks
// the visible dish, even after a previous order rearranged the trays.
export function dishAt(index,seat,other){
  return (index+other-seat+dishes.length)%dishes.length;
}
