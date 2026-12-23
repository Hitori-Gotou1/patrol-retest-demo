import * as T from 'three';
import { print } from './prints.js';

// The empty clips hold illustrated souvenirs. Hang a print over one and its
// souvenir comes back when the visitor removes that photo.
function souvenir(c,index){
  const colors=['#ea7b86','#458aa8','#cc6a96','#509e93','#ce8347','#62648a'];
  const ink='#39293e',cream='#ffedcd',color=colors[index];
  c.fillStyle=color;c.fillRect(0,0,432,300);
  const oval=(x,y,r,fill)=>{
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const form=(fill,...points)=>{
    c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.fillStyle=fill;c.fill();
  };
  if(index%3===0){
    oval(305,95,65,cream);
    form(ink,0,160,117,89,162,147,194,133,316,194,365,172,432,202,432,300,0,300);
    form(cream,0,224,432,224,432,300,0,300);
    for(let j=0;j<12;j++){
      c.fillStyle=color;
      c.fillRect((37*j)%380,233+j*6,15+j%4*21,4);
    }
    c.fillStyle=ink;
    c.fillRect(47,32,8,149);c.fillRect(20,55,62,6);
    c.strokeStyle=ink;c.lineWidth=4;
    c.beginPath();c.moveTo(50,56);c.quadraticCurveTo(215,148,432,82);c.stroke();
  }else if(index%3===1){
    oval(213,151,131,ink);
    for(let j=70;j<125;j+=12){
      c.beginPath();c.arc(213,151,j,.12,6.16);c.strokeStyle='#986c80';c.lineWidth=1.7;c.stroke();
    }
    oval(213,151,44,cream);oval(213,151,9,ink);
    form(cream,345,25,357,59,388,70,356,81,345,111,334,81,303,70,334,59);
  }else{
    c.fillStyle=cream;c.fillRect(25,23,382,249);
    c.fillStyle=ink;c.fillRect(42,43,348,126);
    c.textAlign='center';c.font='italic 1000 70px sans-serif';c.fillStyle=cream;
    c.fillText('STARRY',216,134);
    c.fillStyle=ink;c.font='bold 36px monospace';c.fillText('LIVE  /  B1',215,235);
    oval(28,186,22,color);oval(406,186,22,color);
  }
}

export function buildWall(scene,kit){
  const {box,cable,rod,panel,glow,lit,turn}=kit;
  const cork=new T.MeshLambertMaterial({map:print(768,512,(c,w,h)=>{
    c.fillStyle='#b46e58';c.fillRect(0,0,w,h);
    for(let i=1;i<16000;i++){
      c.fillStyle=i%2?'#6e363326':'#ffedb72c';
      c.fillRect((i*281)%w,(i*i*109+131*Math.floor(i/19))%h,i%5+1,1+i%3);
    }
  })});
  box(-1.19,1.65,2.72,1.9,1.41,.067,'#894039');
  box(-1.19,1.65,2.68,1.86,1.37,.034,'#ffce85');
  panel(-1.19,1.65,2.659,1.81,1.32,cork,Math.PI);
  const clips=[], lights=glow('#ffab47',.7), bulb=lit('#fff3bd');
  const tag=new T.MeshBasicMaterial({map:print(624,90,(c,w,h)=>{
    c.fillStyle='#382237';c.fillRect(0,0,w,h);c.fillStyle='#ffefc3';
    c.font='bold 54px monospace';c.textAlign='center';c.fillText('★  PHOTO LOG  ★',w/2,63);
  })});
  panel(-1.19,2.31,2.56,.839,.121,tag,Math.PI);
  const pins=['#fa99b6','#ffd162','#7bced6'];
  for(let row=0;row<2;row++){
    const y=2.215-.569*row;
    cable([[-2.05,y,2.61],[-1.19,y-.069,2.577],[-.33,y,2.61]],.006,'#ffedca');
    for(let j=0;j<4;j++){
      const x=-2.04+.565*j,cy=y-(j%3?.06:0);
      rod(x,cy,2.56,.021,.04,bulb).rotation.x=turn;
      panel(x,cy,2.53,.29,.29,lights,Math.PI);
    }
    for(let column=0;column<3;column++){
      const index=row*3+column, x=-.64-.55*column,cy=y-(column===1?.075:.036);
      const card=new T.Group();
      scene.add(card);
      card.rotation.set(0,Math.PI,[.052,-.058,.069,-.077,.065,-.04][index],'YXZ');
      card.position.set(x,cy-.25,2.576);
      const map=print(512,512,c=>renderCard(c,index));
      const face=panel(0,0,0,.49,.49,new T.MeshBasicMaterial({map}),0,0,card);
      face.userData.slot=index;
      clips.push(face);
      box(x,cy-.022,2.543,.044,.115,.035,pins[(index+row)%3]).rotation.z=.11;
      rod(x,cy,2.519,.011,.021,'#67352e').rotation.x=turn;
    }
  }
  function renderCard(c,index,pic){
    c.fillStyle='#fff4db';c.fillRect(0,0,512,512);
    if(pic){
      const scale=Math.min(462/pic.width,392/pic.height);
      const w=pic.width*scale,h=pic.height*scale;
      c.fillStyle='#33243a';c.fillRect(25,25,462,392);
      c.drawImage(pic,256-w/2,221-h/2,w,h);
    }else{
      c.save();c.translate(25,25);c.scale(462/432,392/300);
      souvenir(c,index);c.restore();
    }
    c.fillStyle='#653747';c.font='bold 34px monospace';
    c.fillText('0'+(index+1),28,476);
    c.fillStyle=pic?'#b42d55':'#82535a';c.textAlign='right';c.font='bold 34px sans-serif';
    c.fillText(pic?pic.caption:'＋ 留影',480,476,350);c.textAlign='left';
  }
  function show(prints,request){
    clips.forEach((clip,index)=>{
      const photo=prints.find(item=>item.slot===index);
      if(clip.userData.stamp===photo?.stamp)return;
      clip.userData.stamp=photo?.stamp;
      const map=clip.material.map;
      function paint(image){
        renderCard(map.image.getContext('2d'),index,image);
        map.needsUpdate=true;
        request();
      }
      if(!photo){paint(null);return;}
      const img=new Image();
      img.onload=()=>{
        if(clip.userData.stamp===photo.stamp)paint(img);
      };
      img.caption=photo.label;
      img.src=photo.url;
    });
  }
  function slotAt(raycaster){
    return raycaster.intersectObjects(clips,false)[0]?.object.userData.slot??-1;
  }
  return {show,slotAt};
}
