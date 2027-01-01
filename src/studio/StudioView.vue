<script setup>
import { defineAsyncComponent, computed, shallowRef, reactive, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSoundPreferences } from '../composables/useSoundPreferences.js';
import { createRainSound } from './rainSound.js';
import { createStudioSound } from './sound.js';
import { tracks, stage } from './layout.js';
import { bayFrame, blooms, centre, launchSite } from './bay.js';
import { home, slides, validSlide } from './homeLayout.js';
import FloorGuide from './FloorGuide.vue';
import PracticeBook from './PracticeBook.vue';
import GuitarBench from './GuitarBench.vue';
import CraneGame from './CraneGame.vue';
import PaperPark from './PaperPark.vue';
import { parkStart, views } from './parkState.js';
import TapeDeck from './TapeDeck.vue';
import { motionPreference } from '../room/preferences.js';
import { validRiff } from './tapes.js';
import RiffPad from './RiffPad.vue';
import { dishes, dishAt, seats, stools } from './sobaMenu.js';
import { fishPose } from './shoal.js';
import { voyage, moored, voyageFrames, voyageLabel } from './voyageLayout.js';
import { cape } from './capeLayout.js';
import { coast, inCar, coastStops, nextScenery } from './coastLayout.js';
import { street, insideShop, fishWindow } from './streetLayout.js';
import RecordBin from './RecordBin.vue';
import { records } from './recordCatalog.js';
import { createAlbum,photoScene } from './album.js';
import { port, sets, animals, portLabel } from './portLayout.js';
import { flightPose, soar, atVista, nearBell, nextIsland, skyLabel, ringCount, islands, byId } from './soarLayout.js';
import { moon, moonAction, lineFrames, skyFrames, moonLabel, arrival, crossing, onPier, pierPoints } from './moonLayout.js';
import { dive, diveAction, diveFrames, diveLabel, platform, doors } from './diveLayout.js';
import { reef, species, specimen } from './reefLayout.js';
import { createReefBook } from './reefBook.js';
const ReefLog=defineAsyncComponent(()=>import('./ReefLog.vue'));
import StudioPhotos from './StudioPhotos.vue';
import { crossingSeconds, trainFrames } from './trainRide.js';
import { formats, printSize } from './framing.js';
import Viewfinder from './Viewfinder.vue';
import './studio.css';
import './photography.css';

const SobaMenu=defineAsyncComponent(()=>import('./SobaMenu.vue'));
const StreetDrinks=defineAsyncComponent(()=>import('./StreetDrinks.vue'));
const router=useRouter(), route=useRoute();
const scene=computed(()=>['home','street','coast','cape','voyage','reef','dive','moon','soar','port'].includes(route.query.scene)?route.query.scene:'stage');
const atHome=computed(()=>scene.value==='home');
const outside=computed(()=>scene.value==='street');
const seaside=computed(()=>scene.value==='coast');
const atCape=computed(()=>scene.value==='cape');
const atSea=computed(()=>scene.value==='voyage');
const inReef=computed(()=>scene.value==='reef');
const inPort=computed(()=>scene.value==='port');
const decor=ref(0),atFront=ref(false);
const inSky=computed(()=>scene.value==='soar');
const sky=reactive({rings:0,front:false,near:'',goal:'',height:0,vista:false});
const canLand=computed(()=>inSky.value&&!sky.goal&&sky.near==='clock'&&!!(sky.rings&byId('clock').bit));
const nextFlight=computed(()=>sky.vista?'start':nextIsland(sky.rings,sky.near));
const inMoon=computed(()=>scene.value==='moon');
const atPier=ref(false),nearNose=ref(false);
const inDive=computed(()=>scene.value==='dive');
const nearGlass=ref(false);
const onPassage=computed(()=>inMoon.value||inDive.value||inReef.value||atSea.value);
const offshore=computed(()=>inPort.value||inSky.value||onPassage.value||atCape.value);
const marine=computed(()=>offshore.value||seaside.value);
const nearBow=ref(false);
const above=ref(false), ship=reactive({at:0,out:false,running:false});
const docked=computed(()=>atCape.value&&ship.at===1&&!ship.running);
const aboard=ref(false);
const passage=reactive({position:0,running:false,rising:false});
const canBoardMoon=computed(()=>inDive.value&&passage.position===doors&&!passage.running);
const arrived=computed(()=>inMoon.value&&passage.position>=arrival);
const canRepeat=computed(()=>arrived.value&&!atPier.value&&!passage.running);
const canFly=computed(()=>arrived.value&&atPier.value&&passage.position===crossing&&!passage.running);
const moonControl=computed(()=>moonAction(passage.position,passage.running,train.reduced));
const moonView=computed(()=>arrived.value?(atPier.value?'start':'view'):(nearNose.value?'start':'nose'));
const diveControl=computed(()=>diveAction(passage.position,passage.running,train.reduced,passage.rising));
const canDive=computed(()=>atSea.value&&!passage.running&&passage.position>=moored);
const book=createReefBook(),sighting=ref('');
const nextAnimal=ref(0);
function observe(id){
  if(!inReef.value||snapping.value||!specimen(id))return;
  if(composing.value){
    walk.teleport(id);
    canvas.value.focus({preventScroll:true});
  }else jump(id);
  nextAnimal.value=(species.indexOf(specimen(id))+1)%species.length;
}
const inShop=ref(false);
const listening=ref(-1), drink=ref(-1), disc=ref(0), binIndex=ref(0);
const meal=ref(0), stool=ref(1);
const draftOrder=ref(null);
const jackets=new Map([['night',0],['shelf',1],['last',2],['binNight',0],['binSea',1],['binLast',2]]);
const onStage=computed(()=>scene.value==='stage');
const place=computed(()=>inPort.value?port:inSky.value?soar:inMoon.value?moon:inDive.value?dive:inReef.value?reef:atSea.value?voyage:atCape.value?cape:seaside.value?coast:atHome.value?home:outside.value?street:stage);
const title=computed(()=>inPort.value?'时钟港':inSky.value?'风铃群岛':inMoon.value?'星海列车':inDive.value?'萤火号':inReef.value?'海底回廊':atSea.value?'星砂丸':atCape.value?'白灯塔':seaside.value?'海风站':atHome.value?'一里的家':outside.value?'下北泽':'排练室');
const roomState=reactive(new Map());
const custom=ref(false), notes=ref(loadNotes());
const sketches=[
  {title:'海边的电车',text:'咔哒、咔哒。在车窗里跟着自己的倒影练了两站。',notes:[1,3,4,3,2,3,5,4]},
  {title:'壁橱里的回声',text:'门缝里漏进来一点光。空一拍，再把第一句弹给自己听。',notes:[3,2,1,0,3,2,1,4]},
  {title:'赶上末班车',text:'安可结束，鞋带还没系好。先把这串脚步声记下来吧。',notes:[1,2,3,4,5,4,3,2]},
];
function loadNotes(){
  try {
    const saved=JSON.parse(localStorage.getItem('hitori:studio:riff:1'));
    if(validRiff(saved))return saved;
  } catch { /* Editing also works when storage is blocked. */ }
  return [1,3,4,3,2,3,5,4];
}
const canvas=ref(null), joystick=ref(null), markers=ref(null), sheet=ref(null);
const loading=ref(true), error=ref(''), panel=ref(''), focus=ref('drums'), moved=ref(false);
const position=ref(null), playing=ref([]), openBox=ref(false), seated=ref(false);
const note=ref(''), audioOn=ref(false), preparing=ref(false), lighting=ref(0);
const inputMode=ref('touch'), locked=ref(false);
const desktop=computed(()=>inputMode.value!=='touch');
const looking=computed(()=>inputMode.value==='look');
const sensitivityKey='hitori:studio:mouse:1';
const sensitivity=ref(100);
try{
  const value=Number(localStorage.getItem(sensitivityKey));
  if(value>=50&&value<=180&&value%10===0)sensitivity.value=value;
}catch{ /* Use the default in private browsing. */ }
function changeSensitivity(value){
  sensitivity.value=value;
  try{localStorage.setItem(sensitivityKey,String(value));}catch{ /* Session only. */ }
}
const cursorHint='点击物品互动 · 按 Q 恢复转向';
function inputChanged(mode,captured){
  // Native dialogs close synchronously, their close event may still be queued.
  if(mode==='cursor'&&inputMode.value!=='cursor'&&!composing.value&&!sheet.value?.open)say(cursorHint);
  if(mode!=='cursor'&&note.value===cursorHint)note.value='';
  inputMode.value=mode;
  locked.value=captured;
}
const projector=ref(0),meteor=ref(false);
const bay=shallowRef(null),slow=ref(false);
const fireworks=computed(()=>bay.value?.style||0);
const byWindow=computed(()=>atHome.value&&!projector.value&&!seated.value&&
  (focus.value==='window'||focus.value==='recorder'));
const canLaunch=computed(()=>byWindow.value&&!!bay.value&&focus.value==='window');
let windowOrigin=null;
function pushWindow(){
  const desk=focus.value==='recorder';
  if(desk){
    windowOrigin??={...walk.player};
    walk.byWindow();
  }
  if(bay.value&&!desk){
    bay.value=null;
    if(windowOrigin)walk.byWindow(windowOrigin);
    windowOrigin=null;
    say('合上窗了');
  }else{
    if(raining.value)weather(false);
    bay.value??={style:0,x:centre};
    say(desktop.value?'对准窗外按 F 放花火':'点天空，选择花火的位置');
  }
  moved.value=true;
  refresh();
}
function launch(style,x){
  if(!bay.value||snapping.value)return;
  bay.value={style,x:launchSite(x)};
  refresh();
  if(composing.value)walk.expose(slow.value);
  else say(blooms[style]+(desktop.value?' · C 定格取景':' · 点「拍花火」定格'));
}
function nextBloom(){
  launch(fireworks.value%3+1,bay.value.x);
}
function shutter(){
  if(snapping.value)return;
  slow.value=!slow.value;
  walk.expose(slow.value);
}
const skyShot=computed(()=>!!(atHome.value&&projector.value&&seated.value));
function holdMeteor(value){
  meteor.value=skyShot.value&&value;
  walk?.holdMeteor(meteor.value);
}
const slideAction=computed(()=>['点亮星空灯','换银河列车','关闭星空灯'][projector.value]);
function switchSlide(next){
  if(!atHome.value)return;
  if(next){bay.value=null;windowOrigin=null;}
  const last=projector.value;
  projector.value=next;
  if(seated.value===true&&(!last||!next))walk.lookUp(!!next);
  refresh();
  say(next?slides[next]:raining.value?'海边雨夜':modes.value[lighting.value]);
}
function changeSeat(){
  if(!atHome.value||!projector.value)return;
  // Looking up puts the picture above the bed. From the cupboard the same
  // slide falls on the opposite wall, with a clear line of sight to the bed.
  const toNook=seated.value===true;
  if(toNook)openBox.value=true;
  seated.value=walk.takeSeat(toNook?'nook':true,!toNook);
  moved.value=true;
  refresh();
}
const modes=computed(()=>place.value.modes);
const {preferences, update:changeSound}=useSoundPreferences();
const canListen=computed(()=>!preferences.muted&&!!preferences.effects);
const sound=createStudioSound();
const rainSound=createRainSound(), raining=ref(false);
const rainLevel=computed(()=>preferences.effects*(inShop.value ? .28 : 1));
watch(inShop,inside=>{
  rainSound.setVolume(rainLevel.value);
  if(!inside)stopRecord();
});
const look=computed(()=>atHome.value&&(raining.value||fireworks.value)?1:lighting.value);
function syncRain(){
  if(!raining.value || (!audioOn.value&&!preparing.value))return rainSound.stop();
  rainSound.start(rainLevel.value).then(ok=>{
    if(!ok&&!disposed&&raining.value&&audioOn.value)say('雨声暂不可用，可以继续看雨');
  });
}
function weather(on){
  if(on){bay.value=null;windowOrigin=null;}
  raining.value=on;
  walk?.weather(on);
  refresh();
  syncRain();
  if(marine.value){say(on?'海上阵雨':modes.value[lighting.value]);return;}
  if(outside.value){say(on?'夜雨落在街上':'雨停了');return;}
  say(on?(!atHome.value&&focus.value!=='street'?'下雨了 · 导览里选「街窗」':audioOn.value?'窗外下雨了':'窗外下雨了 · 开声听雨'):atHome.value&&!projector.value?modes.value[lighting.value]:'雨停了');
}

