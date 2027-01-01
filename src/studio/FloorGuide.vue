<script setup>
import { byId } from './soarLayout.js';
import { pierPoints } from './moonLayout.js';
import { computed } from 'vue';

const props=defineProps({
  place:Object, home:Boolean, outside:Boolean, seaside:Boolean, port:Boolean, soar:Boolean, moon:Boolean, arrived:Boolean, dive:Boolean, reef:Boolean, voyage:Boolean, cape:Boolean, position:Object,
  desktop:Boolean, sensitivity:{type:Number,default:100},
});
defineEmits(['jump','sensitivity']);
const hint=computed(()=>{
  if(props.port)return props.desktop?'F 转动发条，开幕后对准乐手按 F 切换声部。G 开幕或谢幕，V 去前排或合奏。R 换景，C 取景，B 返航。':'点钟面开幕，点乐手切换声部。用换景机选背景，点照相馆门口的相机拍合照。走到鲸渡口或点返航回到鲸背。';
  if(props.soar)return props.desktop?'W 前飞，抬头爬升，低头下降。G 领航或停下，V 换视角，F 敲铃。时钟港敲铃后 N 登岛。集齐三铃后去望虹湾，B 回站。':'左手推摇杆前飞，右手上划抬头爬升，下划低头下降。点「飞往」领航，转向即可接手。在时钟港敲铃后可登岛。三铃齐后去望虹湾。';
  if(props.moon)return props.desktop?'G 发车或暂停，V 去展望窗。到站后 V 去站台，G 唤鲸，N 乘鲸或 G 送行。C 取景，0 至 3 选景。车内 N 重乘，B 回萤火号。':'点发车柄，去展望窗看星门。到站后从右侧下车，点钟唤鲸。星鲸停下时点它乘鲸，或取景印明信片。回车厢后可以重乘。';
  if(props.dive)return props.desktop?'F 操纵杆下潜，V 在前窗和驾驶位之间切换，G 随时暂停或继续。到站 G 接车，开门后 N 上车或 G 送行，再按 G 上浮。C 取景，0 至 3 选景。B 回回廊。':'点操纵杆下潜，点「去前窗」看海。到海月站后接车，等水母下车后上车或送行。点深度表选景拍照，后舱门通往回廊。';
  if(props.reef)return props.desktop?'F 对准观察牌拍照，V 换观察点。G 流动或定格，C 取景时按 1 至 4 换动物，空格拍照。I 看图鉴，N 登艇，B 回船。':'点观察牌拍照，点「取景」后选动物，拖动潮汐条，拍照后可收入图鉴。升降舱回船，点「登艇」去萤火号。';
  if(props.voyage)return props.desktop?'WASD 走动，F 操作船舵、船钟或海图。G 出港或暂停，到鲸见湾后 G 看鲸，N 下潜。V 换到船头，C 取景，B 回白灯塔。':'点船舵出港，可绕过船舵走到甲板。到鲸见湾后可敲钟看鲸或下潜。点「取景」可拖动时间轴回看。';
  if(props.cape)return props.desktop?'F 登塔或下楼，G 引船或定格，V 回到塔顶看船。C 取景，照片能印成明信片。靠岸后 N 登船，B 返回海风站。':'点灯塔登高，点「引船进港」看星砂丸靠岸。拖动自由转头，靠岸后可登船。';
  if(props.seaside)return props.desktop?'从两扇车门走进车厢，G 坐窗边发车，V 切换沿途风景。站钟换昼夜，望远镜看海岛。':'点车头上车，点座位发车。站钟换昼夜，望远镜看海岛。沿途照片可以印成车票。';
  if(props.outside)return props.desktop?'金鱼屋按 F 投食、G 换灯、C 拍鱼。唱片店按 F 选碟。面摊按 G 点单。铁道口按 C 拍电车。':'金鱼屋点玻璃投食，点「拍金鱼」定格。唱片行点封套选碟。面摊点红凳入座。铁道口点「拍电车」。';
  if(props.home)return props.desktop?'吉他旁按 G 换漆、试弦。F 玩抓娃娃机。练习本 G 展开乐园。窗边 G 推窗、F 放花火。坐下 G 点星灯。':'去吉他工房换漆、试弦。门边抓娃娃，练习本展开乐园，推窗放花火，坐下点星灯。';
  return props.desktop?'对准音箱按 F 开合奏，对准招牌按 F 换灯光。':'点音箱开合奏，点招牌换灯光。沙发后面的街窗可以看雨。';
});
const points=computed(()=>props.moon&&!props.arrived
  ?Object.fromEntries(Object.entries(props.place.presets).filter(([id])=>!pierPoints.includes(id)))
  :props.place.presets);
