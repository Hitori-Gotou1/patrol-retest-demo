import { reactive } from 'vue';
import { species, specimen } from './reefLayout.js';

const prefix='hitori:studio:reef:';
function checked(raw){
  return typeof raw==='string'&&raw.length<=420000&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(raw)?raw:'';
}

// Crop around the animal in the actual exposure. Leave room above a ray
// for its long tail and below a jellyfish for the trailing arms.
export function surveyCrop(width,height,id,aim){
  const w=Math.min(width,height*1.5),h=w/1.5;
  const x=width*(aim?.x??.5),y=height*(aim?.y??.5);
  const top=id==='ray'?.655:id==='jelly'?.38:id==='clown'?.395:.5;
  return [Math.max(0,Math.min(width-w,x-w/2)),Math.max(0,Math.min(height-h,y-h*top)),w,h];
}

// The four study prints are independent of the six full-sized wall slots.
// Each key can be overwritten without flushing other observations or tabs.
export function createReefBook(){
  const slots=reactive({});
  let loaded=false;
  function save(id,src){
    if(!specimen(id))return;
    if(src)slots[id]=src;
    else delete slots[id];
    try{
      if(src)localStorage.setItem(prefix+id,src);
      else localStorage.removeItem(prefix+id);
    }catch{book.temporary=true;}
  }
  const book=reactive({
    slots,temporary:false,
    get count(){return Object.keys(slots).length;},
    load(){
      if(loaded)return;
      loaded=true;
      try{
        for(const {id} of species){
          const image=checked(localStorage.getItem(prefix+id));
          if(image)slots[id]=image;
        }
      }catch{book.temporary=true;}
    },
    remove(id){save(id,'');},
    async add(shot){
      if(!shot?.reef||!specimen(shot.subject)||shot.blob?.type!=='image/png')throw Error('Missing specimen');
      const url=URL.createObjectURL(shot.blob);
      try{
        const image=new Image();
        image.src=url;
        await image.decode();
        const paper=document.createElement('canvas');
        paper.width=690;paper.height=460;
        const crop=surveyCrop(image.width,image.height,shot.subject,shot.aim);
        paper.getContext('2d').drawImage(image,...crop,0,0,690,460);
        const thumbnail=checked(paper.toDataURL('image/jpeg',.89));
        if(!thumbnail)throw Error('Thumbnail unavailable');
        save(shot.subject,thumbnail);
      }finally{URL.revokeObjectURL(url);}
    }
  });
  return book;
}