const levels=ref(Object.fromEntries(tracks.map(t=>[t.id,100])));
function adjust(id,value) {
  levels.value[id]=value;
  sound.setLevel(id,value/100);
  walk?.request();
}
// Keep feedback in the mixer even though the 3D renderer sleeps behind it.
// A single clock drives all four strips from the same peaks as the stage rig.
const board=ref(null);
watch(()=>board.value&&audioOn.value&&playing.value.length>0,(running,_,cleanup)=>{
  if (!running)return;
  const target=board.value;
  const motion=motionPreference();
  let timer;
  function paint(){
    const signal=sound.meters();
    for (const {id} of tracks) {
      target.style.setProperty('--vu-'+id,Math.ceil(12*(signal?.[id]||0))/12);
    }
  }
  function reset(){
    clearInterval(timer);
    if(motion.matches)return;
    paint();
    timer=setInterval(paint,80);
  }
  motion.addEventListener('change',reset);
  reset();
  cleanup(()=>{
    clearInterval(timer);
    motion.removeEventListener('change',reset);
    for (const {id} of tracks)target.style.removeProperty('--vu-'+id);
  });
},{flush:'post'});
const isTrack=id=>tracks.some(t=>t.id===id);
const included=id=>playing.value.includes(id);
const full=computed(()=>playing.value.length===tracks.length);
function commandFor(id){
  if(inPort.value){
    if(isTrack(id))return (included(id)?'停下':'加入')+animals[id];
    return {dial:openBox.value?'谢幕':'转动发条',wheel:'换到'+sets[(decor.value+1)%sets.length],
      lensBox:'拍乐队合照',lights:lighting.value?'回到白天':'点亮街灯',wharf:'乘鲸返航'}[id];
  }
  if(inSky.value){
    if(id==='chime')return (sky.rings&byId(sky.near)?.bit)?'再响一次':'敲响风铃';
    if(id==='lights')return lighting.value?'切到晴空':'切到星夜';
    return '';
  }
  if(inMoon.value)return {
    whale:'乘鲸',lever:canRepeat.value?'再乘一趟':moonControl.value,lights:lighting.value?'开琥珀灯':'换观星灯',
    chart:'沿途取景',exit:'回萤火号',gate:arrived.value?(atPier.value?'回车厢':'去站台'):'去展望窗',
    bell:moonControl.value,post:'拍照写明信片'
  }[id];
  if(inDive.value)return {
    trainDoor:'登上星海列车',ballast:diveControl.value,scope:'去前窗',depth:'潜航取景',hatch:'回海底回廊',lights:lighting.value?'开暖灯':'换夜航灯'
  }[id];
  if(inReef.value)return id==='sub'?'登上萤火号':id==='lights'?(lighting.value?'看日光潮':'看荧光潮'):id==='hatch'?'回星砂丸':specimen(id)?'拍'+specimen(id).label:'';
  if(atSea.value)return {
    wheel:passage.position>=moored&&!passage.running?'回到港口':sailLabel.value,
    bell:passage.position<moored?'敲响船钟':sailLabel.value,
    chart:'展开海图',lights:lighting.value?'看落日':'看夜光海'
  }[id];
  if(atCape.value)return {ferry:'登上星砂丸',tower:'登上灯塔',down:'回到塔下',post:'拍照写明信片',lamp:signalLabel.value}[id];
  if(seaside.value)return {
    tram:aboard.value?'回到站台':'登上海风号',couch:'坐窗边发车',scope:'望向海岛',
    sign:'拍站牌纪念照',clock:lighting.value?'看夕阳':'看月夜'
  }[id];
  if (isTrack(id)) return (included(id)?'停下':'加入')+trackName(id);
  if(outside.value&&jackets.has(id))return '翻看 · '+records[jackets.get(id)].title;
  if(outside.value&&stools.includes(id))return '坐到'+seats[stools.indexOf(id)];
  if (outside.value)return {
    entry:inShop.value?'回到街上':'进店选碟',
    turntable:!canListen.value?'去调音台开声':(listening.value===disc.value?'停止':'试听')+' · '+records[disc.value].title,
    fish:'投喂金鱼',records:'翻唱片箱',soda:'选一罐汽水',train:train.running?'定格电车':train.reduced?'切换电车画面':train.position>0&&train.position<1?'继续行驶':'看电车驶过',return:'回排练室'
  }[id];
  if (atHome.value) return {
    projector:slideAction.value,board:'看照片墙',window:projector.value?'关闭星空灯':bay.value?(fireworks.value?'再放一次':'放花火'):raining.value?'等雨停':lighting.value?'看夕阳':'看月夜',recorder:'写八拍小样',closet:openBox.value?'合上壁橱':'拉开壁橱',
    crane:'玩抓娃娃机',notebook:'翻练习本',door:'去排练室',couch:'坐在床边'
  }[id];
  return {street:raining.value?'等雨停':'看街边夜雨',amp:full.value?'停止合奏':'四轨合奏', lights:'切换灯光', desk:'打开调音台',
    couch:'坐一会儿', box:openBox.value?'翻看排练带':'打开纸箱', door:'离开排练室'}[id];
}
const command=computed(()=>commandFor(focus.value));
const hovered=ref(''), hoverSlot=ref(-1), hoverTip=ref(null);
const hoverLabel=computed(()=>{
  const id=hovered.value;
  if(!id||(id==='closet'&&seated.value==='nook'))return '';
  if(id==='couch'&&seated.value)return seated.value==='nook'?'走出来':'起身';
  if(seated.value&&stools.includes(id))return '选面换座';
  if(hoverSlot.value>=0){
    if(id==='box'&&openBox.value)return '翻看排练带 '+(hoverSlot.value+1);
    if(id==='board'&&album.photos.value.some(item=>item.slot===hoverSlot.value))return '查看照片 '+(hoverSlot.value+1);
  }
  return commandFor(id);
});
function hover(id,slot,x,y){
  hovered.value=id;
  hoverSlot.value=slot;
  if(!id||!hoverTip.value)return;
  // Keep pointer motion out of Vue's render cycle when the target is unchanged.
  hoverTip.value.style.left=x+'px';
  hoverTip.value.style.top=y+'px';
  hoverTip.value.style.translate=(x>window.innerWidth/2?'calc(-100% - 16px)':'16px')+(y<80?' 16px':' -115%');
}
const bench=shallowRef(null),catcher=shallowRef(null);
const byGuitar=computed(()=>atHome.value&&!seated.value&&focus.value==='guitar');
function closeBench(apply){
  const stored=apply&&bench.value.commit();
  walk.leaveCloseup();
  bench.value=null;
  canvas.value.focus({preventScroll:true});
  say(!apply?'已保留原来的琴':stored?'已装回琴架':'存储不可用 · 本次进房有效');
}
function closeCatcher(bed=false,temporary=false){
  walk.leaveCloseup();
  catcher.value=null;
  canvas.value.focus({preventScroll:true});
  if(bed)jump('couch');
  if(temporary)say('浏览器未开放存储 · 摆放仅在本次进房有效');
}
const park=shallowRef(null);
const byBook=computed(()=>atHome.value&&!seated.value&&focus.value==='notebook');
function openPark(){
  if(!walk||!atHome.value||seated.value||park.value)return;
  if(sheet.value.open)sheet.value.close();
  resume();
  moved.value=true;
  windowOrigin=null;
  walk.openPark(parkStart(notes.value));
  canvas.value.focus({preventScroll:true});
}
function parkAction(key){
  if(!park.value||park.value.closing||snapping.value)return;
  if(key==='photo'){shoot();return;}
  if(key==='cursor'){walk.input.toggle();return;}
  const toggle=key==='ride'||key==='horses';
  walk.parkCommand(toggle&&park.value.view===key?'full':key);
}
const parkKeys={KeyG:'close',KeyV:'ride',KeyR:'horses',KeyL:'light',KeyC:'photo',KeyF:'run'};
const atStall=computed(()=>outside.value&&(seated.value||stools.includes(focus.value)));
const canChangeSlide=computed(()=>atHome.value&&(seated.value||
  projector.value&&focus.value!=='projector'&&!(openBox.value&&focus.value==='closet')));