const viewBox=computed(()=>props.port?'-10 -10 20 20':props.soar?'-105 -105 210 210':props.moon?'-5 -7 16 14':props.dive?'-4.5 -4.5 9 9':props.reef?'-9 -9 18 18':props.voyage?'-7 -7 14 14':props.cape?'-12 -12 24 24':props.seaside?'-13 -12 24 24':props.outside?'-10 -7.5 20 20':props.home?'-3.1 -3 6.2 6':'-6 -4.7 12 9.4');
const size=computed(()=>props.port?[20,20]:props.soar?[210,210]:props.moon?[16,14]:props.dive?[9,9]:props.reef?[18,18]:props.voyage?[14,14]:props.cape||props.seaside?[24,24]:props.outside?[20,20]:props.home?[6.2,6]:[12,9.4]);
const pointer=computed(()=>{
  const {x,z,yaw}=props.position;
  return 'translate('+x+' '+z+') rotate('+(-yaw*180/Math.PI)+') scale('+(props.port ? 1.73 : props.soar ? 22 : props.home ? .62 : 1)+')';
});
function pin(id){
  const [x,z]=props.place.landmarks[id];
  return {left:(50+100*(x+(props.moon?-3:props.seaside?1:0))/size.value[0])+'%',top:(50+100*(z-(props.outside?2.5:0))/size.value[1])+'%'};
}
</script>

