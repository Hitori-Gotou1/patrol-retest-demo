import * as T from 'three';
import { print } from './prints.js';

const pi=Math.PI;
const colours=[
  ['#ff9961','#ff4726','#d91a35','#ffede0'],
  ['#fff59a','#ffb321','#ef6420','#ffeec5'],
  ['#fff7e4','#fff1dd','#ffbcb4','#f2b9d5'],
];

// One wrap per fish. Mirror the two flanks at the spine and belly. Each
// scale catches a narrow crescent of light on the edge toward the tail.
function scales(id){
  return print(512,512,(c,w,h)=>{
    for(const sign of [-1,1]){
      c.save();
      c.translate(0,h/2);
      c.scale(1,sign);
      const g=c.createLinearGradient(0,0,0,256);
      colours[id].forEach((ink,i)=>g.addColorStop([0,.28,.65,1][i],ink));
      c.fillStyle=g;
      c.fillRect(0,0,w,256);
      if(id===0){
        c.fillStyle='#fff2da';
        c.beginPath();c.moveTo(360,0);
        c.bezierCurveTo(295,80,530,26,402,115);
        c.bezierCurveTo(295,200,233,140,176,256);
        c.lineTo(w,256);c.lineTo(w,0);c.fill();
        c.beginPath();c.ellipse(97,120,20,149,-.22,0,2*pi);c.fill();
      }else if(id===2){
        c.fillStyle='#ff3d24';
        c.beginPath();c.ellipse(387,0,114,96,0,0,2*pi);c.fill();
        c.beginPath();c.ellipse(33,94,61,82,-.43,0,2*pi);c.fill();
      }
      for(let i=0;i<10;i++)for(let j=0;j<10;j++){
        const x=36+j*33+(i%2)*17, y=24+i*20;
        c.beginPath();c.ellipse(x,y,24,17,0,pi*.58,pi*1.42);
        c.lineWidth=3;c.strokeStyle='#9e1c3726';c.stroke();
        c.lineWidth=1.5;c.strokeStyle='#fff7c0b3';c.stroke();
        c.fillStyle='#fffbdf41';c.fill();
      }
      c.beginPath();c.moveTo(362,100);c.bezierCurveTo(326,130,331,156,378,178);
      c.lineWidth=5;c.strokeStyle='#ab314f66';c.stroke();
      c.strokeStyle='#ffffcfab';c.lineWidth=2;c.stroke();
      c.fillStyle='#ff9b827a';c.beginPath();c.ellipse(388,152,21,9,0,0,2*pi);c.fill();
      c.restore();
    }
    // Fins and eyes use pure vertex colours.
    c.fillStyle='white';c.fillRect(0,0,24,24);
  });
}

// The snout points along +X. All parts share a single indexed mesh.
// Fin rays run out from the peduncle and ripple further at the free edges.
export function goldfish(id){
  const positions=[],colours=[],indices=[],uv=[],bend=[];
  function sheet(cols,rows,point){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,ink,u=.02,v=.98,flex=0]=point(i/cols,j/rows,j);
      const k=positions.length/3;
      positions.push(x,y,z);
      colours.push(ink.r,ink.g,ink.b);
      uv.push(u,v);
      if(flex)bend.push([3*k,x,y,z,flex]);
      if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
    }
  }
  sheet(36,32,(t,a)=>{
    const theta=2*pi*a;
    const y=-Math.cos(theta);
    const girth=Math.pow(Math.sin(pi*t),.49)*(.34+1.11*t);
    const r=.173*girth+.034*(1-t)**4;
    const light=.81+.2*y+.17*Math.exp(-((y-.55)**2)*65);
    return [.55*t-.275,.022*Math.sin(pi*t)+y*r,.72*r*Math.sin(theta),new T.Color(light,light,light),t,a];
  });
  function oval(x,y,z,w,h,d,ink){
    const colour=new T.Color(ink);
    sheet(16,10,(u,v)=>{
      const r=Math.sin(v*pi),a=2*pi*u;
      return [x+w*r*Math.sin(a),y+h*Math.cos(v*pi),z+d*r*Math.cos(a),colour];
    });
  }
  const edge=new T.Color('#fff6d8'), ray=new T.Color(id===1?'#ffab20':'#ff432b');
  function fin(t,j,x,y,z,flex=t*t){
    const ink=ray.clone().lerp(edge,Math.min(1,(j%3===1?.26:0)+.65*t**4+(id===2?.23:0)));
    return [x,y,z,ink,.02,.98,flex];
  }
  for(const side of [-1,1]){
    const z=.085*side;
    oval(.185,.028,z,.043,.043,.028,'#a33127');
    oval(.186,.03,z*1.08,.038,.038,.028,'#ffce61');
    oval(.191,.031,z*1.17,.029,.031,.026,'#201831');
    oval(.201,.043,z*1.44,.009,.009,.006,'#fffde9');
    // A twin veil tail, longer on the upper outside rays.
    sheet(16,36,(t,v,j)=>{
      const span=.255+.158*Math.abs(2*v-1)**1.4+.028*Math.sin(5*pi*v);
      const x=-.235-t*span;
      const y=.024*(2*v-1)+(.40*v-.178)*t+.06*t*Math.sin(t*4+v*2);
      return fin(t,j,x,y,side*(.008+.14*t*t+.024*t*Math.sin(6*pi*v)));
    });
    // Paired pectoral and ventral fins.
    for(const rear of [false,true])sheet(9,15,(t,v,j)=>{
      const width=t*Math.sin(.4+v*2.18);
      return fin(t,j,(rear?-.05:.077)-width*(rear?.13:.165),
        (rear?-.117:-.03)-(.184-.11*v)*t,side*((rear?.052:.109)+.064*t),.46*t);
    });
  }
  // Dorsal sail and two small lips.
  sheet(10,27,(t,v,j)=>fin(t,j,.095-.292*v-(.049+.05*v)*t,
    .13-.106*v+(.146-.106*v+.022*Math.sin(pi*v))*t,0,.19*t));
  for(const sign of [-1,1])oval(.274,sign*.009,0,.016,.009,.029,'#ff9b75');
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  const pos=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=.13;
  const fish=new T.Mesh(geo,new T.MeshBasicMaterial({map:scales(id),vertexColors:true,side:T.DoubleSide}));
  fish.sway=phase=>{
    const sin=Math.sin(phase),cos=Math.cos(phase);
    for(const [k,x,y,z,flex] of bend){
      pos.array[k+1]=y+.024*flex*cos;
      pos.array[k+2]=z+flex*(.107*sin+.133*(x+.56)*cos);
    }
    pos.needsUpdate=true;
  };
  return fish;
}