const signalLabel=computed(()=>{
  if(ship.running)return '暂停引航';
  if(ship.at===1)return '送船出海';
  if(!ship.at)return '引船进港';
  return train.reduced?(ship.out?'到外海':'到泊位'):(ship.out?'继续出海':'继续进港');
});
const sailLabel=computed(()=>{
  const {position,running}=passage;
  if(running)return position<moored?'暂停航行':'定格鲸跃';
  if(!position)return '鸣笛出港';
  if(position<moored)return train.reduced?'到鲸见湾':'继续航行';
  if(position===moored)return '敲钟看鲸';
  if(position===1)return '再看鲸跃';
  if(!train.reduced)return '继续观鲸';
  if(position<voyageFrames[1].at)return '看鲸跃';
  return position<voyageFrames[2].at?'看尾鳍':'看海面';
});
const alternate=computed(()=>{
  if(inPort.value)return focus.value==='dial'?'':openBox.value?'谢幕':'开幕';
  if(inSky.value){
    if(sky.goal)return '停在这里';
    if(sky.vista)return '返回起点';
    if(sky.near===nextFlight.value)return focus.value==='chime'?'':'对准风铃';
    return '飞往'+soar.presets[nextFlight.value][0];
  }
  if(inMoon.value)return command.value===moonControl.value?'':moonControl.value;
  if(inDive.value)return focus.value==='ballast'?'':diveControl.value;
  if(inReef.value)return train.reduced?'下一刻':passage.running?'定格潮汐':passage.position===1?'重播潮汐':passage.position?'继续潮汐':'潮汐流动';
  if(atSea.value)return command.value===sailLabel.value?'':sailLabel.value;
  if(atCape.value)return focus.value==='lamp'?'':signalLabel.value;
  if(seaside.value){
    if(seated.value)return train.reduced?'下一处风景':passage.running?'定格沿途':passage.position&&passage.position<1?'继续行驶':'环海发车';
    if(focus.value==='couch')return '';
    return aboard.value||focus.value==='tram'?'坐窗边发车':'上电车';
  }
  if(byGuitar.value)return '六弦工房';
  if(byBook.value)return '展开乐园';
  if(byWindow.value){
    if(bay.value)return focus.value==='window'?'合上窗':'回到窗边';
    return raining.value?'停雨推窗':'推窗看海';
  }
  if(canChangeSlide.value)return slideAction.value;
  if(atStall.value)return '选面换座';
  if(outside.value&&!seated.value){
    if(focus.value==='fish')return sunset.value?'换成月夜':'换成晚霞';
    if(focus.value==='turntable')return '换下一张';
    if(!inShop.value&&(focus.value==='records'||jackets.has(focus.value)))return '进店选碟';
  }
  if(seated.value||!openBox.value)return '';
  if(onStage.value&&focus.value==='box')return '合上纸箱';
  if(atHome.value&&focus.value==='closet')return '躲进去';
  return '';
});
function rideAgain(){
  if(!canRepeat.value)return;
  walk.journey.seek(0);
  jump('start');
}
function showTime(){
  openBox.value=!openBox.value;
  moved.value=true;
  if(audioOn.value&&openBox.value)sound.cue('shipBell');
  refresh();
  say(openBox.value?(desktop.value?'对准乐手按 F · V 四轨合奏':'点乐手加入 · 也可以点四轨合奏'):'钟面已合上');
}
function changeSet(){
  decor.value=(decor.value+1)%sets.length;
  walk.theatre.choose(decor.value,train.reduced);
  walk.request();
  say(sets[decor.value]+(openBox.value?'':' · 开幕后可看'));
}
function portView(){
  if(openBox.value)channel('amp');
  else jump(atFront.value?'start':'front');
}
function alternateAction(){
  if(inPort.value)return showTime();
  if(inSky.value){
    if(!alternate.value)return;
    moved.value=true;
    walk.flyTo(nextFlight.value);
    return;
  }
  if(inMoon.value){
    const ring=!passage.running&&(passage.position===arrival||passage.position===1);
    if(ring){
      jump('view');
      if(audioOn.value)sound.cue('shipBell');
    }
    moved.value=true;
    walk.journey.toggle(train.reduced);
    walk.request();
    return;
  }
  if(inReef.value||inDive.value){
    walk.journey.toggle(train.reduced);
    if(inDive.value&&train.reduced)say(diveLabel(passage.position));
    walk.request();
    return;
  }
  if(atSea.value)return sail();
  if(atCape.value)return guideShip();
  if(seaside.value){
    if(!seated.value&&!aboard.value&&focus.value!=='tram'&&focus.value!=='couch')jump('aisle');
    else rideCoast();
    return;
  }
  if(!alternate.value)return;
  if(byGuitar.value){
    moved.value=true;
    bench.value=walk.openBench();
    return;
  }
  if(byBook.value){openPark();return;}
  if(byWindow.value){pushWindow();return;}
  if(canChangeSlide.value){
    switchSlide((projector.value+1)%slides.length);
    return;
  }
  if(atStall.value){
    openMenu(seated.value?stool.value:stools.indexOf(focus.value));
    return;
  }
  if(outside.value){
    if(focus.value==='fish')sunset.value=walk.fishLight();
    else if(focus.value==='turntable')setDisc((disc.value+1)%records.length);
    else jump('shelf');
    return;
  }
  if(atHome.value)hideInCloset();
  else {openBox.value=false;refresh();}
}
const panelTitle=computed(()=>({
  guide:'鲸见湾 · 观测图鉴',records:'B-SIDE 唱片行',drinks:'街角售货机',soba:'夜鸣荞麦面',map:title.value+'导览',tapes:'排练带',mix:'调音台',notes:'一里的练习本',riff:'宅录小样 · 八拍',photo:'取景留念',album:'门边的照片墙'
})[panel.value]);
const trackName=id=>id==='mic'&&custom.value?'宅录小样':stage.labels[id];
let walk, timer, disposed=false, revision=0, generation=0, previousTitle;
function travel(target=onStage.value?'home':'stage'){
  if(loading.value)return;
  if(sheet.value.open)sheet.value.close();
  router.replace({path:'/studio',query:target==='stage'?{}:{scene:target}});
}
const album=createAlbum(), photo=shallowRef(null), photoSlot=ref(-1);
const composing=ref(false), zoom=ref(1), snapping=ref(false), grid=ref(true);
const format=ref('native');
const sunset=ref(false), fishShot=shallowRef(null);
const canFrameFish=computed(()=>outside.value&&!seated.value&&focus.value==='fish');
const fromSeat=computed(()=>!!(seaside.value&&seated.value));
function selectFrame(value){
  if(snapping.value)return;
  if(!fromSeat.value&&!onPassage.value)return freezeTrain(value);
  walk.journey.seek(inMoon.value&&atPier.value?Math.max(arrival,value):value);
  walk.request();
}
const cameraLabel=computed(()=>fromSeat.value?'拍车窗':fireworks.value?'拍花火':canFrameFish.value?'拍金鱼':canFrameTrain.value?'拍电车':'取景');
function portrait(id){
  if(!fishShot.value||snapping.value)return;
  if(id<0){
    walk.teleport('fish');
    lens(1);
    return;
  }
  // Aim at the middle of the silhouette, halfway between the gills and
  // the veil tail. Keep the viewpoint in the unobstructed strip of road.
  const {x,y,z,yaw,size}=fishPose(id,fishShot.value);
  const offset=x-.125*size*Math.cos(yaw);
  const distance=fishWindow.x-5.01-z;
  Object.assign(walk.player,{x:5.01,z:fishWindow.z+offset,yaw:-Math.PI/2,
    pitch:Math.atan2(y-1.51,distance)});
  lens(Math.min(2.5,Math.round(10*distance/(1.42*size))/10));
}
const railway=ref(false), towardRail=ref(false);
const canFrameTrain=computed(()=>outside.value&&!seated.value&&(focus.value==='train'||towardRail.value));
const trainMotionPreference=motionPreference();
const train=reactive({position:0,running:false,reduced:trainMotionPreference.matches});
function trainMotion(){
  train.reduced=trainMotionPreference.matches;
  if(train.reduced&&train.running)freezeTrain();
  if(train.reduced)pauseCoast();
}
function onCoast(position,running,rising=false){
  if(inMoon.value&&!running&&!loading.value&&(passage.running||train.reduced)&&!composing.value){
    if(position===arrival)say('星见台到了 · 右侧下车');
    else if(position===crossing)say('星鲸停在月下了 · 可以取景');
    else if(train.reduced)say(moonLabel(position));
  }
  if(inDive.value&&passage.running&&!running&&!loading.value){
    if(position===platform&&!rising)say('海月站 · 等你放行');
    if(position===doors)say('水母下车了 · 上车或送行');
    if(position===1)say('末班车开走了 · 可以上浮');
  }
  passage.rising=rising;
  if(!running){
    sound.endCue('coast');
    if(passage.running&&atSea.value&&position===moored&&!loading.value)say('鲸见湾 · 敲钟看鲸或下潜');
    if(passage.running&&!position&&seaside.value&&seated.value&&!loading.value)say('海风站到了');
  }
  passage.position=position;
  passage.running=running;
}
function onBoat(at,out,running){
  const arrived=ship.running&&!running&&(at===1||at===0);
  Object.assign(ship,{at,out,running});
  if(arrived&&!loading.value&&atCape.value)say(at?'星砂丸靠岸了 · 点「登船」':'星砂丸回到了外海');
}
function guideShip(){
  const pilot=walk.pilot;
  const stopped=pilot.running;
  pilot.signal(train.reduced);
  walk.request();
  if(!stopped&&audioOn.value)sound.cue('horn');
  else sound.endCue('horn');
  const {at,out}=pilot.frame;
  say(stopped?'已定格 · 可以取景':train.reduced?
    (at===1?'星砂丸靠岸了 · 点「登船」':at?'星砂丸亮灯了':'星砂丸回到了外海'):
    out?'星砂丸离港了':'灯光引着星砂丸回港');
}
function goUp(){
  jump('deck');
  say(desktop.value?'转头自由看海 · V 回到观船点':'拖动自由看海 · 点「看船」跟随');
}
function capeAction(id){
  if(id==='ferry'&&docked.value)travel('voyage');
  if(id==='tower')goUp();
  if(id==='down')jump('tower');
  if(id==='lamp')guideShip();
  if(id==='post')shoot(true);
  if(id==='lights')coastAction(id);
}
function deckView(){
  jump(nearBow.value?'start':'bow');
}
function sail(){
  const {position,running}=passage;
  const watch=!running&&(position===moored||position===1);
  if(watch)jump('bow');
  walk.journey.toggle(train.reduced);
  walk.request();
  if(running){
    sound.endCue();
    say('已定格 · 可以取景');
    return;
  }
  if(audioOn.value&&(watch||!position))sound.cue(watch?'shipBell':'horn');
  if(train.reduced)say(passage.position===moored?'鲸见湾 · 敲钟看鲸或下潜':voyageLabel(passage.position));
  else if(!position)say(desktop.value?'出港了 · V 去船头':'出港了 · 点「去船头」看海');
  else if(watch)say('留意海面上的水雾');
}
function voyageAction(id){
  if(id==='chart')return show('map');
  if(id==='lights')return coastAction(id);
  if(id==='wheel'&&!passage.running&&passage.position>=moored){
    walk.journey.seek(0);
    walk.request();
    return say('回到白灯塔港口');
  }
  if(id==='bell'&&passage.position<moored){
    walk.ringBell();
    if(audioOn.value)sound.cue('shipBell');
    return say('抵达鲸见湾后，再敲钟看鲸');
  }
  if(id==='wheel'||id==='bell')sail();
}
function pauseCoast(){
  sound.endCue('shipBell');
  for(const item of islands)sound.endCue('glass-'+item.id);
  if(walk?.pilot){walk.pilot.hold();sound.endCue('horn');}
  if(walk?.journey?.running){sound.endCue('horn');walk.journey.seek(walk.journey.position,walk.journey.rising);}
}
function scenery(at){
  return coastStops.find(stop=>Math.abs(at-stop.at)<.00001)?.label??(at&&at<1?'海风号':'海风站');
}
function rideCoast(step=false){
  const {journey}=walk;
  if(!seated.value){
    seated.value=walk.takeSeat(true);
    moved.value=true;
  }
  if(step)journey.seek(nextScenery(journey.position));
  else journey.toggle(train.reduced);
  if(passage.running&&audioOn.value)sound.cue('coast',journey.position);
  walk.request();
  say(passage.running?'沿海行驶中 · 可以转头看风景':scenery(passage.position));
}
function coastAction(id){
  if(id==='stand'||(seated.value&&id==='couch')){
    seated.value=walk.sit();
    say('回到海风站');
  }else if(id==='tram')jump(aboard.value?'gate':'aisle');
  else if(id==='couch')rideCoast();
  else if(id==='scope'){
    // Step up to the eyepiece without putting the barrel in the photograph.
    Object.assign(walk.player,{x:2.64,z:-3.775,yaw:-1.776,pitch:.104});
    moved.value=true;
    lens(2.4);
    canvas.value.focus({preventScroll:true});
  }else if(id==='sign')shoot();
  else if(id==='clock'||id==='lights'){
    lighting.value=1-lighting.value;
    refresh();
    say(modes.value[lighting.value]);
  }
}
// If the player turns away, the renderer may sleep before another frame.
// Wake once at the end to clear the play indicator without polling WebGL.
let trainEnd;
function onTrain(position,running){
  if(train.running!==running){
    clearTimeout(trainEnd);
    if(running)trainEnd=setTimeout(()=>walk?.request(),(1-position)*crossingSeconds*1000+60);
    else sound.endCue('train');
  }
  train.position=position;
  train.running=running;
}
function freezeTrain(value=train.position){
  walk?.seekTrain(value);
}
function runTrain(){
  if(train.running){
    freezeTrain();
  }else if(walk.depart()&&train.running&&audioOn.value){
    sound.cue('train',train.position);
  }
}
const railViews=[
  ['桥边',...street.presets.train.slice(1)],
  ['近景',1.19,-4.67,.28,.67],
  ['街口',0,10.35,0,.115]
];
const nextView=ref(0);
function frameTrain(available){
  railway.value=available;
  if(!available)return;
  const {x,z}=walk.player;
  const current=railViews.findIndex(([,a,b])=>x===a&&z===b);
  nextView.value=(current+1)%railViews.length;
  if(train.running)freezeTrain();
}
function changeView(id){
  if(inReef.value)return observe(id);
  const [,x,z,yaw,pitch]=railViews[nextView.value];
  nextView.value=(nextView.value+1)%railViews.length;
  Object.assign(walk.player,{x,z,yaw,pitch});
  lens(1);
}

