/* Lightweight navigation metadata and presentation; no simulation datasets or processing. */
(function(g) {
"use strict";
const areas=[
 ["overview","Overview"],["system","System Builder"],["impairments","Impairments"],["signals","Signal Explorer"],["budget","Link Budget"],["performance","Performance"],["learn","Learning Center"]
];
const registry=[
  {
    "id": "overview",
    "label": "Overview",
    "area": "overview",
    "group": "Getting started & shared tools",
    "step": "",
    "keywords": "home start catalog experiment find",
    "status": "Navigation"
  },
  {
    "id": "system",
    "label": "System",
    "area": "system",
    "group": "Getting started & shared tools",
    "step": "0.6",
    "keywords": "build configure architecture SISO SIMO MISO MIMO OFDM guided design scenario",
    "status": "Design & exact reference"
  },
  {
    "id": "integrated",
    "label": "Integrated lab",
    "area": "system",
    "group": "Getting started & shared tools",
    "step": "1.8",
    "keywords": "BPSK QPSK 16-QAM 64-QAM end to end transmitter receiver full chain",
    "status": "Recorded experiment"
  },
  {
    "id": "framing",
    "label": "Framing",
    "area": "signals",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.1",
    "keywords": "BPSK QPSK payload CRC bits training packet grouping",
    "status": "Recorded experiment"
  },
  {
    "id": "modulation",
    "label": "Modulation",
    "area": "signals",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.2",
    "keywords": "BPSK QPSK QAM constellation symbol Gray bits",
    "status": "Recorded experiment"
  },
  {
    "id": "pulse",
    "label": "Pulse shaping",
    "area": "signals",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.3",
    "keywords": "RRC root raised cosine upsampling samples matched filter",
    "status": "Recorded experiment"
  },
  {
    "id": "awgn",
    "label": "AWGN",
    "area": "impairments",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.4",
    "keywords": "white noise SNR Eb/N0 Es/N0 noise variance Gaussian",
    "status": "Recorded experiment"
  },
  {
    "id": "receiver",
    "label": "Receiver",
    "area": "signals",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.5",
    "keywords": "matched filter sampling clock timing decision symbols",
    "status": "Recorded experiment"
  },
  {
    "id": "detection",
    "label": "Detection",
    "area": "signals",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.6",
    "keywords": "ML MAP hard soft bits demap LLR decision",
    "status": "Recorded experiment"
  },
  {
    "id": "statistics",
    "label": "Statistics",
    "area": "performance",
    "group": "Phase 1 · Single-carrier baseband",
    "step": "1.7",
    "keywords": "BER SER confidence interval error probability comparison",
    "status": "Recorded experiment"
  },
  {
    "id": "signals",
    "label": "Signals",
    "area": "signals",
    "group": "Getting started & shared tools",
    "step": "0.4",
    "keywords": "trace input output waveform constellation signal stage bit sample",
    "status": "Recorded signal traces"
  },
  {
    "id": "performance",
    "label": "Reference performance",
    "area": "performance",
    "group": "Getting started & shared tools",
    "step": "0.5",
    "keywords": "BER SER EVM SNR sweep reference BPSK comparison",
    "status": "Recorded comparison"
  },
  {
    "id": "impairments",
    "label": "Impairments",
    "area": "impairments",
    "group": "Getting started & shared tools",
    "step": "0.6",
    "keywords": "channel CFO noise IQ RF phase interference overview",
    "status": "Impairment demonstrations"
  },
  {
    "id": "budget",
    "label": "Link budget",
    "area": "budget",
    "group": "Getting started & shared tools",
    "step": "2.3",
    "keywords": "power antenna gain EIRP path loss sensitivity noise figure dBm margin",
    "status": "Engineering calculations"
  },
  {
    "id": "fading",
    "label": "Flat fading",
    "area": "impairments",
    "group": "Phase 2 · Physical wireless link",
    "step": "2.5",
    "keywords": "Rayleigh Rician SISO flat channel outage",
    "status": "Recorded experiment"
  },
  {
    "id": "multipath",
    "label": "Multipath",
    "area": "impairments",
    "group": "Phase 2 · Physical wireless link",
    "step": "2.6",
    "keywords": "frequency selective FIR ISI taps channel",
    "status": "Recorded experiment"
  },
  {
    "id": "mobility",
    "label": "Mobility",
    "area": "impairments",
    "group": "Phase 2 · Physical wireless link",
    "step": "2.7",
    "keywords": "Doppler temporal fading time correlation",
    "status": "Recorded experiment"
  },
  {
    "id": "coverage",
    "label": "Coverage & performance",
    "area": "performance",
    "group": "Phase 2 · Physical wireless link",
    "step": "2.8",
    "keywords": "outage reliability link margin distance",
    "status": "Recorded experiment"
  },
  {
    "id": "physical",
    "label": "Physical link",
    "area": "system",
    "group": "Phase 2 · Physical wireless link",
    "step": "2.9",
    "keywords": "full chain path loss thermal noise EIRP physical link",
    "status": "Recorded experiment"
  },
  {
    "id": "dac",
    "label": "TX DAC",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.1",
    "keywords": "digital analog conversion quantization",
    "status": "Recorded experiment"
  },
  {
    "id": "rf",
    "label": "TX RF conversion",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.2",
    "keywords": "RF upconversion frequency conversion filter spectrum",
    "status": "Recorded experiment"
  },
  {
    "id": "pa",
    "label": "TX power amplifier",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.3",
    "keywords": "nonlinearity clipping PAPR ACLR AM AM AM PM",
    "status": "Recorded experiment"
  },
  {
    "id": "rxcascade",
    "label": "RX cascade",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.4",
    "keywords": "receiver gain noise figure Friis",
    "status": "Recorded experiment"
  },
  {
    "id": "rfimpairments",
    "label": "RF IQ/CFO/phase noise",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.5",
    "keywords": "I/Q imbalance carrier frequency offset oscillator phase noise",
    "status": "Recorded experiment"
  },
  {
    "id": "rxadc",
    "label": "RX AGC/ADC",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.6",
    "keywords": "gain control quantization sampling saturation",
    "status": "Recorded experiment"
  },
  {
    "id": "rfinteraction",
    "label": "RF interactions",
    "area": "impairments",
    "group": "Phase 3 · RF components & impairments",
    "step": "3.7",
    "keywords": "RF front end interaction EVM BER",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdm",
    "label": "OFDM fundamentals",
    "area": "system",
    "group": "Phase 4 · OFDM",
    "step": "4.1",
    "keywords": "orthogonal subcarriers FFT IFFT resource grid",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmmultipath",
    "label": "OFDM multipath",
    "area": "impairments",
    "group": "Phase 4 · OFDM",
    "step": "4.2",
    "keywords": "cyclic prefix CP ISI ICI FER",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmequalization",
    "label": "OFDM equalization",
    "area": "signals",
    "group": "Phase 4 · OFDM",
    "step": "4.3",
    "keywords": "zero forcing ZF MMSE CSI equalizer",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmchannelestimation",
    "label": "OFDM channel estimation",
    "area": "signals",
    "group": "Phase 4 · OFDM",
    "step": "4.4",
    "keywords": "pilots LS interpolation channel estimation CSI",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmrfimpairments",
    "label": "OFDM RF impairments",
    "area": "impairments",
    "group": "Phase 4 · OFDM",
    "step": "4.5",
    "keywords": "RF CFO PA PAPR ACLR phase noise ICI",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmcapstone",
    "label": "OFDM capstone",
    "area": "system",
    "group": "Phase 4 · OFDM",
    "step": "4.6",
    "keywords": "end to end OFDM BER EVM packet comparison",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmtiming",
    "label": "OFDM timing",
    "area": "impairments",
    "group": "Phase 5 · Synchronization",
    "step": "5.1",
    "keywords": "integer timing acquisition correlation preamble",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmcfo",
    "label": "OFDM CFO",
    "area": "impairments",
    "group": "Phase 5 · Synchronization",
    "step": "5.2",
    "keywords": "carrier frequency offset synchronization estimation correction",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmclock",
    "label": "OFDM clock sync",
    "area": "impairments",
    "group": "Phase 5 · Synchronization",
    "step": "5.3",
    "keywords": "fractional timing sampling clock offset SCO drift",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmacquisition",
    "label": "OFDM acquisition + tracking",
    "area": "impairments",
    "group": "Phase 5 · Synchronization",
    "step": "5.4",
    "keywords": "joint timing CFO pilot tracking preamble",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmsync",
    "label": "OFDM practical sync capstone",
    "area": "system",
    "group": "Phase 5 · Synchronization",
    "step": "5.5",
    "keywords": "integrated practical synchronization receiver",
    "status": "Recorded experiment"
  },
  {
    "id": "blockcoding",
    "label": "CRC and block codes",
    "area": "signals",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.1",
    "keywords": "CRC parity Hamming syndrome decoding errors",
    "status": "Recorded experiment"
  },
  {
    "id": "convolutional",
    "label": "Convolutional coding and Viterbi",
    "area": "signals",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.2",
    "keywords": "FEC trellis convolution Viterbi hard puncturing coding",
    "status": "Recorded experiment"
  },
  {
    "id": "softviterbi",
    "label": "Soft-decision Viterbi and LLRs",
    "area": "signals",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.3",
    "keywords": "soft LLR Viterbi trellis quantization",
    "status": "Recorded experiment"
  },
  {
    "id": "interleaving",
    "label": "Interleaving and burst-error resilience",
    "area": "signals",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.4",
    "keywords": "burst errors interleaver channel coding",
    "status": "Recorded experiment"
  },
  {
    "id": "ldpc",
    "label": "LDPC coding and iterative decoding",
    "area": "signals",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.5",
    "keywords": "belief propagation Tanner graph parity check low density iterative",
    "status": "Recorded experiment"
  },
  {
    "id": "polar",
    "label": "Polar coding and decoding",
    "area": "signals",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.6",
    "keywords": "polar transform frozen bits successive cancellation SCL code",
    "status": "Recorded experiment"
  },
  {
    "id": "codedofdm",
    "label": "Coded OFDM and adaptive MCS",
    "area": "system",
    "group": "Phase 6 · Channel coding & error control",
    "step": "6.7",
    "keywords": "adaptive MCS fixed policy coding goodput BER PER",
    "status": "Recorded experiment"
  },
  {
    "id": "simo",
    "label": "SIMO and receive diversity",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.1",
    "keywords": "receive diversity MRC EGC selection combining antennas",
    "status": "Recorded experiment"
  },
  {
    "id": "spatial",
    "label": "Spatial correlation and antenna arrays",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.2",
    "keywords": "correlation antenna arrays covariance diversity rank",
    "status": "Recorded experiment"
  },
  {
    "id": "csi",
    "label": "Practical CSI and antenna selection",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.3",
    "keywords": "pilot estimation CSI antenna selection feedback",
    "status": "Recorded experiment"
  },
  {
    "id": "alamouti",
    "label": "MISO transmit diversity and Alamouti",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.4",
    "keywords": "MISO transmit diversity STBC two transmitters",
    "status": "Recorded experiment"
  },
  {
    "id": "beamforming",
    "label": "Single-user beamforming and TX selection",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.5",
    "keywords": "transmit MRT beam steering antenna selection CSI",
    "status": "Recorded experiment"
  },
  {
    "id": "mimo",
    "label": "Single-user MIMO spatial multiplexing",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.6",
    "keywords": "spatial multiplexing streams ZF MMSE MIMO rank",
    "status": "Recorded experiment"
  },
  {
    "id": "mimoofdm",
    "label": "Practical MIMO-OFDM",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.7",
    "keywords": "MIMO-OFDM spatial multiplexing frequency selective pilot CP channel estimation",
    "status": "Recorded experiment"
  },
  {
    "id": "codedmimo",
    "label": "Integrated coded MIMO-OFDM and adaptive MCS",
    "area": "system",
    "group": "Phase 7 · Antennas & single-user MIMO",
    "step": "7.8",
    "keywords": "coded MIMO OFDM adaptive MCS goodput Alamouti beamforming MMSE Viterbi convolutional CRC",
    "status": "Recorded experiment"
  },
  {
    "id": "multiuser",
    "label": "Two-user uplink and downlink · time access",
    "area": "system",
    "group": "Phase 8 · Multiuser communication",
    "step": "8.1",
    "keywords": "multiuser uplink downlink TDMA time slots cochannel overlap near-far collision interference fairness QPSK SINR Jain",
    "status": "Recorded experiment"
  },
  {
    "id": "scheduler",
    "label": "Channel-aware time-slot scheduling and proportional fairness",
    "area": "system",
    "group": "Phase 8 · Multiuser communication",
    "step": "8.2",
    "keywords": "multiuser channel-aware scheduling proportional fairness round robin RR max-SNR PF allocation airtime throughput goodput Jain uplink downlink near-far","status": "Recorded experiment"
  },
  {
    "id": "ofdma",
    "label": "OFDMA fundamentals · orthogonal multiuser resource allocation",
    "area": "system",
    "group": "Phase 8 · Multiuser communication",
    "step": "8.3",
    "keywords": "OFDMA OFDM TDMA multiuser time frequency resource elements allocation localized distributed orthogonal CP FFT QPSK uplink downlink goodput fairness",
    "status": "Recorded experiment"
  },
  {
    "id": "ofdmascheduling",
    "label": "OFDMA subcarrier scheduling · channel awareness and fairness",
    "area": "system",
    "group": "Phase 8 · Multiuser communication",
    "step": "8.4",
    "keywords": "OFDMA OFDM adaptive subcarrier frequency scheduling resource allocation channel aware max rate proxy proportional fairness PF EWMA localized distributed orthogonal QPSK uplink downlink goodput Jain",
    "status": "Recorded experiment"
  },
  {
    "id": "ulmumimo",
    "label": "Uplink MU-MIMO · spatial separation of two users",
    "area": "system",
    "group": "Phase 8 · Multiuser communication",
    "step": "8.5",
    "keywords": "uplink MU MIMO multiuser spatial multiplexing matched filter MF MRC ZF MMSE rank conditioning orthogonal near collinear Rayleigh AWGN interference two users spatial receiver erasure goodput Jain",
    "status": "Recorded experiment"
  },
  {
    "id": "dlmumimo",
    "label": "Downlink MU-MIMO · transmit precoding for two users",
    "area": "system",
    "group": "Phase 8 · Multiuser communication",
    "step": "8.6",
    "keywords": "downlink MU MIMO transmit precoding beamforming MRT ZF RZF rank orthogonal collinear Rayleigh AWGN interference base station two users power energy cross term goodput",
    "status": "Recorded experiment"
  },
  {
    "id": "learn",
    "label": "Learn",
    "area": "learn",
    "group": "Getting started & shared tools",
    "step": "0–8.6",
    "keywords": "guide definitions formulas interview questions concepts tutorial",
    "status": "Learning resources"
  }
];
const standalone=[
 {href:"./phase2/power_calibration.html",label:"TX power calibration",group:"Phase 2 · Physical wireless link",step:"2.1",keywords:"power calibration watt dBm reference plane",status:"Engineering guide"},
 {href:"./phase2/path_loss.html",label:"Large-scale propagation and path loss",group:"Phase 2 · Physical wireless link",step:"2.2",keywords:"propagation distance FSPL shadowing path loss",status:"Engineering guide"},
 {href:"./phase2/link_budget.html",label:"Standalone link budget",group:"Phase 2 · Physical wireless link",step:"2.3",keywords:"EIRP antenna gain margin link budget",status:"Engineering guide"},
 {href:"./phase2/receiver_noise.html",label:"Receiver noise and sensitivity",group:"Phase 2 · Physical wireless link",step:"2.4",keywords:"noise figure Friis thermal sensitivity",status:"Engineering guide"},
 {href:"./learning/index.html",label:"All learning guides",group:"Getting started & shared tools",step:"0–8.6",keywords:"learning guides mathematics tutorials interviews",status:"Learning resources"}
];
const entries=[...registry,...standalone];
const byId=new Map(registry.map(r=>[r.id,r]));
const groups=[...new Set(entries.map(r=>r.group))];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const btn=(a,label,value,cls="",extra="")=>'<button type="button" class="'+esc(cls)+'" data-action="'+esc(a)+'" data-value="'+esc(value)+'" '+extra+'>'+esc(label)+'</button>';
const get=id=>document.getElementById(id);
let connected=false,route="overview",trigger=null,sectionTargets=[],groupStates=new Map(),lastSearch="";
const normalize=v=>String(v??"").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu," ").trim();
function areaMarkup(){return areas.map(([id,label])=>btn("nav",label,id,"ux-area-link",'data-ux-area="'+id+'"')).join("");}
function markCurrent(){
 for(const b of document.querySelectorAll("[data-ux-area]")){
  const id=b.dataset.uxArea,active=byId.get(route)?.area===id;
  b.classList.toggle("ux-current-area",active);
  if(id===route)b.setAttribute("aria-current","page");else if(active)b.setAttribute("aria-current","location");else b.removeAttribute("aria-current");
 }
 for(const b of document.querySelectorAll("[data-ux-route]")){
  if(b.dataset.uxRoute===route)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 }
}
function catalogMarkup(query){
 // Step and explicit phase are structured filters, not fuzzy substrings.
 const stepTerms=[...String(query).matchAll(/\b(?:step\s+)?(\d+\.\d+)\b/gi)].map(m=>m[1]);
 const phaseTerms=[...String(query).matchAll(/\bphase\s+(\d+)\b/gi)].map(m=>m[1]);
 const terms=normalize(String(query).replace(/\b(?:step\s+)?\d+\.\d+\b/gi," ").replace(/\bphase\s+\d+\b/gi," ")).split(" ").filter(Boolean);
 const found=entries.filter(r=>{
  const phase=/^([0-9]+)\.[0-9]+$/.exec(r.step||"")?.[1];
  return (!stepTerms.length||stepTerms.includes(r.step))&&(!phaseTerms.length||phaseTerms.includes(phase))&&terms.every(t=>normalize([r.label,r.id,(stepTerms.length||phaseTerms.length)?"":r.group,r.step,r.keywords,r.status].join(" ")).includes(t));
 });
 const filtering=!!String(query).trim();
 const out=groups.map(group=>{
  const rows=found.filter(r=>r.group===group);if(!rows.length)return "";
  const open=filtering||groupStates.get(group)===true||(!groupStates.has(group)&&rows.some(r=>r.id===route));
  return '<details class="ux-catalog-group" data-ux-group="'+esc(group)+'" '+(open?'open':'')+'><summary>'+esc(group)+' <span class="ux-count">'+rows.length+'</span></summary><ul>'+rows.map(r=>'<li>'+(r.id?btn("nav",r.label,r.id,"ux-catalog-link",'data-ux-route="'+esc(r.id)+'" aria-label="'+esc((r.step?r.step+" · ":"")+r.label)+'"'):'<a class="ux-catalog-link" href="'+esc(r.href)+'">'+esc(r.label)+'</a>')+'<span class="ux-catalog-caption">'+esc((r.step?r.step+" · ":"")+r.status)+'</span></li>').join("")+'</ul></details>';
 }).join("");
 return {html:out||'<p class="note">No matching experiments. Try a broader topic, phase number, or acronym.</p>',count:found.length};
}
function updateCatalog(query=""){
 const results=get("ux-catalog-results"),count=get("ux-catalog-count");if(!results||!count)return;
 if(lastSearch==="")for(const el of results.querySelectorAll("[data-ux-group]"))groupStates.set(el.dataset.uxGroup,el.open);
 lastSearch=query;
 const v=catalogMarkup(query);results.innerHTML=v.html;count.textContent=v.count+" destinations";markCurrent();
}
function openCatalog(invoker=null,query=""){
 const dialog=get("ux-catalog");if(!dialog)return;
 trigger=invoker||document.activeElement;
 const s=get("ux-search");if(s){s.value=query;updateCatalog(query);}
 if(!dialog.open){
   if(typeof dialog.showModal==="function")dialog.showModal();else{dialog.setAttribute("open","");dialog.setAttribute("aria-modal","false");}
 }
 for(const b of document.querySelectorAll("[data-ux-open]"))b.setAttribute("aria-expanded","true");
 s?.focus();
}
function closeCatalog({restoreFocus=true}={}){
 const dialog=get("ux-catalog");if(dialog?.open){if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");}
 for(const b of document.querySelectorAll("[data-ux-open]"))b.setAttribute("aria-expanded","false");
 if(restoreFocus&&trigger?.isConnected)trigger.focus({preventScroll:true});
 trigger=null;
}
function update(page){
 const next=byId.get(page);if(!next)return;
 // Immutable shell: only current-route markings and breadcrumb change.
 if(route!==page&&get("ux-catalog")?.open)closeCatalog({restoreFocus:false});
 route=page;markCurrent();
 const b=get("ux-breadcrumb");
 if(b){
  const a=areas.find(([id])=>id===next.area)?.[1]??"Overview";
  const label=page===next.area?a:a+" / "+(next.step?next.step+" · ":"")+next.label;
  b.textContent=label;b.title=label;
 }
 const local=get("ux-local");if(local)local.hidden=true;
}
function sections(app){
 const el=get("ux-local"),list=get("ux-local-list");
 if(!el||!list||!app)return;
 // No modifications to scientific section markup or its control identity.
 const candidates=[...app.children].filter(x=>x.matches("section")&&x.querySelector("h2"));
 sectionTargets=candidates.map(x=>x.querySelector("h2"));
 if(sectionTargets.length<4||route==="overview"){el.hidden=true;return;}
 list.innerHTML=sectionTargets.map((h,i)=>'<li><button type="button" data-ux-jump="'+i+'">'+esc(h.textContent.trim())+'</button></li>').join("");
 el.hidden=false;el.open=false;
}
function overviewMarkup(){
 return '<div class="page-top"><div><h1>Wireless PHY Laboratory</h1><p>Choose a communication system, open an actual recorded experiment, or study a concept. Follow a signal from source bits through the channel to the receiver.</p></div></div>'
 +'<section class="panel ux-start"><h2>Start your work</h2><div class="ux-start-grid">'
 +'<div><h3>Build and inspect a system</h3><p>Configure a compatible system and inspect its signal path. A saved run is available only for matching executed configurations.</p>'+btn("nav","Open System Builder","system","primary")+'</div>'
 +'<div><h3>Open a recorded experiment</h3><p>Find a topic, compare actual measured cases, and inspect recorded signals. No arbitrary live Python execution in the browser.</p><button type="button" class="primary" data-ux-open aria-controls="ux-catalog" aria-expanded="false">Find experiment</button></div>'
 +'<div><h3>Learn engineering concepts</h3><p>Read formulas, experiments, assumptions and interview questions in the established learning guides.</p>'+btn("nav","Open Learning Center","learn","primary")+'</div></div></section>'
 +'<section class="panel"><h2>Common engineering tasks</h2><div class="ux-task-list">'+[
 ["modulation","Start with modulation and mapping","Learn how bits become I/Q constellation symbols"],
 ["integrated","Trace a complete single-carrier link","Actual source, modulation, channel, receiver and performance"],
 ["budget","Analyze a physical link budget","Power, gains, loss, noise and margin"],
 ["codedofdm","Compare coded OFDM adaptive MCS","Actual reliability and goodput across recorded policies"],
 ["mimoofdm","Inspect practical MIMO-OFDM","Pilot estimation, prefix and spatial detection"],
 ["codedmimo","Compare integrated coded MIMO-OFDM","Causal spatial mode and modulation versus reliability and goodput"],
 ["multiuser","Explore two-user uplink and downlink","Predefined TDMA versus a deliberate cochannel collision"],
 ["scheduler","Compare channel-aware schedulers","Round robin, max-SNR and proportional fair: time allocation versus correct payload"],
 ["ofdma","Explore OFDMA resource allocation","Compare TDMA, localized and distributed allocation under matched sampled frames"],
 ["ofdmascheduling","Compare OFDMA subcarrier schedulers","Fixed and adaptive quota-exact allocation, actual goodput and past-service fairness"],
 ["ulmumimo","Explore uplink MU-MIMO","Separate simultaneous users with two BS antennas and actual MF, ZF and MMSE"],
 ["dlmumimo","Explore downlink MU-MIMO","Compare MRT, ZF and RZF transmit beams, energy and two independent UE decisions"],
 ].map(([id,label,desc])=>'<div>'+btn("nav",label,id,"ux-task-button")+'<small>'+esc(desc)+'</small></div>').join("")+'</div></section>'
 +'<section class="panel"><h2>What is available?</h2><p>Steps 0–8.6 are preserved. The browser shows bounded, actual Python-generated simulation records and engineering calculations, and clearly distinguishes idealized blocks, bypasses and planned design configurations. It is not a general-purpose live simulator.</p></section>';
}
function focusHeading(app){
 const h=app?.querySelector("h1");if(!h)return;
 if(!h.hasAttribute("tabindex"))h.setAttribute("tabindex","-1");
 h.focus({preventScroll:true});
}
function init(){
 const nav=get("nav"),mobile=get("ux-mobile-areas");
 if(nav)nav.innerHTML=areaMarkup();
 if(mobile)mobile.innerHTML=areaMarkup();
 update(route);updateCatalog();
 const search=get("ux-search");search?.addEventListener("input",()=>updateCatalog(search.value));
 const dlg=get("ux-catalog");
 dlg?.addEventListener("cancel",e=>{e.preventDefault();closeCatalog();});
 document.addEventListener("click",e=>{
  const open=e.target.closest("[data-ux-open]");if(open){e.preventDefault();openCatalog(open);return;}
  if(e.target.closest("[data-ux-close]")){closeCatalog();return;}
  const link=e.target.closest("[data-ux-route],[data-ux-area]");
  const pendingNav=e.target.closest('[data-action="nav"][data-value]');if(pendingNav&&!connected&&byId.has(pendingNav.dataset.value))location.hash=pendingNav.dataset.value;
  if(link&&dlg?.open){const same=link.dataset.value===route;closeCatalog({restoreFocus:same});}
  const jump=e.target.closest("[data-ux-jump]");if(jump){
   const h=sectionTargets[Number(jump.dataset.uxJump)];if(h){
    const details=get("ux-local");if(details)details.open=false;
    h.setAttribute("tabindex","-1");h.scrollIntoView({block:"start",behavior:"auto"});h.focus({preventScroll:true});
   }
  }
 });
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&dlg?.open){e.preventDefault();closeCatalog();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openCatalog(get("ux-catalog-open"));}
 });
}
g.PhyNavigation={connect:()=>{connected=true;},pages:registry.map(r=>[r.id,r.label]),registry,areas,update,sections,focusHeading,overviewMarkup,openCatalog,closeCatalog};
init();
})(window);
