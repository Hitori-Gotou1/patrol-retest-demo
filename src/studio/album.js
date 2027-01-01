import { ref, shallowRef } from 'vue';
import { validSpec } from './guitarSpec.js';
import { validToy } from './catcher.js';
import { parkFrame } from './parkState.js';
import { bayFrame } from './bay.js';
import { fishFrame } from './shoal.js';
import { trainPosition } from './trainRide.js';
import { printSize } from './framing.js';
import { stage } from './layout.js';
import { home, validSlide } from './homeLayout.js';
import { port, inSquare, validBill } from './portLayout.js';
import { soar,validFlight } from './soarLayout.js';
import { moon, validMoonPose } from './moonLayout.js';
import { dive, platform, validDivePose } from './diveLayout.js';
import { reef, onWalkway, specimen } from './reefLayout.js';
import { voyage } from './voyageLayout.js';
import { cape, clearFooting, passageFrame } from './capeLayout.js';
import { coast, coastPosition } from './coastLayout.js';
import { street } from './streetLayout.js';

export const photoScene = record => record.port ? 'port' : record.soar ? 'soar' : record.moon ? 'moon' : record.dive ? 'dive' : record.reef ? 'reef' : record.voyage ? 'voyage' : record.cape ? 'cape' : record.coast ? 'coast' : record.street ? 'street' : record.home ? 'home' : 'stage';

const slots = [0,1,2,3,4,5];
const table = 'photos';

// Copy only scene state. Never persist a caller's URL, slot, Vue proxies,
// or other fields, and validate again before restoring a stored camera.
function snapshot(record) {
  if (!record?.pose) return null;
  const { home:atHome, look, rain, open, zoom, pose, label, blob } = record;
  const { x, z, yaw, pitch, seated } = pose;
  // Photos predating the street have only a boolean home flag.
  const outside = record.street === true;
  const seaside = record.coast === true;
  const headland = record.cape === true;
  const sailing = record.voyage === true;
  const underwater = record.reef === true;
  const ashore = record.port!=null;
  if (ashore && (rain || seated!==false || pose.upper || !validBill(record.port) || !inSquare(pose))) return null;
  const flying = record.soar === true;
  if (flying && (seated!==false || pose.upper || rain || !validFlight(pose))) return null;
  const riding = record.moon === true;
  if (riding && (seated!==false || pose.upper || rain || !validMoonPose(pose,coastPosition(record.journey)))) return null;
  const diving = record.dive === true;
  if (diving && (seated!==false || pose.upper || rain || !validDivePose(x,z))) return null;
  if (underwater && (seated!==false || pose.upper || rain || !onWalkway(x,z))) return null;
  if ([ashore,flying,riding,diving,underwater,sailing,headland,seaside,outside,atHome].filter(Boolean).length>1) return null;
  if (headland && (seated!==false || !clearFooting(x,z,pose.upper===true))) return null;
  if (sailing && (seated!==false || pose.upper || voyage.obstacles.some(([a,c,w,d])=>
    Math.abs(x-a)<w/2+.22 && Math.abs(z-c)<d/2+.22))) return null;
  const layout = ashore ? port : flying ? soar : riding ? moon : diving ? dive : underwater ? reef : sailing ? voyage : headland ? cape : seaside ? coast : outside ? street : atHome ? home : stage;
  const [left, right, back, front] = layout.bounds;
  if (![atHome,rain,open].every(v => typeof v === 'boolean') ||
      !Number.isInteger(look) || !layout.modes[look] ||
      ![x,z,yaw,pitch,zoom].every(Number.isFinite) ||
      x < left || x > right || z < back || z > front ||
      pitch < -1.32 || pitch > 1.17 || zoom < 1 || zoom > 2.5 ||
      ![false,true,'nook'].includes(seated) ||
      typeof label !== 'string' || !label.trim() || label.length > 80 ||
      !(blob instanceof Blob) || blob.type !== 'image/png' || !blob.size ||
      blob.size > 12 * 1024 * 1024) return null;
  const stool=outside&&[0,1,2].includes(record.stool)?record.stool:1;
  const meal=outside&&[0,1,2].includes(record.meal)?record.meal:null;
  if (seated) {
    const seat = seated === 'nook' ? open && layout.nook :
      outside&&meal!==null&&z!==street.seat.z ? layout.seats[stool] : layout.seat;
    const oldNook=seated==='nook'&&open&&layout.previousNook;
    if ((!seat||x!==seat.x||z!==seat.z)&&(!oldNook||x!==oldNook.x||z!==oldNook.z)) return null;
  }
  const drink=outside&&[0,1,2].includes(record.drink)?record.drink:-1;
  const disc=outside&&[0,1,2].includes(record.disc)?record.disc:0;
  const format=printSize(record.format)?record.format:'native';
  const train=outside?trainPosition(record.train):0;
  const railway=outside&&!seated&&record.railway===true;
  const fish=outside&&!seated&&!railway?fishFrame(record.fish):null;
  const projector=atHome?validSlide(record.projector):0;
  const meteor=!!(projector&&seated&&record.meteor===true);
  const bay=atHome&&!rain&&!projector?bayFrame(record.bay):null;
  const park=atHome&&!seated?parkFrame(record.park):null;
  const plush=atHome&&validToy(record.plush)?record.plush:-1;
  const guitar=atHome?validSpec(record.guitar):0;
  const journey=riding||diving||underwater||sailing||(seaside&&seated)?coastPosition(record.journey):0;
  const savedPose={x,z,yaw,pitch,seated};
  if(headland&&pose.upper===true)savedPose.upper=true;
  if(flying)Object.assign(savedPose,{alt:pose.alt,beat:pose.beat,rings:pose.rings,front:pose.front});
  const wildlife=ashore?{port:{set:record.port.set,band:record.port.band}}:flying?{soar:true}:riding?{moon:true}:diving?{dive:true,rising:record.rising===true&&journey>0&&journey<=platform}:
    underwater?{reef:true,subject:specimen(record.subject)?.id??''}:{};
  return {...wildlife,home:atHome,voyage:sailing,cape:headland,boat:headland?passageFrame(record.boat):null,coast:seaside,journey,guitar,plush,projector,meteor,bay,park,street:outside,train,railway,fish,format,drink,disc,meal,stool,look,rain,open,zoom,pose:savedPose,label,blob};
}

