import * as T from 'three';
import { loft } from './loft.js';
import { batch } from './kit.js';

// Shared humpback proportions and joint pivots. The two environments
// supply different paints and move the rig along independent paths.
export function whaleRig(scene,{navy,ivory,black,blue,coat}){
  const body=new T.Group(),tail=new T.Group(),fins=[];
  function add(parent,shape,ink,x=0,y=0,z=0){
    const obj=new T.Mesh(shape,ink);
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const trunk=loft([[-5.24,0,.14,.16],[-4.71,.02,.285,.29],[-3.9,.11,.472,.407],[-2.81,.216,.794,.596],
    [-1.57,.14,1.14,.885],[-.52,.04,1.39,1.204],[.39,.052,1.476,1.38],[1.48,.071,1.44,1.396],
    [2.67,.024,1.292,1.31],[3.76,-.014,1.007,1.147],[4.61,-.06,.714,.841],
    [5.16,-.081,.456,.547],[5.459,-.101,.211,.276],[5.54,-.115,.011,.012]]);
  add(body,trunk,coat);
  add(body,loft([[-3.43,1.605,.01,.013],[-3.01,1.211,.314,.124],[-2.52,.916,.311,.211],[-1.63,1.127,.041,.031]]),navy);
  const bead=new T.SphereGeometry(1,10,7);
  for(const side of [-1,1]){
    const fin=new T.Group();fins.push(fin);
    add(fin,loft([[0,0,.14,.32],[.53,-.03,.244,.413],[1.26,-.32,.198,.556],
      [2.13,-.94,.17,.649],[2.83,-1.68,.12,.451],[3.26,-2.387,.069,.291],[3.41,-2.78,.01,.011]],side),ivory);
    add(fin,loft([[0,0,.086,.28,.11],[.53,-.08,.122,.388,.14],[1.26,-.387,.116,.497,.106],
      [2.13,-1.05,.108,.549,.077],[2.83,-1.81,.071,.32,.044],[3.26,-2.6,.006,.021,.027]],side),navy);
    for(const [z,x] of [[.68,.366],[1.12,.238],[1.51,.095],[1.92,-.15],[2.24,-.418],[2.58,-.839]])
      add(fin,bead,ivory,x,0,z*side).scale.set(.114,.081,.16);
    batch(fin);
    fin.position.set(1.61,-.42,side*1.066);
    add(tail,loft([[0,-.31,.245,.303],[.46,-.484,.196,.646],[1.14,-.626,.182,.681,.16],
      [1.78,-.929,.138,.548,.282],[2.27,-1.271,.081,.326,.372],[2.631,-1.75,.01,.012,.46]],side),navy);
    add(tail,loft([[.284,-.546,.03,.051,-.18],[.73,-.651,.065,.431,-.142],[1.399,-.82,.068,.472,.077],
      [1.873,-1.133,.049,.334,.216],[2.41,-1.514,.011,.021,.33]],side),ivory);
    add(body,bead,black,2.19,-.167,side*1.351).scale.set(.161,.12,.051);
    add(body,bead,ivory,2.223,-.129,side*1.398).scale.set(.039,.039,.016);
    for(const [x,y,z] of [[3.56,.83,.65],[3.98,.645,.646],[4.45,.439,.636],[4.91,.248,.554],[5.24,.125,.368],[5.41,.075,.174]])
      add(body,bead,blue,x,y,z*side).scale.set(.119,.084,.107);
  }
  // Merge in local coordinates before attaching the movable joints.
  batch(body);batch(tail);
  tail.position.set(-4.7,.019,0);
  body.add(tail,...fins);scene.add(body);
  return {body,tail,fins};
}