const aspect=computed(()=>{
  const size=printSize(format.value);
  return size?size[0]/size[1]:null;
});
let wheelDistance=0;
let destination=null;
watch(album.photos,items=>walk?.showPhotos(items));
function discardPhoto(){
  if(photo.value)URL.revokeObjectURL(photo.value.url);
  photo.value=null;
}
function lens(value,nextFormat=format.value){
  if(!composing.value||!value){
    if(meteor.value||value&&atHome.value&&projector.value)holdMeteor(false);
    grid.value=true;
    wheelDistance=0;
  }
  zoom.value=value||1;
  composing.value=!!value;
  if(!value){
    if(fireworks.value)walk?.expose(null);
    slow.value=false;
    railway.value=false;
    if(fishShot.value)walk?.freezeFish(false);
    fishShot.value=null;
  }
  format.value=value?nextFormat:'native';
  walk?.lens(value,printSize(format.value));
}
function compose(){
  pauseCoast();
  if(fireworks.value)walk.expose(slow.value);
  if(canFrameFish.value)fishShot.value=walk.freezeFish(true);
  frameTrain(!fishShot.value&&canFrameTrain.value);
  lens(1);
  canvas.value.focus({preventScroll:true});
}
function wheelZoom(e){
  if(sheet.value?.open||e.ctrlKey||e.metaKey||!e.deltaY)return;
  if(park.value){
    e.preventDefault();
    walk.zoomPark(-Math.sign(e.deltaY)*.1);
    return;
  }
  if(!composing.value)return;
  e.preventDefault();
  // A touchpad sends many sub-pixel changes per gesture. Treat a full
  // wheel notch as one step while accumulating small movements.
  if(wheelDistance*e.deltaY<0)wheelDistance=0;
  const distance=e.deltaMode===1?e.deltaY*32:e.deltaMode===2?Math.sign(e.deltaY)*100:e.deltaY;
  wheelDistance+=Math.max(-80,Math.min(80,distance));
  if(Math.abs(wheelDistance)<80)return;
  const next=Math.min(25,Math.max(10,Math.round(zoom.value*10)-Math.sign(wheelDistance)));
  wheelDistance=0;
  if(next!==zoom.value*10)lens(next/10);
}
function leaveCamera(){
  lens(0);
  canvas.value.focus({preventScroll:true});
}
async function shoot(postcard=false){
  if(snapping.value||loading.value||!walk)return;
  snapping.value=true;
  pauseCoast();
  const token=generation;
  const fish=fishShot.value??(canFrameFish.value?walk.freezeFish(true):null);
  const railShot=!fish&&(composing.value?railway.value:canFrameTrain.value);
  if(outside.value&&train.running)freezeTrain();
  const frame=trainFrames.find(item=>Math.abs(item.at-train.position)<.00001);
  const streetLabel=fish?'金鱼屋 · '+(fish.light<.5?'月夜':'晚霞'):railShot&&train.position>0&&train.position<1
    ?'末班车 · '+(frame?.label??(train.position*crossingSeconds).toFixed(2)+' s')
    :inShop.value?'B-SIDE · '+records[disc.value].title:raining.value?'夜街小雨':'下北泽夜街';
  const miniature=walk.freezePark();
  if(!miniature&&atHome.value&&projector.value&&!composing.value)holdMeteor(false);
  if(!miniature&&fireworks.value&&!composing.value)walk.expose(false);
  const lightLabel=raining.value?'海上阵雨':modes.value[lighting.value];
  const aim=inReef.value?walk.sighting():null;
  const subject=aim?.id??'';
  const location=inPort.value?portLabel(walk.player,openBox.value):inSky.value?skyLabel(walk.player):inMoon.value?moonLabel(passage.position):inDive.value?diveLabel(passage.position,passage.rising):inReef.value?specimen(subject)?.label??'海底回廊':atSea.value?voyageLabel(passage.position):seaside.value?scenery(passage.position):
    walk.player.upper?'塔顶':postcard===true?'海边邮筒':'白灯塔';
  const shot={
    pose:{...walk.player}, plush:walk.plush,guitar:walk.guitar, home:atHome.value, street:outside.value, drink:drink.value, disc:disc.value,
    train:train.position, railway:railShot,fish,
    port:walk.theatre?.memory(),soar:inSky.value,moon:inMoon.value,dive:inDive.value,rising:passage.rising,reef:inReef.value,subject,aim,voyage:atSea.value,coast:seaside.value, journey:passage.position,
    cape:atCape.value,boat:walk.pilot?.frame,postcard:postcard===true,
    meal:meal.value, stool:stool.value, park:miniature, zoom:miniature?.zoom??zoom.value, format:format.value, rain:raining.value,
    look:lighting.value, open:openBox.value,projector:projector.value,meteor:meteor.value,
    bay:bay.value?{...bay.value,slow:slow.value}:null,
    label:marine.value?location+' · '+lightLabel:miniature?'八拍游乐园 · '+(miniature.view==='ride'?'座舱 0'+(miniature.seat+1):views[miniature.view]):fireworks.value?'海边花火 · '+blooms[fireworks.value]+(slow.value?' · 慢门':''):atHome.value&&projector.value?'星空灯 · '+slides[projector.value]:outside.value?streetLabel:raining.value?(atHome.value?'海边雨夜':'下北泽雨夜'):modes.value[lighting.value]
  };
  let blob;
  try { blob=await walk.photo(); }
  catch { /* Context loss and denied readback should leave the scene usable. */ }
  finally {
    if(fish&&!fishShot.value&&token===generation)walk?.freezeFish(false);
    snapping.value=false;
  }
  if(disposed||token!==generation||sheet.value.open||!walk)return;
  if(!blob){leaveCamera();say('未能生成照片，请重试');return;}
  discardPhoto();
  photo.value={...shot,blob,url:URL.createObjectURL(blob)};
  show('photo');
  if(!miniature)lens(0);
}
function visit(target){
  if(photoScene(target)!==scene.value){
    destination=target;
    travel(photoScene(target));
    return;
  }
  walk.leavePark();
  if(target.wall){
    jump('board');
    return;
  }
  if(outside.value){
    freezeTrain(target.train);
    fishShot.value=target.fish??null;
    sunset.value=!!target.fish?.sunset;
    walk.restoreFish(fishShot.value);
    setDisc(target.disc);
    drink.value=target.drink;
    meal.value=target.meal??0;
    stool.value=target.stool??1;
    walk.meal(meal.value,stool.value,drink.value);
  }
  lighting.value=target.look;
  projector.value=atHome.value?validSlide(target.projector):0;
  windowOrigin=null;
  bay.value=atHome.value?bayFrame(target.bay):null;
  slow.value=!!bay.value?.slow;
  raining.value=target.rain;
  openBox.value=target.open;
  seated.value=target.pose.seated;
  moved.value=true;
  syncRain();
  lens(target.park?0:target.zoom,target.format);
  if(inPort.value){
    decor.value=target.port.set;
    walk.theatre.restore(target.port);
  }
  walk.restore(target.pose,look.value,target.open,playing.value,target.rain,projector.value,bay.value,target.plush,target.guitar,target.journey,target.boat);
  atPier.value=inMoon.value&&onPier(target.pose);
  if(inDive.value&&target.rising)walk.journey.seek(target.journey,true);
  if(target.park)walk.openPark(target.park,true);
  else if(fireworks.value)walk.expose(slow.value);
  if(skyShot.value&&target.meteor)holdMeteor(true);
  frameTrain(outside.value&&target.railway);
  if(sheet.value.open)sheet.value.close();
  resume();
  canvas.value.focus({preventScroll:true});
}
function setDisc(index){
  stopRecord();
  disc.value=index;
  walk.record(index);
}
function placeRecord(index){
  setDisc(index);
  jump('turntable');
}
function stopRecord(){
  if(listening.value===-1)return;
  if(!panel.value)walk?.record(disc.value);
  listening.value=-1;
  sound.stopPreview();
}
async function listen(index){
  const stop=index===listening.value||index<0;
  stopRecord();
  if(stop||!canListen.value)return;
  listening.value=index;
  sound.setVolume(preferences.effects);
  const result=await sound.preview(records[index].notes,stopRecord);
  if(result&&!panel.value&&listening.value===index)walk.record(index,sound.previewProgress);
  if(result===false&&listening.value===index){
    stopRecord();say('试听暂不可用，可带回旋律继续编辑');
  }
}
function take(index){
  edit(records[index].notes);
  show('riff');
}
function trayAt(seat){
  return dishAt(meal.value,stool.value,seat);
}
function openMenu(seat){
  draftOrder.value={dish:trayAt(seat),seat};
  show('soba');
}
function addDrink(dish,seat){
  draftOrder.value={dish,seat};
  show('drinks');
}
function serve(dish,seat){
  meal.value=dish;
  stool.value=seat;
  walk.meal(dish,seat,drink.value,true);
  seated.value=moved.value=true;
  if(sheet.value.open)sheet.value.close();
  resume();
  say(seats[seat]+' · '+dishes[dish].name);
}
function pick(index){
  drink.value=index;
  if(index>=0&&audioOn.value)sound.cue('soda');
  const order=draftOrder.value;
  serve(order?.dish??meal.value,order?.seat??stool.value);
}
const undo=ref([]), redo=ref([]);
const draftTitle=computed(()=>[...sketches,...records].find(song=>song.notes.every((n,i)=>notes.value[i]===n))?.title || '我的八拍');
function replaceNotes(seq){
  notes.value=seq.slice();
  walk?.setNotes(seq);
  if(custom.value)sound.setMelody(seq);
}
function edit(seq){
  if(seq.every((n,i)=>n===notes.value[i]))return;
  undo.value=[...undo.value.slice(-31),notes.value];
  redo.value=[];
  replaceNotes(seq);
}
function step(back){
  const [from,to]=back?[undo,redo]:[redo,undo];
  if(!from.value.length)return;
  to.value.push(notes.value);
  replaceNotes(from.value.pop());
}