function openAlbum() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hitori:studio:album', 1);
    let blocked = false;
    request.onblocked = () => { blocked = true; reject(); };
    request.onupgradeneeded = () => request.result.createObjectStore(table,{keyPath:'slot'});
    request.onerror = reject;
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
  });
}

export function createAlbum() {
  const photos = shallowRef([]), temporary = ref(false), busy = ref(false);
  let db, disposed = false, loading, pending = Promise.resolve();
  const local = new Set();

  function fallback() {
    db?.close();
    db = undefined;
    temporary.value = true;
  }

  function publish(rows) {
    if (disposed) return;
    const previous = photos.value;
    const next = [];
    for (const row of rows) {
      if (!slots.includes(row.slot) || typeof row.stamp !== 'string' || !row.stamp) continue;
      const record = snapshot(row);
      if (!record) continue;
      const old = previous.find(p => p.slot === row.slot && p.stamp === row.stamp);
      next.push(old || { ...record, slot:row.slot, stamp:row.stamp, url:URL.createObjectURL(record.blob) });
    }
    photos.value = next.sort((a,b) => a.slot - b.slot);
    for (const item of previous) if (!next.includes(item)) URL.revokeObjectURL(item.url);
  }

  // Read and mutate in the SAME transaction. Other tabs may have filled an
  // empty tack, or reused it for another picture, since this board was loaded.
  function transaction(draft, target) {
    return new Promise((resolve,reject) => {
      const tx = db.transaction(table, draft || target ? 'readwrite' : 'readonly');
      const store = tx.objectStore(table);
      const read = store.getAll();
      let rows, changed = false;
      tx.onabort = reject;
      tx.oncomplete = () => resolve({rows,changed});
      read.onsuccess = () => {
        // Some webviews reject Blob writes synchronously before the normal
        // transaction abort event fires.
        try { mutate(); }
        catch { tx.abort(); }
      };
      function mutate() {
        rows = read.result;
        if (disposed) return;
        if (draft) {
          const slot = slots.find(i => !rows.some(row => row.slot === i));
          if (slot === undefined) return;
          const item = {...draft,slot};
          store.add(item);
          rows.push(item);
          changed = true;
        } else if (target) {
          const i = rows.findIndex(row => row.slot === target.slot && row.stamp === target.stamp);
          if (i < 0) return;
          store.delete(target.slot);
          rows.splice(i,1);
          changed = true;
        }
      }
    });
  }

  function run(operation) {
    busy.value = true;
    const job = pending.then(() => !disposed && operation()).catch(() => {
      fallback();
      return false;
    });
    pending = job;
    return job.finally(() => { if (pending === job) busy.value = false; });
  }

  function load() {
    return loading ??= run(async () => {
      db = await openAlbum();
      if (disposed) { db.close(); return; }
      db.onversionchange = db.onclose = fallback;
      publish((await transaction()).rows);
    });
  }

  async function pin(record) {
    const data = snapshot(record);
    if (!data || disposed) return null;
    const stamp = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();
    const draft = {...data,stamp};
    load();
    const result = await run(async () => {
      if (db) {
        try {
          const { rows, changed } = await transaction(draft);
          publish(rows);
          return changed;
        } catch { fallback(); } // Quota, blocked writes or an interrupted connection.
      }
      const slot = slots.find(i => !photos.value.some(p => p.slot === i));
      if (slot === undefined || disposed) return false;
      local.add(stamp);
      publish([...photos.value,{...draft,slot}]);
      return true;
    });
    return result && !disposed ? photos.value.find(p => p.stamp === stamp) ?? null : null;
  }

  async function remove(item) {
    if (!item || disposed || !photos.value.some(p => p.slot === item.slot && p.stamp === item.stamp)) return false;
    const target = {slot:item.slot,stamp:item.stamp};
    return run(async () => {
      if (db) {
        const {rows,changed} = await transaction(null,target);
        publish(rows);
        return changed;
      }
      // Never report a persistent delete when the database is inaccessible.
      if (!local.delete(target.stamp)) return false;
      publish(photos.value.filter(p => p.stamp !== target.stamp));
      return true;
    });
  }

  function dispose() {
    disposed = true;
    db?.close();
    for (const item of photos.value) URL.revokeObjectURL(item.url);
    photos.value = [];
    local.clear();
  }

  return {photos,temporary,busy,load,pin,remove,dispose};
}