<template>
  <div class="floor-guide" :class="{'with-keys':desktop}">
    <p class="guide-legend">点地名直接过去。<span>▲ 你的位置</span></p>
    <div class="studio-jumps" :style="{'aspect-ratio':size[0]+'/'+size[1]}">
      <svg class="studio-plan" :viewBox="viewBox" aria-hidden="true">
        <g v-if="port" stroke="#ffdfaa" stroke-width=".086" fill="#8e4238">
          <rect x="-6.71" y="-6.151" width="13.42" height="14.42" rx=".32" fill="#61384a"/>
          <rect x="-4.5" y="-8.88" width="9" height="2.73"/>
          <circle cy="-7.57" r="1.22" fill="#152341"/>
          <path d="M-.63-8.14 0-7.58 .92-8.21" fill="none"/>
          <circle r="3.49" cy="1" fill="#356369"/>
          <path d="M0-1.71 .6.36 2.6 1 .6 1.63 0 3.72-.6 1.63-2.6 1-.6.36Z" fill="#fbbc69"/>
          <g v-for="s in [-1,1]" :key="s" :transform="'scale('+s+' 1)'">
            <rect x="5.95" y="-5.31" width="2.78" height="11.027" :fill="s===1?'#b25139':'#12585e'"/>
            <circle cx="4.62" cy="5.68" r=".25" fill="#ffed94"/>
            <circle cx="4.55" cy="-4.45" r=".25" fill="#ffed94"/>
          </g>
          <rect x="-1.7" y="8.26" width="3.4" height="1.71" fill="#96523c"/>
        </g>
        <g v-else-if="soar" stroke="#ffdfaa" stroke-width="1.1">
          <circle r="83" fill="#234167"/>
          <circle r="50" fill="none" stroke-dasharray="3 3" opacity=".55"/>
          <path d="M-37 -63L40 -60L53 48L0 69Z" fill="none" stroke-dasharray="5 3"/>
          <path d="M-34 -18A34 34 0 0 1 34 -18" stroke="#ff9492" stroke-width="4" fill="none"/>
          <path d="M-29 -18A29 29 0 0 1 29 -18" stroke="#91ffeb" stroke-width="4" fill="none"/>
        </g>
        <g v-else-if="moon" fill="#15444b" stroke="#ffda92" stroke-width=".089">
          <g :opacity="arrived?1:.27">
            <rect x="1.55" y="-6.1" width="7.55" height="12.2" fill="#695064" rx=".18"/>
            <path d="M2 -5.8H8.8V5.7H2M2.1 5.7V-5.8" fill="none"/>
            <circle cx="3.7" cy="-4.88" r=".38"/><circle cx="7.68" cy="2.28" r=".41" fill="#af4947"/>
            <rect x="2.68" y="4.47" width="3.09" height=".77"/>
          </g>
          <rect x="-1.45" y="-5.95" width="2.9" height="11.9" rx=".42"/>
          <path d="M-1 -4V-1.2M1 -4V-1.2M-1 1.2V4M1 1.2V4" stroke="#c76a5b" stroke-width=".45"/>
          <path v-if="arrived" d="M.45 0H3.43L3 -.41M3.43 0L3 .41" stroke-width=".16"/>
        </g>
        <g v-else-if="dive" stroke="#8adcd5" fill="#174761" stroke-width=".065">
          <rect x="-2.13" y="-2.84" width="4.26" height="6.38" rx=".82"/>
          <path d="M-1.35 -2.84h2.7M-2.13 -.5v1.7M2.13 -.5v1.7M-.87 3.54H.87" stroke="#ffd89d" stroke-width=".14"/>
          <rect x="-1.5" y="-2.17" width="3" height=".87" rx=".12" fill="#a55e3c"/>
          <circle v-for="(item,id) in place.items" :key="id" :cx="item[0]" :cy="item[1]" r=".137" fill="#ffd186"/>
        </g>
        <g v-else-if="reef" stroke="#72d5db" fill="#144159" stroke-width=".09">
          <rect x="-2.96" y="-7.9" width="5.92" height="15.7" rx=".65"/>
          <path d="M-2.91 -3.12H2.91M-2.91 1.56H2.91M-2.91 6.32H2.91M-2.22 -7.8V7.66M2.22 -7.8V7.66" opacity=".54"/>
          <path d="M-5 -6q-1 -1 -2 0t-1.4 0M5 5q1 -1 2 0t1.4 0M4 -5q1 -1 2 0t1.4 0" fill="none"/>
          <circle v-for="(item,id) in place.items" :key="id" :cx="item[0]" :cy="item[1]" r=".21" fill="#f5c67f"/>
        </g>
        <g v-else-if="voyage" fill="#a65c46" stroke="#ffe1ad" stroke-width=".07">
          <path d="M-7 -7H7V7H-7Z" fill="#0d4656"/>
          <path v-for="i in 8" :key="i" :d="'M-7 '+(i*1.57-7)+'q1 -.7 2 0t2 0m6 0q1 -.7 2 0t2 0'" fill="none" stroke="#488994"/>
          <path d="M0 -6.81Q-2.4 -5.58 -2.4 -1V4.8L-1.7 6H1.7L2.4 4.8V-1Q2.4 -5.58 0 -6.81Z"/>
          <path v-for="i in 9" :key="'board'+i" :d="'M'+(i*.437-2.18)+' -4.67v10'" stroke="#ca8967"/>
          <path d="M-1.64 .2H1.64V4.1H-1.64Z" fill="#12485a"/>
          <path d="M-.96 3.91H.96" stroke-width=".25"/>
          <circle cy="1.1" r=".45" fill="#b76b3d"/>
          <circle cx="-1.09" cy="-3.71" r=".29" fill="#ffb449"/>
          <path d="M0 -5.54V-6.3L-.28 -6M0 -6.3L.28 -6" fill="none"/>
        </g>
        <g v-else-if="cape" fill="#976254" stroke="#ffdfac" stroke-width=".085">
          <path d="M-12 -12H12V12H-12Z" fill="#104661"/>
          <path v-for="i in 11" :key="i" :d="'M-12 '+(i*2-12)+'q1.5 -.7 3 0t3 0m12 0q1.5 -.7 3 0t3 0'" fill="none" stroke="#4898ad"/>
          <path d="M-2 12V-2.5H-3.8V-10.6H3.8V-2.5H2V12"/>
          <path v-for="i in 23" :key="'beam'+i" :d="'M-2 '+(i*.61-2.5)+'h4'" stroke="#ca8664"/>
          <rect x="-3.54" y="-8.69" width="4.58" height="4.58" fill="#392e45"/>
          <circle cx="-1.25" cy="-6.4" r="1.32" fill="#d14246" stroke-width=".27"/>
          <path d="M-1.25 -6.4L11 -10V-6Z" fill="#f7c879" opacity=".48" stroke="none"/>
          <circle cx="-1.25" cy="-6.4" r=".62" fill="#fff7b6"/>
          <circle cx="2.99" cy="-2.48" r=".49" fill="#ffdfa0"/>
          <circle cx="-1.6" cy="3.3" r=".47" fill="#e44231"/>
          <path d="M7 -12Q5 -7 5 2" stroke-dasharray=".4 .3" stroke-width=".14" fill="none"/>
          <path d="M4.2 1h1.6v2L5 4.4 4.2 3Z" fill="#c43d33"/>
        </g>
        <g v-else-if="seaside" fill="#9b6851" stroke="#ffdeae" stroke-width=".06">
          <path d="M-13 -12H11V12H-13Z" fill="#292a47"/>
          <path d="M3.4 -12H11V12H3.4Z" fill="#15556a"/>
          <path v-for="i in 12" :key="i" :d="'M4 '+(i*2-13)+'q1.5 -1 3 0t3 0'" fill="none" stroke="#81cfc7"/>
          <path d="M-2.56 -11H3.4V11H-2.56Z"/>
          <path d="M-2 -11V11" stroke-dasharray=".3 .18" stroke-width=".38"/>
          <path v-for="i in 34" :key="i" :d="'M-5.4 '+(i*.7-12)+'h2.8'" stroke="#a1868e" stroke-width=".18"/>
          <path d="M-4.6 -12V12M-3.4 -12V12" stroke-width=".13"/>
          <rect x="-5.3" y="-8.45" width="2.68" height="11.4" rx=".32" fill="#187163"/>
          <path d="M-2.72 -6.45h.4M-2.72 .95h.4" stroke-width="1.45"/>
          <path d="M-1.1 -10.9H3.3V-7H-1.1Z" fill="#593945"/>
          <circle cx="2.71" cy="-3.2" r=".49" fill="#dd734a"/>
          <path d="M.84 3.55H2.84" stroke-width=".28"/>
        </g>
        <g v-else-if="outside" stroke="#f3cabb" stroke-width=".055" fill="#53394b">
          <path d="M-6.8 -6.6H6.8V12.4H-6.8Z" fill="#38324f"/>
          <path d="M-5.8 0H-6.8V-5.35H-1.8V0H-4.38" fill="#bc5577"/>
          <path d="M6.8 0H1.8V-5.35H6.8Z" fill="#c9814f"/>
          <path d="M-9 -7H9M-9 -5.9H9" fill="none"/>
          <path v-for="n in 17" :key="n" :d="'M'+(n-9)+' -7v1.1'" stroke-width=".18"/>
          <circle cx="-4.3" cy="-2.6" r="1.75" fill="#281f33"/>
          <circle cx="-4.3" cy="-2.6" r=".61" fill="#fda5aa"/>
          <circle v-for="n in 3" :key="n" :cx="2.5+n" cy="-2.6" r=".4" fill="#b8264a"/>
          <path d="M2 .9V0H3.25V.9Z" fill="#7ce4f5"/>
          <path d="M6.8 4.45H7.42V8H6.8Z" fill="#6be8e2"/>
          <path d="M-6.8 12H6.8V10.9H-6.8Z" fill="#793b56"/>
          <path d="M-1.5 2V10M1.5 2V10" stroke-dasharray=".7 .6"/>
        </g>
        <g v-else-if="home" stroke="#f3cabb" stroke-width=".024" fill="#5a3c51">
          <rect x="-2.9" y="-2.8" width="5.8" height="5.6" stroke-width=".045" fill="none"/>
          <rect x="-1.36" y="-2.87" width="2.72" height=".13" fill="#edb479"/>
          <circle cx="-2.595" cy="2" r=".207" fill="#ffdb7a"/>
          <rect x="-1.23" y="-2.61" width="1.88" height=".77" rx=".06"/>
          <rect x="-.82" y="-2.51" width="1.06" height=".16" fill="#f9c8ce"/>
          <circle cx="-.35" cy="-1.47" r=".24" fill="#c47894"/>
          <rect x="-2.74" y="-2.38" width="1.18" height="2.18" rx=".11" fill="#8c506a"/>
          <rect x="-2.59" y="-2.24" width=".87" height=".39" rx=".09" fill="#f9cfab"/>
          <line v-for="y in 6" :key="y" x1="-2.7" :y1="-1.85+.23*y" x2="-1.6" :y2="-1.85+.23*y" opacity=".6"/>
          <rect x="1.85" y="-1.61" width="1.02" height="2.58" rx=".06"/>
          <rect v-for="z in [-1.5,-.27]" :key="z" x="1.94" :y="z" width=".8" height="1.13" fill="#906455"/>
          <circle cx="1.16" cy="-1.85" r=".24" fill="#ca8259"/>
          <line x1="1.1" y1="-1.8" x2="1.41" y2="-2.55" stroke="#e9b881" stroke-width=".09"/>
          <rect x="-1.85" y="-.12" width="2.25" height="1.7" rx=".75" fill="#85516d" stroke-dasharray=".09 .05"/>
          <rect x="-1.31" y=".275" width="1.12" height=".73" rx=".075" fill="#c48a74"/>
          <rect x="-1" y=".39" width=".54" height=".35" transform="rotate(7 -.75 .63)" fill="#fff0c1"/>
          <rect x="-2.1" y="2.53" width="1.85" height=".2" fill="#efad83"/>
          <rect x="-.08" y="2.6" width="1.06" height=".18" fill="#bd8d69"/>
          <rect x="-2.84" y=".82" width=".51" height="1.72" />
          <rect x="1.44" y="2.11" width="1.4" height=".62" fill="#e34e73"/>
        </g>
        <g v-else stroke="#edc59c" stroke-width=".045" fill="#76536a">
          <rect x="-5.8" y="-4.5" width="11.6" height="9" stroke-width=".07" fill="none"/>
          <rect x="-5.75" y="-4.44" width="11.5" height="3.35" fill="#764056" fill-opacity=".72"/>
          <rect x="-2.26" y="-4.33" width="4.52" height=".18" fill="#fca2be"/>
          <circle v-for="[x,z,r] in [[0,-2.95,.58],[-.74,-3.45,.34],[.69,-3.56,.38],[-.85,-2.78,.36],[.85,-2.64,.32]]" :key="x" :cx="x" :cy="z" :r="r" fill="#f0b060"/>
          <g v-for="s in [1,-1]" :key="s">
            <rect x="3.96" y="-3.21" width=".93" height=".82" :transform="'scale('+s+' 1)'" fill="#3c2841"/>
            <rect x="2.3" y="3.53" width="2.5" height=".67" :transform="'scale('+s+' 1)'"/>
            <circle :cx="s*1.78" cy="-1.95" r=".33" :fill="s>0?'#89dbff':'#ff9fca'"/>
            <line :x1="s*1.78" y1="-1.95" :x2="s*1.45" y2="-2.98" stroke-width=".12"/>
          </g>
          <rect x="-5.73" y="-1.1" width=".15" height="3.18" fill="#8ad8dc"/>
          <rect x="-5.55" y="-.88" width="1.09" height="2.78" rx=".2" fill="#a34b70"/>
          <rect x="-3.93" y="-.68" width=".96" height="1.42" rx=".13" fill="#bd8d69"/>
          <rect x="4.43" y="-.69" width="1.14" height="2.46" rx=".08"/>
          <line v-for="i in 9" :key="i" x1="4.68" x2="5.32" :y1="i*.23-.61" :y2="i*.23-.61"/>
          <rect x="-3.57" y="1.16" width=".88" height=".8" fill="#ffcc79" transform="rotate(-8 -3.13 1.55)"/>
          <rect x="-.8" y="4.23" width="1.6" height=".24" fill="#85d9b4"/>
        </g>
      </svg>
      <svg class="studio-plan heading" :class="{airborne:soar||port}" :viewBox="viewBox" aria-hidden="true">
        <g v-if="position">
          <circle :cx="position.x" :cy="position.z" :r="soar ? 10 : home ? .25 : .45" fill="#fff58922" stroke="#ffde77" stroke-width=".03"/>
          <path :transform="pointer" d="M0-.38 .25.26 0 .14 -.25.26Z" fill="#ffdd68" stroke="#20142b" stroke-width=".05"/>
        </g>
      </svg>
      <button v-for="(point,id) in points" :key="id" type="button" :style="pin(id)" :data-point="id" @click="$emit('jump',id)"><span><i v-if="soar && (position?.rings & byId(id)?.bit)" aria-label="已敲响">✓ </i>{{ point[0] }}</span></button>
    </div>
    <p>{{ hint }}<template v-if="!desktop">点「取景」可变焦、换比例。</template></p>
    <section v-if="desktop" class="guide-keys" aria-label="键鼠操作">
      <h3>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>
        </svg>
        移动鼠标转头，无需按住
      </h3>
      <ul>
        <li><kbd>F</kbd>准星对准物品后互动</li>
        <li><kbd>Q</kbd>释放鼠标后点选，再按恢复转向</li>
        <li><kbd>WASD</kbd>移动<kbd>Shift</kbd>按住加快</li>
        <li><kbd>← →</kbd>转身<kbd>↑ ↓</kbd>抬头低头</li>
        <li><kbd>M</kbd>导览<kbd>C</kbd>取景</li>
      </ul>
      <p>浏览器允许时，走动会隐藏光标，转身不受屏幕边缘限制。取景时用滚轮变焦，按 R 换比例，按空格拍照。</p>
      <div class="guide-speed">
        <label for="guide-sensitivity">鼠标灵敏度 <output for="guide-sensitivity">{{ sensitivity }}%</output></label>
        <button type="button" :disabled="sensitivity===100" @click="$emit('sensitivity',100)">恢复默认</button>
        <input id="guide-sensitivity" type="range" min="50" max="180" step="10" :value="sensitivity" aria-label="鼠标灵敏度"
          :aria-valuetext="sensitivity+'%'" @input="$emit('sensitivity',$event.target.valueAsNumber)">
      </div>
    </section>
  </div>
