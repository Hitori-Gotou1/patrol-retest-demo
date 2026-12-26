import * as T from 'three';
import { seatX } from './sobaMenu.js';

// Translucent wisps sit just inside the far rim. A newly served bowl
// warms up briefly, then settles into a still illustration.
export function buildSteam(scene){
  const uniforms={time:{value:0},seat:{value:1}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 vUv;
      varying float bowl;
      void main(){
        vUv=uv;
        bowl=float(gl_InstanceID);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float time,seat;
      varying vec2 vUv;
      varying float bowl;
      void main(){
        vec2 p=vUv;
        float t=(abs(bowl-seat)<.1?time:0.);
        float heat=sin(t*.5);
        float density=0.;
        for(int i=0;i<3;i++){
          float n=float(i)-1.;
          float h=p.y*(1.+abs(n)*.35);
          float a=h*9.-t*2.+bowl*3.+n*2.1;
          float mid=.5+n*(.19+.05*h)+.053*sin(a)+.027*sin(1.7*a+n);
          float d=(p.x-mid)/(.039+.088*h);
          float veil=smoothstep(.02,.25,h)*(1.-smoothstep(.21,.98,h));
          density+=exp(-d*d)*veil*(.8+.2*sin(a-t));
        }
        gl_FragColor=vec4(1.,.963,.875,density*(.29+heat*.16));
      }
    `
  });
  material.forceSinglePass=true;
  const steam=new T.InstancedMesh(new T.PlaneGeometry(.358,.33),material,seatX.length);
  steam.geometry.computeBoundingBox();
  const wisps=seatX.map((x,i)=>{
    const matrix=new T.Matrix4().makeTranslation(x,1.235,.194);
    steam.setMatrixAt(i,matrix);
    return steam.geometry.boundingBox.clone().applyMatrix4(matrix);
  });
  scene.add(steam);
  let start=null;
  return {
    serve(seat,fresh){
      uniforms.seat.value=seat;
      uniforms.time.value=0;
      start=fresh?performance.now():null;
    },
    advance(now){
      if(start===null)return;
      const t=T.MathUtils.clamp((now-start)/4600,0,1);
      uniforms.time.value=(t===1?0:t)*Math.PI*2;
      if(t===1)start=null;
    },
    // All three bowls share a draw call, only the newly served one moves.
    activeBounds:()=>start===null?null:wisps[uniforms.seat.value]
  };
}
