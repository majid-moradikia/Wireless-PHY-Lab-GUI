/* Static, exact Python experiment replay; nothing here simulates a waveform. */
(function(g){
 "use strict";
 const manifest={"framing":{"raw_bytes":5240427,"compressed_bytes":193135,"sha256":"94d0fc20008a4e5a88bdfebdc6c9bca41d173a51fd84634cd4ab788d8a227a0d","files":["data/framing-03508dc79c17-01.bin"]},"modulation":{"raw_bytes":6932556,"compressed_bytes":387070,"sha256":"9d36e0a885a13198b93bd9242368b7720a763bbf99ec9cfaa2a0e80b7300a2f0","files":["data/modulation-399e5191b5de-01.bin"]},"pulse":{"raw_bytes":11335727,"compressed_bytes":3791311,"sha256":"e55e2860398e863a416ac6ad09c191f726feb4be46368a240d279db1d6191b65","files":["data/pulse-917678b5d332-01.bin","data/pulse-917678b5d332-02.bin","data/pulse-917678b5d332-03.bin","data/pulse-917678b5d332-04.bin"]},"awgn":{"raw_bytes":16056570,"compressed_bytes":5663748,"sha256":"ed2b18ff80c513a8f13376a84eb33273c22a5637e27e1c4a396d9992a099eb32","files":["data/awgn-c79bc6dfed61-01.bin","data/awgn-c79bc6dfed61-02.bin","data/awgn-c79bc6dfed61-03.bin","data/awgn-c79bc6dfed61-04.bin","data/awgn-c79bc6dfed61-05.bin","data/awgn-c79bc6dfed61-06.bin"]},"receiver":{"raw_bytes":16945142,"compressed_bytes":2930089,"sha256":"36f063f46fc7700b1922b0892f6ef943e33af2fb84c8099bba8493db13c3573b","files":["data/receiver-6214b16b21ba-01.bin","data/receiver-6214b16b21ba-02.bin","data/receiver-6214b16b21ba-03.bin"]},"detection":{"raw_bytes":7151635,"compressed_bytes":1125518,"sha256":"f2ad75c98ab03d770fd4190c666ccfcfc8b2d75ea153d2b5e545cd12307e7ce0","files":["data/detection-52095fc6acd2-01.bin","data/detection-52095fc6acd2-02.bin"]},"statistics":{"raw_bytes":1743172,"compressed_bytes":337712,"sha256":"e90c0c15004706a532618c326e3630adb3e3d4d57553b6157ebca1b74fecdaf2","files":["data/statistics-28ee8bf332f2-01.bin"]},"integrated":{"raw_bytes":8152517,"compressed_bytes":1986929,"sha256":"bccc02a345bb716a8bde794a3ad5d7868ed4447027d5cc286330fd99016560f8","files":["data/integrated-9e50b700f520-01.bin","data/integrated-9e50b700f520-02.bin"]},"base":{"raw_bytes":2812046,"compressed_bytes":165479,"sha256":"e33962a6a2df3768e76d5d33e8c280b60a4d4e28d79ceafa1287ddc10f4e83e3","files":["data/base-9c441f9fa1e6-01.bin"]},"reference-traces":{"raw_bytes":6831810,"compressed_bytes":2005877,"sha256":"8781412fbd11c72d21b8e6fffe6383a205da905407257d64848e0328684c0369","files":["data/reference-traces-d923785274d3-01.bin","data/reference-traces-d923785274d3-02.bin","data/reference-traces-d923785274d3-03.bin"]}};
 const baseURL=new URL(".",document.currentScript.src);
 const pending=new Map();
 function delay(ms){return new Promise(r=>setTimeout(r,ms));}
 async function bytesFor(path){
  let last;
  for(let attempt=0;attempt<2;attempt++){
   try{
    const response=await fetch(new URL(path,baseURL),{credentials:"same-origin",cache:attempt?"reload":"default"});
    if(!response.ok)throw Error("HTTP "+response.status);
    return new Uint8Array(await response.arrayBuffer());
   }catch(e){last=e;if(!attempt)await delay(250);}
  }
  throw Error("Unable to fetch the saved experiment ("+last.message+").");
 }
 async function decompress(data,size){
  if(typeof g.DecompressionStream==="function"){
   try {
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
    const raw=new Uint8Array(await new Response(stream).arrayBuffer());
    if(raw.length!==size)throw Error("Unexpected dataset length");
    return raw;
   } catch(e) { /* Some embedded Safari browsers expose an incomplete native API. */ }
  }
  if(typeof g.phyInflateGzip!=="function")throw Error("The gzip decoder did not load.");
  return g.phyInflateGzip(data,size);
 }
 async function requestData(name){
  const item=manifest[name];if(!item)throw Error("Unknown dataset: "+name);
  // Chunks are raw slices of a single gzip member, not individually compressed.
  // Fetch a bounded number at a time on phone connections.
  const zipped=new Uint8Array(item.compressed_bytes);
  let offset=0;
  for(let i=0;i<item.files.length;i+=3){
   const chunks=await Promise.all(item.files.slice(i,i+3).map(bytesFor));
   for(const part of chunks){if(offset+part.length>zipped.length)throw Error("Unexpected compressed dataset length");zipped.set(part,offset);offset+=part.length;}
  }
  if(offset!==zipped.length)throw Error("Missing bytes in saved experiment");
  const raw=await decompress(zipped,item.raw_bytes);
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw));
 }
 function load(name){
  if(pending.has(name))return pending.get(name);
  const p=requestData(name);pending.set(name,p);
  p.then(()=>pending.delete(name),()=>pending.delete(name));
  return p;
 }
 g.phyData={load,manifest};
})(window);