</template>

<style>
.studio-sheet[data-panel=map]{width:min(508px,95vw);max-width:calc(100vw - 12px);max-height:95dvh}
.studio-sheet .floor-guide p{margin:8px 0 12px}
.floor-guide > p:last-of-type{ text-wrap:balance }
.guide-legend{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px}
.guide-legend span{color:#ffde77;font-weight:bold}
.studio-jumps {position:relative;margin:8px 0 13px;isolation:isolate;container-type:inline-size;
  background:linear-gradient(#ffe2a90c 1px,transparent 1px),linear-gradient(90deg,#ffe2a90c 1px,transparent 1px),#32253d;
  background-size:17px 17px;border:1px solid #76566a;border-radius:4px}
.studio-plan.heading{position:absolute;inset:0;z-index:1;pointer-events:none}
.studio-plan.airborne{z-index:0}
.studio-plan{display:block;width:100%;height:auto}
/* Keep centering independent of the shared button press transform. */
.studio-view .studio-jumps button{background:transparent;border:none;padding:0;position:absolute;translate:-50% -50%;color:#fff3d8}
.studio-jumps button:is(:hover,:focus-visible){z-index:2}
/* Keep the street entrance label clear of the arrival marker. */
.studio-jumps button[data-point=return]{margin-top:-13px}
.studio-jumps button span{display:block;padding:6px 9px;background:#23192e;border:1px solid #c79ba2;font-size:13px;line-height:1.45;border-radius:5px;box-shadow:0 3px #180f23}
.studio-jumps button:is(:hover,:focus-visible) span,.studio-jumps [data-point=tapes] span{background:var(--accent);color:#231729;border-color:#ffeead;font-weight:bold}
.studio-jumps button[data-point=start] span{color:#36263e;background:#ffedcb}
.guide-keys {
  padding:18px 20px 10px;background:#191422;border:1px solid #73536a;border-radius:6px;
  color:var(--cream);font-size:14px;
}
.guide-keys h3 {display:flex;align-items:center;gap:9px;color:var(--accent);font-size:16px;margin:0}
.guide-keys svg {width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round}
.guide-keys ul {list-style:none;margin:16px 0 14px;padding:0;display:grid;gap:10px}
.guide-keys li {display:flex;align-items:center;gap:10px}
.studio-view .guide-keys kbd {width:54px;height:26px;font:600 13px var(--mono);background:#35283d;white-space:nowrap}
.guide-keys kbd+kbd {margin-left:6px}
.guide-keys li:first-child kbd {background:var(--accent);color:#211328;border-color:var(--accent)}
.studio-sheet .guide-keys p {font-size:13px;color:#cfbece}
.guide-speed {display:grid;align-items:center;grid-template-columns:1fr auto;border-top:1px dashed #75576a;padding-top:5px}
.guide-speed label {margin:0;font-weight:bold;gap:8px}
.guide-speed output {font:700 14px var(--mono);color:var(--accent)}
.guide-speed button {min-height:36px;font-size:12px;padding:0 6px;background:none;border-color:transparent}
.guide-speed input {width:100%;grid-column:1/-1;accent-color:var(--accent);cursor:pointer}
@media(min-width:800px) and (min-height:541px){
  .studio-sheet[data-panel=map]:has(.with-keys){width:min(862px,96vw)}
  .floor-guide.with-keys{
    display:grid;grid-template-columns:minmax(0,1fr) 328px;column-gap:24px;
    align-items:center;grid-template-rows:auto auto auto;align-content:center;
  }
  .with-keys .studio-jumps{width:min(100%,max(310px,95dvh - 222px));margin:0;justify-self:center}
  .guide-keys{grid-area:1/2/span 3;align-self:center}
  .floor-guide.with-keys > p:last-of-type{margin-bottom:0}
}
@media(max-width:400px){
  .studio-sheet[data-panel=map] > div{padding-inline:10px}
}
/* Leave space for 44px touch targets without moving the landmarks or the player. */
@container (max-width:340px){
  .studio-jumps button span{padding:5px;font-size:12px}
  .studio-jumps button[data-point=tapes]{margin-top:7px}
  .studio-jumps button[data-point=train]{margin-top:4px}
}
@media(min-width:540px) and (max-height:540px){
  .studio-sheet[data-panel=map]{width:min(680px,96vw);max-height:96dvh}
  .studio-sheet[data-panel=map] > div{padding:5px 12px 9px;display:grid;grid-template-columns:minmax(282px,1.3fr) minmax(0,1fr);gap:0 14px;align-items:center}
  .studio-sheet[data-panel=map] header{grid-column:2}
  .studio-sheet[data-panel=map] header h2{font-size:17px}
  .floor-guide{display:contents}
  .floor-guide p{grid-column:2;font-size:12px}
  .guide-legend{flex-direction:column}
  .studio-jumps{grid-area:1/1/span 4;margin:0;justify-self:center;width:100%;max-width:max(282px,88dvh)}
  .guide-keys {grid-column:1/-1}
}
</style>
