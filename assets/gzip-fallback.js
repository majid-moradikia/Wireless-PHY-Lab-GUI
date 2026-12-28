/* Minimal RFC 1951 decoder for the deterministic gzip data files in this site.
 * Used only where the native Compression Streams API is unavailable.
 * The known uncompressed length and gzip CRC are both verified. No libraries or CDN.
 */
(function(g){
"use strict";
function inflateGzip(a,expected) {
 if(a[0]!==31||a[1]!==139||a[2]!==8||a[3]!==0)throw Error("Unsupported gzip header");
 const end=a.length-8, out=new Uint8Array(expected);
 let bit=80,pos=0;
 function read(n){
  if(bit+n>end*8)throw Error("Truncated deflate data");
  let v=0;for(let i=0;i<n;i++,bit++)v|=((a[bit>>3]>>(bit&7))&1)<<i;return v;
 }
 function tree(lengths){
  const c=new Uint16Array(16),next=new Uint16Array(16);
  let max=0;
  for(const n of lengths){if(n>15)throw Error("Invalid Huffman length");if(n){c[n]++;max=Math.max(max,n);}}
  let code=0;
  for(let n=1;n<=max;n++){code=(code+c[n-1])<<1;next[n]=code;if(code+c[n]>(1<<n))throw Error("Invalid Huffman tree");}
  const tables=Array.from({length:max+1},()=>new Map());
  lengths.forEach((n,s)=>{if(n)tables[n].set(next[n]++,s);});
  return {max,tables};
 }
 function sym(t){
  let x=0;for(let n=1;n<=t.max;n++){x=(x<<1)|read(1);const v=t.tables[n].get(x);if(v!==undefined)return v;}
  throw Error("Invalid deflate code");
 }
 const lenBase=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],
 lenExtra=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],
 distBase=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],
 distExtra=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
 const fixedL=tree(Array.from({length:288},(_,s)=>s<144?8:s<256?9:s<280?7:8)),fixedD=tree(Array(32).fill(5));
 let last;
 do {
  last=read(1);const type=read(2);
  if(type===0){
   bit=(bit+7)&~7;const n=read(16),inv=read(16);if((n^65535)!==inv||pos+n>out.length||bit/8+n>end)throw Error("Invalid stored block");
   out.set(a.subarray(bit/8,bit/8+n),pos);pos+=n;bit+=n*8;continue;
  }
  let lt=fixedL,dt=fixedD;
  if(type===2){
   const nl=read(5)+257,nd=read(5)+1,nc=read(4)+4,ord=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
   const lens=Array(19).fill(0);for(let i=0;i<nc;i++)lens[ord[i]]=read(3);
   const ct=tree(lens),seq=[];
   while(seq.length<nl+nd){
    const s=sym(ct);
    if(s<=15)seq.push(s);
    else {
     const n=s===16?read(2)+3:s===17?read(3)+3:s===18?read(7)+11:0;
     if(!n||s===16&&!seq.length||seq.length+n>nl+nd)throw Error("Invalid repeated code length");
     const v=s===16?seq[seq.length-1]:0;for(let i=0;i<n;i++)seq.push(v);
    }
   }
   lt=tree(seq.slice(0,nl));dt=tree(seq.slice(nl));
  } else if(type!==1)throw Error("Reserved deflate block type");
  for(;;){
   const s=sym(lt);
   if(s<256){if(pos>=expected)throw Error("Unexpected output length");out[pos++]=s;}
   else if(s===256)break;
   else {
    const li=s-257;if(li<0||li>=lenBase.length)throw Error("Invalid match length");
    const n=lenBase[li]+read(lenExtra[li]),di=sym(dt);if(di>=distBase.length)throw Error("Invalid distance");
    const d=distBase[di]+read(distExtra[di]);
    if(d>pos||pos+n>expected)throw Error("Invalid back-reference");
    for(let i=0;i<n;i++){out[pos]=out[pos-d];pos++;}
   }
  }
 }while(!last);
 if(pos!==expected)throw Error("Unexpected uncompressed length");
 const view=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(view.getUint32(a.length-4,true)!==(expected>>>0))throw Error("Gzip size mismatch");
 const table=new Uint32Array(256);
 for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[i]=c;}
 let crc=0xffffffff;for(let i=0;i<out.length;i++)crc=table[(crc^out[i])&255]^(crc>>>8);
 if(((crc^0xffffffff)>>>0)!==view.getUint32(a.length-8,true))throw Error("Gzip checksum mismatch");
 return out;
}
g.phyInflateGzip=inflateGzip;
})(typeof window!=="undefined"?window:globalThis);