const previousMix=ref(null), tapeSlot=ref(-1);
const stageLook=computed(()=>!onStage.value?(roomState.get('stage')?.look??0):lighting.value);
const currentTake=computed(()=>({
  title:custom.value?draftTitle.value:stage.modes[stageLook.value],
  playing:[...playing.value], levels:{...levels.value},
  melody:custom.value?[...notes.value]:null, look:stageLook.value
}));
function applyMix(take){
  custom.value=!!take.melody;
  if(take.melody)edit(take.melody);
  sound.setMelody(take.melody);
  for(const {id} of tracks)adjust(id,take.levels[id]);
  playing.value=take.playing.slice();
  sound.setTracks(playing.value);
  if(!onStage.value)roomState.set('stage',{...roomState.get('stage'),look:take.look});
  else lighting.value=take.look;
  refresh();
}
function loadTape(take){
  previousMix.value={take:currentTake.value,notes:notes.value,playing:audioOn.value};
  applyMix(take);
  show('mix');
  if(!audioOn.value&&!preparing.value&&!preferences.muted&&preferences.effects)toggleSound();
}
function undoLoad(){
  const previous=previousMix.value;
  previousMix.value=null;
  applyMix(previous.take);
  if(!previous.take.melody)edit(previous.notes);
  if(!previous.playing)silence();
}
function useDemo(){
  sound.setMelody(notes.value);
  custom.value=true;
  if(!included('mic'))channel('mic');
  if(!levels.value.mic)adjust('mic',100);
}
function demoPlay(){
  if(custom.value&&audioOn.value&&included('mic')&&levels.value.mic)return toggleSound();
  useDemo();
  if(!audioOn.value)toggleSound();
}
function sendDemo(){
  useDemo();
  if(!onStage.value)travel('stage');
  else {sheet.value.close();say(audioOn.value?'小样已加入合奏':'小样已加入 · 点「开声」试听');}
}
function restore(){
  sound.setMelody(null);
  custom.value=false;
  walk?.request();
}
function say(message){
  clearTimeout(timer);
  note.value=message;
  timer=setTimeout(()=>{note.value='';},2900);
}
function retry(){ window.location.reload(); }
function exit(){
  if(history.state?.back?.startsWith('/')) router.back();
  else router.replace({path:'/',hash:'#home'});
}
function silence(){
  stopRecord();
  revision++;
  sound.stop();
  rainSound.stop();
  walk?.request();
  audioOn.value=preparing.value=false;
}
async function toggleSound(){
  if(preparing.value||audioOn.value){silence();say('已静音，保留当前声部');return;}
  if(preferences.muted||!preferences.effects){
    show('mix');
    return;
  }
  const token=++revision;
  preparing.value=true;
  sound.setVolume(preferences.effects);
  syncRain();
  const ok=await sound.start();
  if(disposed||token!==revision)return;
  preparing.value=false;
  audioOn.value=ok;
  if(!ok)rainSound.stop();
  if(ok&&seaside.value&&walk?.journey?.running)sound.cue('coast',walk.journey.position);
  walk?.request();
  say(ok?(playing.value.length?'正在合奏 · 120 BPM':inPort.value?'已开声 · 开幕后可选乐手':atSea.value?'已开声 · 可以听到汽笛和船钟':atCape.value?'已开声 · 引船时会响起汽笛':seaside.value?'已开声 · 沿途可以听到车轮声':outside.value?'已开声 · 听听街口的电车':raining.value?'正在听雨 · 点乐器加入合奏':'声音已开，点乐器加入合奏'):'声音暂时不可用，可继续静音排练');
}
watch(()=>[preferences.effects,preferences.muted],()=>{
  if(!preferences.effects||preferences.muted)silence();
  else { sound.setVolume(preferences.effects);rainSound.setVolume(rainLevel.value); }
});
function refresh(){
  walk?.update(look.value,openBox.value,playing.value,projector.value,bay.value);
}
function channel(id){
  if(id==='amp')playing.value=full.value?[]:tracks.map(t=>t.id);
  else playing.value=included(id)?playing.value.filter(k=>k!==id):[...playing.value,id];
  sound.setTracks(playing.value);
  refresh();
  const message=id==='amp'?(full.value?'四轨合奏':'已停止合奏'):
    (id==='mic'&&!custom.value?'合成旋律':trackName(id))+(included(id)?'已加入':'已停下');
  say(message+(!audioOn.value&&playing.value.length?' · 点「开声」试听':''));
}
function show(id,slot=-1){
  pauseCoast();
  if(outside.value&&train.running)freezeTrain();
  stopRecord();
  if(id==='tapes')tapeSlot.value=slot;
  if(id==='album'||id==='photo')photoSlot.value=slot;
  position.value=walk && {...walk.player};
  walk?.pause(true);
  panel.value=id;
  if(!sheet.value.open)sheet.value.showModal();
  else sheet.value.querySelector('header button')?.focus({preventScroll:true});
  sheet.value.scrollTop=0;
}
function resume(){
  // A native close event may arrive after the next panel has opened.
  if(sheet.value?.open||!panel.value)return;
  if(panel.value==='records')stopRecord();
  draftOrder.value=null;
  discardPhoto();
  panel.value='';
  if(!document.hidden&&!loading.value)walk?.pause(false);
}
function jump(id){
  if(inMoon.value&&pierPoints.includes(id)&&!arrived.value)return;
  walk.leavePark();
  windowOrigin=null;
  walk.teleport(id);
  moved.value=true;
  seated.value=false;
  sheet.value.close();
  resume();
  say(seaside.value&&id==='aisle'?(desktop.value?'沿车厢走走 · G 坐窗边发车':'点座位或「坐窗边发车」'):id==='fish'&&!desktop.value?'点玻璃投食 · 拍金鱼时可以选特写':place.value.presets[id][0]);
}
function hideInCloset(){
  windowOrigin=null;
  seated.value=walk.sit('nook');
  say('这里是秘密练习角 · 移动就能出去');
}
function act(id,slot){
  if(!id||loading.value)return;
  if(inPort.value){
    if(id==='lights')coastAction(id);
    else if(id==='dial')showTime();
    else if(id==='wheel')changeSet();
    else if(isTrack(id))channel(id);
    else if(id==='wharf')travel('soar');
    else if(id==='lensBox'){
      openBox.value=true;
      refresh();
      jump('front');
      compose();
    }
    return;
  }
  if(inSky.value){
    if(id==='lights')coastAction(id);
    if(id==='chime'){
      const was=sky.rings;
      const bell=walk.chime();
      if(!bell)return;
      if(audioOn.value)sound.cue('glass-'+bell.id);
      say(was!==7&&sky.rings===7?'三铃齐鸣 · 去望虹湾看虹桥':bell.name+' · '+ringCount(sky.rings)+' / 3');
    }
    return;
  }
  if(inMoon.value){
    if(id==='whale'&&canFly.value)travel('soar');
    else if(id==='lever'&&canRepeat.value)rideAgain();
    else if(id==='lever'||id==='bell')alternateAction();
    else if(id==='chart')compose();
    else if(id==='exit')travel('dive');
    else if(id==='gate')jump(arrived.value?moonView.value:'nose');
    else if(id==='lights')coastAction(id);
    else if(id==='post'&&arrived.value)shoot(true);
    return;
  }
  if(inDive.value){
    if(id==='trainDoor'&&canBoardMoon.value)travel('moon');
    else if(id==='ballast')alternateAction();
    else if(id==='scope')jump('glass');
    else if(id==='depth')compose();
    else if(id==='lights')coastAction(id);
    else if(id==='hatch')travel('reef');
    return;
  }
  if(inReef.value){
    if(id==='hatch')travel('voyage');
    else if(id==='sub')travel('dive');
    else if(id==='lights')coastAction(id);
    else if(specimen(id)){observe(id);compose();}
    return;
  }
  if(atSea.value){voyageAction(id);return;}
  if(atCape.value){capeAction(id);return;}
  if(seaside.value){coastAction(id);return;}
  if(id==='stand')id='couch';
  else if(outside.value&&stools.includes(id)){
    const seat=stools.indexOf(id);
    if(seated.value)openMenu(seat);
    else serve(trayAt(seat),seat);
    return;
  }
  if(id==='return'){travel('stage');return;}
  if(id==='entry'){jump(inShop.value?'records':'shelf');return;}
  if(id==='turntable'){
    if(!canListen.value)show('mix');
    else listen(disc.value);
    return;
  }
  if(id==='records'||jackets.has(id)){
    binIndex.value=id==='records'?disc.value:jackets.get(id);
    show('records');
    return;
  }
  if(id==='soda'){show('drinks');return;}
  if(id==='fish'){
    if(!walk.feedFish(slot))say('金鱼正在吃 · 等它们游开再投');
    return;
  }
  if(id==='train'){
    if(focus.value!=='train'){
      walk.teleport('train');
      moved.value=true;seated.value=false;
    }
    runTrain();
    if(train.reduced){
      const frame=trainFrames.find(item=>item.at===train.position);
      say(frame?'末班车 · '+frame.label:'电车已驶离');
    }else say(train.running?'末班车驶入 · '+(desktop.value?'按 C 取景':'点「拍电车」取景'):'已定格 · 再按一次继续');
    return;
  }
  if(isTrack(id)||id==='amp')channel(id);
  if(id==='street'){weather(!raining.value);return;}
  if(id==='projector'){switchSlide((projector.value+1)%slides.length);return;}
  if(atHome.value&&id==='window'&&bay.value){
    launch(fireworks.value||1,slot>=0?slot:centre);
    return;
  }
  if(id==='lights'||id==='window'){
    if(fireworks.value){
      bay.value={style:0,x:centre};refresh();say(modes.value[lighting.value]);return;
    }
    if(atHome.value&&projector.value){switchSlide(0);return;}
    if(atHome.value&&raining.value){weather(false);return;}
    lighting.value=(lighting.value+1)%modes.value.length;
    refresh();say(modes.value[lighting.value]);
  }
  if(id==='box'){
    if(openBox.value){show('tapes',slot);return;}
    openBox.value=true;
    refresh();
    say(looking.value?'对准磁带按 F，存下今天的合奏':'点一盘磁带，存下今天的合奏');
  }
  if(id==='closet'&&seated.value!=='nook'){
    openBox.value=!openBox.value;
    refresh();
    say(openBox.value?'壁橱里藏着一个练习角':'壁橱收好了');
  }
  if(id==='board')show('album',slot);
  if(atHome.value&&id==='crane'){
    moved.value=true;
    catcher.value=walk.openCatcher();
    return;
  }
  if(id==='recorder')show('riff');
  if(id==='notebook')show('notes');
  if(id==='desk')show('mix');
  if(id==='couch') {
    seated.value=walk.sit();
    if(atHome.value&&projector.value&&seated.value)walk.lookUp(true);
    say(seated.value?'坐下来听一会儿，移动即可起身':'已起身');
  }
  if(id==='door') { if (atHome.value) travel(); else exit(); }
}
function hide(){
  if(document.hidden)stopPage();
  else if(!loading.value)walk?.pause(!!sheet.value?.open);
}
function stopPage(){
  pauseCoast();
  if(train.running)freezeTrain();
  silence();walk?.pause(true);
}
function failed(reason){
  catcher.value=bench.value=null;
  park.value=null;
  onTrain(0,false);
  silence();
  if(sheet.value?.open)sheet.value.close();
  composing.value=false;
  format.value='native';
  error.value=reason;
  loading.value=false;
  walk?.dispose();
  walk=null;
}
function keydown(e){
  if(catcher.value||bench.value)return;
  if(panel.value==='riff' && (e.metaKey||e.ctrlKey) && e.code==='KeyZ' && !e.altKey && !e.isComposing){
    e.preventDefault();
    step(!e.shiftKey);
    return;
  }
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||e.isComposing||e.defaultPrevented)return;
  if(sheet.value?.open){
    if((panel.value==='map'&&e.code==='KeyM')||(panel.value==='guide'&&e.code==='KeyI'))sheet.value.close();
    return;
  }
  if(panel.value)resume();
  if(!walk||loading.value){if(e.key==='Escape')exit();return;}
  if(e.code==='KeyQ'&&desktop.value){e.preventDefault();walk.input.toggle();return;}
  if(e.key==='Escape'&&walk.input.locked){walk.input.cursor();return;}
  if(park.value){
    const key=e.key==='Escape'?'close':/^Digit[1-8]$/.test(e.code)?Number(e.code.slice(-1))-1:parkKeys[e.code];
    if(key!==undefined){e.preventDefault();parkAction(key);}
    return;
  }
  if(composing.value){
    if(e.key==='Escape'||e.code==='KeyC')leaveCamera();
    if(e.code==='KeyR')lens(zoom.value,formats[(formats.indexOf(format.value)+1)%formats.length]);
    if(e.code==='KeyG')grid.value=!grid.value;
    if(fireworks.value&&e.code==='KeyF')shutter();
    if(fireworks.value&&e.code==='KeyV')nextBloom();
    if(e.code==='KeyF'&&skyShot.value&&!snapping.value)holdMeteor(!meteor.value);
    if(fishShot.value&&/^Digit[0-3]$/.test(e.code))portrait(+e.code.at(-1)-1);
    if(inReef.value&&/^Digit[1-4]$/.test(e.code))observe(species[Number(e.code.at(-1))-1].id);
    if((fromSeat.value||atSea.value||inDive.value||inMoon.value)&&!snapping.value){
      if(e.code==='Digit0')selectFrame(0);
      const stop=(inMoon.value?(atPier.value?skyFrames:lineFrames):inDive.value?diveFrames:atSea.value?voyageFrames:coastStops).find((_,i)=>e.code==='Digit'+(i+1));
      if(stop)selectFrame(stop.at);
    }
    if(railway.value){
      if(e.code==='KeyF')runTrain();
      if(e.code==='KeyV')changeView();
      const frame=trainFrames.find((_,i)=>e.code==='Digit'+(i+1));
      if(frame)freezeTrain(frame.at);
    }
    if(e.code==='Space'&&e.target===canvas.value){e.preventDefault();shoot();}
    return;
  }
  if(e.key==='Escape'){
    if(looking.value)walk.input.cursor();
    else exit();
  }
  if(e.code==='KeyN'&&canLand.value)travel('port');
  if(e.code==='KeyV'&&inPort.value)portView();
  if(e.code==='KeyR'&&inPort.value)changeSet();
  if(e.code==='KeyN'&&canFly.value)travel('soar');
  if(e.code==='KeyV'&&inSky.value)walk.switchView();
  if(e.code==='KeyN'&&canBoardMoon.value)travel('moon');
  if(e.code==='KeyN'&&canRepeat.value)rideAgain();
  if(e.code==='KeyV'&&inMoon.value)jump(moonView.value);
  if(e.code==='KeyN'&&inReef.value)travel('dive');
  if(e.code==='KeyV'&&inDive.value)jump(nearGlass.value?'start':'glass');
  if(e.code==='KeyN'&&canDive.value)travel('reef');
  if(e.code==='KeyI'&&inReef.value)show('guide');
  if(e.code==='KeyV'&&inReef.value)observe(species[nextAnimal.value].id);
  if(e.code==='KeyN'&&docked.value)travel('voyage');
  if(e.code==='KeyV'&&atSea.value)deckView();
  if(e.code==='KeyB'&&marine.value)travel(inPort.value?'soar':inSky.value?'moon':inMoon.value?'dive':inDive.value?'reef':inReef.value?'voyage':atCape.value?'coast':'cape');
  if(e.code==='KeyV'&&atCape.value)goUp();
  if(e.code==='KeyV'&&seaside.value&&seated.value)rideCoast(true);
  if(e.code==='KeyV'&&canLaunch.value)nextBloom();
  if(e.code==='KeyV'&&atHome.value&&projector.value)changeSeat();
  if(e.code==='KeyM')show('map');
  if(e.code==='KeyG')alternateAction();
  if(e.code==='KeyC')compose();
}
onMounted(()=>{
  previousTitle=document.title;
  album.load();
  trainMotionPreference.addEventListener('change',trainMotion);

  window.addEventListener('keydown',keydown);
  window.addEventListener('pagehide',stopPage);
  window.addEventListener('pageshow',hide);
  window.addEventListener('hitori:audio-device-change',silence);
  document.addEventListener('visibilitychange',hide);
  watch(scene,enter,{immediate:true,flush:'pre'});
});
async function enter(room,lastRoom){
  catcher.value=bench.value=null;
  onTrain(0,false);
  towardRail.value=false;
  sunset.value=false;fishShot.value=null;
  if(['coast','cape','voyage','reef','dive','moon','soar','port'].includes(lastRoom))pauseCoast();
  above.value=false;
  aboard.value=false;
  if(lastRoom==='street'){stopRecord();sound.endCue();inShop.value=false;}
  const token=++generation;
  const pending=destination;
  destination=null;
  if(composing.value)lens(0);
  loading.value=true;
  clearTimeout(timer);
  error.value=note.value='';
  document.title='3D '+title.value+' · 一里小屋';
  if(walk){
    walk.pause(true);
    roomState.set(lastRoom,{port:walk.theatre?.memory(),rain:raining.value,pose:{...walk.player},journey:walk.journey?.position,rising:walk.journey?.rising,boat:walk.pilot?.frame,look:lighting.value,open:openBox.value,projector:projector.value,bay:bay.value});
  }
  const recall=pending&&photoScene(pending)===room&&!pending.wall?pending:null;
  const saved=recall||roomState.get(room);
  const atWindow=room==='street'&&!saved&&route.query.spot==='fish';
  moved.value=(room==='street'&&atWindow)||(['street','cape','voyage','reef','dive','moon','soar','port'].includes(room)&&!!saved?.pose);
  if(recall)raining.value=recall.rain;
  const submerged=room==='reef'||room==='dive'||room==='moon'||room==='soar'||room==='port';
  const wasSubmerged=lastRoom==='reef'||lastRoom==='dive'||lastRoom==='moon'||lastRoom==='soar'||lastRoom==='port';
  if(room==='reef'){
    book.load();
    nextAnimal.value=0;
  }
  if(submerged)raining.value=false;
  else if(wasSubmerged&&!recall)raining.value=!!saved?.rain;
  if(submerged||wasSubmerged)syncRain();
  const sameBay=marine.value&&['cape','coast','voyage','reef','dive','moon','soar','port'].includes(lastRoom);
  lighting.value=saved?.look??(sameBay?lighting.value:0);
  projector.value=atHome.value?validSlide(saved?.projector):0;
  windowOrigin=null;
  bay.value=atHome.value&&!raining.value?bayFrame(saved?.bay):null;
  openBox.value=saved?.open??false;
  seated.value=saved?.pose?.seated??false;
  const loadingRoom=room==='port'?import('./port.js'):room==='soar'?import('./soar.js'):room==='moon'?import('./moon.js'):room==='dive'?import('./dive.js'):room==='reef'?import('./reef.js'):room==='voyage'?import('./voyage.js'):room==='cape'?import('./cape.js'):room==='coast'?import('./coast.js'):room==='home'?import('./home.js'):room==='street'?import('./street.js'):import('./room.js');
  let modules;
  try {
    modules=await Promise.all([import('./walk.js'),loadingRoom,nextTick()]);
    await modules[1].prepare?.();
  }
  catch{if(!disposed&&token===generation)failed('场景资源未载入，请检查网络后重试。');return;}
  if(disposed||token!==generation)return;
  const [{createWalk},{buildRoom}]=modules;
  try{
    walk??=createWalk({
      canvas:canvas.value,joystick:joystick.value,markers:markers.value,meters:sound.meters,
      action:act,hover,onTrain,onCoast,onSighting:id=>{sighting.value=id;},onBoat,onPark:state=>{park.value=state;},onZoom:value=>{zoom.value=value;},inputChanged,sensitivity:()=>sensitivity.value,focus:id=>{focus.value=id;},
      onPosition:(pose,destination)=>{
        if(inPort.value)atFront.value=Math.hypot(pose.x,pose.z-port.presets.front[2])<.66;
        if(inSky.value)Object.assign(sky,{near:nearBell(pose)?.id??'',goal:destination??'',
          front:pose.front,vista:atVista(pose),rings:pose.rings,height:Math.round(pose.alt+55)});
        atPier.value=inMoon.value&&onPier(pose);
        nearNose.value=inMoon.value&&(destination?destination==='nose':pose.z<-4);
        nearGlass.value=inDive.value&&(destination?destination==='glass':pose.z<-.45);
        nearBow.value=atSea.value&&pose.z< -3.3;
        above.value=!!pose.upper;
        aboard.value=seaside.value&&inCar(pose);
        inShop.value=outside.value&&insideShop(pose);
        towardRail.value=outside.value&&Math.abs(pose.x)<1.8&&Math.cos(pose.yaw)>.88&&pose.pitch>-.2;
      },
      onMove:()=>{
        if(windowOrigin){
          const [,x,z]=place.value.presets.window;
          if(Math.hypot(walk.player.x-x,walk.player.z-z)>.001)windowOrigin=null;
        }
        moved.value=true;
        seated.value=walk.player.seated;
      },
      lost:()=>failed('3D 画面已中断，可重新进入。')
    });
    const boat=room==='cape'&&lastRoom==='voyage'&&!recall?{at:1}:saved?.boat;
    const surfacing=lastRoom==='reef'&&room==='voyage'&&!saved;
    const backToPier=lastRoom==='soar'&&room==='moon'&&!saved;
    const backToSub=lastRoom==='moon'&&room==='dive'&&!saved;
    const pier=lastRoom==='port'&&room==='soar'&&!saved;
    const origin=pier?{...flightPose('clock'),rings:byId('clock').bit}:saved?.pose;
    walk.enter(buildRoom,place.value,origin,look.value,openBox.value,playing.value,notes.value,raining.value,backToPier?'view':backToSub?'glass':atWindow?'fish':surfacing?'bow':'start',projector.value,bay.value,backToPier?crossing:backToSub?doors:surfacing?moored:saved?.journey,boat);
    if(room==='port'){
      decor.value=saved?.port?.set??0;
      walk.theatre.choose(decor.value,true);
      walk.request();
    }
    if(room==='dive'&&saved?.rising)walk.journey.seek(saved.journey,true);
    if(room==='reef'&&!saved&&!train.reduced&&!document.hidden&&!sheet.value.open){
      walk.journey.toggle(false);
      walk.request();
    }
    if(outside.value){walk.meal(meal.value,stool.value,drink.value);walk.record(disc.value);}
    walk.showPhotos(album.photos.value);
    if (document.hidden||sheet.value.open)walk.pause(true);
    loading.value=false;
    if(pending&&photoScene(pending)===room)visit(pending);
    else if(atWindow)say(desktop.value?'金鱼屋 · F 投食　G 换灯　C 拍照':'点玻璃投食 · 拍金鱼时可以选特写');
    else if(onStage.value&&custom.value&&included('mic'))say(audioOn.value?'小样已带到舞台':'小样已带到舞台 · 点「开声」试听');
    canvas.value.focus({preventScroll:true});
  } catch(err){
    console.warn('3D studio',err);
    failed('当前浏览器无法开启 3D 画面，请使用支持 WebGL 2 的浏览器。');
  }
}
onBeforeUnmount(()=>{
  disposed=true;
  clearTimeout(trainEnd);
  album.dispose();
  trainMotionPreference.removeEventListener('change',trainMotion);
  album.dispose();
  discardPhoto();
  document.title=previousTitle;
  window.removeEventListener('keydown',keydown);
  window.removeEventListener('pagehide',stopPage);
  window.removeEventListener('pageshow',hide);
  window.removeEventListener('hitori:audio-device-change',silence);
  document.removeEventListener('visibilitychange',hide);
  clearTimeout(timer);
  stopRecord();
  sound.dispose();
  rainSound.dispose();
  walk?.dispose();
});
</script>

