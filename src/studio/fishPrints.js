// The two skies share a horizon, skyline and suspension wires. A crossfade
// changes the time of day inside the glass without doubling any contours.
export function fishSky(sunset){
  return (c,w,h)=>{
    let seed=343;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const rect=(x,y,a,b,ink)=>{c.fillStyle=ink;c.fillRect(x,y,a,b);};
    const disc=(x,y,r,ink)=>{
      c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    const sky=c.createLinearGradient(0,0,0,h);
    const colours=sunset?['#5553a4','#e06485','#ffb454','#ef5d58','#251a57']:['#0a234c','#113e77','#088fa6','#3edbce','#16244e'];
    colours.forEach((ink,i)=>sky.addColorStop([0,.28,.52,.69,1][i],ink));
    rect(0,0,w,h,sky);
    for(let i=0;i<72;i++){
      const x=rand()*w,y=rand()*h*.58;
      rect(x,y,rand()*236,rand()*4+1,sunset?'#ffe48a62':'#87fffd1c');
    }
    const x=w*.703,y=h*.29;
    const aura=c.createRadialGradient(x,y,32,x,y,288);
    aura.addColorStop(0,sunset?'#ffcb66f5':'#8cfafa96');aura.addColorStop(1,'#fffbc700');
    disc(x,y,288,aura);
    disc(x,y,78,sunset?'#fff9b7':'#ffffda');
    if(!sunset){
      for(let j=0;j<230;j++){
        const u=w*rand(),v=rand()*h*.57;
        disc(u,v,rand()*2+.6,'#fff5cbb0');
        if(j%29===0){
          rect(u-1,v-10,2,20,'#fffed7bf');rect(u-6,v-1,12,2,'#fffed7bf');
        }
      }
    }
    for(let layer=0;layer<3;layer++){
      for(let i=-12;i<w;){
        const size=rand()*66+27, top=h*(.48+.095*layer+rand()*.16);
        const ink=['#23346747','#1c265b8c','#141941c2'][layer];
        rect(i,top,size,h-top,ink);
        rect(i+6,top-12,11,12,ink);
        if(rand()>.6)rect(i+21,top-34,2,34,ink);
        for(let a=6;a<size-6;a+=12)for(let b=9;b<h-top;b+=17){
          if(rand()>.57)rect(i+a,top+b,7,8,rand()>.32?'#ffd692bb':'#fff9ba');
        }
        i+=size+1;
      }
    }
    let last;
    for(const [u,v] of [[-130,165],[175,245],[415,387],[615,434],[978,403],[1386,236],[1750,82]]){
      const ink='#191b41e8';
      rect(u,v,7,h-v,ink);
      for(const j of [0,24]){
        rect(u-23,v+j,52,5,ink);
        for(const k of [-20,16])rect(u+k,v+j-9,5,11,ink);
      }
      if(last){
        for(const [n,d] of [[-16,75],[0,101],[6,153],[24,123]]){
          c.strokeStyle='#1b2246ce';c.lineWidth=2;
          c.beginPath();c.moveTo(last[0],last[1]+n);
          c.quadraticCurveTo((last[0]+u)/2,(last[1]+v)/2+d,u,v+n);c.stroke();
        }
      }
      last=[u,v];
    }
    // Light breaks at the surface and fans out toward the sand.
    const beam=c.createLinearGradient(0,0,0,h);
    beam.addColorStop(0,'#afffffaa');beam.addColorStop(.32,'#daffee16');beam.addColorStop(1,'#ffecc600');
    for(let i=0;i<32;i++){
      const x=rand()*w;
      c.beginPath();c.moveTo(x,0);c.lineTo(x+10+rand()*56,0);
      c.lineTo(x-90,h);c.lineTo(x-320,h);c.fillStyle=beam;c.fill();
    }
    for(let i=0;i<400;i++)rect(rand()*w,rand()**3*72,rand()*69,rand()*4,'#affff67c');
  };
}

export function shopSign(c,w,h){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#1e3d65');g.addColorStop(1,'#0b1a36');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.strokeStyle='#57c3c97a';c.lineWidth=2;
  for(let row=0;row<4;row++)for(let i=-1;i<=16;i++){
    for(let k=1;k<6;k++){
      c.beginPath();c.arc(i*96+row%2*48,76+row*39,k*9.6,Math.PI,2*Math.PI);c.stroke();
    }
  }
  c.fillStyle='#102141ee';c.fillRect(365,0,806,h);
  c.strokeStyle='#e6b878';c.lineWidth=4;
  c.strokeRect(10,9,w-20,h-18);
  c.textAlign='center';
  c.shadowBlur=17;c.shadowColor='#ff9831';
  c.fillStyle='#fff6cb';c.font='900 140px serif';
  c.fillText('金  魚  屋',745,141);
  c.shadowBlur=0;
  c.fillStyle='#df422e';c.fillRect(1030,37,64,110);
  c.fillStyle='#fffacd';c.font='bold 43px serif';
  c.fillText('夜',1062,85);c.fillText('店',1062,135);
  c.font='bold 36px serif';
  c.fillText('下 北 沢',224,74);c.fillText('き ん ぎ ょ',1312,74);
}

export function glass(c,w,h){
  const glow=c.createLinearGradient(0,0,0,h);
  glow.addColorStop(0,'#b6fffa9c');glow.addColorStop(.13,'#11ffff00');
  glow.addColorStop(.86,'#27efff00');glow.addColorStop(1,'#45d4ff42');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  c.transform(1,0,-.39,1,0,0);
  for(const [x,width] of [[198,92],[313,15],[1190,12],[1230,185]]){
    c.fillStyle='#dbffff12';c.fillRect(x,0,width,h);
  }
}

// Broken highlights on the stones and the underside of the water surface.
export function ripples(c,w,h){
  const depth=c.createLinearGradient(0,0,0,h);
  depth.addColorStop(0,'#12486c');depth.addColorStop(.55,'#1e8297');depth.addColorStop(1,'#0e334b');
  c.fillStyle=depth;c.fillRect(0,0,w,h);
  let seed=375;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<640;i++){
    const x=w*rand(),y=h*rand(),k=rand();
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+33,y+9*k,x+100*k,y-11);
    c.strokeStyle=i%4?'#69fef534':'#e5ffe498';c.lineWidth=3*k+.5;c.stroke();
  }
}
