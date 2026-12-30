/* Static, exact Python experiment replay. No waveform simulation is executed here.
 * Route-scoped immutable objects, compressed/raw integrity, bounded loading. */
(function(g){
 "use strict";
 const MANIFEST_SHA256="ab591c08250c02b7131abf00abac3259e15396fad1a65314fe5bd6625519bb4a";
 const baseURL=new URL(".",document.currentScript.src);
 let manifest=null, manifestPromise=null;
 const pending=new Map(), queue=[], caseIndices=new Map();
 const MAX_ACTIVE=3;
 let active=0;
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 function cancelled(rec){if(rec&&rec.cancelled)throw Error("Saved experiment load was superseded.");}
 function schedule(job){
  return new Promise((resolve,reject)=>{
   queue.push({job,resolve,reject});
   drain();
  });
 }
 function drain(){
  while(active<MAX_ACTIVE&&queue.length){
   const task=queue.shift();active++;
   Promise.resolve().then(task.job).then(task.resolve,task.reject).finally(()=>{active--;drain();});
  }
 }
 // SHA-256 fallback for an older browser/test harness without Web Crypto.
 // This is a bounded-memory implementation of FIPS 180-4 compression and padding.
 const K=new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
 ]);
 const rotr=(x,s)=>(x>>>s)|(x<<(32-s));
 function fallbackHash(input){
  const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const w=new Uint32Array(64);
  function block(data,o){
   for(let i=0;i<16;i++)w[i]=data.getUint32(o+4*i,false);
   for(let i=16;i<64;i++){
    const x=w[i-15],y=w[i-2];
    const s0=rotr(x,7)^rotr(x,18)^(x>>>3),s1=rotr(y,17)^rotr(y,19)^(y>>>10);
    w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;
   }
   let a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g0=h[6],hh=h[7];
   for(let i=0;i<64;i++){
    const s1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^((~e)&g0);
    const t1=(hh+s1+ch+K[i]+w[i])>>>0;
    const s0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c);
    const t2=(s0+maj)>>>0;
    hh=g0;g0=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
   }
   h[0]=(h[0]+a)>>>0;h[1]=(h[1]+b)>>>0;h[2]=(h[2]+c)>>>0;h[3]=(h[3]+d)>>>0;
   h[4]=(h[4]+e)>>>0;h[5]=(h[5]+f)>>>0;h[6]=(h[6]+g0)>>>0;h[7]=(h[7]+hh)>>>0;
  }
  const n=input.byteLength, view=new DataView(input.buffer,input.byteOffset,n);
  const end=n-(n%64);
  for(let o=0;o<end;o+=64)block(view,o);
  const remain=n-end,tail=new Uint8Array(remain<56?64:128);
  tail.set(input.subarray(end));tail[remain]=0x80;
  const tv=new DataView(tail.buffer);
  tv.setUint32(tail.length-8,Math.floor(n/0x20000000),false);
  tv.setUint32(tail.length-4,(n*8)>>>0,false);
  for(let o=0;o<tail.length;o+=64)block(tv,o);
  return Array.from(h,v=>v.toString(16).padStart(8,"0")).join("");
 }
 async function digest(bytes){
  if(g.crypto&&g.crypto.subtle&&typeof g.crypto.subtle.digest==="function"){
   try {
    const d=await g.crypto.subtle.digest("SHA-256",bytes);
    return Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,"0")).join("");
   } catch(e) { /* Fall back; verification is never disabled. */ }
  }
  return fallbackHash(bytes);
 }
 async function check(bytes, size, hash, label){
  if(size!==undefined&&bytes.byteLength!==size)throw Error("Unexpected "+label+" length");
  if(!/^[0-9a-f]{64}$/.test(hash)||await digest(bytes)!==hash)throw Error("SHA-256 mismatch for "+label);
 }
 // A progress observer receives actual authenticated-object bytes read, not
 // estimated network timing or decoded waveform sizes. The route ticket guards
 // obsolete observers. Verification/decompression/parsing are separate phases.
 function snapshot(rec){
  const parts=rec.parts??[];
  const received=parts.reduce((n,p)=>n+p.received,0),total=rec.total??0;
  let phase=rec.phase;
  if(phase==="transfer"&&received===total){
   phase=parts.some(p=>p.phase==="decode")?"decode":
    parts.some(p=>p.phase==="verify-compressed")?"verify-compressed":
    parts.some(p=>p.phase==="verify-decoded"||p.phase==="decoded")?"verify-decoded":"verify-compressed";
  }
  return {name:rec.name,key:rec.key,scope:rec.scope,phase,received,total,
   partsRead:parts.filter(p=>p.received===p.bytes).length,
   partsVerified:parts.filter(p=>p.verified).length,partCount:parts.length,
   retrying:parts.some(p=>p.phase==="retry")};
 }
 function notifyProgress(rec,phase){
  if(!rec||rec.cancelled)return;
  if(phase)rec.phase=phase;
  const progress=snapshot(rec);
  for(const listener of rec.listeners){
   try{listener(progress);}catch(e){/* Presentation never weakens integrity checks. */}
  }
 }
 async function bytesFor(path, expected, rec, index){
  let last;
  for(let attempt=0;attempt<2;attempt++){
   cancelled(rec);
   const part=rec?.parts?.[index];
   if(part){
    part.received=0;part.verified=false;part.phase=attempt?"retry":"download";
    notifyProgress(rec);
   }
   try{
    const options={credentials:"same-origin",cache:attempt?"reload":"default"};
    if(rec&&rec.controller)options.signal=rec.controller.signal;
    const response=await fetch(new URL(path,baseURL),options);
    if(!response.ok)throw Error("HTTP "+response.status);
    let bytes;
    // Read only the pinned byte count. Stream when supported, and retain
    // the original arrayBuffer path for older browsers/test harnesses.
    if(part&&response.body&&typeof response.body.getReader==="function"){
     const reader=response.body.getReader();
     bytes=new Uint8Array(expected.bytes);
     try {
      for(;;){
       cancelled(rec);
       const {done,value}=await reader.read();
       if(done)break;
       if(part.received+value.byteLength>bytes.length)throw Error("Unexpected saved asset length");
       bytes.set(value,part.received);part.received+=value.byteLength;part.phase="download";
       notifyProgress(rec);
      }
      if(part.received!==bytes.length)throw Error("Unexpected saved asset length");
     }catch(e){try{await reader.cancel();}catch(_){}throw e;}
     finally{reader.releaseLock();}
    }else{
     bytes=new Uint8Array(await response.arrayBuffer());
     if(part){part.received=Math.min(part.bytes,bytes.byteLength);notifyProgress(rec);}
    }
    cancelled(rec);
    if(part){part.phase="verify-compressed";notifyProgress(rec);}
    await check(bytes,expected.bytes,expected.sha256,"saved asset");
    cancelled(rec);
    if(part){part.verified=true;part.phase="verified";notifyProgress(rec);}
    return bytes;
   }catch(e){last=e;cancelled(rec);if(!attempt)await delay(250);}
  }
  throw Error("Unable to fetch or verify the saved experiment ("+last.message+").");
 }
 async function getManifest(){
  if(manifest)return manifest;
  if(!manifestPromise){
   const mpath="manifest.json?v="+MANIFEST_SHA256.slice(0,16);
   const p=schedule(async()=>{
    const bytes=await bytesFor(mpath,{sha256:MANIFEST_SHA256},null);
    const parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
    if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("Invalid saved manifest");
    manifest=parsed;return manifest;
   });
   manifestPromise=p;
   p.catch(()=>{if(manifestPromise===p)manifestPromise=null;});
  }
  return manifestPromise;
 }
 async function decompress(data,size){
  if(typeof g.DecompressionStream==="function"){
   try{
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
    const raw=new Uint8Array(await new Response(stream).arrayBuffer());
    if(raw.length!==size)throw Error("Unexpected dataset length");
    return raw;
   }catch(e){/* Some embedded Safari browsers expose an incomplete native API. */}
  }
  if(typeof g.phyInflateGzip!=="function")throw Error("The gzip decoder did not load.");
  return g.phyInflateGzip(data,size);
 }
 function validateEntry(item){
  if(!item||!Array.isArray(item.parts)||!item.parts.length)throw Error("Missing saved asset manifest");
  if(!["single-gzip","members"].includes(item.mode))throw Error("Unknown saved asset encoding");
  if(!Number.isSafeInteger(item.raw_bytes)||item.raw_bytes<=0||!Number.isSafeInteger(item.compressed_bytes)||item.compressed_bytes<=0)
   throw Error("Invalid saved dataset length");
  let ztotal=0,rtotal=0;
  for(const part of item.parts){
   if(!/^data\/(?:objects\/)?[A-Za-z0-9_-]+\.bin$/.test(part.path)||!Number.isSafeInteger(part.bytes)||part.bytes<=0||!/^[0-9a-f]{64}$/.test(part.sha256))
    throw Error("Invalid saved asset member");
   ztotal+=part.bytes;
   if(item.mode==="members"){
    if(!Number.isSafeInteger(part.raw_bytes)||part.raw_bytes<=0||!/^[0-9a-f]{64}$/.test(part.raw_sha256))throw Error("Invalid gzip member");
    rtotal+=part.raw_bytes;
   }
  }
  if(ztotal!==item.compressed_bytes||(item.mode==="members"&&rtotal!==item.raw_bytes))throw Error("Incomplete saved dataset manifest");
 }
 async function requestData(name,rec,key){
  notifyProgress(rec,"manifest");
  const m=await getManifest();cancelled(rec);
  if(!Object.prototype.hasOwnProperty.call(m,name))throw Error("Unknown dataset: "+name);
  let item=m[name];
  if(key!==undefined){
   let index=item.case_map;
   // Newly partitioned legacy routes have a separate, hash-pinned gzip
   // catalogue. It is fetched only when that route requests its first case.
   // Old inline maps are unchanged. Decoded catalogue metadata is kept only
   // while a route uses it; full numerical data remains application-owned.
   if(item.case_index){
    index=caseIndices.get(name);
    if(!index){
     rec.scope="case-index";
     index=await decodeEntry(item.case_index,rec);cancelled(rec);
     if(!index||typeof index!=="object"||Array.isArray(index)||
      Object.keys(index).length!==item.case_count)throw Error("Invalid saved case catalogue");
     for(const entry of Object.values(index))validateEntry(entry);
     caseIndices.set(name,index);
    }
   }
   if(!index||!Object.prototype.hasOwnProperty.call(index,key))throw Error("Unknown saved case: "+key);
   item=index[key];rec.scope="case";
  }
  return decodeEntry(item,rec);
 }
 async function decodeEntry(item,rec){
  cancelled(rec);validateEntry(item);
  rec.total=item.compressed_bytes;
  rec.parts=item.parts.map(part=>({bytes:part.bytes,received:0,verified:false,phase:"queued"}));
  notifyProgress(rec,"transfer");
  let raw;
  if(item.mode==="single-gzip"){
   // Preserved legacy shards and original compressed wrappers: slices of one member.
   const zipped=new Uint8Array(item.compressed_bytes);
   let offset=0;
   for(let i=0;i<item.parts.length;i+=MAX_ACTIVE){
    cancelled(rec);
    const items=item.parts.slice(i,i+MAX_ACTIVE);
    const slices=await Promise.all(items.map((part,j)=>schedule(()=>bytesFor(part.path,part,rec,i+j))));
    for(const slice of slices){zipped.set(slice,offset);offset+=slice.length;}
   }
   notifyProgress(rec,"verify-compressed");
   await check(zipped,item.compressed_bytes,item.compressed_sha256,"compressed dataset");
   cancelled(rec);
   notifyProgress(rec,"decode");
   // Yield before any synchronous fallback so the stage and Cancel control
   // have an opportunity to render. Already executing JS cannot be preempted.
   await delay(0);
   raw=await schedule(()=>{cancelled(rec);return decompress(zipped,item.raw_bytes);});
  }else{
   // Independent gzip members. The pinned manifest order, length and digest of
   // every compressed part authenticate the exact aggregate stream as well.
   // Decompress only a bounded set at once, rather than retaining zipped bytes.
   raw=new Uint8Array(item.raw_bytes);let offset=0;
   for(let i=0;i<item.parts.length;i+=MAX_ACTIVE){
    cancelled(rec);
    const items=item.parts.slice(i,i+MAX_ACTIVE);
    const slices=await Promise.all(items.map((part,j)=>schedule(async()=>{
     const index=i+j,zipped=await bytesFor(part.path,part,rec,index);cancelled(rec);
     rec.parts[index].phase="decode";notifyProgress(rec);
     await delay(0);cancelled(rec);
     const segment=await decompress(zipped,part.raw_bytes);cancelled(rec);
     rec.parts[index].phase="verify-decoded";notifyProgress(rec);
     await check(segment,part.raw_bytes,part.raw_sha256,"decoded member");
     rec.parts[index].phase="decoded";notifyProgress(rec);
     return segment;
    })));
    for(const slice of slices){raw.set(slice,offset);offset+=slice.length;}
   }
  }
  cancelled(rec);
  notifyProgress(rec,"verify-decoded");
  await check(raw,item.raw_bytes,item.sha256,"decoded dataset");
  cancelled(rec);
  notifyProgress(rec,"parse");await delay(0);cancelled(rec);
  const parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw));
  cancelled(rec);
  notifyProgress(rec,"ready");
  return parsed;
 }
 function loadRecord(name,key,onProgress){
  const id=key===undefined?name:JSON.stringify([name,key]);
  if(pending.has(id)){
   const rec=pending.get(id);
   if(typeof onProgress==="function"){rec.listeners.add(onProgress);notifyProgress(rec);}
   return rec.promise;
  }
  const rec={name,key,cancelled:false,controller:typeof g.AbortController==="function"?new g.AbortController():null,
   promise:null,listeners:new Set(),scope:key===undefined?"workspace":"case",phase:"manifest",parts:[],total:0};
  if(typeof onProgress==="function")rec.listeners.add(onProgress);
  const p=requestData(name,rec,key);rec.promise=p;pending.set(id,rec);
  const done=()=>{rec.listeners.clear();if(pending.get(id)===rec)pending.delete(id);};
  p.then(done,done);
  return p;
 }
 function load(name,onProgress){return loadRecord(name,undefined,onProgress);}
 function loadCase(name,key,onProgress){return loadRecord(name,String(key),onProgress);}
 function cancelPending(id,rec){
  pending.delete(id);rec.cancelled=true;rec.listeners.clear();
  if(rec.controller)rec.controller.abort();
 }
 // Browser retains compressed HTTP-cache bytes; loader does not retain decoded
 // objects. Existing application owns the currently required route objects.
 function retain(names){
  const keep=new Set(names);
  for(const name of caseIndices.keys())if(!keep.has(name))caseIndices.delete(name);
  for(const [id,rec] of pending){
   if(keep.has(rec.name))continue;
   cancelPending(id,rec);
  }
 }
 function retainCases(name,key){
  for(const [id,rec] of pending){
   if(rec.name===name&&rec.key!==undefined&&rec.key!==key)cancelPending(id,rec);
  }
 }
 g.phyData={load,loadCase,retain,retainCases,get manifest(){return manifest;}};
})(window);