<template>
  <main id="main" class="studio-view" :data-curtain="inPort?openBox:null" :data-set="inPort?decor:null" :data-rings="inSky?sky.rings:null" :data-flight="inSky?sky.goal:null" :data-front="inSky?sky.front:null" :data-height="inSky?sky.height:null" :data-upper="atCape?above:null" :data-moon="inMoon?passage.position:null" :data-pier="inMoon?atPier:null" :data-dive="inDive?passage.position:null" :data-tide="inReef?passage.position:null" :data-voyage="atSea?passage.position:null" :data-sailing="onPassage?passage.running:atCape?ship.running:null" :data-aboard="seaside?aboard:null" :data-riding="seaside?passage.running:null" :data-bench="bench?true:null" :data-catcher="catcher?true:null" :data-park="park?.view" :data-bay="bay?fireworks:-1" :data-projection="projector" :data-rail="railway||((fromSeat||onPassage)&&composing)" :data-format="format" :style="{'--frame-aspect':aspect}" :data-input="inputMode" :data-locked="locked" :data-scene="scene" :data-shop="inShop" :data-meal="meal" :data-stool="stool" :data-disc="disc" :data-listening="listening" :data-demo="custom" :data-focus="focus" :data-camera="composing" :data-rain="raining" :data-look="look" :data-ready="!loading&&!error" :data-seated="seated" :data-open-box="openBox">
    <canvas ref="canvas" :class="{actionable:hoverLabel}" tabindex="0" @wheel="wheelZoom" :aria-label="park?'八拍游乐园。用方向键转头，F 转动，V 乘坐，R 看木马，L 换灯，C 拍照，G 合上。':composing?'取景中。方向键调整视角，滚轮变焦，R 切换比例，G 切换构图线，空格拍照，C 返回漫游。':'3D '+title+'。W A S D 移动，移动鼠标或用方向键转头，F 互动，Q 切换光标后可点击物品，M 导览，C 取景。'"></canvas>
    <GuitarBench v-if="bench" :bench="bench" :desktop="desktop" :print="walk.printBench" @close="closeBench"/>
    <CraneGame v-if="catcher" :game="catcher" :desktop="desktop" :print="walk.printCatcher" @close="closeCatcher"/>
    <PaperPark v-if="park" :park="park" :desktop="desktop" :looking="looking" :busy="snapping" @act="parkAction"/>
    <Viewfinder v-if="composing" :pier="atPier" :festival="!!fireworks" :slow="slow" @shutter="shutter" @bloom="nextBloom" :sky="skyShot" :meteor="meteor" @meteor="holdMeteor(!meteor)" :fish="!!fishShot" @portrait="portrait" :voyage="atSea" :reef="inReef" :moon="inMoon" :soar="inSky" :dive="inDive" :subject="sighting" :coast="fromSeat||onPassage" :train="fromSeat||onPassage?passage:railway?train:null" :next-view="railViews[nextView][0]"
      @seek="selectFrame" @run="runTrain" @view="changeView" v-model:grid="grid" :format="format" @format="lens(zoom,$event)" :desktop="desktop" :looking="looking" :zoom="zoom" :busy="snapping" @zoom="lens" @close="leaveCamera" @shoot="shoot" />
    <div v-show="!loading&&!error" ref="markers" class="studio-markers" aria-hidden="true">
      <span v-for="(label,id) in place.labels" :key="id" hidden :data-id="id" :class="{playing:included(id), current:focus===id, hovered:hoverLabel&&hovered===id}"><i></i></span>
    </div>
    <div ref="hoverTip" v-show="hoverLabel" class="studio-hover" aria-hidden="true">点击 · {{ hoverLabel }}</div>
    <div v-if="desktop&&!loading&&!error&&!composing&&!panel" class="studio-aim" :class="{target:command&&!seated}" aria-hidden="true"></div>
    <div class="studio-top">
      <h1 v-if="atHome" class="house-brand"><em>一里的家</em><small>BEDROOM</small></h1>
      <h1 v-else-if="inPort" class="house-brand"><em>时钟港</em><small>HORLOGE</small></h1>
      <h1 v-else-if="inSky" class="house-brand"><em>风铃群岛</em><small>FUURIN</small></h1>
      <h1 v-else-if="inMoon" class="house-brand"><em>星海列车</em><small>HOSHIMI</small></h1>
      <h1 v-else-if="inDive" class="house-brand"><em>萤火号</em><small>HOTARU</small></h1>
      <h1 v-else-if="inReef" class="house-brand"><em>海底回廊</em><small>BLUE TUNNEL</small></h1>
      <h1 v-else-if="atSea" class="house-brand"><em>星砂丸</em><small>HOSHIZUNA</small></h1>
      <h1 v-else-if="atCape" class="house-brand"><em>白灯塔</em><small>SHIRO</small></h1>
      <h1 v-else-if="seaside" class="house-brand"><em>海风站</em><small>UMIKAZE</small></h1>
      <h1 v-else-if="inShop" class="house-brand"><em>B-SIDE</em><small>下北泽唱片行</small></h1>
      <h1 v-else-if="outside" class="house-brand"><em>下北泽</em><small>NIGHT WALK</small></h1>
      <h1 v-else><em>STARRY<span>★</span></em><small>B1 排练室</small></h1>
      <div class="studio-tools">
        <button type="button" :disabled="loading||!!error" :aria-label="title+'导览'" @click="show('map')">
          <svg viewBox="0 0 24 24"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg><span>导览</span><kbd v-if="desktop">M</kbd>
        </button>
        <button v-if="outside" type="button" class="street-train" :disabled="loading||!!error" :aria-label="commandFor('train')" @click="act('train')">
          <svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M12 3v8M9 14h.1M15 14h.1M8 18l-3 4m11-4 3 4"/></svg><span>电车</span>
        </button>
        <button v-else type="button" :disabled="loading||!!error" :aria-label="fireworks?'收起花火':atHome&&projector?'关闭星空灯':atHome&&raining?'停雨，恢复原窗景':(marine&&!inMoon?'切换时刻，当前':'切换灯光，当前')+modes[lighting]" @click="act('lights')">
          <svg viewBox="0 0 24 24"><path d="M8 16c0-3-3-3-3-8a7 7 0 0 1 14 0c0 5-3 5-3 8zM9 19h6m-5 3h4M12 15v-5l2-2m-2 2-2-2"/></svg><span>{{ inSky?'昼夜':inMoon?'车灯':inDive?'舱灯':inReef?'潮光':marine?'昼夜':fireworks?'收起花火':atHome?(projector?'关星灯':'昼夜'):'灯光' }}</span>
        </button>
        <button type="button" :disabled="loading" class="studio-audio" :aria-pressed="audioOn" @click="toggleSound">
          <svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/><path v-if="audioOn" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path v-else d="m17 10 5 5m0-5-5 5"/></svg>{{ preparing?'准备中':audioOn?'静音':'开声' }}
        </button>
        <button type="button" class="studio-exit" :aria-label="'离开'+title" @click="exit">
          <svg viewBox="0 0 24 24"><path d="M14 6V3H3v18h11v-3M9 12h13m-5-5 5 5-5 5"/></svg><span>离开</span>
        </button>
      </div>
    </div>
    <div v-if="loading||error" class="studio-wait" role="status">
      <b>{{ onStage?'STARRY':title }} <i>★</i></b>
      <p>{{ error||(inPort?'正在登上时钟港…':inSky?'正在飞向风铃群岛…':inMoon?'正在登上星海列车…':inDive?'正在登上萤火号…':inReef?'正在下潜到海底回廊…':atSea?'正在登上星砂丸…':atCape?'正在走向白灯塔…':seaside?'正在走上海风站台…':outside?'正在走进下北泽…':atHome?'正在打开房门…':'正在布置舞台，连接乐器…') }}</p>
      <template v-if="error">
        <button type="button" @click="travel()">{{ onStage?'去一里的家':'回排练室' }}</button>
        <button type="button" @click="retry">重新进入</button>
        <button type="button" @click="show('mix')">使用调音台</button>
      </template>
    </div>
    <div v-show="!loading&&!error" class="studio-controls">
      <div class="studio-shortcuts">
        <button type="button" class="studio-travel" @click="travel(offshore?'home':undefined)">
          <svg viewBox="0 0 24 24"><path d="M3 20V9l9-7 9 7v11h-6v-7H9v7Z"/></svg>
          <span v-if="onStage" class="trip-home">去一里的家 ↗</span>
          <span v-if="onStage" class="trip-brief">回家</span>
          <span v-else-if="offshore">回家 ↗</span>
          <span v-else-if="seaside" class="to-stage"><i>回</i>排练室<i> ↗</i></span>
          <span v-else>{{ atHome?'去排练室':'回排练室' }} ↗</span>
        </button>
        <button v-if="atHome||seaside" type="button" class="studio-stroll coast-trip" @click="travel(seaside?'home':'coast')">
          {{ seaside?'回家':'海风站' }}<i v-if="seaside">↗</i><template v-else> ↗</template>
        </button>
        <button v-if="marine" class="studio-stroll cape-trip" :class="{'coast-trip':offshore}" type="button" aria-keyshortcuts="B" @click="travel(inPort?'soar':inSky?'moon':inMoon?'dive':inDive?'reef':inReef?'voyage':atCape?'coast':'cape')">
          <kbd v-if="desktop">B</kbd>{{ inPort?'返航':inSky?'回站':inMoon?'回艇':inDive?'回廊':inReef?'回船':atCape?'海风站':'白灯塔' }}<i>↗</i>
        </button>
        <button v-if="canLand" class="studio-stroll sail-trip port-trip" type="button" aria-keyshortcuts="N" aria-label="登岛去时钟港" @click="travel('port')">
          <kbd v-if="desktop">N</kbd>登岛<i>↗</i>
        </button>
        <button v-if="canFly" class="studio-stroll sail-trip sky-trip" type="button" aria-keyshortcuts="N" aria-label="乘鲸去风铃群岛" @click="travel('soar')">
          <kbd v-if="desktop">N</kbd>乘鲸<i>↗</i>
        </button>
        <button v-if="canBoardMoon" class="studio-stroll sail-trip moon-trip" type="button" aria-keyshortcuts="N" aria-label="登上星海列车" @click="travel('moon')">
          <kbd v-if="desktop">N</kbd>上车<i>↗</i>
        </button>
        <button v-if="canRepeat" class="studio-stroll sail-trip moon-again" type="button" aria-keyshortcuts="N" aria-label="再乘一趟" @click="rideAgain">
          <kbd v-if="desktop">N</kbd>重乘
        </button>
        <button v-if="inReef" class="studio-stroll sail-trip dive-trip" type="button" aria-keyshortcuts="N" aria-label="登上萤火号" @click="travel('dive')">
          <kbd v-if="desktop">N</kbd>登艇<i> ↓</i>
        </button>
        <button v-if="canDive" class="studio-stroll sail-trip reef-trip" type="button" aria-keyshortcuts="N" @click="travel('reef')">
          <kbd v-if="desktop">N</kbd>下潜<i> ↓</i>
        </button>
        <button v-if="docked" class="studio-stroll sail-trip" type="button" aria-keyshortcuts="N" @click="travel('voyage')">
          <kbd v-if="desktop">N</kbd>登船<i>↗</i>
        </button>
        <button v-if="onStage" type="button" class="studio-stroll" aria-label="逛下北泽夜街" @click="travel('street')">
          <span>逛下北泽 ↗</span><b>夜街</b>
        </button>
        <button type="button" class="studio-camera" aria-label="拍下当前画面" :title="desktop?'拍下当前画面 · 按 C 进入取景':undefined" @click="shoot">
          <svg viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>
        </button>
        <button v-if="inReef" type="button" class="reef-book" aria-keyshortcuts="I" @click="show('guide')">图鉴 {{ book.count }}/4</button>
        <button v-else-if="inPort" type="button" class="port-set" aria-keyshortcuts="R" :aria-label="'换景，当前'+sets[decor]" @click="changeSet">
          <kbd v-if="desktop">R</kbd>换景 <span>{{ decor+1 }}/3</span>
        </button>
        <button v-else-if="inSky" type="button" class="bell-marks" :aria-label="'风铃 '+ringCount(sky.rings)+' / 3 · 打开导览'" @click="show('map')">
          <span v-for="b in islands" :key="b.id" :style="{'--bell':b.ink}" :class="{lit:sky.rings&b.bit}">{{ b.mark }}</span>
          <b>{{ sky.height }} m</b>
        </button>
        <button v-else-if="!inDive&&!inMoon" type="button" class="studio-rain" :aria-pressed="raining" :aria-label="raining?'停雨':marine?'海上阵雨':outside?'夜雨':'窗外下雨'" @click="weather(!raining)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15a4.5 4.5 0 0 1 .8-9 6.7 6.7 0 0 1 12.5 2A4 4 0 0 1 20 15M9 13l-2 4m7-4-4 8m8-6-3 6"/></svg>
          <span>{{ raining?'停雨':marine?'阵雨':'夜雨' }}</span>
        </button>
      </div>
      <div class="studio-hints" role="status" aria-live="polite">
        <span v-if="note">{{ note }}</span>
        <span v-else-if="inPort&&!moved">{{ desktop?'F 转动发条 · V 去前排 · R 换景':'点钟面开幕 · 用摇杆在广场散步' }}</span>
        <span v-else-if="inSky&&sky.goal">飞往{{ soar.presets[sky.goal][0] }} · 转向即可接手</span>
        <span v-else-if="inSky&&!moved">{{ desktop?'WASD 飞行 · 抬头爬升 · G 领航':'推摇杆飞行 · 抬头爬升，低头下降' }}</span>
        <span v-else-if="inMoon&&!moved">{{ desktop?'F 发车 · V 去展望窗 · G 暂停':'点发车柄 · 去展望窗看星门' }}</span>
        <span v-else-if="inDive&&!moved">{{ desktop?'F 操纵杆 · V 去前窗 · G 暂停或继续':'点操纵杆下潜 · 去前窗看海' }}</span>
        <span v-else-if="inReef&&!moved">{{ desktop?'V 换观察点 · C 拍照 · I 图鉴':'拖动看海 · 点取景拍进图鉴' }}</span>
        <span v-else-if="atSea&&!moved&&!passage.position&&!passage.running">{{ desktop?'F 出港 · V 去船头 · G 暂停':'点船舵出港 · 拖动看海' }}</span>
        <span v-else-if="atCape&&!moved&&!above">{{ desktop?'F 登塔 · G 引船 · C 取景':'点灯塔登高 · 点邮筒写明信片' }}</span>
        <span v-else-if="seaside&&!moved&&!seated">{{ desktop?'WASD 走动 · F 互动 · G 坐车':'拖动看海 · 点绿色电车上车' }}</span>
        <span v-else-if="desktop&&!moved&&looking">移动鼠标转头 · 对准物品按 F</span>
        <span v-else-if="!desktop&&!moved">{{ outside?'沿斑马线向前 · 点唱片箱或售货机':atHome?'拖动看四周 · 点电脑写小样':'拖动看四周 · 点乐器加入合奏' }}</span>
      </div>
      <div v-if="desktop" class="look-tools">
        <button type="button" @click="walk.input.toggle()" aria-keyshortcuts="Q">
          <kbd>Q</kbd>{{ looking?'释放鼠标':'恢复转向' }}
        </button>
        <button type="button" @click="compose" aria-keyshortcuts="C"><kbd>C</kbd>{{ cameraLabel }}</button>
      </div>
      <div class="studio-move">
        <div aria-hidden="true" class="studio-stick" ref="joystick">
          <svg viewBox="0 0 100 100"><path d="m44 14 6-6 6 6M44 86l6 6 6-6M14 44l-6 6 6 6m72-12 6 6-6 6"/></svg><i></i>
        </div>
        <div class="studio-keys" aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>
        <span>移动<small v-if="desktop">Shift 加快</small></span>
      </div>
      <button v-if="!desktop" type="button" class="studio-compose" @click="compose">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4"/></svg>{{ cameraLabel }}
      </button>
      <button type="button" class="studio-mix" @click="show('mix')" :aria-label="'调音台，已加入 '+playing.length+' 个声部'">
        <span><svg viewBox="0 0 24 24"><path d="M4 5v14M12 3v18M20 5v14M1 9h6m2 6h6m2-7h6"/></svg>调音台 <b>{{ playing.length }} / 4</b></span>
        <i v-for="t in tracks" :key="t.id" :class="{on:included(t.id)}" :style="{'--channel':t.color, '--level':levels[t.id]/100}"></i>
      </button>
      <div class="studio-side" :class="{'with-stars':atHome&&(projector||canLaunch)||seaside&&seated||offshore}">
        <button v-if="inPort" type="button" class="sky-view port-view" aria-keyshortcuts="V" @click="portView">
          <kbd v-if="desktop">V</kbd>{{ openBox?(full?'停止合奏':'四轨合奏'):(atFront?'回广场':'去前排') }}
        </button>
        <button v-if="inSky" type="button" class="sky-view soar-view" aria-keyshortcuts="V" @click="walk.switchView()">
          <kbd v-if="desktop">V</kbd>{{ sky.front?'跟拍星鲸':'鲸背视角' }}
        </button>
        <button v-if="inMoon&&focus!=='gate'" type="button" class="sky-view moon-view" aria-keyshortcuts="V" @click="jump(moonView)">
          <kbd v-if="desktop">V</kbd>{{ moonView==='start'?'回车厢':moonView==='view'?'去站台':'去展望窗' }}
        </button>
        <button v-if="inDive" type="button" class="sky-view dive-view" aria-keyshortcuts="V" @click="jump(nearGlass?'start':'glass')">
          <kbd v-if="desktop">V</kbd>{{ nearGlass?'回驾驶位':'去前窗' }}
        </button>
        <button v-if="inReef" type="button" class="sky-view reef-view" aria-keyshortcuts="V" @click="observe(species[nextAnimal].id)">
          <kbd v-if="desktop">V</kbd>看{{ species[nextAnimal].label }}
        </button>
        <button v-if="atSea" type="button" class="sky-view voyage-view" aria-keyshortcuts="V" @click="deckView">
          <kbd v-if="desktop">V</kbd>{{ nearBow?'回驾驶舱':'去船头' }}
        </button>
        <button v-if="atCape&&focus!=='tower'" type="button" class="sky-view watch-boat" aria-keyshortcuts="V" @click="goUp">
          <kbd v-if="desktop">V</kbd>{{ above?'看船':'塔顶看船' }}
        </button>
        <button v-if="seaside&&seated&&!train.reduced" type="button" class="sky-view" aria-keyshortcuts="V" @click="rideCoast(true)">
          <kbd v-if="desktop">V</kbd>下一处风景
        </button>
        <button v-if="canLaunch&&fireworks" type="button" class="sky-view next-bloom" aria-keyshortcuts="V" @click="nextBloom">
          <kbd v-if="desktop">V</kbd>换{{ blooms[fireworks%3+1] }}
        </button>
        <button v-else-if="atHome&&projector" type="button" class="sky-view" aria-keyshortcuts="V" @click="changeSeat">
          <kbd v-if="desktop">V</kbd>{{ seated===true?'壁橱观星':'床边仰望' }}
        </button>
        <button v-if="alternate" type="button" class="studio-hide" aria-keyshortcuts="G" @click="alternateAction">
          <kbd v-if="desktop">G</kbd>{{ alternate }}
        </button>
      </div>
      <button v-if="seated||command" type="button" class="studio-act" aria-keyshortcuts="F" @click="act(seated?'stand':focus)">
        <kbd v-if="desktop">F</kbd>{{ seaside&&seated?'回站起身':seated==='nook'?'走出来':seated?'起身':command }}
      </button>
    </div>
    <dialog ref="sheet" :data-panel="panel" class="studio-sheet" aria-labelledby="studio-sheet-title" @close="resume" @click.self="sheet.close()">
      <div>
        <header><h2 id="studio-sheet-title">{{ panelTitle }}</h2><button type="button" aria-label="关闭面板" autofocus @click="sheet.close()">×</button></header>
        <ReefLog v-if="panel==='guide'" :book="book" @observe="observe"/>
        <FloorGuide :port="inPort" :arrived="arrived" v-else-if="panel==='map'" :reef="inReef" :moon="inMoon" :soar="inSky" :dive="inDive" :voyage="atSea" :cape="atCape" :seaside="seaside" :home="atHome" :outside="outside" :place="place" :position="position" :desktop="desktop" :sensitivity="sensitivity" @sensitivity="changeSensitivity" @jump="jump" />
        <SobaMenu v-else-if="panel==='soba'" :dish="draftOrder.dish" :seat="draftOrder.seat" :drink="drink"
          @order="serve" @drinks="addDrink" />
        <StreetDrinks v-else-if="panel==='drinks'" :drink="drink" :order="draftOrder"
          @back="show('soba')" @pick="pick" />
        <RecordBin v-else-if="panel==='records'" :records="records" :initial="binIndex" :active="listening" :can-play="canListen"
          @listen="listen" @mount="placeRecord" @take="take" @mixer="show('mix')" />
        <StudioPhotos v-else-if="panel==='photo'||panel==='album'" :book="inReef?book:null" @guide="show('guide')" :album="album" :shot="photo" :slot="photoSlot"
          @compose="visit" @wall="visit({wall:true,home:true})" />
        <PracticeBook v-else-if="panel==='notes'" :pages="sketches" :draft="draftTitle" :notes="notes" @park="openPark"
          @choose="edit($event);show('riff')" @resume="show('riff')" />
        <RiffPad v-else-if="panel==='riff'" :can-undo="!!undo.length" :can-redo="!!redo.length" :name="draftTitle" @step="step"
          :notes="notes" :home="!onStage" :active="custom" :meters="sound.meters"
          :busy="preparing" :running="custom&&audioOn&&included('mic')&&levels.mic>0" :can-play="!preferences.muted&&!!preferences.effects"
          @edit="edit" @play="demoPlay" @send="sendDemo" @restore="restore" @mixer="show('mix')" />
        <TapeDeck v-else-if="panel==='tapes'" :current="currentTake" :get-stem="sound.getStem" :initial-slot="tapeSlot" @changed="walk?.labelTapes()"
          :running="audioOn" :can-play="!preferences.muted&&!!preferences.effects" @load="loadTape" @mixer="show('mix')" />
        <template v-else-if="panel==='mix'">
          <div class="mix-links">
            <button type="button" class="edit-riff" @click="show('riff')">编辑小样</button>
            <button type="button" class="open-tapes" @click="show('tapes')">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4" width="21" height="16" rx="2"/><path d="M5 20l1.5-4h11l1.5 4M7 7h10M7 13h10"/><circle cx="7" cy="10" r="3"/><circle cx="17" cy="10" r="3"/></svg>
              排练带 · 存档 / WAV
            </button>
          </div>
          <button v-if="previousMix" class="undo-load" type="button" @click="undoLoad">↶ 撤销载入，回到之前的合奏</button>
          <div ref="board" class="studio-channels">
            <div v-for="t in tracks" :key="t.id" :style="{'--channel':t.color}">
              <button type="button" :aria-pressed="included(t.id)" @click="channel(t.id)">
                {{ trackName(t.id) }}<small>{{ included(t.id)?'已加入':'加入 ＋' }}</small>
              </button>
              <i class="studio-vu" aria-hidden="true" :style="{'--signal':'var(--vu-'+t.id+',0)'}"></i>
              <input type="range" :aria-label="trackName(t.id)+'音量'" aria-orientation="vertical" :aria-valuetext="levels[t.id]+'%'"
                min="0" max="100" :value="levels[t.id]" @input="adjust(t.id,+$event.target.value)">
              <b>{{ levels[t.id] }}%</b><small>{{ t.id==='mic'&&custom?'八拍吉他':t.role }}</small>
            </div>
          </div>
          <div class="studio-bus">
            <button type="button" @click="channel('amp')">{{ full?'停止合奏':'四轨合奏' }}</button>
            <button v-if="preferences.muted" type="button" @click="changeSound({muted:false})">解除全站静音</button>
            <button v-else type="button" :disabled="!preferences.effects" :aria-pressed="audioOn" @click="toggleSound">{{ preparing?'取消准备':audioOn?'静音':'开声试听' }}</button>
          </div>
          <p v-if="raining" class="rain-caption">雨声跟随开声，仅在现场播放。<button type="button" @click="weather(false)">停雨</button></p>
          <label>全站互动音量 <input type="range" min="0" max=".5" step=".01" :value="preferences.effects" @input="changeSound({effects:+$event.target.value})">{{ Math.round(preferences.effects*200) }}%</label>
          <p v-if="preferences.muted || !preferences.effects">当前已静音，可调整上方设置。离开排练室会停止合奏。</p>
        </template>
      </div>
    </dialog>
  </main>
</template>
