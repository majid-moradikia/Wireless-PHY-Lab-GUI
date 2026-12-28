"use strict";
(async function(){
const startup=document.getElementById("startup-status");
let base;
try {
 base=await window.phyData.load("base");
} catch(error) {
 if(startup){startup.textContent="The interactive data could not load. Check your connection and reload this page, or continue with the static preview and learning guides.";startup.setAttribute("role","alert");}
 return;
}
const C=base.catalog, REF=base.reference;
const baseTraceCount=C.traces.length;
let FR=null, MOD=null, PULSE=null, AWGN=null, INT=null;
let rxStored=null, detStored=null, statStored=null, referenceTraces=null;
if(startup)startup.remove();
const defaultCase=REF.cases.find(x=>x.configuration.noise.kind==="normalized"&&x.configuration.noise.reference==="esn0"&&x.configuration.noise.target_db===0)||REF.cases[0];
const referenceLeaf=C.profiles[0].leaves.find(x=>x.scenario_id===defaultCase.scenario_id);
const app=document.getElementById("app"),nav=document.getElementById("nav");
const pages=[["system","System"],["integrated","Integrated lab"],["framing","Framing"],["modulation","Modulation"],["pulse","Pulse shaping"],["awgn","AWGN"],["receiver","Receiver"],["detection","Detection"],["statistics","Statistics"],["signals","Signals"],["performance","Reference performance"],["impairments","Impairments"],["budget","Link budget"],["learn","Learn"]];
const state={page:"system",profile:"sc-baseband",drafts:{"sc-baseband":{picks:{...referenceLeaf.choices},mode:"guided",reviewed:true}},block:"mapper",capture:defaultCase.trace_id,traceStage:"mapper",port:"output:out",antenna:0,window:"valid",symbolView:"constellation",perfSource:"reference",perfMetric:"ber",perfPoint:6,statExperiment:"ideal",statMetric:"ber",statMod:"all",statMethod:"hard",statReceiver:"aligned",statAxis:"ebn0",statScale:"log",statRange:"measured",statIntervals:"show",statPoint:"",imp:"carrier_offset",notice:"",bit:0,arrayStart:null,arraySize:128,framePicks:{source:"fair",payload:17,modulation:"16-QAM",format:"header_crc"},frameIndex:0,frameFlip:null,framePlotWindow:null,modIndex:0,modOffset:null,modChart:"constellation",modPlotWindow:null,modConfig:false,pulseMode:"frame",pulseConfig:false,pulseChoices:{modulation:"16-QAM",samples_per_symbol:4,rolloff:.25,span_symbols:8},pulseSymbol:0,pulseSample:null,pulseChart:"waveform",pulsePlotWindow:null,awgnMode:"follow",awgnMod:"16-QAM",awgnL:4,awgnRef:"esn0",awgnDb:10,awgnSymbol:0,awgnSample:null,awgnChart:"constellation",awgnComponent:0,awgnPlotWindow:null,rxMode:"follow",rxMod:"QPSK",rxL:4,rxDb:10,rxFilter:"matched",rxOffset:0,rxSymbol:1,rxChart:"eye",rxComponent:0,rxPlotWindow:null,detBit:0,detChart:"constellation",detBranch:"hard",detPlotWindow:null,detSettings:false,detProbeMod:"16-QAM",detProbeDb:0,detProbeQ:.25,detProbeBit:0};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fmt=(v,n=4)=>typeof v==="number"?(v===0?"0":Math.abs(v)<.001||Math.abs(v)>=1e6?v.toExponential(3):Number(v.toPrecision(n)).toString()):String(v??"—");
const btn=(action,label,value="",cls="",extra="")=>`<button type="button" class="${cls}" data-action="${esc(action)}" data-value="${esc(value)}" ${extra}>${esc(label)}</button>`;
const sel=(id,label,opts,value)=>`<div class="field"><label for="${esc(id)}">${esc(label)}</label><select id="${esc(id)}" data-change="${esc(id)}">${opts.map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(value)?"selected":""} ${o.disabled?"disabled":""}>${esc(o.label)}</option>`).join("")}</select></div>`;
const kv=(label,value)=>`<div><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
const tile=(label,value)=>`<div class="metric-tile"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
const status=(text,cls="")=>`<span class="status ${cls}">${esc(text)}</span>`;
const heading=(title,desc,tag="",cls="")=>`<div class="page-top"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>${tag?status(tag,cls):""}</div>`;
function prof(){return C.profiles.find(p=>p.id===state.profile);}
function draft(){return state.drafts[state.profile]??(state.drafts[state.profile]={picks:{},mode:"guided",reviewed:false});}
function matching(p,picks){return p.leaves.filter(l=>Object.entries(picks).every(([k,v])=>l.choices[k]===v));}
function optFor(p,key,value){return p.steps.find(s=>s.id===key)?.options.find(o=>o.id===value);}
function preview(){const p=prof(),d=draft(),leaves=matching(p,d.picks);
 if(!leaves.length)throw new Error("Invalid prevalidated selection");
 return leaves.find(l=>Object.keys(p.default_choices).every(k=>Object.hasOwn(d.picks,k)||l.choices[k]===p.default_choices[k]))||leaves[0];}
function complete(){const p=prof(),d=draft();return p.steps.every(s=>Object.hasOwn(d.picks,s.id));}
function runCase(){return complete()?REF.cases.find(x=>x.scenario_id===preview().scenario_id):null;}
function loadReference(){state.profile="sc-baseband";state.drafts["sc-baseband"]={picks:{...referenceLeaf.choices},mode:"guided",reviewed:true};state.notice="Loaded an exact saved Python reference scenario.";state.block="mapper";render();}
function referenceStage(id){return ({bits:["mapper","input:in"],frame:["mapper","input:in"],mapper:["mapper","output:out"],shape:["shape","output:out"],channel:["channel","output:out"],noise_add:["noise","output:out"],noise:["noise","output:noise"],sync:["sample","output:out"],matched:["matched","output:out"],sample:["sample","output:out"],equalizer:["sample","output:out"],demapper:["demapper","output:out"],decode:["demapper","output:out"]})[id];}
function refBlockStatus(id){if(["bits","mapper","shape","channel","noise_add","noise","matched","sample","demapper","metrics"].includes(id))return "Executed";if(id==="sync"||id==="csi")return "Ideal reference";if(["frame","decode"].includes(id))return "No added coding";if(id==="equalizer")return "Bypassed";return "Planned";}
function openCase(stage="mapper",port="output:out"){const c=runCase();if(!c)return;state.capture=c.trace_id;state.traceStage=stage;state.port=port;state.antenna=0;state.window="valid";state.arrayStart=null;state.bit=0;navTo("signals");}
function prefix(p,picks,index){return Object.fromEntries(p.steps.slice(0,index).filter(s=>Object.hasOwn(picks,s.id)).map(s=>[s.id,picks[s.id]]));}
function choose(index,value){const p=prof(),d=draft(),s=p.steps[index];const pre=prefix(p,d.picks,index);if(!matching(p,{...pre,[s.id]:value}).length)return;
 const lost=Object.keys(d.picks).some(k=>p.steps.findIndex(z=>z.id===k)>index);
 d.picks={...pre,[s.id]:value};d.reviewed=false;state.notice=lost?"Later choices cleared; make the dependent selections again.":"";
 if(complete())d.reviewed=true;
 render();focusId(d.mode==="guided"?(complete()?"config-review":"guided-question"):`adv-${Math.min(index+1,p.steps.length-1)}`);
}
function focusId(id,scroll=true){requestAnimationFrame(()=>{const e=document.getElementById(id);if(e){if(scroll)e.scrollIntoView({block:"nearest",behavior:"auto"});e.focus({preventScroll:true});}});}
function navTo(page){if(!pages.some(p=>p[0]===page))return;if(state.page!==page){state.page=page;state.notice="";location.hash=page;render();window.scrollTo({top:0,behavior:"auto"});}else render();}
function profileChange(id){if(!C.profiles.some(p=>p.id===id))return;state.profile=id;state.block="mapper";state.notice="";state.imp="carrier_offset";render();}
function diagramModel(leaf){
 const c=leaf.configuration,t=c.topology,w=c.waveform,ofdm=w.kind==="ofdm",rf=c.model_detail==="rf_components",physical=c.model_detail!=="baseband",multi=t.kind==="ap_users";
 const spatial=multi||t.tx_antennas>1||t.rx_antennas>1;
 const b=(id,label,detail,input,output,desc)=>({id,label,detail,input,output,desc});
 const tx=[
 b("bits","Information bits",c.frame.payload_bits+" payload bits","Information to send","Binary payload","The payload is the information we want the receiver to recover. Its length is before framing or coding overhead."),
 b("frame","Framing / FEC",c.frame.coding==="uncoded"?"Uncoded preset":"FEC planned","Payload bits","Framed / coded bits","Headers, CRC, training bits and group padding are implemented in the separate Step 1.1 bit-domain framing lab. Step 1.4 transmits these educational frames through AWGN; FEC remains planned."),
 b("mapper","Symbol mapping",c.frame.modulation+" · "+leaf.derived.bits_per_symbol+" bits/symbol","Bit groups","Complex constellation symbols","The Step 1.2 symbol-domain laboratory maps actual frame bits into normalized Gray-labeled BPSK, QPSK, 16-QAM or 64-QAM symbols, and demaps them back. The separate System reference is still BPSK-only; the Step 1.4 AWGN laboratory runs all four modulations on actual pulse-shaped framed waveforms.")
 ];
 if(ofdm){
  tx.push(b("grid","Resource grid",multi?"User/resource allocation planned":"Data, pilots and unused bins","Constellation symbols","Grid of subcarriers and OFDM symbols","Places data and pilot symbols on selected subcarriers. FFT size does not equal the number of data subcarriers."));
  if(spatial)tx.push(b("precoder","Spatial mapping / precoding","Layer-to-antenna mapping","Layer resource grids","Antenna resource grids","Converts streams or users into antenna signals. Independent recoverable streams depend on channel rank and CSI."));
  tx.push(b("ifft","IFFT",w.fft_size+" bins","Frequency-domain grid","Time-domain IQ samples","Converts the subcarrier symbols into a sampled time waveform."),
          b("cp","Cyclic prefix",w.cp_samples+" samples","OFDM waveform","Guarded OFDM waveform","Copies the tail to the front; sufficiently long CP can mitigate intersymbol interference from multipath under suitable alignment."));
 }else{
  if(spatial)tx.push(b("spatial","Spatial mapping","Antenna application planned","Constellation symbols","Antenna symbol sequences","Defines how spatial layers map to transmit ports; neither diversity nor stream recovery is guaranteed by antenna count alone."));
  tx.push(b("shape","Pulse shaping","RRC · "+w.samples_per_symbol+" samples/symbol","Complex symbols","Oversampled IQ waveform","Step 1.3 uses the actual mapped frame, inserts zeros, and convolves with a finite unit-energy root-raised-cosine filter. Inspect its waveform, pulse contributions and bandwidth in the separate noiseless shaping lab, then add AWGN in Step 1.4."));
 }
 if(rf)tx.push(b("dac","DAC / reconstruction filter","Quantization and filtering planned","Digital IQ samples","Analog baseband","Converts digital samples and suppresses reconstruction images; quantization and filters can introduce impairments."),
 b("upmix","Upconversion / oscillator","Carrier and LO","Analog IQ","RF signal","Translates the baseband waveform to RF; oscillator errors can produce frequency and phase offsets."),
 b("pa","Power amplifier","Nonlinearity and backoff planned","RF signal","Amplified RF signal","Power, amplifier efficiency and linearity interact; high peaks can cause clipping and spectral regrowth."),
 b("txant","RF filter / TX antenna","Insertion loss and gain","Amplified RF","Radiated RF","Filters unwanted spectral components and defines the radiated reference plane, including insertion loss and antenna gain."));
 const ch=[b("channel","Propagation",c.channel.model.replaceAll("_"," "),"Transmitted waveform","Received propagation component","Models physical path attenuation if enabled, and channel coefficients or taps for fading and multipath. Noise authority is separate.")];
 if(c.model_detail==="baseband")ch.push(b("noise_add","Receiver noise addition",c.noise.kind==="disabled"?"Noise disabled":c.noise.reference+" · "+c.noise.target_db+" dB","Propagation component + noise","Received samples","Adds AWGN exactly once. Step 1.4 traces all four modulations after actual pulse shaping. The older System reference is still a separate BPSK-only profile."));
 if(physical)ch.push(b("pathref","Physical receive reference","Budget coupling planned","Propagated signal","Calibrated receive reference","A reference plane for future deterministic path loss, power and antenna calibration; not a second propagation loss."));
 const rx=[];
 if(rf)rx.push(b("rxant","RX antenna / RF filter","Gain and insertion loss","Incident RF","Filtered RF signal","The antenna converts incident field to receiver signal; RF filters introduce loss and reject out-of-band interferers."),
 b("lna","Low-noise amplifier","Gain and noise figure","Filtered RF","Amplified RF","Amplifies weak received signals; early-stage noise figure and gain strongly influence cascaded receiver sensitivity."),
 b("downmix","Downconversion / oscillator","LO and mixing planned","Amplified RF","Analog baseband IQ","Translates the received RF signal toward baseband."),
 b("agc","Baseband filter / AGC","Filtering and level control","Analog IQ","Level-controlled analog IQ","Baseband filtering and gain control limit interference and set the converter input without arbitrary hidden normalization."),
 b("adc","ADC","Quantization and clipping planned","Analog IQ","Digital IQ","Samples the analog waveform; finite resolution and clipping can affect EVM and detection."));
 rx.push(b("sync","Synchronization",c.receiver.synchronization==="ideal"?"Ideal timing reference selected":"Estimator planned","Received IQ","Aligned IQ","Finds timing and frequency references before symbol or OFDM decisions."));
 if(ofdm)rx.push(b("cpremove","CP removal","Guard removal","Aligned OFDM samples","FFT input window","Selects the useful FFT window after the cyclic prefix."),
 b("fft","FFT",w.fft_size+" bins","Useful time-domain samples","Received resource grid","Recovers frequency-domain observations on the FFT bins."));
 else rx.push(b("matched","Matched filtering","RRC matched filter","Received IQ","Filtered IQ","Collects pulse energy and controls intersymbol interference. Step 1.5 compares actual matched, bypass and mismatched filters on the same noisy waveform."),
 b("sample","Symbol sampling","Ideal timing reference","Filtered IQ","Symbol observations","Selects one decision sample per symbol at the total transmit and receive filter delay. Step 1.5 shows actual eye diagrams, imposed integer timing errors and decision samples."));
 rx.push(b("equalizer","Equalization / combining",c.receiver.equalizer.toUpperCase(),"Received observations + CSI","Estimated symbols","Compensates channel distortion or combines antenna observations using a defined channel estimate; ZF and MMSE have different noise and interference trade-offs."));
 rx.push(b("demapper","Symbol demapping",c.frame.modulation,"Estimated symbols","Bit estimates / LLR","Step 1.2 implements hard minimum-distance decisions for all four constellations in the symbol-domain laboratory. Step 1.6 compares hard nearest-point detection, exact bit LLRs and max-log LLRs on actual sampled Step 1.5 receiver observations. Soft metrics assume a nominal memoryless AWGN likelihood; no FEC is performed."),
 b("decode","Frame recovery","Educational CRC · FEC planned","Bit estimates","Recovered payload","The separate Step 1.1 bit-domain lab checks educational header, training, CRC and padding. Step 1.6 parses each branch’s actual recovered noisy frame and checks the header, CRC and padding. FEC remains planned."));
 const support=[b("noise","Noise and interference",c.noise.kind.replaceAll("_"," "),"Noise/interference definition","Added disturbance at declared plane","Set one noise authority. Normalized targets, budget-derived noise and component-derived noise are separate alternatives; avoid adding the same receiver noise twice."),
 b("csi","Channel knowledge / CSI",c.receiver.channel_knowledge.replaceAll("_"," "),"Training or channel reference","Channel estimate / coefficients","An auxiliary input to equalization, not a serial transformation of the data waveform.")];
 if(physical)support.push(b("budget","Link budget","Parallel accounting","TX power, losses, bandwidth, NF","Power / noise reference","A parallel calculation of received power, noise and margin. It supplies calibration, never repeats the channel operation."));
 support.push(b("metrics","Performance measurements","Observation points","Actual aligned data and event outcomes","Error rates and quality metrics","Select the appropriate observation planes, units, counts and comparison assumptions; the measurement layer consumes actual outputs only when a reference link is available."));
 return {groups:[{id:"tx",label:multi?(t.direction==="uplink"?"Transmitter · UEs":"Transmitter · AP"):"Transmitter",blocks:tx},{id:"channel",label:"Channel",blocks:ch},{id:"rx",label:multi?(t.direction==="uplink"?"Receiver · AP":"Receiver · UEs"):"Receiver",blocks:rx}],support};
}
function stageLabel(id){return ({mapper:"BPSK mapping",shape:"Pulse shaping",channel:"Propagation",noise:"Noise addition",matched:"Matched filtering",sample:"Symbol sampling",demapper:"Bit recovery"})[id]??id.replaceAll("_"," ");}
function blockButton(b){const ran=runCase();return `<button type="button" class="block" data-action="block" data-value="${esc(b.id)}" aria-pressed="${state.block===b.id}"><strong>${esc(b.label)}</strong><small>${esc(b.detail)}</small>${ran?`<span class="block-status ${refBlockStatus(b.id)==="Executed"?"executed":""}">${esc(refBlockStatus(b.id))}</span>`:""}</button>`;}
function topologyText(c){
 const t=c.topology;if(t.kind==="point_to_point")return `${t.tx_antennas} × ${t.rx_antennas} · ${t.spatial_streams} stream(s)`;
 return `${t.configured_users} configured / ${t.active_users} active UEs · AP ${t.ap_antennas} / UE ${t.ue_antennas} ports`;
}
function system(){
 const p=prof(),d=draft(),leaf=preview(),c=leaf.configuration,model=diagramModel(leaf),all=[...model.groups.flatMap(g=>g.blocks),...model.support];
 if(!all.some(b=>b.id===state.block))state.block="mapper";
 const b=all.find(b=>b.id===state.block),index=p.steps.findIndex(s=>!Object.hasOwn(d.picks,s.id)),isDone=index<0,ran=runCase(),link=referenceStage(b.id);
 const runText=ran?"Actual Python reference run available":!isDone?"Finish configuration to check reference support":"Design only · no executable reference";
 const selectedRun=ran?`<div class="metric-grid">${tile("Observed BER",measurementText(ran.measurements.ber))}${tile("RMS EVM",measurementText(ran.measurements.evm))}${tile("Measured sample SNR",measurementText(ran.measurements.rx_sample_snr))}</div><p class="muted" style="margin:8px 0">Exact recorded Python result · ${esc(ran.run_id)}. No browser simulation.</p><div class="actions">${btn("open-case","Open recorded reference run","mapper|output:out","primary")}${btn("nav","Compare statistical performance","statistics","small")+btn("nav","Original BPSK reference sweep","performance","small")}</div>`: `<p class="note amber">${isDone?"This valid configuration is planned but has no executed waveform in the current reference suite.":"Complete the guided configuration. A recorded run opens only when its exact scenario ID is matched."} ${isDone?"Only uncoded single-carrier 1 × 1 BPSK, identity propagation, ideal timing and supported noise choices execute in this older reference suite. Use the Integrated laboratory above for all four currently implemented single-carrier modulations.":""}</p>`;
 const steps=p.steps.map((s,i)=>{const o=optFor(p,s.id,d.picks[s.id]);return o?`<div class="history-row"><div><b>${esc(s.label)}</b><small>${esc(o.label)}</small></div>${btn("edit","Change",i,"small")}</div>`:"";}).join("");
 let configBody;
 if(d.mode==="guided"&&!isDone){
  const s=p.steps[index],opts=s.options.filter(o=>matching(p,{...d.picks,[s.id]:o.id}).length);
  configBody=`<div class="subtle">Choice ${index+1} of ${p.steps.length}</div><h3 id="guided-question" tabindex="-1">${esc(s.label)}</h3><p class="muted">${esc(s.guide)}</p><div class="choice-grid">${opts.map(o=>`<button class="choice" type="button" data-action="choose" data-value="${esc(index+"|"+o.id)}"><strong>${esc(o.label)}</strong>${o.guide?`<small>${esc(o.guide)}</small>`:""}</button>`).join("")}</div>${index?btn("edit","Back",index-1,"small"):""}`;
 }else if(d.mode==="advanced"){
  configBody=`<div class="note">Advanced editing uses the same prevalidated choices. Changing an earlier field clears dependent later choices.</div><div class="advanced-grid">${p.steps.map((s,i)=>{const pre=prefix(p,d.picks,i),ready=p.steps.slice(0,i).every(q=>Object.hasOwn(pre,q.id)),opts=s.options.filter(o=>matching(p,{...pre,[s.id]:o.id}).length);return `<div class="field"><label for="adv-${i}">${esc(s.label)}</label><select id="adv-${i}" data-change="advanced" data-index="${i}" ${ready?"":"disabled"}><option value="">Choose…</option>${opts.map(o=>`<option value="${esc(o.id)}" ${d.picks[s.id]===o.id?"selected":""}>${esc(o.label)}</option>`).join("")}</select><small>${esc(s.guide)}</small></div>`}).join("")}</div>`;
 }else configBody=`<h3 id="config-review" tabindex="-1">Configuration complete</h3><p class="muted">All selections resolve to one canonical Python-validated scenario. A matching reference capture, if available, can be opened below.</p>`;
 return `${heading("Choose a communication system","Follow the information from the transmitter to the receiver. Select a block to see its purpose and signal boundaries.",runText,ran?"replay":"")}
 <section class="panel int-entry"><div><h2>Run a complete single-carrier experiment</h2><p>Follow actual information bits through framing, modulation, TX shaping, AWGN, matched filtering and recovery. Inspect the same frame at each block; compare reliability and engineering trade-offs over many frames.</p></div>${btn("nav","Open integrated laboratory →","integrated","primary")}</section>
 <section class="panel profile-panel">${sel("profile","System",C.profiles.map(x=>({value:x.id,label:x.label})),p.id)}<div class="actions">${btn("scroll","Configure system","config",ran?"":"primary")}${ran?btn("open-case","Inspect recorded run","mapper|output:out","primary"):btn("load-reference","Load BPSK reference","","small")} ${btn("nav","Explore framing","framing","small")} ${btn("nav","Explore modulation","modulation","small")} ${btn("nav","Explore pulse shaping","pulse","small")} ${btn("nav","Explore AWGN","awgn","small")} ${btn("nav","Explore receiver","receiver","small")} ${btn("nav","Explore detection","detection","small")} ${btn("nav","Explore statistics","statistics","small")}</div><p class="muted">${esc(p.description)}</p></section>
 <section class="panel"><div class="panel-head"><h2>End-to-end architecture</h2>${status(ran?"Recorded reference link":isDone?"Validated design snapshot":"Preset / compatible preview",ran?"replay":"")}</div>
 <div class="note">${esc(topologyText(c))} · ${esc(c.frame.modulation)} · ${esc(c.waveform.kind==="ofdm"?"OFDM":"Single carrier")}. ${ran?"Completed reference chain. Select an executed block to inspect the actual input and output, or an ideal/bypassed block to understand its assumption.":"No executed link for this selection yet. The diagram describes planned signal processing."}</div>
 <div class="diagram" style="margin-top:12px">${model.groups.map((g,i)=>`${i?'<div class="flow-arrow" aria-hidden="true">→</div>':""}<div class="diagram-group ${g.id}"><div class="group-label">${esc(g.label)}<span>Signal path</span></div>${g.blocks.map((v,j)=>`${j?'<span class="between" aria-hidden="true">↓</span>':""}${blockButton(v)}`).join("")}</div>`).join("")}</div>
 <div class="support"><span>Auxiliary inputs and supporting calculations · not additional serial waveform blocks</span>${model.support.map(blockButton).join("")}</div>
 <div id="block-inspector" tabindex="-1" class="inspector" style="margin-top:14px"><div class="panel-head"><h3>${esc(b.label)}</h3>${status(ran?refBlockStatus(b.id):b.id==="metrics"?"Measurement interface ready":"Planned block",ran&&refBlockStatus(b.id)==="Executed"?"replay":"")}</div><p>${esc(b.desc)}</p><div class="io"><div><b>Input</b>${esc(b.input)}</div><div><b>Output</b>${esc(b.output)}</div></div>${["bits","frame","decode"].includes(b.id)?btn("nav","Open source and framing laboratory","framing","primary"):""} ${["mapper","demapper"].includes(b.id)?btn("nav","Open digital modulation laboratory","modulation","primary"):""} ${["demapper","decode"].includes(b.id)?btn("nav","Open symbol detection and bit recovery laboratory","detection","primary"):""} ${["shape"].includes(b.id)?btn("nav","Open upsampling and pulse shaping laboratory","pulse","primary"):""} ${["matched","sample"].includes(b.id)?btn("nav","Open matched filtering and symbol sampling laboratory","receiver","primary"):""} ${["noise","noise_add"].includes(b.id)?btn("nav","Open AWGN channel laboratory","awgn","primary"):""} ${ran&&link?btn("open-case","Inspect associated recorded stage",link.join("|"),"small"):b.id==="budget"?btn("nav","Open link budget","budget","small"):b.id==="metrics"?btn("nav","Open statistical performance characterization","statistics","small"):""}</div></section>
 <section id="config" tabindex="-1" class="split"><div class="panel"><div class="panel-head"><h2>Configure your system</h2><div class="actions">${btn("mode","Guided","guided",d.mode==="guided"?"primary small":"small",`aria-pressed="${d.mode==="guided"}"`)}${btn("mode","Advanced","advanced",d.mode==="advanced"?"primary small":"small",`aria-pressed="${d.mode==="advanced"}"`)}</div></div>
 ${state.notice?`<div class="note" role="status">${esc(state.notice)}</div>`:""}${configBody}
 <div class="actions" style="margin-top:12px">${btn("defaults","Use preset defaults","","small")}${btn("clear","Start over","","small")}</div>
 ${steps?`<div class="history"><h3>Your selections</h3>${steps}</div>`:""}</div>
 <div class="panel"><h2>Scenario ${isDone?"review":"preview"}</h2><div class="summary-kv">${kv("Topology",topologyText(c))}${kv("Modulation",c.frame.modulation)}${kv("Bits per symbol",leaf.derived.bits_per_symbol)}${kv("Sample rate",fmt(leaf.derived.sample_rate_hz/1e6)+" MHz")}${kv("Channel",c.channel.model.replaceAll("_"," "))}${kv("Noise authority",c.noise.kind.replaceAll("_"," "))}${c.noise.kind==="normalized"?kv("Noise reference",c.noise.reference+" · "+c.noise.target_db+" dB"):""}${kv("Payload-only symbol count",leaf.derived.uncoded_payload_only_symbols)}</div>
 <p class="muted">${isDone?"Validated complete configuration.":"Unchosen values are from a compatible preview, not committed choices."} Payload-only dimensions exclude framing, coding, pilots and allocation.</p>
 <details><summary>Scenario ID and JSON</summary><div class="detail-body"><p class="id">${esc(leaf.scenario_id)}</p><pre class="code">${esc(JSON.stringify(c,null,2))}</pre></div></details>
 ${isDone?btn("download","Save scenario JSON","","primary"):'<p class="muted">Finish the guided choices to export your scenario.</p>'}
 <div style="margin-top:12px">${selectedRun}</div>
 </div></section>`;
}
function capture(){return C.traces.find(t=>t.id===state.capture)||C.traces[0];}
function traceStage(){const t=capture().trace;return t.stages.find(s=>s.stage_id===state.traceStage)||t.stages[0];}
function sigAxes(s){return s.axes.map(a=>a.name);}
function axisValues(a){return a.explicit_coordinates??Array.from({length:a.length},(_,i)=>a.start+i);}
function matched(a,b){return a&&b&&a.domain===b.domain&&a.unit===b.unit&&JSON.stringify(a.shape)===JSON.stringify(b.shape)&&JSON.stringify(a.axes)===JSON.stringify(b.axes)&&JSON.stringify(a.valid_interval_local_half_open)===JSON.stringify(b.valid_interval_local_half_open)&&a.sample_rate_hz===b.sample_rate_hz&&a.symbol_rate_hz===b.symbol_rate_hz&&a.time_zero_s===b.time_zero_s&&a.normalization===b.normalization;}
function portList(t,s){
 const spec=t.plan.stages.find(x=>x.stage_id===s.stage_id)?.block;
 const ins=Object.keys(s.inputs),outs=Object.keys(s.outputs),opts=[];
 const dataIns=ins.filter(k=>spec?.inputs.find(p=>p.name===k)?.role==="data");
 const dataOuts=outs.filter(k=>spec?.outputs.find(p=>p.name===k)?.role==="data");
 if(dataIns.length===1&&dataOuts.length===1&&matched(s.inputs[dataIns[0]],s.outputs[dataOuts[0]]))opts.push({value:"compare",label:"Before and after",pair:[{side:"input",key:dataIns[0],sig:s.inputs[dataIns[0]]},{side:"output",key:dataOuts[0],sig:s.outputs[dataOuts[0]]}]});
 for(const key of ins)opts.push({value:"input:"+key,label:"Input · "+key,pair:[{side:"input",key,sig:s.inputs[key]}]});
 for(const key of outs)opts.push({value:"output:"+key,label:"Output · "+key,pair:[{side:"output",key,sig:s.outputs[key]}]});
 return opts;
}
function selectedSignals(){const t=capture().trace,s=traceStage(),ports=portList(t,s);
 if(!ports.some(p=>p.value===state.port))state.port=ports[0]?.value||"";
 const chosen=ports.find(p=>p.value===state.port);return{t,s,ports,pair:chosen?.pair||[]};}
function isRefCapture(){return capture().trace.scope==="reference_phy_simulation";}
function dataBounds(signal){const n=signal.shape.at(-1),valid=signal.valid_interval_local_half_open;return state.window==="valid"&&valid?valid:[0,n];}
function displayBounds(signal){
 const [lo,hi]=dataBounds(signal);
 if(!isRefCapture())return [lo,hi];
 const L=capture().trace.scenario.waveform.samples_per_symbol;
 const center=signal.domain==="iq_samples"?state.bit*L+(signal.declared_delay_samples??0):state.bit;
 const start=Math.max(lo,Math.min(Math.max(lo,hi-state.arraySize),state.arrayStart??Math.floor(center-state.arraySize/2)));
 return [start,Math.min(hi,start+state.arraySize)];
}
function lineagePanel(t){
 if(t.scope!=="reference_phy_simulation")return "";
 const stages=Object.fromEntries(t.stages.map(s=>[s.stage_id,s])),N=t.scenario.frame.payload_bits,k=Math.max(0,Math.min(N-1,state.bit)),L=t.scenario.waveform.samples_per_symbol,span=t.scenario.waveform.rrc_span_symbols,D=span*L/2;
 const src=stages.mapper.inputs.in.array.values[k],sym=stages.mapper.outputs.out.array.real[k],obs=stages.sample.outputs.out.array,rx=stages.demapper.outputs.out.array.values[k];
 const sam=obs.real[k],im=obs.imag[k],same=src===rx;
 const caseInfo=REF.cases.find(x=>x.run_id===t.run_id);
 return `<section class="panel"><div class="panel-head"><h2>Follow one information bit</h2>${status(same?"Recovered correctly":"Bit error",same?"replay":"fail")}</div>
 <div class="trace-controls"><div class="field"><label for="inspectbit">Bit index (0–${N-1})</label><input id="inspectbit" data-change="inspectbit" type="number" min="0" max="${N-1}" step="1" inputmode="numeric" value="${k}"></div><div class="actions">${btn("bit-step","Previous bit","-1","small",k===0?"disabled":"")}${btn("bit-step","Next bit","1","small",k===N-1?"disabled":"")}</div></div>
 <div class="summary-kv">${kv("TX bit",src)}${kv("Mapped symbol",fmt(sym))}${kv("Sampled receiver symbol",fmt(sam,6)+(im<0?" − j":" + j")+fmt(Math.abs(im),6))}${kv("Recovered bit",rx)}${kv("TX pulse support (local sample indices)","["+k*L+", "+(k*L+span*L+1)+")")}${kv("RX decision sample (local index)",k*L+2*D)}</div>
 <p class="note">A bit maps to one BPSK symbol. Pulse shaping overlaps neighboring symbols, so the transmitted samples are sums of contributions. The matched-filter sample can also contain residual ISI and noise. The selected plot window follows the chosen bit unless you set its start manually.</p>
 <details><summary>Reference scenario and run metrics</summary><div class="detail-body"><p class="id">${esc(t.scenario_id)}</p>${caseInfo?`<div class="summary-kv">${kv("BER",measurementText(caseInfo.measurements.ber))}${kv("EVM",measurementText(caseInfo.measurements.evm))}${kv("TX PAPR",measurementText(caseInfo.measurements.tx_papr))}</div>`:""}<p class="muted">Actual complete frame, fixed saved seed; no bit is regenerated or cherry-picked.</p></div></details>
 </section>`;
}
function seriesData(signal,antenna,window){
 const a=signal.array,axes=signal.axes,hasAnt=axes[0].name==="antenna",hasOther=signal.shape.length>1&&!hasAnt;
 if(!a||hasOther||signal.shape.length>2)return null;
 let real=a.encoding==="complex_real_imag"?a.real:a.values,imag=a.encoding==="complex_real_imag"?a.imag:null;
 if(hasAnt){real=real[antenna];imag=imag?imag[antenna]:null;}
 const axis=axes.at(-1),coords=axisValues(axis);
 const interval=displayBounds(signal);
 const indices=coords.slice(...interval),re=real.slice(...interval),im=imag?imag.slice(...interval):null;
 const x=signal.domain==="iq_samples"?indices.map(n=>(signal.time_zero_s+n/signal.sample_rate_hz)*1e6):indices;
 return{indices,x,re,im,axis:axis.name,interval};
}
function sourceRef(s,side,key){return side==="input"?s.bindings[key]:{kind:"output",name:s.stage_id,port:key};}
function recordList(){const out=[];function walk(v){if(!v||typeof v!=="object")return;if(v.run_id&&v.sources&&v.result){out.push(v);return;}for(const a of Object.values(v))walk(a);}walk(C.measurements.trace_measurements);for(const c of REF.cases)walk(c.measurements);return out;}
const records=recordList();
function measurementText(m){const r=m.result;if(m.metric==="BER")return `${r.errors}/${r.trials} = ${fmt(r.estimate)}`;if(m.metric==="EVM")return fmt(r.evm_percent)+"% RMS";if(m.metric==="WAVEFORM_RMS_ERROR")return fmt(r.error_percent)+"% normalized";if(m.metric==="AVERAGE_POWER")return fmt(r.average_power)+" "+r.unit.replaceAll("_"," ");if(m.metric==="SAMPLED_PAPR")return fmt(r.papr_db)+" dB";if(m.metric==="ENERGY")return fmt(r.energy_j)+" J";if(m.metric==="SNR"||m.metric==="SINR")return r.ratio_db===null?(r.status==="infinite_ratio"?"∞ (zero disturbance)":r.status):fmt(r.ratio_db)+" dB";return JSON.stringify(r);}
function traceMeta(p){const s=p.sig;return `<div class="summary-kv">${kv("Port",p.side+" · "+p.key)}${kv("Reference plane",s.reference_plane)}${kv("Domain",s.domain)}${kv("Shape",s.shape.join(" × "))}${kv("Unit",s.unit)}${s.sample_rate_hz?kv("Sample rate",fmt(s.sample_rate_hz/1e6)+" MHz"):""}${kv("Frame",s.frames.map(f=>f.frame_id).join(", "))}${kv("Declared valid interval",s.valid_interval_local_half_open? "["+s.valid_interval_local_half_open.join(", ")+")":"Unknown / not applicable")}${s.declared_delay_samples!==null?kv("Declared delay (samples)",s.declared_delay_samples):""}</div>`;}
let activePlot=null;
function signalView(){
 const cap=capture(),q=selectedSignals(),t=q.t,s=q.s,primary=q.pair[0]?.sig;
 const spec=t.plan.stages.find(x=>x.stage_id===s.stage_id)?.block;
 let signals="";
 if(primary){
  const ants=primary.axes[0].name==="antenna"?axisValues(primary.axes[0]):[];
  if(ants.length&&!ants[state.antenna])state.antenna=0;
  if(!primary.valid_interval_local_half_open||primary.valid_interval_local_half_open[0]===primary.valid_interval_local_half_open[1])state.window="stored";
  const datasets=q.pair.map(p=>({...p,data:seriesData(p.sig,state.antenna,state.window)}));
  const refs=q.pair.map(p=>sourceRef(s,p.side,p.key));
  const [wlo,whi]=displayBounds(primary),[alllo,allhi]=dataBounds(primary);
  const windowControls=isRefCapture()?`<div class="trace-window-line trace-controls">${sel("arraysize","Points per data window",[32,128,512].map(n=>({value:n,label:String(n)})),state.arraySize)}
  <div class="field"><label for="arraystart">Start local array index</label><input id="arraystart" data-change="arraystart" type="number" step="1" min="${alllo}" max="${Math.max(alllo,allhi-state.arraySize)}" value="${wlo}"></div>
  <div class="actions">${btn("array-step","Previous window","-1","small",wlo<=alllo?"disabled":"")}${btn("array-step","Next window","1","small",whi>=allhi?"disabled":"")}${btn("array-follow","Follow selected bit","","small")}</div></div><p class="muted" style="margin-top:6px">Displaying local array indices [${wlo}, ${whi}) of [${alllo}, ${allhi}); the complete captured array is retained in this package. Zoom controls refine this data window.</p>`:"";
  const refMatch=(a,b)=>a.kind===b.kind&&a.name===b.name&&a.port===b.port;
  const found=records.filter(m=>m.run_id===t.run_id&&Object.values(m.sources).some(v=>refs.some(r=>refMatch(v.source,r))));
  signals=`<section class="panel"><div class="trace-controls">${sel("port","Input / output",q.ports.map(p=>({value:p.value,label:p.label})),state.port)}
  ${ants.length?sel("antenna","Antenna",ants.map((a,i)=>({value:i,label:a})),state.antenna):""}
  ${primary.valid_interval_local_half_open?sel("window","Observation window",[{value:"valid",label:"Declared valid samples"},{value:"stored",label:"All stored samples"}],state.window):""}
  ${primary.domain==="symbols"?sel("symbolview","Symbol view",[{value:"constellation",label:"Constellation (IQ)"},{value:"sequence",label:"Symbol sequence"}],state.symbolView):""}
  </div>${windowControls}<div id="plot" class="plot-shell"></div>
  <details><summary>Actual signal values and metadata</summary><div class="detail-body">${q.pair.map(p=>traceMeta(p)+`<p class="muted">Source: ${esc(JSON.stringify(sourceRef(s,p.side,p.key)))}</p>`).join("")}${datasets.every(p=>p.data)?`<div class="data-table"><table><thead><tr><th>Index${primary.domain==="iq_samples"?" / time (µs)":""}</th>${datasets.map(p=>`<th>${esc(p.side+" · "+p.key)}</th>`).join("")}</tr></thead><tbody>${datasets[0].data.indices.map((v,i)=>`<tr><td class="num">${esc(v)}${primary.domain==="iq_samples"?" / "+esc(fmt(datasets[0].data.x[i])):""}</td>${datasets.map(p=>`<td class="num">${esc(fmt(p.data.re[i]))}${p.data.im?esc((p.data.im[i]<0?" − j":" + j")+fmt(Math.abs(p.data.im[i]))):""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:"<p>Raw multidimensional arrays remain in the exported capture.</p>"}</div></details>
  ${found.length?`<details><summary>Recorded measurements for these source references</summary><div class="detail-body">${found.map(m=>`<div class="resource"><b>${esc(m.metric.replaceAll("_"," "))} · ${esc(measurementText(m))}</b><p>${esc(Object.entries(m.sources).map(([k,v])=>k+": "+v.signal_metadata.reference_plane).join(" · "))} · ${esc(m.selection.window??m.selection.aggregation??"specified selection")}${m.selection.antenna?" · "+esc(m.selection.antenna):""}</p><details><summary>Measurement evidence</summary><pre class="code">${esc(JSON.stringify({selection:m.selection,result:m.result},null,2))}</pre></details></div>`).join("")}</div></details>`:""}</section>`;
 }else signals=`<section class="panel"><h2>No accepted output at this stage</h2><p class="muted">A skipped stage has no delivered inputs or accepted outputs. A failed stage may have attempted inputs but no accepted output.</p></section>`;
 const integrated=isRefCapture(),sameDesign=runCase()?.run_id===t.run_id;
 return `${heading("Signal explorer","Inspect actual captured arrays at connected block boundaries. Choose a saved execution, then a stage and observation port.",integrated?"Executed Python reference · replay":"Recorded fixtures · not PHY simulation","replay")}
 <section class="panel"><div class="controls-line">${sel("capture","Recorded execution",C.traces.map(x=>({value:x.id,label:x.label})),cap.id)}</div><p class="muted" style="margin-top:8px">${esc(cap.description)}</p><div class="statusline">${status("Run "+t.status,t.status==="failed"?"fail":"replay")}<span class="id">Run: ${esc(t.run_id)}</span></div>
 <div class="stage-strip" aria-label="Recorded stages">${t.stages.map(z=>`<button type="button" data-action="tracestage" data-value="${esc(z.stage_id)}" aria-pressed="${s.stage_id===z.stage_id}">${esc(integrated?stageLabel(z.stage_id):z.stage_id.replaceAll("_"," "))}<small>${esc(z.status)}</small></button>`).join("")}</div>
 <div class="inspector"><h3>${esc(spec?.label??s.stage_id)}</h3><p>${esc(s.status==="failed"?(s.failure?.message??"Operation failed"):s.status==="skipped"?"Execution stopped before this stage.":(integrated?"Actual contract-validated PHY operation from the saved Python run.":"Actual Step 0.3 contract-validated operation; fixture only."))}</p>${s.status==="failed"?`<p class="id">${esc(s.failure?.code??"")} · ${esc(s.failure?.location??"")}</p>`:""}<p class="muted">Scenario: <span class="id">${esc(t.scenario_id)}</span></p></div>
 <div class="note" style="margin-top:10px">${integrated?(sameDesign?"This recorded run matches the current complete design exactly.":"This saved Python run is not associated with the current design. Select its exact configuration in System to link it."):"These fixture arrays are independent of the current design selections in System. No PHY outcome is fabricated."}</div></section>${lineagePanel(t)}${signals}`;
}
function mountSignalPlot(){const container=document.getElementById("plot");if(!container)return;
 const q=selectedSignals(),primary=q.pair[0]?.sig;if(!primary)return;
 const pairs=q.pair.map(p=>({...p,data:seriesData(p.sig,state.antenna,state.window)}));if(pairs.some(p=>!p.data)){container.textContent="This multidimensional capture requires a future resource-grid viewer.";return;}
 const colors=["#2563eb","#d97706","#0d9488","#9333ea"],series=[];
 const constellation=primary.domain==="symbols"&&state.symbolView==="constellation";
 pairs.forEach((p,i)=>{
 const d=p.data,name=p.side==="input"?"Input":"Output";
 if(constellation){series.push({name,color:colors[i*2],points:d.re.map((v,j)=>({x:v,y:d.im[j],label:"Symbol "+d.indices[j]})),connect:false});}
 else{
   series.push({name:name+(d.im?" I":""),color:colors[i*2],points:d.re.map((v,j)=>({x:d.x[j],y:v,label:String(d.indices[j])})),connect:false,stems:true});
   if(d.im)series.push({name:name+" Q",color:colors[i*2+1],points:d.im.map((v,j)=>({x:d.x[j],y:v,label:String(d.indices[j])})),connect:false,stems:true});
 }
 });
 const xLabel=constellation?"In-phase":primary.domain==="iq_samples"?"Time (µs)":primary.domain==="bits"?"Bit index":"Symbol index";
 const yLabel=constellation?"Quadrature":primary.domain==="bits"?"Bit value":primary.unit==="sqrt_W"?"Envelope amplitude (√W)":"Normalized amplitude";
 activePlot=PhyPlot.mount(container,{title:constellation?"Captured constellation":primary.domain==="bits"?"Captured bit sequence":"Captured signal samples",xLabel,yLabel,mode:constellation?"iq":"numeric",series});
}
function bench(){return state.perfSource==="reference"?REF.sweep:C.benchmark;}
function performanceDetails(p){
 const b=p.ber,integrated=state.perfSource==="reference";
 let items=[],text="";
 if(state.perfMetric==="ber"){
  items=[tile("Observed errors",b.errors.toLocaleString()+" / "+b.trials.toLocaleString()),tile("Observed BER",b.estimate===0?"0 (observed)":b.estimate.toExponential(3)),tile("Ideal analytical BER",p.theoretical_ber.toExponential(3))];
  if(b.errors)text=(integrated?"Approximate 95% normal interval from independent frame BERs (rare-event precision can be poor): ":"Two-sided Wilson 95% interval: ")+b.lower.toExponential(3)+" – "+b.upper.toExponential(3)+".";
  else text=integrated?"Zero observed errors do not establish zero true BER. Exact conservative 95% upper limit "+b.zero_error_upper.toExponential(3)+" applies to the probability of any error in an independent frame, and also upper-bounds expected bit BER. This very loose limit is not an observed BER point and is not drawn on the curve.":"Zero errors do not establish zero true BER. The triangle is the exact one-sided 95% independent-bit upper bound "+b.zero_error_upper.toExponential(3)+".";
 }else if(state.perfMetric==="evm"){
  items=[tile("Measured RMS EVM",p.measured_evm_percent.toFixed(3)+"%"),tile("Ideal AWGN EVM",p.theoretical_evm_percent.toFixed(3)+"%"),tile(integrated?"Measured receive sample SNR":"Measured component SNR",p.measured_component_snr_db.toFixed(2)+" dB")];
  text=integrated?"RMS EVM is the pooled aligned symbol error energy, including finite RRC residual ISI and noise. The ideal reference assumes perfect Nyquist pulse shaping.":"EVM uses noisy symbols compared to aligned ideal symbols; the ideal AWGN reference is specific to coherent uncoded BPSK.";
 }else{
  items=[tile("Measured receive sample SNR",p.measured_component_snr_db.toFixed(2)+" dB"),tile("Nominal sample SNR",p.nominal_sample_snr_db.toFixed(2)+" dB"),tile("Input Eb/N₀",p.ebn0_db.toFixed(1)+" dB")];
  text="Measured desired/noise power is pooled over the declared receive sample window before matched filtering. Nominal sample SNR = Eb/N₀ − 10 log₁₀(4). Those ratios refer to different observation planes.";
 }
 return `<div class="metric-grid">${items.join("")}</div><p class="muted" style="margin-top:8px">${esc(text)}</p>`;
}
function perf(){
 const b=bench(),integrated=state.perfSource==="reference",pts=b.points,p=pts.find(x=>x.ebn0_db===Number(state.perfPoint))||pts[0];
 const metrics=[{value:"ber",label:"BER (log scale)"},{value:"evm",label:"RMS EVM (%)"},...(integrated?[{value:"snr",label:"Receive sample SNR (dB)"}]:[])];
 return `${heading("Original BPSK reference performance","Phase 0 reference experiments · retain the original waveform and isolated BPSK benchmarks. For multi-modulation statistics, use the Step 1.7 laboratory.",integrated?"Integrated RRC reference sweep":"Isolated BPSK benchmark","replay")}
 <section class="panel">
 <div class="trace-controls">${sel("perfsource","Recorded experiment",[{value:"reference",label:"End-to-end BPSK + RRC (Step 0.7)"},{value:"isolated",label:"Isolated BPSK symbols (Step 0.5)"}],state.perfSource)}</div>
 <div class="note" style="margin-top:10px">${integrated?`Actual end-to-end Python runner: ${b.frames_per_point} independent frames × ${b.bits_per_frame.toLocaleString()} bits = ${b.bits_per_point.toLocaleString()} bits per point. Each frame includes finite RRC pulse shaping and matched filtering. Ideal theory is a reference, not an exact finite-filter model. No iid bit assumption.`:`Isolated coherent uncoded BPSK in complex AWGN, ${b.bits_per_point.toLocaleString()} independent bits per point.`} Saved sweep, not a live run or a result for every System design.</div><div class="actions" style="margin-top:10px">${btn("nav","Open Step 1.7 statistical performance laboratory","statistics","primary")}</div>
 <div class="trace-controls" style="margin-top:12px">${sel("perfmetric","Metric",metrics,state.perfMetric)}
 <div class="field"><label>Independent variable</label><div class="note">Eb/N₀ (dB) · recorded sweep</div></div>${sel("perfpoint","Inspect point",pts.map(p=>({value:p.ebn0_db,label:p.ebn0_db+" dB"})),p.ebn0_db)}</div>
 <div id="plot" class="plot-shell"></div><div id="perf-details" aria-live="polite">${performanceDetails(p)}</div>
 <details><summary>Actual error counts and reference values</summary><div class="detail-body"><div class="data-table"><table><thead><tr><th>Eb/N₀ (dB)</th><th>Errors / compared bits</th><th>BER</th><th>Ideal BER</th><th>RMS EVM (%)</th></tr></thead><tbody>${pts.map(p=>`<tr><td>${p.ebn0_db}</td><td>${p.ber.errors} / ${p.ber.trials}</td><td>${fmt(p.ber.estimate)}</td><td>${fmt(p.theoretical_ber)}</td><td>${fmt(p.measured_evm_percent,6)}</td></tr>`).join("")}</tbody></table></div></div></details>
 <details><summary>Formulas and interpretation</summary><div class="detail-body"><p>Coherent ideal BPSK: Pᵦ = ½ erfc(√γᵦ), with γᵦ = 10^(Eb/N₀ in dB / 10). Ideal normalized EVM = 100/√γᵦ percent for the unit-energy AWGN reference. Measured BER = errors / compared bits. RMS EVM = 100 √(Σ|estimated − reference|² / Σ|reference|²).</p><p>${integrated?"Finite pulse truncation adds residual distortion to the ideal noise reference. Frame-level CIs are approximate for nonzero errors. At zero count, the independent-frame event bound is conservative, not an iid-bit confidence interval.":"Independent compared bits support the Wilson interval and exact zero-error binomial upper bound."}</p></div></details></section>
 <section class="panel"><h2>Other measurements</h2><p>BLER/PER require actual decoded blocks or packets and a failure criterion. SINR needs separated interference and noise. Diversity and outage require observations from appropriate channel models; physical power requires a calibrated waveform. These interfaces remain available in Python but unsuitable metrics are not invented for this reference.</p>${btn("nav","Inspect recorded signal captures","signals","small")}</section>`;
}
function mountPerformancePlot(){
 const container=document.getElementById("plot"),pts=bench().points,ber=state.perfMetric==="ber",snr=state.perfMetric==="snr",integrated=state.perfSource==="reference";
 const series=[{name:ber?"Ideal coherent BPSK theory":snr?"Nominal sample SNR":"Ideal AWGN reference",color:"#64748b",connect:true,points:pts.map(p=>({x:p.ebn0_db,y:ber?p.theoretical_ber:snr?p.nominal_sample_snr_db:p.theoretical_evm_percent}))},
 {name:ber?(integrated?"Observed BER · approx. frame CI":"Observed BER · Wilson 95%"):snr?"Measured receive sample SNR":"Measured EVM",color:"#2563eb",connect:false,points:pts.filter(p=>!ber||p.ber.errors>0).map(p=>({x:p.ebn0_db,y:ber?p.ber.estimate:snr?p.measured_component_snr_db:p.measured_evm_percent,...(ber?{lo:p.ber.lower,hi:p.ber.upper}:{})}))}];
 if(ber&&!integrated)series.push({name:"Zero errors · exact 95% upper bound",color:"#ea580c",connect:false,points:pts.filter(p=>p.ber.errors===0).map(p=>({x:p.ebn0_db,y:p.ber.zero_error_upper,marker:"upper"}))});
 activePlot=PhyPlot.mount(container,{title:ber?"BER vs. Eb/N₀":snr?"Receive sample SNR vs. Eb/N₀":"EVM vs. Eb/N₀",xLabel:"Eb/N₀ (dB)",yLabel:ber?"BER / confidence bounds":snr?"Sample SNR (dB)":"RMS EVM (%)",mode:ber?"log":"numeric",series,bounds:ber?{xmin:0,xmax:12,ymin:1e-9,ymax:1}:snr?{xmin:0,xmax:12,ymin:-8,ymax:8}:{xmin:0,xmax:12,ymin:0,ymax:110}});
}
const impairments=[
 ["carrier_offset","Carrier frequency offset","Equivalent baseband or oscillator / synchronization","Rotates IQ phase over time; in OFDM it can destroy subcarrier orthogonality and cause ICI."],
 ["phase_noise","Phase noise","Equivalent baseband or oscillator","Random oscillator phase variation can cause common phase error and intercarrier interference."],
 ["iq_imbalance","IQ imbalance","Equivalent baseband or mixers","Amplitude / phase mismatch between I and Q introduces image distortion."],
 ["timing_error","Timing error","Receiver synchronization and sampling","Sampling at an incorrect instant can create ISI or an incorrect FFT window."],
 ["channel_estimation_error","Channel-estimation error","CSI auxiliary path","An estimate mismatched to the true channel affects equalization and combining."],
 ["external_interference","External interference","Propagation / receive reference","Adds competing signals; SINR is defined at the observation point."],
 ["doppler","Doppler","Time-varying propagation","Changes channel behavior in time and may affect channel tracking and OFDM orthogonality."],
 ["shadowing","Shadowing","Physical propagation","Changes large-scale received power; account for it once in the physical link."],
 ["pa_nonlinearity","PA nonlinearity","Transmit power amplifier","Compression or clipping distorts amplitude, increases EVM and spectral regrowth."],
 ["dac_quantization","DAC quantization","TX DAC","Finite converter resolution changes waveform samples."],
 ["adc_quantization","ADC quantization","RX ADC","Finite resolution and converter range can reduce effective signal quality."],
 ["rf_filter","RF filter response","TX/RX RF filtering","Amplitude and phase response can produce loss and waveform distortion."],
 ["agc_clipping","AGC clipping","Receiver gain / ADC input","Incorrect gain setting can overload a subsequent stage."]
];
function imp(){
 const level=preview().configuration.model_detail,allowed=impairments.filter((a,i)=>i<7||(i===7&&level!=="baseband")||(i>=8&&level==="rf_components"));
 if(!allowed.some(x=>x[0]===state.imp))state.imp=allowed[0][0];
 const a=allowed.find(x=>x[0]===state.imp);
 return `${heading("Impairments","Locate a possible distortion in the selected architecture, and understand which part of the signal path it affects.","Planned models")}
 <section class="panel"><div class="controls-line">${sel("imp","Inspect impairment",allowed.map(a=>({value:a[0],label:a[1]})),state.imp)}</div><div class="inspector" style="margin-top:12px"><h3>${esc(a[1])}</h3><p><b>Where:</b> ${esc(a[2])}</p><p style="margin-top:8px">${esc(a[3])}</p></div><p class="note amber" style="margin-top:12px">Inspection only. No impairment parameter or model is enabled by this selection. Propagation and receiver-noise authority are separate from optional distortions.</p><div class="actions" style="margin-top:12px">${btn("nav","Return to system diagram","system")}</div></section>`;
}
function budget(){const c=preview().configuration,p=prof();
 return `${heading("Link budget analyzer","The link budget is a parallel power, loss, noise and margin calculation, not an extra serial channel.","Planned calculator")}
 <section class="panel"><h2>Selected design · ${esc(p.label)}</h2>${c.physical_link?`<div class="summary-kv">${kv("Carrier frequency",fmt(c.physical_link.carrier_frequency_hz/1e9)+" GHz")}${kv("Representative distance",fmt(c.physical_link.distance_m)+" m")}${kv("Conducted TX power",fmt(c.physical_link.tx_power_dbm)+" dBm")}${kv("Equivalent noise bandwidth",fmt(c.physical_link.noise_bandwidth_hz/1e6)+" MHz")}${kv("Noise authority",c.noise.kind.replaceAll("_"," "))}</div>`:`<p>This normalized baseband design intentionally has no physical power or distance calibration. Select a physical or RF profile to inspect its configured link-budget inputs.</p>`}
 <div class="note amber">These are design inputs only, not computed EIRP, received power, sensitivity or margin. Physical path loss, antenna gain, noise figure and RF stages will be integrated once their models are validated.</div>
 <details><summary>Future calculation path</summary><div class="detail-body"><p>Conducted TX power + transmit antenna gain − insertion losses − path loss + receive antenna gain − receive losses → received power. Receiver noise uses declared bandwidth, temperature and receiver noise figure. The budget supplies a single agreed receive/noise reference for the waveform model.</p></div></details>
 ${btn("nav","Return to system design","system")}</section>`;
}
function learn(){
 const modules=[["0.1", "Scenario manager", "learning/guides/step-0-1.html"], ["0.2", "Signal and frame representations", "learning/guides/step-0-2.html"], ["0.3", "Communication block contracts", "learning/guides/step-0-3.html"], ["0.4", "Execution and tracing", "learning/guides/step-0-4.html"], ["0.5", "Measurement and performance", "learning/guides/step-0-5.html"], ["0.6", "GUI and configuration guidance", "learning/guides/step-0-6.html"], ["0.7", "End-to-end reference integration", "learning/guides/step-0-7.html"], ["1.1", "Information source and framing", "learning/guides/step-1-1.html"], ["1.2", "Digital modulation and mapping", "learning/guides/step-1-2.html"], ["1.3", "Upsampling and pulse shaping", "learning/guides/step-1-3.html"], ["1.4", "AWGN channel and noise calibration", "learning/guides/step-1-4.html"], ["1.5", "Matched filtering and symbol sampling", "learning/guides/step-1-5.html"], ["1.6", "Symbol detection, demapping and bit recovery", "learning/guides/step-1-6.html"], ["1.7", "Statistical performance characterization", "learning/guides/step-1-7.html"], ["1.8", "Integrated single-carrier laboratory", "learning/guides/step-1-8.html"]];
 const qa=[["How does symbol ML differ from bitwise MAP?","With equal symbol priors and circular AWGN, nearest-point ML minimizes symbol error. Bitwise MAP compares marginalized probabilities for each labeled bit and minimizes individual bit error under the model. Their bit labels can differ."],["What does LLR sign and magnitude mean?","This laboratory uses log P(bit 0|y)/P(bit 1|y). A positive value favors 0, a negative value favors 1; larger magnitude indicates stronger model evidence. A large magnitude is not a guarantee of correctness if the model is mismatched."],["Why use max-log LLR?","Replace each log-sum-exp with its largest term; this reduces demapping to two subset minimum distances. It can lose reliability information, particularly when other hypotheses have meaningful likelihood. It is not FEC."],["Why is a matched filter optimal in AWGN?","For an isolated aligned pulse in white noise, the Cauchy–Schwarz bound is attained by a time-reversed conjugate pulse. It maximizes output SNR, not necessarily a specific finite-frame EVM when residual ISI is present."],["How do you select a symbol sample?","Account for both FIR delays. In this causal RRC setup the aligned index is 2d+jL, and a manual integer offset q changes it to 2d+jL+q. Real timing recovery must estimate phase; this lab does not."],["What does an eye diagram show?","Overlay actual waveform segments around successive ideal symbol centers to visualize amplitudes, transitions and sampling sensitivity. An open eye helps assess timing margin, not a numerical BER guarantee."],["Why does each real noise component use N₀/2 variance?","Complex noise power is E[|w|²]=E[wI²]+E[wQ²]. With independent equal-variance I and Q, each variance must be N₀/2 to obtain total N₀."],["What happens to a finite-frame measured SNR when I change oversampling?","At fixed Es/N₀ the nominal sample SNR falls by 10 log₁₀(L); the matched-filter symbol variance remains N₀ for unit-energy taps. Measured finite-frame powers fluctuate and depend on the window."],["Why distinguish mapped Eb/N₀ and payload Eb/N₀?","Mapped bits include overhead and alignment padding; energy per payload bit charges all transmitted symbols to the information bits. Same numeric target can imply a different noise variance."],["Why insert zeros before pulse shaping?","Zero insertion creates the higher-rate impulse sequence. The interpolation/pulse-shaping FIR filters it into overlapping waveform samples; zeros are not information bits."],["Why use RRC at both ends?","Under ideal timing and no channel distortion, matched TX/RX root-raised-cosine responses multiply to a raised-cosine response, meeting the ideal Nyquist zero-ISI criterion. A finite truncated implementation can leave residual ISI."],["What is the roll-off bandwidth trade-off?","Ideal complex baseband support is ±(1+β)Rs/2, so the total two-sided bandwidth is (1+β)Rs. Greater roll-off requires more spectrum but permits a wider transition and generally shorter pulse tails."],["Why normalize RRC taps to unit discrete energy?","Unit sum |h|² gives a unit center coefficient in the matched-filter cascade. Do not rescale a specific data waveform to unit measured power."],["Why normalize a constellation to unit mean energy?","Divide by the square root of its uniform full-table mean energy so the unscaled larger QAM amplitudes do not unfairly improve a comparison at equal nominal symbol energy. Do not normalize each short frame."],["Why use Gray labeling?","Closest horizontal and vertical neighbors in square QAM differ by one bit, so a nearest-neighbor decision error costs one bit rather than several. Labeling does not prevent symbol errors."],["Why does higher QAM need better signal quality?","At equal uniform mean symbol energy, more points are packed closer together. The smaller distance to a decision boundary increases sensitivity to noise and distortion; compare at a declared Es/N₀ or Eb/N₀."],["Why does payload efficiency decrease for short frames?","Fixed header, CRC and training overhead occupy a larger fraction of short payloads; alignment padding also depends on modulation bits per group."],["Does CRC correct bit errors?","No. CRC detects many error patterns, but does not reconstruct corrupted bits. Separate error correction or retransmission is needed."],["What does padding depend on?","The number of bits before padding and bits per modulation symbol. P=(-Nprepad) mod log₂(M); zero padding fills only the final group."],["Why does our 10 dB Es/N₀ case have only about 4 dB receive sample SNR?","With four samples per symbol and a unit-energy discrete pulse, nominal mean sample signal power is Es/4, before matched filtering. The sample-plane SNR is therefore Es/N₀ minus 10 log10(4) ≈ 6.02 dB. The matched filter collects energy over samples; this is not an extra loss."],["Why can the noiseless RRC receiver have nonzero EVM and zero BER?","A finite truncated transmit/receive RRC cascade approximates, but does not exactly equal, an ideal Nyquist pulse. Small residual ISI moves symbol estimates slightly; if they stay on the correct side of the BPSK decision threshold the bits remain correct."],["Why do sample rate and symbol rate differ?","A symbol carries information, but a pulse-shaped waveform may use L samples per symbol. Sample rate is L times symbol rate under the chosen uniform single-carrier convention. More samples represent waveform shape more accurately, not more information bits."],["Can zero observed bit errors prove zero BER?","No. For N independent comparable trials with no observed errors, the one-sided 95% upper bound is 1 − 0.05^(1/N), about 3/N for large N. Report the count and confidence, not a fictitious zero on a log chart."],["Why shouldn't link budget be another channel block?","It accounts for power, loss, noise and margins at declared reference planes. A waveform channel must use that accounting once. Applying the loss and receiver noise again inside a second serial block would double count them."],["Why is an OFDM equalizer supplied with CSI separately?","The received grid contains observations; channel knowledge describes the relation between transmitted and received resources or antenna ports. Equalization uses both. Matching dimensions alone is not sufficient: bin labels, antenna order and frame alignment must agree."],["Why can PAPR change when I include guard samples?","The sampled peak can stay the same while zero-valued guard samples lower the average over the larger window. PAPR is peak power divided by mean power on the explicitly declared observation window."]];
 return `${heading("Learning center","Use the shared software foundations, then return to the communication diagram when each physical block is implemented.")}
 <section class="panel"><h2>Learning path · Phases 0–1</h2><div class="actions"><a href="./learning/index.html">All learning guides</a></div><div class="note">Read the standalone engineering guides for formulas, physical interpretation and guided experiments. Each links to the relevant workspace.</div><div class="resource-list">${modules.map(m=>`<div class="resource"><h3>${esc(m[0]+" · "+m[1])}</h3><div class="actions" style="margin-top:5px"><a href="${esc(m[2])}">Learning guide</a></div></div>`).join("")}</div></section>
 <section class="panel"><h2>Interview practice</h2>${qa.map(a=>`<details><summary>${esc(a[0])}</summary><div class="detail-body"><p>${esc(a[1])}</p></div></details>`).join("")}</section>`;
}
const framingSteps=[
 {key:"source",label:"Information source",options:[["fair","Uniform random · p(1)=0.5"],["biased","Biased random · p(1)=0.2"],["alternating","Alternating · 0, 1, 0, 1…"]],guide:"Random sources use a fixed named Python seed; alternating bits are deterministic. Compare the observed counts with the source distribution."},
 {key:"payload",label:"Payload length",options:[[17,"17 bits"],[64,"64 bits"]],guide:"The payload is the useful information. 17 bits deliberately illustrates non-divisible symbol groups."},
 {key:"modulation",label:"Modulation grouping",options:[["BPSK","BPSK · 1 bit/group"],["QPSK","QPSK · 2 bits/group"],["16-QAM","16-QAM · 4 bits/group"],["64-QAM","64-QAM · 6 bits/group"]],guide:"M determines k=log₂(M) bits per symbol. This step prepares aligned groups; it does not map complex symbols."},
 {key:"format",label:"Frame format",options:[["payload_only","Payload + alignment padding"],["header_crc","Length header + payload + CRC"],["training_header_crc","Training bits + header + payload + CRC"]],guide:"The 16-bit MSB-first header represents payload length. CRC-16 protects header and payload; optional 16 known training bits are checked independently. Padding follows the check bits."}
];
const fieldNames={training_bits:"Training",header:"Header",payload:"Payload",crc:"CRC-16",padding:"Padding"};
function frameCase(){return FR.cases.find(c=>framingSteps.every(s=>c.choices[s.key]===state.framePicks[s.key]));}
function frameField(c,i){return c.fields.find(f=>i>=f.start&&i<f.stop);}
function frameExperiment(c){
 if(state.frameFlip===null)return {received:c.frame_bits,parsed:c.parsed,outcome:null};
 const f=c.single_bit_flips.find(f=>f.index===state.frameFlip);
 if(!f)throw new Error("No matching recorded single-bit experiment");
 return {received:f.received_bits,parsed:f.parsed,outcome:f};
}
function formatLabel(fmt){return framingSteps[3].options.find(o=>o[0]===fmt)?.[1]??fmt;}
function framingControls(c,mod=false){
 const fields=framingSteps.map((s,i)=>{
   const ready=i===0||framingSteps.slice(0,i).every(q=>state.framePicks[q.key]!==undefined);
   if(!ready)return "";
   const opts=[{value:"",label:"Choose…",disabled:true},...s.options.map(([value,label])=>({value,label}))];
   return `<div class="framing-control">${sel("framing-"+s.key,s.label,opts,state.framePicks[s.key]??"")}<details class="field-guide"><summary>How to choose</summary><p>${esc(mod&&s.key==="modulation"?"Choose M possible points. The mapper turns each k=log₂(M) aligned bits into one complex symbol.":s.guide)}</p></details></div>`;
 }).join("");
 return `<section class="panel"><div class="panel-head"><h2>Configure the experiment</h2>${btn("framing-reset","Start guided selection","","small")}</div><div class="note">72 recorded Python configurations, seed 42. Changing an earlier choice clears dependent later choices; results appear only for a complete exact match.</div><div class="framing-controls">${fields}</div>${c?'<p class="muted">Complete selection · exact saved Python experiment.</p>':'<p class="muted">Choose the remaining parameters to load the frame and validation results.</p>'}</section>`;
}
function bitGrid(c,rx){
 return `<div class="frame-grid" aria-label="Select any transmitted bit">${c.frame_bits.map((v,i)=>{
   const f=frameField(c,i),changed=v!==rx[i],selected=i===state.frameIndex;
   return `<button type="button" data-action="framing-bit" data-value="${i}" aria-pressed="${selected}" aria-label="Bit ${i}, ${esc(fieldNames[f.kind])}, transmitted ${v}, received ${rx[i]}" class="frame-bit fld-${esc(f.kind)} ${selected?"chosen":""} ${changed?"changed":""}"><small>${i}</small><b>${v}</b>${changed?`<small>RX ${rx[i]}</small>`:""}</button>`;
 }).join("")}</div>`;
}
function framingView(){
 const c=frameCase();
 const intro=heading("Information source and framing","Generate information bits, assemble a frame, inspect each bit, and test controlled corruption before waveform modulation.","Step 1.1 · bit-domain Python replay","replay");
 if(!c)return intro+framingControls(null);
 const m=c.statistics,e=frameExperiment(c),rx=e.received,parsed=e.parsed,flip=e.outcome,i=Math.min(state.frameIndex,c.frame_bits.length-1),f=frameField(c,i);
 const checkLabel={length:"Frame length",header:"Header length",training:"Known training bits",crc:"CRC (header + payload)",padding:"Zero padding"};
 const bitsPer=m.bits_per_symbol, group=Math.floor(i/bitsPer), groupStart=group*bitsPer;
 const comparedFormats=FR.cases.filter(q=>q.choices.source===c.choices.source&&q.choices.payload===c.choices.payload&&q.choices.modulation===c.choices.modulation);
 const sourceModel=m.source_model_entropy_bpb===null?"Unknown":fmt(m.source_model_entropy_bpb,4)+" bits/bit";
 const modelDesc=c.choices.source==="alternating"?"Deterministic sequence: zero model entropy rate; empirical bit entropy is only a marginal statistic.":"Independent Bernoulli source: theoretical entropy is H₂(p); measured proportion and plug-in entropy vary by finite payload.";
 const changes=flip?flip.payload_errors:0, acceptedChanges=flip?flip.accepted_payload_errors:0;
 const hexCRC=v=>v===null||v===undefined?"Not applicable":"0x"+v.toString(16).toUpperCase().padStart(4,"0");
 const checkRows=Object.keys(checkLabel).map(key=>`<div class="check-row"><span>${esc(checkLabel[key])}</span>${status(parsed.checks[key]===null||parsed.checks[key]===undefined?"Not applicable":parsed.checks[key]?"Pass":"Fail",parsed.checks[key]===false?"fail":parsed.checks[key]===true?"replay":"")}</div>`).join("");
 return intro+framingControls(c)+
 `<section class="panel"><div class="panel-head"><h2>1. Information source</h2>${status(c.choices.source==="alternating"?"Deterministic":"Seeded Python generator","replay")}</div><div class="metric-grid">${tile("Payload bits",m.payload_bits)}${tile("Observed ones",m.ones)}${tile("Observed zeros",m.zeros)}${tile("Observed one fraction",fmt(100*m.ones_fraction)+"%")}${tile("Source-model entropy",sourceModel)}${tile("Empirical marginal entropy",fmt(m.empirical_entropy_bpb,4)+" bits/bit")}</div><div class="framing-source-bars" role="img" aria-label="${m.zeros} zeros and ${m.ones} ones in actual source"><div style="width:${100*m.zeros/m.payload_bits}%;" class="zeros">${m.zeros?m.zeros:""}</div><div style="width:${100*m.ones/m.payload_bits}%;" class="ones">${m.ones?m.ones:""}</div></div><div class="frame-legend"><span><i class="zero-key"></i>0 bits</span><span><i class="one-key"></i>1 bits</span></div><p class="muted">${esc(modelDesc)}</p><details><summary>Actual source bit sequence</summary><pre class="bitstring">${esc(c.payload_bits.join(""))}</pre></details></section>
 <section class="panel"><div class="panel-head"><h2>2. Transmit frame</h2>${status("Actual Python frame","replay")}</div><div class="frame-band" role="img" aria-label="Frame composition">${c.fields.map(x=>`<div class="fld-${esc(x.kind)}" style="flex:${x.length} 1 0" title="${esc(fieldNames[x.kind])}: ${x.length} bits"></div>`).join("")}</div>
 <div class="frame-legend">${c.fields.map(x=>`<span><i class="fld-${esc(x.kind)}"></i>${esc(fieldNames[x.kind])} · ${x.length}</span>`).join("")}</div>
 <div class="metric-grid">${tile("Payload",m.payload_bits+" bits")}${tile("Total frame",m.frame_bits+" bits")}${tile("Overhead incl. padding",m.overhead_bits+" bits")}${tile("Alignment padding",m.pad_bits+" bits")}${tile("Symbol groups",m.symbols+" × "+bitsPer+" bits")}${tile("Payload efficiency",fmt(100*m.payload_efficiency,4)+"%")}</div>
 <p class="note" style="margin-top:10px">Click any transmitted bit to see the field and group it belongs to. Group indices are not actual modulation symbols yet.</p>
 ${bitGrid(c,rx)}
 <div class="framing-inspect"><div class="field"><label for="framingindex">Selected frame bit (0–${c.frame_bits.length-1})</label><input id="framingindex" data-change="framingindex" type="number" inputmode="numeric" min="0" max="${c.frame_bits.length-1}" value="${i}"><p id="framing-index-note" class="muted" aria-live="polite"></p></div><div class="summary-kv">${kv("Field",fieldNames[f.kind])}${kv("Index in field",i-f.start)}${kv("Payload bit",f.kind==="payload"?i-f.start:"Not payload")}${kv("Group index",group)}${kv("Bits in group",c.frame_bits.slice(groupStart,groupStart+bitsPer).join(""))}${kv("TX bit / RX bit",c.frame_bits[i]+" / "+rx[i])}</div><div class="actions">${btn("framing-flip","Inject one bit error here","","primary")}${btn("framing-clear","Clear bit error","","",state.frameFlip===null?"disabled":"")}</div></div>
 <details><summary>Exact field boundaries and definition</summary><div class="detail-body"><div class="data-table"><table><thead><tr><th>Field</th><th>Start (inclusive)</th><th>Stop (exclusive)</th><th>Bits</th></tr></thead><tbody>${c.fields.map(x=>`<tr><td>${esc(fieldNames[x.kind])}</td><td>${x.start}</td><td>${x.stop}</td><td>${x.length}</td></tr>`).join("")}</tbody></table></div><p>Training is a known 16-bit binary pattern, not a physical synchronization waveform. A 16-bit length header and CRC-16/CCITT-FALSE form the protected frame structure. Padding after CRC fills the last modulation group and must be zero.</p></div></details></section>
 <section class="panel"><div class="panel-head"><h2>3. Receiver verification</h2>${status(parsed.accepted?"Frame accepted":"Frame rejected",parsed.accepted?"replay":"fail")}</div><p>${flip?`Injected a single bit error at index ${flip.index}, field ${esc(fieldNames[flip.field])}. The displayed outcome is the exact precomputed Python parser result.`:"No injected bit error. This is the exact clean Python loopback result."}</p><div class="frame-checks">${checkRows}</div><div class="metric-grid">${tile("Candidate payload errors",changes===null?"Not available":changes)}${tile("Accepted payload errors",acceptedChanges===null?"Rejected — no delivery":acceptedChanges)}${tile("Delivery",parsed.accepted?"Accepted":"Rejected")}</div>
 <p class="note ${parsed.accepted&&acceptedChanges>0?"amber":""}" style="margin-top:10px">${parsed.accepted?(acceptedChanges>0?"A corrupted payload was accepted because this frame format contains no CRC to detect payload errors. Acceptance is not proof of correctness.":"The receiver checks that apply to this format passed. CRC is error detection, not proof that all possible errors are impossible."):"Rejected: no accepted payload is delivered. Candidate bits remain available for diagnostics only."}</p>
 ${parsed.failures?.length?`<p class="muted">Failed checks: ${esc(parsed.failures.join(", "))}</p>`:""}<details><summary>Receiver payload and checks</summary><div class="detail-body"><div class="summary-kv">${kv("Received length header",parsed.received_length_header??"Not applicable")}${kv("Received CRC",hexCRC(parsed.received_crc))}${kv("Recomputed CRC",hexCRC(parsed.computed_crc))}</div><p>Candidate payload (diagnostic only when rejected)</p><pre class="bitstring">${parsed.candidate_payload===null?"Unavailable":esc(parsed.candidate_payload.join(""))}</pre><p>Accepted payload</p><pre class="bitstring">${parsed.accepted_payload===null?"Not delivered":esc(parsed.accepted_payload.join(""))}</pre><pre class="code">${esc(JSON.stringify(parsed.checks,null,2))}</pre></div></details>
 <div id="plot" class="plot-shell"></div><p class="muted" style="margin-top:8px">Actual before/after bit values; use expand, zoom, pan and exact X/Y limits. This is a deterministic bit flip test, not an RF channel or measured PER experiment.</p></section>
 <section class="panel"><h2>4. Engineering trade-offs</h2><p class="muted">Compare actual saved frame sizes for the same source, payload and grouping. Only the frame format changes.</p><div class="format-compare">${comparedFormats.map(q=>`<div class="format-row ${q.id===c.id?"selected-format":""}"><strong>${esc(formatLabel(q.choices.format))}</strong><div class="format-track"><div class="format-useful" style="width:${100*q.statistics.payload_efficiency}%"></div></div><span>${q.statistics.frame_bits} bits · ${fmt(q.statistics.payload_efficiency*100,4)}% useful</span></div>`).join("")}</div>
 <div class="frame-legend"><span><i class="fld-payload"></i>Payload fraction</span><span><i class="overhead-key"></i>Other bits</span></div>
 <div class="summary-kv">${kv("Configured symbol rate",fmt(m.configured_symbol_rate_hz/1e6)+" Msymbol/s")}${kv("Nominal gross bit rate",fmt(m.gross_bit_rate_bps/1e6)+" Mbit/s")}${kv("Nominal useful payload rate",fmt(m.payload_bit_rate_bps/1e6)+" Mbit/s")}${kv("Nominal frame duration",fmt(m.nominal_frame_time_s*1e6)+" µs")}</div><p class="muted">Rates assume contiguous, uncoded symbol groups at the configured symbol rate, no additional PHY/MAC overhead, no gaps or retransmissions. These are dimensional calculations, not measured air time or throughput.</p>
 <details><summary>Formulas, scenario and experiment identity</summary><div class="detail-body"><p>k = log₂(M), P = (−Nprepad) mod k, Nframe = Nprepad + P, Nsym = Nframe/k, η = Npayload/Nframe, Rgross = kRs, Rpayload = ηRgross. Frame duration = Nsym/Rs. Entropy H₂(p) = −p log₂(p) − (1−p) log₂(1−p).</p><p>Scenario ID: <span class="id">${esc(c.scenario_id)}</span></p><p>Clean experiment ID: <span class="id">${esc(c.experiment_id)}</span></p><p>Clean run ID: <span class="id">${esc(c.run_id)}</span></p><pre class="code">${esc(JSON.stringify(c.experiment_configuration,null,2))}</pre></div></details>
 <div class="actions" style="margin-top:12px">${btn("framing-download","Export selected experiment JSON","","small")}${btn("mod-open","Open these frame bits in modulation","","primary")}<a href="learning/guides/step-1-1.html">Learning guide</a></div><p class="muted">The guide is available without interactive scripts.</p></section>`;
}
function mountFramingPlot(){
 const c=frameCase(),container=document.getElementById("plot");
 if(!c||!container)return;
 const {received,outcome}=frameExperiment(c);
 const series=[{name:"TX frame bits",color:"#2563eb",points:c.frame_bits.map((v,i)=>({x:i,y:v,label:"TX "+i})),connect:false,stems:true}];
 if(outcome)series.push({name:"RX frame bits",color:"#c2410c",points:received.map((v,i)=>({x:i,y:v,label:"RX "+i})),connect:false,stems:false});
 activePlot=PhyPlot.mount(container,{title:"Actual transmitted and received frame bits",xLabel:"Frame bit index",yLabel:"Binary value",mode:"numeric",series,bounds:{xmin:0,xmax:c.frame_bits.length-1,ymin:-.15,ymax:1.15}});
 if(state.framePlotWindow){activePlot.setWindow(state.framePlotWindow);state.framePlotWindow=null;}
}
function selectFrameBit(i){
 const c=frameCase();if(!c||!Number.isInteger(i)||i<0||i>=c.frame_bits.length)return;
 if(activePlot)state.framePlotWindow=activePlot.getWindow();
 state.frameIndex=i;render();
}
function downloadFraming(){
 const c=frameCase();if(!c)return;
 const {received,parsed,outcome}=frameExperiment(c);
 const data={scope:FR.scope,case_id:c.id,choices:c.choices,scenario_id:c.scenario_id,configuration:c.configuration,clean_experiment_id:c.experiment_id,clean_run_id:c.run_id,clean_experiment_configuration:c.experiment_configuration,clean_statistics:c.statistics,selected_outcome_statistics:{frame_bit_errors:outcome?1:0,candidate_payload_bit_errors:outcome?outcome.payload_errors:0,accepted_payload_bit_errors:outcome?outcome.accepted_payload_errors:0,accepted_payload_matches_source:parsed.accepted?(outcome?outcome.accepted_payload_errors===0:true):null,frame_accepted:parsed.accepted},fields:c.fields,payload_bits:c.payload_bits,frame_bits:c.frame_bits,received_bits:received,parsed,selected_flip:outcome};
 const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="framing-"+c.id+(outcome?"-flip-"+outcome.index:"-clean")+".json";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function modCase(){return MOD.cases.find(c=>framingSteps.every(s=>c.choices[s.key]===state.framePicks[s.key]));}
function resetMod(){state.modIndex=0;state.modOffset=null;state.modChart="constellation";state.modPlotWindow=null;}
function saveModWindow(){if(activePlot&&state.page==="modulation")state.modPlotWindow=activePlot.getWindow();}
function modOutcome(c){
 const f=state.modOffset===null?null:c.symbol_offsets[state.modOffset];
 const observed=c.observed_symbols.slice();
 if(f)observed[f.index]=f.observed_point;
 return {offset:f,observed,demapped:f?f.demapped_bits:c.demapped_bits,parsed:f?f.parsed:c.parsed,stats:f?f.statistics:c.statistics};
}
const iqString=z=>"("+fmt(z[0],6)+", "+fmt(z[1],6)+")";
function modSettings(c){
 if(!c||state.modConfig)return framingControls(c,true)+(c?'<div class="actions">'+btn("mod-config","Done changing settings","","small")+'</div>':"");
 const choices=framingSteps.map(s=>'<div><span>'+esc(s.key==="modulation"?"Modulation":s.label)+'</span><b>'+esc(s.options.find(x=>x[0]===c.choices[s.key])[1])+'</b></div>').join("");
 return '<section class="panel mod-settings"><div class="panel-head"><h2>Experiment settings</h2>'+btn("mod-config","Change settings","","small")+'</div><div class="summary-kv">'+choices+'</div><p class="muted">Same source and clean transmitted frame as Step 1.1 · seed 42. Framing-lab bit flips are not carried into this experiment. <button class="small" type="button" data-action="nav" data-value="framing">Inspect framing</button></p></section>';
}
function modulationView(){
 const c=modCase();
 const intro=heading("Digital modulation and constellation mapping","Follow actual frame bits into one complex symbol, then recover the bits with a minimum-distance decision.","Step 1.2 · symbol-domain Python replay","replay");
 if(!c)return intro+modSettings(null);
 const table=MOD.constellations[c.choices.modulation],k=table.k,idx=Math.min(state.modIndex,c.mapped_symbols.length-1),lineage=c.symbol_lineage[idx],e=modOutcome(c),f=e.offset,tx=c.mapped_symbols[idx],rx=e.observed[idx],dec=f?f.decided_point:tx;
 const begin=lineage.frame_start, end=lineage.frame_stop,txBits=c.frame_bits.slice(begin,end),rxBits=e.demapped.slice(begin,end),clean=c.statistics,m=e.stats,dist=table.minimum_distance;
 const opts=c.symbol_lineage.map((a,i)=>({value:i,label:"Group "+i+" · "+c.frame_bits.slice(a.frame_start,a.frame_stop).join("")}));
 const selectedBits=lineage.bits.map((b,i)=>'<div class="mod-bit fld-'+esc(b.field)+'"><small>#'+b.frame_index+' · '+esc(fieldNames[b.field])+'</small><b>'+txBits[i]+'</b><small>'+ (b.payload_index===null||b.payload_index===undefined?"Frame overhead":"Payload bit "+b.payload_index)+'</small></div>').join("");
 const checkNames={length:"Frame length",header:"Length header",training:"Known training",crc:"CRC",padding:"Padding"};
 const checks=Object.entries(checkNames).map(([key,label])=>'<div class="check-row"><span>'+esc(label)+'</span>'+status(e.parsed.checks[key]===true?"Pass":e.parsed.checks[key]===false?"Fail":"Not applicable",e.parsed.checks[key]===true?"replay":e.parsed.checks[key]===false?"fail":"")+'</div>').join("");
 const cmp=Object.values(MOD.constellations).map(t=>'<tr'+(t.modulation===table.modulation?' class="mod-selected-row"':'')+'><td>'+esc(t.modulation)+'</td><td>'+t.M+'</td><td>'+t.k+'</td><td>'+fmt(t.minimum_distance,5)+'</td><td>'+fmt(t.nominal_average_energy)+'</td></tr>').join("");
 const lookup=table.labels.map((b,i)=>'<tr><td><code>'+b.join("")+'</code></td><td>'+fmt(table.points[i][0],7)+'</td><td>'+fmt(table.points[i][1],7)+'</td><td>'+fmt(table.points[i][0]**2+table.points[i][1]**2,7)+'</td></tr>').join("");
 const errorText=e.parsed.accepted?(m.accepted_payload_bit_errors>0?"The frame was accepted with corrupt payload bits. No CRC protected this payload.":"Applicable frame checks passed. No accepted payload error in this recorded case."):"The receiver rejected the frame. Candidate bits are diagnostic, not delivered data.";
 return intro+modSettings(c)+
 '<section class="panel"><h2>1. Select the bits to map</h2><p>A group contains '+k+' bit'+(k===1?"":"s")+'. Frame bits include the actual header, payload, CRC, training and alignment padding when configured.</p><div class="mod-select-row">'+sel("mod-symbol","Symbol group (zero-based)",opts,idx)+tile("Frame bits",c.frame_bits.length)+tile("Complex symbols",c.mapped_symbols.length)+'</div><div class="mod-bit-group" aria-label="Selected frame bits">'+selectedBits+'</div><div class="mod-flow"><div><small>Transmitted group</small><strong class="bit-label">'+txBits.join("")+'</strong></div><span aria-hidden="true">→</span><div><small>Normalized I, Q</small><strong>'+iqString(tx)+'</strong></div></div><p class="muted">Group '+idx+' uses frame indices '+begin+'–'+(end-1)+'. '+(k===1?"BPSK uses b=0 → −1, b=1 → +1, Q=0.":"The first "+(k/2)+" bit"+(k===2?"":"s")+" label the I level; the last "+(k/2)+" label the Q level.")+'</p>'+
 '<div class="mod-tools"><div><h2>2. Observe and demap</h2><p>Start with ideal observations. Move only the selected symbol 60% of the way toward a nearest distinct point, just beyond its decision boundary.</p></div><div class="actions">'+btn("mod-offset","Cross the decision boundary","","primary",f?"disabled":"")+btn("mod-clear","Restore ideal observation","","small",f?"":"disabled")+'</div></div>'+
 (state.modChart==="constellation"?'<div class="frame-legend mod-legend"><span>Blue ring: transmitted point</span>'+(f?'<span>Orange cross: observation</span><span>Green ring: decided point</span>':'<span>Observation and decision coincide with TX</span>')+'<span>Dashed lines: ideal decision boundaries</span></div><p class="muted">'+table.M+' nominal points plus selected TX/RX/decision overlays in chart point count.</p>':'<p class="muted">The sequence view shows actual I and Q values over symbol indices, not waveform samples.</p>')+
 sel("mod-chart","Chart",[{value:"constellation",label:"Constellation and decision regions"},{value:"sequence",label:"Actual I and Q symbol sequence"}],state.modChart)+'<div id="mod-plot" class="plot-shell"></div>'+
 '<div class="mod-receiver"><div><small>TX symbol</small><b>'+iqString(tx)+'</b><code>'+txBits.join("")+'</code></div><div><small>RX observation</small><b>'+iqString(rx)+'</b><small>'+(f?"Offset "+iqString(f.offset):"No offset")+'</small></div><div><small>Nearest point / recovered group</small><b>'+iqString(dec)+'</b><code class="'+(txBits.join("")!==rxBits.join("")?"error-label":"")+'">'+rxBits.join("")+'</code></div></div>'+
 '<p class="note '+(f?"amber":"")+'">'+(f?"The controlled offset crosses a nearest-point decision boundary. The receiver chooses the adjacent Gray label, differing by one frame bit.":"In ideal loopback, the observation lies on the transmitted point. The minimum-distance decision recovers the exact group.")+'</p>'+
 '<details><summary>Show position, label and complete constellation lookup</summary><div class="detail-body"><p>Coordinates are normalized to mean energy 1 over all equally likely nominal constellation points. Labels below are in ascending binary order. The first half of a square-QAM label selects I and the second half selects Q.</p><div class="data-table mod-table"><table><thead><tr><th>Label</th><th>I</th><th>Q</th><th>Symbol energy</th></tr></thead><tbody>'+lookup+'</tbody></table></div></div></details></section>'+
 '<section class="panel"><div class="panel-head"><h2>3. Verify the recovered frame</h2>'+status(e.parsed.accepted?"Frame accepted":"Frame rejected",e.parsed.accepted?"replay":"fail")+'</div><div class="metric-grid">'+tile("Wrong symbol decisions",m.symbol_errors+" / "+c.mapped_symbols.length)+tile("Frame-bit errors",m.frame_bit_errors+" / "+c.frame_bits.length)+tile("Candidate payload errors",m.candidate_payload_bit_errors)+tile("Accepted payload errors",m.accepted_payload_bit_errors===null?"Not delivered":m.accepted_payload_bit_errors)+'</div><div class="frame-checks">'+checks+'</div><p class="note '+(!e.parsed.accepted||m.accepted_payload_bit_errors>0?"amber":"")+'" style="margin-top:10px">'+esc(errorText)+'</p><details><summary>Actual bit arrays and receiver payload</summary><div class="detail-body"><p>Complete TX frame</p><pre class="bitstring">'+c.frame_bits.join("")+'</pre><p>Demapped RX frame</p><pre class="bitstring">'+e.demapped.join("")+'</pre><p>Candidate payload</p><pre class="bitstring">'+(e.parsed.candidate_payload===null?"Not available":e.parsed.candidate_payload.join(""))+'</pre><p>Accepted payload</p><pre class="bitstring">'+(e.parsed.accepted_payload===null?"Not delivered":e.parsed.accepted_payload.join(""))+'</pre></div></details><p class="muted">These are exact controlled frame counts, not stochastic BER, SER or PER measurements.</p></section>'+
 '<section class="panel"><h2>4. Energy and engineering trade-offs</h2><div class="metric-grid">'+tile("Bits / symbol",k)+tile("Nominal mean symbol energy",fmt(table.nominal_average_energy))+tile("Actual TX frame mean |s|²",fmt(clean.observed_tx_symbol_energy,6))+tile("Actual RX mean |y|²",fmt(m.observed_rx_symbol_energy,6))+tile("Nearest-point distance",fmt(dist,6))+tile("Minimum decision margin",fmt(dist/2,6))+'</div><p class="muted">The uniform nominal constellation is normalized once. Finite, framed or biased bit sequences may have a different observed mean energy. No per-frame rescaling is applied. The units are normalized, not watts.</p><div class="data-table"><table><thead><tr><th>Scheme</th><th>M</th><th>Bits/symbol</th><th>Min. distance</th><th>Nominal Eₛ</th></tr></thead><tbody>'+cmp+'</tbody></table></div><p>At equal nominal Eₛ, closer points reduce the minimum distance to a decision boundary. Larger k increases nominal bit rate at the same symbol rate; actual reliability will be evaluated with noise and channels later.</p>'+
 '<details><summary>Formulas and mapping convention</summary><div class="detail-body"><p>BPSK: s=2b−1. Square QAM: L=√M points on each axis, unscaled axis levels −(L−1), −(L−3), …, L−1 with reflected Gray labels in increasing coordinate order. The first k/2 bits label I, the last k/2 label Q.</p><p>Eraw=2(M−1)/3 for square QAM, s=(Iraw+jQraw)/√Eraw. BPSK Eraw=1. Nominal Eₛ=1 (uniform full constellation); nominal Ebit=1/k (framed bits, not net payload). dmin=2/√Eraw (BPSK also 2). Hard decision chooses the constellation point minimizing |y−s|²; exact ties use the smallest numerical label. The observed mean energy is (1/N) Σ |s[n]|².</p><div class="summary-kv">'+kv("Raw uniform mean energy",fmt(table.raw_average_energy))+kv("Divide raw points by",fmt(table.normalization_factor,7))+kv("Nominal energy / framed bit",fmt(clean.nominal_bit_energy,7))+'</div></div></details>'+
 '<details><summary>Experiment identity</summary><div class="detail-body"><p>Scenario ID <span class="id">'+esc(c.scenario_id)+'</span></p><p>Clean run ID <span class="id">'+esc(c.run_id)+'</span></p><p>Selected run ID <span class="id">'+esc(f?f.run_id:c.run_id)+'</span></p><p>Selected experiment ID <span class="id">'+esc(f?f.experiment_id:c.experiment_id)+'</span></p></div></details>'+
 '<div class="actions" style="margin-top:12px">'+btn("mod-download","Export selected experiment JSON","","primary")+btn("pulse-open","Open these symbols in pulse shaping","","primary")+'<a href="learning/guides/step-1-2.html">Learning guide</a></div><p class="muted">The guide is available without interactive scripts. This separate symbol-domain experiment does not add pulse shaping, RF, AWGN or synchronization to the existing BPSK waveform reference.</p></section>';
}
function mountModulationPlot(){
 const c=modCase(),container=document.getElementById("mod-plot");if(!c||!container)return;
 const t=MOD.constellations[c.choices.modulation],i=state.modIndex,e=modOutcome(c),f=e.offset,tx=c.mapped_symbols[i],r=e.observed[i];
 let spec;
 if(state.modChart==="constellation"){
  const point=(z,label)=>({x:z[0],y:z[1],label});
  const series=[{name:"Nominal constellation",color:"#8297ac",points:t.points.map((z,j)=>point(z,"Label "+t.labels[j].join(""))),connect:false}];
  if(f)series.push({name:"Decided point",color:"#168449",pointStyle:"ring",markerRadius:7,points:[point(f.decided_point,"Decoded "+f.decided_label.join(""))],connect:false});
  series.push({name:f?"Selected TX":"TX = RX = decision",color:"#2563eb",pointStyle:"ring",markerRadius:8,points:[point(tx,"Group "+i)],connect:false});
  if(f)series.push({name:"RX observation",color:"#c2410c",pointStyle:"cross",markerRadius:7,points:[point(r,"Controlled observation")],connect:false});
  const mids=values=>{const a=[...new Set(values)].sort((x,y)=>x-y);return a.slice(1).map((v,j)=>(v+a[j])/2);};
  const max=Math.max(1.15,...t.points.flat().map(Math.abs))+0.24;
  spec={title:"Normalized constellation · "+t.modulation,xLabel:"In-phase I (normalized)",yLabel:"Quadrature Q (normalized)",mode:"iq",series,bounds:{xmin:-max,xmax:max,ymin:-max,ymax:max},decisionBoundaries:{x:mids(t.points.map(z=>z[0])),y:mids(t.points.map(z=>z[1]))}};
 }else{
  const sequence=(a,n)=>a.map((z,j)=>({x:j,y:z[n],label:"Group "+j}));
  const series=[{name:"TX I",color:"#2563eb",points:sequence(c.mapped_symbols,0),connect:false,stems:true},{name:"TX Q",color:"#167c69",points:sequence(c.mapped_symbols,1),connect:false,stems:true}];
  if(f)series.push({name:"RX I",color:"#c2410c",points:sequence(e.observed,0),connect:false},{name:"RX Q",color:"#a855b8",points:sequence(e.observed,1),connect:false});
  const max=Math.max(1.2,...c.mapped_symbols.flat().map(Math.abs),...e.observed.flat().map(Math.abs))+.2;
  spec={title:"Actual symbol sequence",xLabel:"Symbol group index",yLabel:"Normalized I or Q",mode:"numeric",series,bounds:{xmin:-.5,xmax:Math.max(.5,c.mapped_symbols.length-.5),ymin:-max,ymax:max}};
 }
 activePlot=PhyPlot.mount(container,spec);
 if(state.modPlotWindow){activePlot.setWindow(state.modPlotWindow);state.modPlotWindow=null;}
}
function downloadModulation(){
 const c=modCase();if(!c)return;
 const e=modOutcome(c),f=e.offset;
 const data={scope:MOD.scope,case_id:c.id,choices:c.choices,scenario_id:c.scenario_id,configuration:c.configuration,clean_run_id:c.run_id,clean_experiment_id:c.experiment_id,clean_experiment_configuration:c.experiment_configuration,selected_run_id:f?f.run_id:c.run_id,selected_experiment_id:f?f.experiment_id:c.experiment_id,selected_symbol_index:state.modIndex,selected_offset:f,clean_statistics:c.statistics,selected_outcome_statistics:e.stats,fields:c.fields,payload_bits:c.payload_bits,frame_bits:c.frame_bits,mapped_symbols:c.mapped_symbols,observed_symbols:e.observed,demapped_bits:e.demapped,parsed:e.parsed,symbol_lineage:c.symbol_lineage,constellation:MOD.constellations[c.choices.modulation]};
 const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download="modulation-"+c.id+(f?"-offset-"+f.index:"-clean")+".json";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

const pulseChoiceOptions={
 modulation:[["BPSK","BPSK"],["QPSK","QPSK"],["16-QAM","16-QAM"],["64-QAM","64-QAM"]],
 samples_per_symbol:[[2,"2 samples/symbol"],[4,"4 samples/symbol"],[8,"8 samples/symbol"]],
 rolloff:[[.25,"0.25"],[.5,"0.50"],[1,"1.00"]],
 span_symbols:[[4,"4 symbols"],[8,"8 symbols"],[12,"12 symbols"]]
};
const pulseChartOptions=[
 {value:"waveform",label:"TX waveform and selected pulse"},
 {value:"upsampled",label:"Zero-inserted sample sequence"},
 {value:"rrc",label:"RRC impulse response (filter taps)"},
 {value:"response",label:"RRC and matched-pair frequency response"},
 {value:"spectrum",label:"Actual finite-frame TX spectrum"},
 {value:"cascade",label:"Matched-pair impulse response and residual ISI"},
 {value:"matched",label:"Matched-filter waveform and decision samples"},
 {value:"constellation",label:"TX and recovered-symbol constellation"}
];
function pulseCase(){
 if(state.pulseMode==="frame"){
  const m=modCase();
  return m?PULSE.cases.find(c=>c.prior_case_id===m.id&&c.choices.samples_per_symbol===4&&c.choices.rolloff===.25&&c.choices.span_symbols===8):null;
 }
 const p=state.pulseChoices;
 return PULSE.cases.find(c=>c.choices.source==="fair"&&c.choices.payload===17&&c.choices.format==="header_crc"&&Object.entries(p).every(([k,v])=>c.choices[k]===v));
}
function resetPulseView(){state.pulseSymbol=0;state.pulseSample=null;state.pulseChart="waveform";state.pulsePlotWindow=null;}
function savePulseWindow(){if(activePlot&&state.page==="pulse")state.pulsePlotWindow=activePlot.getWindow();}
function pulseSampleIndex(c){return state.pulseSample===null?state.pulseSymbol*c.statistics.samples_per_symbol+c.statistics.group_delay_samples:state.pulseSample;}
function pulseLineage(c,n){
 const L=c.statistics.samples_per_symbol,h=c.taps,s=c.mapped_symbols;
 const before=Math.max(0,Math.ceil((n-(h.length-1))/L)),after=Math.min(s.length-1,Math.floor(n/L));
 const parts=[];
 for(let j=before;j<=after;j++){const q=n-j*L,v=h[q],a=s[j];parts.push({symbol_index:j,tap_index:q,tap:v,symbol:a,contribution:[a[0]*v,a[1]*v]});}
 const sum=parts.reduce((a,p)=>[a[0]+p.contribution[0],a[1]+p.contribution[1]],[0,0]);
 return {sample_index:n,parts,sum,actual:c.shaped_samples[n]};
}
function pulseSettings(c){
 const mode='<section class="panel"><div class="panel-head"><h2>Choose the experiment</h2><div class="actions">'+btn("pulse-mode","Follow my frame","frame",state.pulseMode==="frame"?"primary small":"small",'aria-pressed="'+(state.pulseMode==="frame")+'"')+btn("pulse-mode","Compare filter settings","design",state.pulseMode==="design"?"primary small":"small",'aria-pressed="'+(state.pulseMode==="design")+'"')+'</div></div><p class="muted">'+(state.pulseMode==="frame"?"Follow any of the 72 prior mapped frames with a fixed RRC (4 samples/symbol, β=0.25, span 8 symbols, 1 Msymbol/s). Prior controlled bit/symbol corruption does not carry into this noiseless experiment.":"Compare 108 actual combinations on a fixed fair 17-bit payload, length header and CRC, seed 42, 1 Msymbol/s. Changing filter-design settings does not change your prior framing choices.")+'</p>';
 if(state.pulseMode==="frame"){
  if(!c||state.pulseConfig)return mode+'</section>'+framingControls(c,true)+(c?'<div class="actions">'+btn("pulse-config","Done changing frame settings","","small")+'</div>':"");
  const opts=framingSteps.map(s=>kv(s.key==="modulation"?"Modulation":s.label,s.options.find(a=>a[0]===c.choices[s.key])[1])).join("");
  return mode+'<div class="summary-kv">'+opts+'</div><div class="actions" style="margin-top:8px">'+btn("pulse-config","Change frame settings","","small")+btn("nav","Inspect modulation","modulation","small")+'</div></section>';
 }
 const guides={modulation:"Changes I/Q symbol values and bits carried. The symbol rate is held fixed.",samples_per_symbol:"Fs=L×Rs. More samples do not raise the symbol rate. They refine the discrete-time RRC representation and increase processing cost.",rolloff:"β controls the ideal bandwidth (1+β)Rs and pulse-tail behavior.",span_symbols:"Total FIR duration in symbol periods, from −span/2 to +span/2. Longer filters usually reduce truncation error at greater delay and complexity."};
 const labels={modulation:"Modulation",samples_per_symbol:"Samples per symbol",rolloff:"Roll-off β",span_symbols:"Filter span"};
 return mode+'<div class="actions" style="margin-top:8px">'+btn("pulse-isi-demo","Try short-span 64-QAM failure","","small")+'</div><p class="muted">Try the failing finite-span case, then change span from 4 to 8 to compare the receiver result.</p><div class="framing-controls">'+Object.entries(pulseChoiceOptions).map(([key,opts])=>'<div class="framing-control">'+sel("pulse-choice-"+key,labels[key],opts.map(a=>({value:a[0],label:a[1]})),state.pulseChoices[key])+'<details class="field-guide"><summary>How to choose</summary><p>'+esc(guides[key])+'</p></details></div>').join("")+'</div></section>';
}
function pulseView(){
 const c=pulseCase(),intro=heading("Upsampling and pulse shaping","Trace the actual mapped symbol sequence into a sampled waveform and verify noiseless matched-filter recovery.","Step 1.3 · recorded Python waveform","replay");
 if(!c)return intro+pulseSettings(null);
 const m=c.statistics,L=m.samples_per_symbol,ns=c.mapped_symbols.length,j=state.pulseSymbol,n=pulseSampleIndex(c),h=c.taps,d=m.group_delay_samples;
 const k=m.bits_per_symbol,group=c.frame_bits.slice(j*k,(j+1)*k),rxgroup=c.demapped_bits.slice(j*k,(j+1)*k);
 const line=pulseLineage(c,n),rows=line.parts.map(a=>'<tr><td>'+a.symbol_index+'</td><td>'+a.tap_index+'</td><td>'+esc(iqString(a.symbol))+'</td><td>'+fmt(a.tap,7)+'</td><td>'+esc(iqString(a.contribution))+'</td></tr>').join("");
 const symOptions=c.mapped_symbols.map((a,i)=>({value:i,label:"Symbol "+i+" · "+c.frame_bits.slice(i*k,(i+1)*k).join("")}));
 const fields=group.map((b,i)=>{const a=frameField(c,j*k+i);return '<div class="mod-bit fld-'+esc(a.kind)+'"><small>#'+(j*k+i)+' · '+esc(fieldNames[a.kind])+'</small><b>'+b+'</b></div>';}).join("");
 const checkNames={length:"Frame length",header:"Length header",training:"Known training",crc:"CRC",padding:"Padding"};
 const checks=Object.entries(checkNames).map(([key,label])=>'<div class="check-row"><span>'+esc(label)+'</span>'+status(c.parsed.checks[key]===true?"Pass":c.parsed.checks[key]===false?"Fail":"Not applicable",c.parsed.checks[key]===true?"replay":c.parsed.checks[key]===false?"fail":"")+'</div>').join("");
 const desc={
  waveform:"The solid series show the actual full TX waveform I/Q. The dashed selected pulse contribution is a[j]·h[n−jL]; several shifted pulses sum to form the waveform.",
  upsampled:"The nonzero symbol positions are n=jL. Intermediate zero samples do not convey extra data.",
  rrc:"The finite filter taps are symmetric around zero in symbol-relative time. The causal implementation begins at tap 0, with center at d.",
  response:"Actual discrete frequency response normalized to DC, with dashed ideal RRC/raised-cosine references. Zoom into the transition around f/Rs=0.5. The actual finite filter is not strictly bandlimited.",
  spectrum:"Actual finite framed waveform FFT magnitude divided by its largest DFT-bin magnitude, on a signed frequency grid. Not a stationary PSD, spectral mask or power calibration.",
  cascade:"The actual matched-filter cascade has a center of one. The symbol-spaced markers at offsets ±1, ±2, … show residual finite-span ISI; ideal infinite raised cosine has zero noncentral samples.",
  matched:"Actual matched-filter waveform and the actual decision samples at n=2d+jL. Full causal filter tails are retained.",
  constellation:"Original nominal mapped symbols and noiseless matched-filter observations. Finite truncated pulses can create residual ISI and nonzero EVM without bit errors."
 };
 const compare=state.pulseMode==="design"?PULSE.cases.filter(q=>q.prior_case_id===c.prior_case_id&&q.choices.samples_per_symbol===L&&((q.choices.span_symbols===m.span_symbols)||(q.choices.rolloff===m.rolloff))).sort((a,b)=>a.choices.rolloff-b.choices.rolloff||a.choices.span_symbols-b.choices.span_symbols).map(q=>'<tr'+(q.id===c.id?' class="mod-selected-row"':'')+'><td>'+fmt(q.choices.rolloff)+'</td><td>'+q.choices.span_symbols+'</td><td>'+q.statistics.filter_taps+'</td><td>'+fmt(q.statistics.ideal_bandwidth_hz/1e6,5)+'</td><td>'+fmt(q.statistics.residual_isi_max,6)+'</td><td>'+fmt(q.statistics.evm_rms_percent,5)+'%</td></tr>').join(""):"";
 return intro+pulseSettings(c)+
 '<div class="actions">'+btn("awgn-open","Continue to AWGN with this waveform","","primary")+'</div>'+
 '<section class="panel"><h2>1. From symbols to samples</h2><div class="pulse-flow"><div><small>Mapped symbols</small><b>'+ns+'</b><span>'+fmt(m.symbol_rate_hz/1e6)+' Msymbol/s</span></div><span aria-hidden="true">→</span><div><small>Zero insertion × '+L+'</small><b>'+c.upsampled_samples.length+'</b><span>'+fmt(m.sample_rate_hz/1e6)+' MS/s</span></div><span aria-hidden="true">→</span><div><small>RRC output</small><b>'+c.shaped_samples.length+'</b><span>Full convolution</span></div></div><div class="pulse-metrics">'+tile("Samples / symbol",L)+tile("Tap count",h.length)+tile("TX group delay",d+" samples · "+fmt(m.group_delay_s*1e6)+" µs")+tile("Sample interval",fmt(1e6/m.sample_rate_hz,6)+" µs")+'</div><p class="muted">For N symbols, the zero-inserted array length is (N−1)L+1. The full TX convolution adds Nₕ−1 samples, including all filter tails. These lengths are stored array sizes, not a measured over-the-air packet duration.</p>'+sel("pulse-symbol","Trace one mapped symbol",symOptions,j)+'<div class="mod-bit-group">'+fields+'</div><div class="mod-flow"><div><small>Symbol '+j+' · group</small><strong class="bit-label">'+group.join("")+'</strong></div><span aria-hidden="true">→</span><div><small>Normalized I, Q</small><strong>'+iqString(c.mapped_symbols[j])+'</strong></div><span aria-hidden="true">→</span><div><small>Zero-inserted location</small><strong>n = '+j*L+'</strong></div></div>'+
 '<div class="pulse-chart-tools">'+sel("pulse-chart","Choose chart",pulseChartOptions,state.pulseChart)+'</div><p class="note">'+esc(desc[state.pulseChart])+'</p><div id="pulse-plot" class="plot-shell"></div></section>'+
 '<section class="panel"><h2>2. How one TX waveform sample is formed</h2><p>Choose sample n. Every symbol whose shifted pulse overlaps n contributes to that sample. This calculation uses the exact saved symbol values and filter taps.</p><div class="pulse-sample-controls"><div class="field"><label for="pulse-sample">TX sample index (0–'+(c.shaped_samples.length-1)+')</label><input id="pulse-sample" type="number" min="0" max="'+(c.shaped_samples.length-1)+'" step="1" inputmode="numeric" data-change="pulse-sample" value="'+n+'"><p id="pulse-index-note" class="muted" aria-live="polite"></p></div><div class="actions">'+btn("pulse-sample-step","Previous","-1","small",n===0?"disabled":"")+btn("pulse-sample-step","Next","1","small",n===c.shaped_samples.length-1?"disabled":"")+btn("pulse-center","Selected pulse center","","small")+'</div></div><div class="summary-kv">'+kv("Sample time",fmt(n/m.sample_rate_hz*1e6,7)+" µs")+kv("Selected symbol",j)+kv("Pulse center index",j*L+d)+kv("Overlapping pulses",line.parts.length)+kv("Sum of contributions",iqString(line.sum))+kv("Actual stored x[n]",iqString(line.actual))+'</div><div class="data-table pulse-table"><table><thead><tr><th>Symbol j</th><th>Tap n−jL</th><th>Symbol (I,Q)</th><th>h[tap]</th><th>Contribution (I,Q)</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="muted">x[n] = Σ a[j]h[n−jL]. The displayed sum may differ in the final floating-point digits due to accumulation order; the actual stored sample is the Python convolution result.</p></section>'+
 '<section class="panel"><div class="panel-head"><h2>3. Matched filtering and ideal sampling</h2>'+status(c.parsed.accepted?"Frame accepted":"Frame rejected",c.parsed.accepted?"replay":"fail")+'</div><div class="pulse-metrics">'+tile("Matched-filter samples",c.matched_samples.length)+tile("Combined group delay",m.total_delay_samples+" samples")+tile("Residual ISI tap max",fmt(m.residual_isi_max,6))+tile("RMS EVM",fmt(m.evm_rms_percent,5)+"%")+'</div><div class="mod-receiver"><div><small>TX group '+j+'</small><b>'+iqString(c.mapped_symbols[j])+'</b><code>'+group.join("")+'</code></div><div><small>Actual RX sample n='+c.sample_indices[j]+'</small><b>'+iqString(c.received_symbols[j])+'</b><small>Ideal timing: 2d+jL</small></div><div><small>Hard-demapped bits</small><code class="'+(group.join("")!==rxgroup.join("")?"error-label":"")+'">'+rxgroup.join("")+'</code></div></div><div class="metric-grid">'+tile("Wrong symbols",m.symbol_errors+" / "+ns)+tile("Frame-bit errors",m.frame_bit_errors+" / "+c.frame_bits.length)+tile("Candidate payload errors",m.candidate_payload_bit_errors)+tile("Accepted payload errors",m.accepted_payload_bit_errors===null?"Not delivered":m.accepted_payload_bit_errors)+'</div><div class="frame-checks">'+checks+'</div><p class="note">The receiver applies the matched RRC filter and samples at known timing indices; no channel or noise is simulated. A finite-span filter pair can leave residual ISI even in this noiseless experiment. EVM measures actual symbol deviations, not a channel SNR estimate.</p><details><summary>Actual TX/RX bits and recovered payload</summary><div class="detail-body"><p>Transmitted frame</p><pre class="bitstring">'+c.frame_bits.join("")+'</pre><p>Demapped frame</p><pre class="bitstring">'+c.demapped_bits.join("")+'</pre><p>Candidate payload</p><pre class="bitstring">'+(c.parsed.candidate_payload===null?"Not available":c.parsed.candidate_payload.join(""))+'</pre><p>Accepted payload</p><pre class="bitstring">'+(c.parsed.accepted_payload===null?"Not delivered":c.parsed.accepted_payload.join(""))+'</pre></div></details></section>'+
 '<section class="panel"><h2>4. Bandwidth, energy and implementation trade-offs</h2><div class="pulse-metrics">'+tile("Ideal two-sided bandwidth",fmt(m.ideal_bandwidth_hz/1e6,6)+" MHz")+tile("Ideal edge ±",fmt(m.ideal_half_bandwidth_hz/1e6,6)+" MHz")+tile("Discrete tap energy",fmt(m.rrc_energy,7))+tile("Cascade center",fmt(m.cascade_center,7))+'</div><p>For ideal raised-cosine spectral support, B=(1+β)Rs, with edges ±B/2 in complex baseband. A finite RRC FIR only approximates this response; it has nonzero out-of-band leakage. This bandwidth is an ideal reference, not a measured occupied bandwidth or spectral-mask result.</p>'+
 (compare?'<p class="muted">Exact paired comparisons: hold source, modulation and sample rate fixed; change β at the current span or span at the current β.</p><div class="data-table"><table><thead><tr><th>β</th><th>Span</th><th>Taps</th><th>Ideal B (MHz)</th><th>Max residual ISI</th><th>RMS EVM</th></tr></thead><tbody>'+compare+'</tbody></table></div>':'<div class="actions">'+btn("pulse-mode","Compare filter design settings","design","small")+'</div>')+
 '<details><summary>Equations and calculation conventions</summary><div class="detail-body"><p>Fs=L·Rs; Nₕ=span·L+1 with even span·L; TX group delay d=(Nₕ−1)/2. RRC taps use τ=(q−d)/L in symbol periods and the analytic response h(τ)=[sin(π(1−β)τ)+4βτ cos(π(1+β)τ)]/[πτ(1−(4βτ)²)], handling removable singularities, then normalized by √Σ|h[q]|². x[n]=Σa[j]h[n−jL]. RX matched hᵣ[q]=h*[Nₕ−1−q]. Cascade g=h*hᵣ; sampled observation y[j]=(x*hᵣ)[2d+jL].</p><p>RMS EVM = √(Σ|y[j]−a[j]|²/Σ|a[j]|²) ×100%. Residual ISI metric is max |g[2d+mL]| over nonzero integer m in the finite cascade. Actual filter response is normalized to its DC magnitude; actual frame FFT magnitude to its peak (linear units).</p><p>Nominal symbol energy normalization is inherited; no frame-specific power normalization is applied. Rates and bandwidth refer to normalized complex baseband, not calibrated RF power or EIRP.</p></div></details><details><summary>Scenario and run identity</summary><div class="detail-body"><p>Prior modulation case <span class="id">'+esc(c.prior_case_id)+'</span></p><p>Scenario ID <span class="id">'+esc(c.scenario_id)+'</span></p><p>Run ID <span class="id">'+esc(c.run_id)+'</span></p><p>Experiment ID <span class="id">'+esc(c.experiment_id)+'</span></p></div></details>'+
 '<div class="actions" style="margin-top:12px">'+btn("pulse-download","Export experiment JSON","","primary")+'<a href="learning/guides/step-1-3.html">Learning guide</a></div><p class="muted">The guide is available without interactive scripts.</p></section>';
}
function mountPulsePlot(){
 const c=pulseCase(),container=document.getElementById("pulse-plot");if(!c||!container)return;
 const m=c.statistics,L=m.samples_per_symbol,j=state.pulseSymbol,d=m.group_delay_samples,n=pulseSampleIndex(c),s=c.mapped_symbols[j];
 const cc=["#2563eb","#16826d"],seriesIQ=(a,prefix,connect=true,stems=false)=>[0,1].map((k)=>({name:prefix+(k?" Q":" I"),color:cc[k],points:a.map((z,i)=>({x:i,y:z[k],label:"Sample "+i})),connect,stems}));
 const xy=(a,label,color,coords,connect=true,stems=false,showMarkers=true,dash=false)=>({name:label,color,points:a.map((v,i)=>({x:coords[i],y:v,label:"Index "+i})),connect,stems,showMarkers,dash});
 const point=(x,y,label)=>({x,y,label});
 const labelTime="Causal sample index n (Δt = "+fmt(1e6/m.sample_rate_hz,4)+" µs)";
 let spec;
 if(state.pulseChart==="waveform"){
  const series=seriesIQ(c.shaped_samples,"Actual TX");
  const contribution=c.taps.map((h,q)=>({ix:j*L+q,value:[s[0]*h,s[1]*h]}));
  for(const k of [0,1])series.push({name:"Selected pulse "+(k?"Q":"I"),color:k?"#9c58bb":"#c2410c",points:contribution.map(a=>point(a.ix,a.value[k],"Symbol "+j)),connect:true,dash:true});
  for(const k of [0,1])series.push({name:"Selected sample "+(k?"Q":"I"),color:cc[k],pointStyle:"ring",markerRadius:6,points:[point(n,c.shaped_samples[n][k],"Actual x["+n+"]")],connect:false});
  spec={title:"Pulse-shaped TX waveform",xLabel:labelTime,yLabel:"Normalized I or Q amplitude",mode:"numeric",series};
 }else if(state.pulseChart==="upsampled"){
  spec={title:"Zero insertion before filtering",xLabel:labelTime,yLabel:"Normalized I or Q amplitude",mode:"numeric",series:seriesIQ(c.upsampled_samples,"Upsampled",false,true)};
 }else if(state.pulseChart==="rrc"){
  spec={title:"Finite RRC impulse response",xLabel:"Time relative to pulse center (symbol periods)",yLabel:"Discrete unit-energy tap",mode:"numeric",series:[xy(c.taps,"RRC FIR h","#2563eb",c.taps.map((v,q)=>(q-d)/L),true,true)]};
 }else if(state.pulseChart==="response"){
  const f=c.response.normalized_frequency;
  spec={title:"RRC / raised-cosine frequency response",xLabel:"Normalized frequency f/Rs (one-sided)",yLabel:"Amplitude / DC amplitude",mode:"numeric",series:[xy(c.response.rrc_amplitude,"Actual RRC","#2563eb",f,true,false,false),xy(c.response.ideal_rrc_amplitude,"Ideal RRC","#8297ac",f,true,false,false,true),xy(c.response.cascade_amplitude,"Actual matched pair","#16826d",f,true,false,false),xy(c.response.ideal_rc_amplitude,"Ideal raised cosine","#c2410c",f,true,false,false,true)]};
 }else if(state.pulseChart==="spectrum"){
  spec={title:"Finite TX record spectrum",xLabel:"Normalized signed frequency f/Rs",yLabel:"Relative FFT magnitude (linear)",mode:"numeric",series:[xy(c.spectrum.relative_amplitude,"Actual waveform |X| / max |X|","#2563eb",c.spectrum.normalized_frequency,true,false,false)]};
 }else if(state.pulseChart==="cascade"){
  const t=c.cascade.map((v,q)=>(q-2*d)/L),mark=[];
  for(let q=0;q<c.cascade.length;q+=L)mark.push(point((q-2*d)/L,c.cascade[q],"Cascade tap "+q));
  spec={title:"Finite matched-RRC cascade",xLabel:"Time relative to pair center (symbol periods)",yLabel:"Cascade coefficient",mode:"numeric",series:[xy(c.cascade,"Actual cascade g","#2563eb",t),{name:"Symbol-spaced taps",color:"#c2410c",points:mark,connect:false,stems:true,pointStyle:"ring",markerRadius:5}]};
 }else if(state.pulseChart==="matched"){
  const series=seriesIQ(c.matched_samples,"Matched RX");
  for(let k=0;k<2;k++)series.push({name:"Decision sample "+(k?"Q":"I"),color:k?"#9c58bb":"#c2410c",points:c.received_symbols.map((z,i)=>point(c.sample_indices[i],z[k],"Symbol "+i)),pointStyle:"ring",markerRadius:5,connect:false});
  spec={title:"Matched-filter waveform and decision samples",xLabel:labelTime,yLabel:"Normalized I or Q amplitude",mode:"numeric",series};
 }else{
  const t=MOD.constellations[c.choices.modulation],series=[{name:"Nominal constellation",color:"#8297ac",points:t.points.map((z,i)=>point(z[0],z[1],t.labels[i].join(""))),connect:false},{name:"Actual mapped TX",color:"#2563eb",points:c.mapped_symbols.map((z,i)=>point(z[0],z[1],"Symbol "+i)),connect:false,pointStyle:"ring",markerRadius:5},{name:"Noiseless sampled RX",color:"#c2410c",points:c.received_symbols.map((z,i)=>point(z[0],z[1],"Symbol "+i)),connect:false,pointStyle:"cross",markerRadius:4}];
  spec={title:"Mapped vs recovered-symbol constellation",xLabel:"Normalized I",yLabel:"Normalized Q",mode:"iq",series};
 }
 activePlot=PhyPlot.mount(container,spec);
 if(state.pulsePlotWindow){activePlot.setWindow(state.pulsePlotWindow);state.pulsePlotWindow=null;}
}
function downloadPulse(){
 const c=pulseCase();if(!c)return;
 const data={scope:PULSE.scope,case:c,selected_symbol_index:state.pulseSymbol,selected_sample:pulseLineage(c,pulseSampleIndex(c)),description:"Exact stored Python waveform experiment; selected sample contributions derived from saved symbol values and taps."};
 const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download="pulse-shaping-"+c.id+".json";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

// Step 1.4: exact saved Python AWGN runs, paired with the approved clean waveform.
const awgnRefs=[
 {value:"esn0",label:"Es/N₀ · symbol energy"},
 {value:"coded_ebn0",label:"Mapped Eb/N₀ · all transmitted bits"},
 {value:"information_ebn0",label:"Payload Eb/N₀ · information bits"},
 {value:"sample_snr",label:"Nominal sample SNR"}
];
const awgnCharts=[
 {value:"constellation",label:"Constellation: clean vs noisy"},
 {value:"waveform",label:"Channel input, noise and output"},
 {value:"matched",label:"Matched-filter input and output noise"},
 {value:"noise_iq",label:"Raw noise I/Q"},
 {value:"histogram",label:"Gaussian distribution · long-run validation"},
 {value:"target",label:"EVM vs noise target · paired frames"}
];
const awgnTargets=[0,5,10,15,20];
let awgnCasesByKey=null;
function awgnPrior(){
 if(state.awgnMode==="follow") return pulseCase();
 return PULSE.cases.find(c=>c.choices.source==="fair"&&c.choices.payload===17&&c.choices.format==="header_crc"&&c.choices.modulation===state.awgnMod&&c.choices.samples_per_symbol===state.awgnL&&c.choices.rolloff===.25&&c.choices.span_symbols===8);
}
function awgnCase(){
 const p=awgnPrior();if(!p)return null;
 const ref=state.awgnMode==="follow"?"esn0":state.awgnRef,db=state.awgnMode==="follow"?10:state.awgnDb;
 return awgnCasesByKey.get([p.id,ref,db].join("|"));
}
function resetAwgnSelection(){state.awgnSymbol=0;state.awgnSample=null;state.awgnPlotWindow=null;}
function awgnIndex(p){const j=Math.min(state.awgnSymbol,p.mapped_symbols.length-1);return state.awgnSample===null?j*p.statistics.samples_per_symbol+p.statistics.group_delay_samples:Math.min(state.awgnSample,p.shaped_samples.length-1);}
function awgnNum(v,unit="",digits=5){return v===null||v===undefined?"—":fmt(v,digits)+unit;}
function awgnField(id,label,options,val,guide){return '<div class="framing-control">'+sel(id,label,options,val)+'<details class="field-guide"><summary>How to choose</summary><p>'+esc(guide)+'</p></details></div>';}
function awgnSettings(p){
 const follow=state.awgnMode==="follow";
 return '<section class="panel"><div class="panel-head"><h2>Choose the experiment</h2><div class="actions">'+btn("awgn-mode","Follow my waveform","follow",follow?"primary small":"small",'aria-pressed="'+follow+'"')+btn("awgn-mode","Compare noise settings","compare",!follow?"primary small":"small",'aria-pressed="'+!follow+'"')+'</div></div>'+
 (follow?'<p>Apply Es/N₀ = 10 dB to your selected Step 1.3 waveform, preserving the exact bits, modulation and RRC geometry. Every prior waveform is available.</p>'+(p?'<div class="summary-kv">'+kv("Source / payload",p.choices.source+" · "+p.choices.payload+" bits")+kv("Modulation",p.choices.modulation)+kv("Frame",p.choices.format.replaceAll("_"," "))+kv("RRC",p.choices.samples_per_symbol+" samples/symbol · β="+p.choices.rolloff+" · span "+p.choices.span_symbols)+'</div>':'<p class="note">Select a complete frame in Pulse shaping first.</p>')+'<div class="actions" style="margin-top:8px">'+btn("nav","Change waveform in pulse shaping","pulse","small")+'</div><p class="muted">To change noise reference or level, use Compare noise settings. Python supports arbitrary validated combinations.</p>':
 '<p class="muted">Fixed fair 17-bit information payload, header + CRC, seed 42, 1 Msymbol/s, β=0.25, span 8. Choose modulation, sample rate, noise reference and level in order. All available choices are recorded Python runs.</p><div class="framing-controls">'+
 awgnField("awgn-mod","Modulation",["BPSK","QPSK","16-QAM","64-QAM"].map(v=>({value:v,label:v})),state.awgnMod,"At the same Es/N₀, symbol energy is comparable across constellations; higher orders pack more bits and require finer decisions.")+
 awgnField("awgn-l","Samples / symbol",[2,4,8].map(v=>({value:v,label:v+" · "+v+" MS/s"})),state.awgnL,"At fixed Es/N₀ and unit-energy pulses, increasing L lowers nominal sample SNR but does not change the target matched-filter symbol noise variance.")+
 awgnField("awgn-ref","Noise reference",awgnRefs,state.awgnRef,"Es/N₀ compares symbols. Mapped Eb/N₀ uses all transmitted bits, including framing/padding. Payload Eb/N₀ counts only information bits. Sample SNR uses nominal Es/L, not the measured finite frame.")+
 awgnField("awgn-db","Target",awgnTargets.map(v=>({value:v,label:v+" dB"})),state.awgnDb,"A smaller target adds stronger noise for a fixed reference. The selected simulation uses a seeded Gaussian draw; do not force the measured noise variance to match the target.")+'</div>')+'</section>';
}
function awgnView(){
 const p=awgnPrior(),c=awgnCase(),intro=heading("AWGN channel and noise calibration","Trace one pulse-shaped frame through complex white Gaussian noise, matched filtering and actual decisions.","Step 1.4 · recorded Python waveform","replay");
 if(!p||!c)return intro+awgnSettings(p);
 const m=c.statistics,a=c.calibration||m,j=Math.min(state.awgnSymbol,p.mapped_symbols.length-1),n=awgnIndex(p),k=p.statistics.bits_per_symbol,tx=p.frame_bits.slice(j*k,(j+1)*k).join(""),rx=c.demapped_bits.slice(j*k,(j+1)*k).join(""),idx=p.sample_indices[j];
 const db=v=>awgnNum(v," dB"), pct=v=>awgnNum(v,"%"), checks=Object.entries(c.parsed.checks).map(([key,val])=>'<span class="status '+(val===false?"fail":val===true?"replay":"")+'">'+esc(key.replaceAll("_"," "))+": "+(val===null?"not used":val===true?"pass":val===false?"fail":esc(val))+'</span>').join(" ");
 const captions={
 constellation:"Actual mapped points, the exact clean matched-filter observations, and the noisy decisions. Select one symbol to inspect its path below. Finite RRC residual ISI is present even without noise.",
 waveform:"For the chosen component, r[n] = x[n] + w[n] at the channel output. All three curves are actual samples; the full stored tails are retained.",
 matched:"Raw input noise and the same realization after the receive matched filter, shown on their local causal sample indices. The filter adds delay; output noise can be correlated. Symbol decision samples are marked.",
 noise_iq:"Each marker is one actual complex input-noise sample from this finite frame. A short record need not resemble a smooth or symmetric distribution.",
 histogram:"Separate fixed long-run Python experiment at Es/N₀=10 dB. Empirical I/Q density vs the expected Gaussian PDF; the histogram does not use the selected frame or current noise target.",
 target:"Paired finite frames at each target (same waveform and seeded noise stream). These points are observed RMS EVM, not an averaged BER curve or a guarantee of monotonic frame outcomes."
 };
 let chartOptions=awgnCharts.filter(o=>o.value!=="target"||state.awgnMode==="compare");
 if(!chartOptions.some(o=>o.value===state.awgnChart))state.awgnChart="constellation";
 const val=AWGN.validation;
 return intro+awgnSettings(p)+
 '<div class="actions">'+btn("rx-open","Continue to receiver with this waveform","","primary")+'</div>'+
 '<section class="panel"><h2>1. Calibrate the channel</h2><div class="pulse-flow"><div><small>TX waveform x[n]</small><b>'+p.shaped_samples.length+' samples</b><span>Same Step 1.3 waveform</span></div><span aria-hidden="true">+</span><div><small>Complex noise w[n]</small><b>N₀ = '+fmt(a.noise_variance_complex,6)+'</b><span>σ per I or Q = '+fmt(a.noise_std_per_dimension,6)+'</span></div><span aria-hidden="true">→</span><div><small>Received r[n]</small><b>'+c.noisy_samples.length+' samples</b><span>No fading or RF losses</span></div></div>'+
 '<div class="metric-grid">'+tile("Es/N₀",db(a.target_esn0_db))+tile("Mapped Eb/N₀",db(a.target_coded_ebn0_db))+tile("Payload Eb/N₀",db(a.target_information_ebn0_db))+tile("Nominal sample SNR",db(a.nominal_sample_snr_db))+'</div><p class="note">These are <b>nominal targets</b>, all equivalent descriptions of the same calibrated noise variance for this frame geometry. The measured sample SNR is a different quantity.</p><details><summary>Equations and reference values</summary><div class="detail-body"><p>k = log₂(M); nominal Es = 1; mapped Eb = Es/k; payload Eb = NₛEs/Nₚ; nominal sample power = Es/L. For the selected target, N₀ = its reference energy or nominal power divided by 10^(target dB/10). Noise w = √(N₀/2)(Zᵢ+jZq), with independent standard-normal components.</p><div class="summary-kv">'+kv("k · mapped bits/symbol",k)+kv("Nₛ · transmitted symbols",p.mapped_symbols.length)+kv("Nₚ · information bits",p.payload_bits.length)+kv("Nominal mapped Eb",fmt(a.nominal_mapped_eb,7))+kv("Nominal payload Eb",fmt(a.nominal_payload_eb,7))+kv("Nominal sample power",fmt(a.nominal_sample_power,7))+'</div><p>Normalized units under the discrete unit-energy RRC convention. No watt/Hz claim or RF noise figure. No frame-by-frame rescaling.</p></div></details></section>'+
 '<section class="panel"><h2>2. Inspect the actual noisy signal</h2><div class="pulse-chart-tools">'+sel("awgn-chart","Choose chart",chartOptions,state.awgnChart)+
 (["waveform","matched"].includes(state.awgnChart)?sel("awgn-component","Signal component",[{value:"0",label:"In-phase (I)"},{value:"1",label:"Quadrature (Q)"}],state.awgnComponent):"")+'</div><p class="note">'+esc(captions[state.awgnChart])+'</p><div id="awgn-plot" class="plot-shell"></div>'+
 sel("awgn-symbol","Trace one transmitted symbol",p.mapped_symbols.map((_,i)=>({value:i,label:"Symbol "+i+" · "+p.frame_bits.slice(i*k,(i+1)*k).join("")})),j)+
 '<div class="pulse-sample-controls"><div class="field"><label for="awgn-sample">Channel sample index (0–'+(p.shaped_samples.length-1)+')</label><input id="awgn-sample" type="number" min="0" max="'+(p.shaped_samples.length-1)+'" step="1" inputmode="numeric" data-change="awgn-sample" value="'+n+'"><p id="awgn-index-note" class="muted" aria-live="polite"></p></div><div class="actions">'+btn("awgn-step","Previous","-1","small",n===0?"disabled":"")+btn("awgn-step","Next","1","small",n===p.shaped_samples.length-1?"disabled":"")+btn("awgn-center","Pulse center","","small")+'</div></div><div class="summary-kv">'+kv("Clean TX x["+n+"]",iqString(p.shaped_samples[n]))+kv("Actual added w["+n+"]",iqString(c.noise_samples[n]))+kv("Actual received r["+n+"]",iqString(c.noisy_samples[n]))+'</div><p class="muted">The displayed values are exact stored Python samples (display rounded). The selected channel sample is not the receiver symbol decision.</p></section>'+
 '<section class="panel"><div class="panel-head"><h2>3. Follow the symbol into the receiver</h2>'+status(c.parsed.accepted?"Frame accepted":"Frame rejected",c.parsed.accepted?"replay":"fail")+'</div><div class="mod-receiver"><div><small>TX symbol '+j+' · group</small><b>'+iqString(p.mapped_symbols[j])+'</b><code>'+tx+'</code></div><div><small>Decision sample n='+idx+'</small><b>'+iqString(c.received_symbols[j])+'</b><small>Clean: '+iqString(p.received_symbols[j])+'</small><small>Filtered noise: '+iqString(c.symbol_noise[j])+'</small></div><div><small>Hard-demapped bits</small><code class="'+(tx===rx?"":"error-label")+'">'+rx+'</code><small>'+((tx===rx)?"Correct group":"Group differs")+'</small></div></div>'+
 '<div class="metric-grid">'+tile("Clean RMS EVM",pct(p.statistics.evm_rms_percent))+tile("Noisy RMS EVM",pct(m.evm_rms_percent))+tile("Wrong symbols",m.symbol_errors+" / "+p.mapped_symbols.length)+tile("Frame-bit errors",m.frame_bit_errors+" / "+p.frame_bits.length)+tile("Candidate payload errors",m.candidate_payload_bit_errors===null?"Unavailable":m.candidate_payload_bit_errors)+tile("Accepted payload errors",m.accepted_payload_bit_errors===null?"Not delivered":m.accepted_payload_bit_errors)+'</div><div class="frame-checks">'+checks+'</div><p class="note">One finite frame, not a BER/PER estimate. A frame can fail its CRC or other parsing checks. Payload-only has no CRC, so an accepted frame can still be incorrect. Timing is ideal; no channel estimation, FEC or RF impairments.</p><details><summary>Transmitted and recovered bits</summary><div class="detail-body"><p>Transmitted frame</p><pre class="bitstring">'+p.frame_bits.join("")+'</pre><p>Demapped frame</p><pre class="bitstring">'+c.demapped_bits.join("")+'</pre><p>Candidate payload</p><pre class="bitstring">'+(c.parsed.candidate_payload===null?"Not available":c.parsed.candidate_payload.join(""))+'</pre><p>Accepted payload</p><pre class="bitstring">'+(c.parsed.accepted_payload===null?"Not delivered":c.parsed.accepted_payload.join(""))+'</pre></div></details></section>'+
 '<section class="panel"><h2>4. Nominal calibration vs observed noise</h2><div class="metric-grid">'+tile("Target complex variance",awgnNum(a.noise_variance_complex))+tile("Observed input noise power",awgnNum(m.observed_noise_mean_power))+tile("Measured sample SNR (full record)",db(m.observed_sample_snr_db))+tile("Measured sample SNR (symbol window)",db(m.observed_window_sample_snr_db))+tile("Target matched sample variance",awgnNum(m.theoretical_matched_sample_noise_variance))+tile("Observed sampled noise power",awgnNum(m.observed_symbol_noise_mean_power))+tile("Observed matched symbol SNR",db(m.observed_matched_symbol_snr_db))+tile("Ideal noise-only EVM",pct(m.nominal_noise_only_evm_percent))+'</div><p>Each complete matched-filter decision window sees expected variance N₀ × Σ|h|² = N₀ for our unit-energy filter. Finite-span residual ISI and random noise both contribute to actual EVM. Neighboring output noise samples are generally correlated: Rᵥ[ℓ] = N₀ Σ h[q+ℓ]h*[q] for full-support windows. For symbol-spaced samples use ℓ=mL (integer symbol lag m); covariance need not be exactly zero for finite RRC. Matched convolution edge samples use incomplete filter support and can have smaller variance; the actual decision samples all use complete support.</p><p class="muted">Measured input power and SNR use the entire stored channel record including TX tails. The nominal symbol window uses the declared valid TX interval. Measured symbol SNR compares clean sampled desired power to sampled filtered noise power. These are finite-realization measurements, not calibration targets.</p>'+
 '<details><summary>Validation: Gaussian statistics and whitening</summary><div class="detail-body" id="awgn-validation">'+awgnValidationBody(val)+'</div></details>'+
 '<details><summary>Scenario and run identity</summary><div class="detail-body"><p>Prior pulse case <span class="id">'+esc(p.id)+'</span></p><p>Scenario ID <span class="id">'+esc(c.scenario_id)+'</span></p><p>Run ID <span class="id">'+esc(c.run_id)+'</span></p><p>Experiment ID <span class="id">'+esc(c.experiment_id)+'</span></p></div></details><div class="actions" style="margin-top:12px">'+btn("awgn-download","Export experiment JSON","","primary")+'<a href="learning/guides/step-1-4.html">Learning guide</a></div><p class="muted">The guide is available without interactive scripts. Browser replays actual saved Python experiments; it does not run new random simulations.</p></section>';
}
function awgnValidationBody(v){
 if(!v)return "<p>Validation evidence is not available.</p>";
 const raw=v.raw,matched=v.matched,exp=v.expected;
 return '<p>Separate reproducible long-run experiment with validation seed '+esc(v.seed)+'; independent of the recorded frame seed. The selected frame is unchanged.</p><div class="metric-grid">'+tile("Independent input samples",raw.count)+tile("Target complex variance",fmt(exp.complex_variance,7))+tile("Empirical input power",fmt(raw.mean_power,7))+tile("Input mean I / Q",fmt(raw.mean_i,5)+" / "+fmt(raw.mean_q,5))+tile("Input I / Q variance",fmt(raw.variance_i,6)+" / "+fmt(raw.variance_q,6))+tile("Independent matched windows",matched.count)+tile("Matched sample power",fmt(matched.mean_power,7))+tile("Largest sampled lag correlation magnitude",fmt(Math.max(...raw.lag_correlations.map(c=>Math.hypot(c.real,c.imag))),7))+tile("Statistical screens passed",v.checks.filter(c=>c.passed).length+" / "+v.checks.length)+'</div><p>Disjoint full-support matched windows are used for the independent variance trials. Individual six-standard-error screening rules detect gross deviations; they are not a simultaneous confidence region or proof of Gaussianity. The histogram chart displays actual empirical I/Q densities from this validation, with the theoretical Gaussian PDF. Full statistical results and assumptions are in the learning guides.</p>';
}
function mountAwgnPlot(){
 const p=awgnPrior(),c=awgnCase(),el=document.getElementById("awgn-plot");if(!p||!c||!el)return;
 const j=Math.min(state.awgnSymbol,p.mapped_symbols.length-1),n=awgnIndex(p),d=Number(state.awgnComponent),comp=d===0?"I":"Q";
 const seq=(arr,name,color,idx=null,dash=false)=>({name,color,connect:true,showMarkers:false,dash,points:arr.map((z,i)=>({x:idx?idx[i]:i,y:z[d],label:"Index "+(idx?idx[i]:i)}))});
 const point=(z,label)=>({x:z[0],y:z[1],label});
 const scatter=(arr,name,color,style)=>({name,color,connect:false,pointStyle:style,points:arr.map((z,i)=>point(z,"Index "+i))});
 const selpoint=(z,name,color)=>({name,color,connect:false,pointStyle:"ring",markerRadius:8,points:[point(z,"Symbol "+j)]});
 let spec;
 if(state.awgnChart==="constellation"){
  const t=MOD.constellations[p.choices.modulation];
  const axes=t.raw_i_levels.map(x=>x/t.normalization_factor),bounds=axes.slice(1).map((x,i)=>(x+axes[i])/2);
  spec={title:"Clean and noisy symbol observations",xLabel:"Normalized I",yLabel:"Normalized Q",mode:"iq",decisionBoundaries:{x:bounds,y:p.choices.modulation==="BPSK"?[]:bounds},series:[{...scatter(t.points,"Nominal constellation","#8297ac","normal"),points:t.points.map((z,i)=>point(z,t.labels[i].join("")))},scatter(p.received_symbols,"Clean matched RX","#2563eb","ring"),scatter(c.received_symbols,"Noisy sampled RX","#c2410c","cross"),selpoint(p.mapped_symbols[j],"Selected TX","#16826d"),selpoint(c.received_symbols[j],"Selected noisy RX","#c2410c")]};
 }else if(state.awgnChart==="waveform"){
  spec={title:"AWGN addition: "+comp+" component",xLabel:"Channel sample index n",yLabel:"Normalized "+comp+" amplitude",mode:"numeric",series:[seq(p.shaped_samples,"Clean TX","#2563eb"),seq(c.noise_samples,"Added noise","#8297ac",null,true),seq(c.noisy_samples,"Noisy RX","#c2410c"),{name:"Selected RX sample",color:"#c2410c",connect:false,pointStyle:"ring",markerRadius:6,points:[{x:n,y:c.noisy_samples[n][d],label:"r["+n+"]"}]}]};
 }else if(state.awgnChart==="matched"){
  spec={title:"Raw and matched-filtered noise: "+comp,xLabel:"Local causal sample index n",yLabel:"Normalized "+comp+" noise amplitude",mode:"numeric",series:[seq(c.noise_samples,"Input noise","#8297ac",null,true),seq(c.matched_noise,"Matched-filter noise","#2563eb"),{...seq(c.symbol_noise,"Noise at decisions","#c2410c",p.sample_indices),connect:false,showMarkers:true,pointStyle:"ring"}]};
 }else if(state.awgnChart==="noise_iq"){
  spec={title:"Actual complex input noise (one frame)",xLabel:"Noise I",yLabel:"Noise Q",mode:"iq",series:[scatter(c.noise_samples,"Noise samples","#2563eb","normal"),{name:"Selected input noise",color:"#c2410c",connect:false,pointStyle:"ring",markerRadius:8,points:[point(c.noise_samples[n],"Sample "+n)]}]};
 }else if(state.awgnChart==="histogram"){
  const h=AWGN.validation.histogram;
  const ds=(arr,name,color,dash=false)=>({name,color,connect:true,showMarkers:false,dash,points:arr.map((y,i)=>({x:h.bin_centers[i],y,label:"Amplitude bin "+i}))});
  spec={title:"Gaussian noise density · fixed independent experiment",xLabel:"Normalized real noise amplitude",yLabel:"Probability density",mode:"numeric",series:[ds(h.density_i,"Actual I density","#2563eb"),ds(h.density_q,"Actual Q density","#16826d"),ds(h.gaussian_pdf,"Gaussian PDF","#c2410c",true)]};
 }else{
  const rows=awgnTargets.map(v=>awgnCasesByKey.get([p.id,state.awgnRef,v].join("|")));
  spec={title:"Same finite frame at each noise target",xLabel:awgnRefs.find(o=>o.value===state.awgnRef).label+" (dB)",yLabel:"RMS EVM (%)",mode:"numeric",series:[{name:"Measured noisy EVM",color:"#2563eb",connect:true,points:rows.map((r,i)=>({x:awgnTargets[i],y:r.statistics.evm_rms_percent,label:"Observed "+r.statistics.frame_bit_errors+" frame-bit errors"}))},{name:"Clean EVM (finite pulse)",color:"#16826d",connect:true,dash:true,points:awgnTargets.map(x=>({x,y:p.statistics.evm_rms_percent}))},{name:"Selected target",color:"#c2410c",connect:false,pointStyle:"ring",markerRadius:7,points:[{x:state.awgnDb,y:c.statistics.evm_rms_percent}]}]};
 }
 activePlot=PhyPlot.mount(el,spec);
 if(state.awgnPlotWindow){activePlot.setWindow(state.awgnPlotWindow);state.awgnPlotWindow=null;}
}
function saveAwgnWindow(){if(activePlot&&state.page==="awgn")state.awgnPlotWindow=activePlot.getWindow();}
function downloadAwgn(){
 const c=awgnCase(),p=awgnPrior();if(!c||!p)return;
 const data={scope:AWGN.scope,case:c,prior_pulse_case:p,selected_symbol_index:Math.min(state.awgnSymbol,p.mapped_symbols.length-1),selected_channel_sample_index:awgnIndex(p),description:"Exact Python AWGN evidence and paired clean pulse case."};
 const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="awgn-"+c.id+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

// Step 1.5: actual receiver-filter and decision replays, referencing the
// immutable Step 1.4 channel outputs. Derived eye segments and tap sums use
// the exact saved waveforms rather than browser-generated RF or noise.
let receiverCache=null;
function receiverData(){
 if(receiverCache)return receiverCache;
 const data=rxStored;
 receiverCache={data,groups:new Map(data.groups.map(g=>[[g.prior_awgn_case_id,g.choices.filter_kind].join("|"),g])),cases:new Map(AWGN.cases.map(c=>[c.id,c])),pulses:new Map(PULSE.cases.map(c=>[c.id,c]))};
 return receiverCache;
}
const rxFilterOpts=[{value:"matched",label:"Matched RRC"},{value:"bypass",label:"Center-sample bypass (delay aligned)"},{value:"mismatched",label:"Mismatched RRC · RX β=0.75"}];
const rxCharts=[{value:"eye",label:"Eye diagram · actual receiver samples"},{value:"waveform",label:"Filtered waveform & decision instants"},{value:"filter",label:"TX and RX impulse responses"},{value:"cascade",label:"Combined pulse & shifted sampling lattice"},{value:"constellation",label:"Received constellation / decisions"},{value:"timing",label:"Timing offset vs RMS EVM · paired frames"}];
function rxPrior(){
 if(state.rxMode==="follow")return awgnCase();
 return AWGN.cases.find(c=>c.choices.source==="fair"&&c.choices.payload===17&&c.choices.format==="header_crc"&&c.choices.rolloff===.25&&c.choices.span_symbols===8&&c.choices.modulation===state.rxMod&&c.choices.samples_per_symbol===state.rxL&&c.choices.noise_reference==="esn0"&&c.choices.target_db===state.rxDb);
}
function rxSelected(){
 const a=rxPrior();if(!a)return null;const cache=receiverData(),kind=state.rxMode==="follow"?"matched":state.rxFilter;
 const g=cache.groups.get([a.id,kind].join("|"));if(!g)return null;
 const q=state.rxMode==="follow"?0:state.rxOffset,d=g.decisions.find(d=>d.timing_offset_samples===q);
 if(!d)return null;
 const p=cache.pulses.get(a.prior_pulse_case_id);
 const w=g.waveform_source==="prior_awgn"?{out:a.matched_samples,clean:p.matched_samples,noise:a.matched_noise}:{out:g.filtered_samples,clean:g.clean_filtered,noise:g.filtered_noise};
 return {a,g,d,p,w,L:p.statistics.samples_per_symbol,j:Math.min(state.rxSymbol,p.mapped_symbols.length-1),q};
}
function rxReset(){state.rxSymbol=0;state.rxOffset=0;state.rxPlotWindow=null;}
function rxKeepWindow(){if(activePlot&&state.page==="receiver")state.rxPlotWindow=activePlot.getWindow();}
function rxNumber(v,unit="",digits=5){return v===null||v===undefined?"—":fmt(v,digits)+unit;}
function rxSettings(a){
 const follow=state.rxMode==="follow";
 return '<section class="panel"><div class="panel-head"><h2>Choose the experiment</h2><div class="actions">'+btn("rx-mode","Follow my AWGN waveform","follow",follow?"primary small":"small",'aria-pressed="'+follow+'"')+btn("rx-mode","Compare receiver settings","compare",!follow?"primary small":"small",'aria-pressed="'+!follow+'"')+'</div></div>'+
 (follow?'<p>Use the exact selected Step 1.4 noisy frame, matched RRC and known ideal sampling instant. All 404 AWGN cases are available; the aligned result must reproduce the earlier decision.</p>'+(a?'<div class="summary-kv">'+kv("Source / payload",a.choices.source+" · "+a.choices.payload+" bits")+kv("Modulation / L",a.choices.modulation+" · "+a.choices.samples_per_symbol)+kv("Filter roll-off / span",a.choices.rolloff+" / "+a.choices.span_symbols)+kv("Noise target",awgnRefs.find(o=>o.value===a.choices.noise_reference).label+" "+a.choices.target_db+" dB")+'</div>':'<p class="note">Select a complete Step 1.4 AWGN case first.</p>')+'<div class="actions" style="margin-top:8px">'+btn("nav","Change waveform in AWGN","awgn","small")+'</div><p class="muted">Use Compare receiver settings to vary the sampling phase, receiver filter or Es/N₀. Python supports additional validated settings.</p>':
 '<p class="muted">Fixed fair 17-bit payload, header + CRC, seed 42, TX rate 1 Msymbol/s, TX RRC β=0.25, span 8. Choose the modulation, L, noise level, receiver and integer sampling error. Each selection is an actual saved Python experiment.</p><div class="framing-controls">'+
 awgnField("rx-mod","Modulation",["BPSK","QPSK","16-QAM","64-QAM"].map(v=>({value:v,label:v})),state.rxMod,"Higher constellations have closer decision boundaries. Same nominal Es/N₀ compares symbol energy.")+
 awgnField("rx-l","Samples / symbol",[2,4,8].map(v=>({value:v,label:String(v)})),state.rxL,"L controls sample time spacing. q/L is the offset in symbol periods, so the same integer error means a different fraction of a symbol when L changes.")+
 awgnField("rx-db","Nominal Es/N₀",[0,10,20].map(v=>({value:v,label:v+" dB"})),state.rxDb,"All receiver comparisons at the same waveform settings use the same prior noise realization. Changing target scales the seeded noise without redrawing frame bits.")+
 awgnField("rx-filter","Receiver filter",rxFilterOpts,state.rxFilter,"Matched RRC maximizes the aligned isolated-pulse SNR in AWGN. Bypass is a unit center impulse padded for the same delay. Mismatched RRC uses RX β=0.75 with the same span and L. One fixed aligned gain compensates each branch; it does not hide timing error or rescale observed decisions.")+
 awgnField("rx-offset","Sampling offset",Array.from({length:state.rxL+1},(_,i)=>i-state.rxL/2).map(q=>({value:q,label:(q>0?"+":"")+q+" samples · "+(q/state.rxL>0?"+":"")+fmt(q/state.rxL,4)+" Tₛ"})),state.rxOffset,"Positive q samples later; negative q samples earlier. The known reference is n=2d+jL. This is an imposed integer sampling error, not a timing-recovery algorithm.")+'</div>')+'</section>';
}
function rxContribution(s){
 const n=s.d.sample_indices[s.j],b=s.g.rx_taps,r=s.a.noisy_samples;
 return b.map((tap,m)=>{const i=n-m,z=(i>=0&&i<r.length)?r[i]:[0,0];return {m,i,tap,z,v:[z[0]*tap,z[1]*tap],padded:i<0||i>=r.length};});
}
function rxEyeSegments(s){
 const {p,L,w,g}=s, ns=p.mapped_symbols.length,dly=p.statistics.total_delay_samples;
 // One 2-symbol interval about each interior ideal symbol center, all
 // complete input-support windows. No interpolation or new noise.
 return Array.from({length:Math.max(0,ns-2)},(_,k)=>k+1).map(j=>({j,center:dly+j*L,points:Array.from({length:2*L+1},(_,k)=>{const q=k-L,idx=dly+j*L+q;return {q,idx,noisy:w.out[idx].map(v=>v/g.aligned_gain),clean:w.clean[idx].map(v=>v/g.aligned_gain)};})}));
}
function rxView(){
 const a=rxPrior(),s=rxSelected(),intro=heading("Receiver matched filtering and symbol sampling","Inspect actual receive filtering, sampling error and decisions without changing the transmitted waveform.","Step 1.5 · recorded Python waveform","replay");
 if(!s)return intro+rxSettings(a);
 const {g,d,p,w,L,j,q}=s,m=d.statistics,ns=p.mapped_symbols.length,k=p.statistics.bits_per_symbol,idx=d.sample_indices[j],ideal=p.sample_indices[j],filt=rxFilterOpts.find(o=>o.value===g.choices.filter_kind).label,eta=g.aligned_gain**2/g.rx_filter_energy;
 const tx=p.frame_bits.slice(j*k,(j+1)*k).join(""),rx=d.demapped_bits.slice(j*k,(j+1)*k).join(""),support=d.complete_support[j];
 const opts=rxCharts.filter(o=>o.value!=="timing"||state.rxMode==="compare");if(!opts.some(o=>o.value===state.rxChart))state.rxChart="eye";
 const caps={eye:"Overlay actual 2-symbol windows around interior ideal sample centers, normalized only by the fixed aligned gain. The phase marker corresponds to the selected q/L; the first and last symbols are not used in the eye display. In follow mode the phase is zero.",waveform:"Gain-corrected actual full receiver output, clean desired component and sampled decisions on their original causal indices.",filter:"Actual transmit pulse and actual receiver filter taps on the same centered time grid. Bypass is a delayed unit impulse; its zero taps preserve alignment, not filtering gain.",cascade:"Actual Tx/Rx cascade divided by a fixed aligned gain. Markers show the symbol-spaced lattice at selected offset q; ideal center is 0. Noncentral taps cause ISI. The finite RRC pair only approximates Nyquist response.",constellation:"Ideal constellation, actual clean corrected observations and actual noisy corrected observations. Selected group uses hard nearest-point decisions.",timing:"Same received waveform and same receiver filter at all recorded integer offsets. Observed clean and noisy RMS EVM are finite-frame outcomes, not BER curves or timing estimates."};
 const bench=receiverData().data.optimality;
 const benchRows=bench.rows.map(r=>'<tr><td>'+esc(rxFilterOpts.find(o=>o.value===r.filter_kind).label)+'</td><td>'+fmt(r.aligned_gain,6)+'</td><td>'+fmt(r.expected_noise_variance,6)+'</td><td>'+fmt(r.observed_noise_power,6)+'</td><td>'+fmt(r.isolated_symbol_snr_db,6)+' dB</td><td>'+fmt(r.observed_isolated_symbol_snr_db,6)+' dB</td></tr>').join("");
 const checks=Object.entries(d.parsed.checks).map(([key,val])=>'<span class="status '+(val===false?"fail":val===true?"replay":"")+'">'+esc(key.replaceAll("_"," "))+": "+(val===null?"not used":val===true?"pass":val===false?"fail":esc(val))+'</span>').join(" ");
 const contributions=rxContribution(s),rows=contributions.map(v=>'<tr><td>'+v.m+'</td><td>'+v.i+(v.padded?" (zero padded)":"")+'</td><td>'+fmt(v.tap,7)+'</td><td>'+iqString(v.z)+'</td><td>'+iqString(v.v)+'</td></tr>').join("");
 return intro+rxSettings(a)+
 '<section class="panel"><h2>1. Receive filter and known sample clock</h2><div class="pulse-flow"><div><small>AWGN output r[n]</small><b>'+a.noisy_samples.length+' samples</b><span>Exact upstream waveform</span></div><span aria-hidden="true">→</span><div><small>'+esc(filt)+'</small><b>'+g.rx_taps.length+' taps</b><span>Aligned gain '+fmt(g.aligned_gain,6)+'</span></div><span aria-hidden="true">→</span><div><small>Symbol sampler</small><b>'+ns+' symbols</b><span>n = 2d+jL+q</span></div></div>'+
 '<div class="metric-grid">'+tile("Combined nominal delay",p.statistics.total_delay_samples+" samples")+tile("Fixed aligned gain",fmt(g.aligned_gain,7))+tile("Receiver tap energy",fmt(g.rx_filter_energy,7))+tile("Isolated aligned SNR efficiency",fmt(100*eta,6)+"%")+'</div><p class="note">The filter choice changes the waveform before sampling. A deterministic branch-specific aligned gain is used for hard decisions; it is fixed at q=0 and never estimated from the received frame or re-fitted at another q.</p>'+
 '<details><summary>Matched-filter and timing equations</summary><div class="detail-body"><p>TX pulse h; receiver b; z[n]=Σ b[m]r[n−m]. g=h*b. For a unit-energy matched pulse, g[2d]=1. General aligned gain A=g[2d]; hard decisions use z[nⱼ]/A. For symbol j, nⱼ=2d+jL+q and q/L is the offset in symbol periods.</p><p>Aligned isolated-pulse SNR efficiency = |A|² / Σ|b|², relative to a unit-energy matched pulse. This is not a statistical frame BER ranking. Full-support raw noise variance N₀Σ|b|²; corrected variance divides by |A|². Partial windows use only taps whose input indices exist.</p></div></details></section>'+
 '<section class="panel"><h2>2. See where decisions are made</h2><div class="pulse-chart-tools">'+sel("rx-chart","Choose chart",opts,state.rxChart)+(["eye","waveform"].includes(state.rxChart)?sel("rx-component","Signal component",[{value:0,label:"In-phase (I)"},{value:1,label:"Quadrature (Q)"}],state.rxComponent):"")+'</div><p class="note">'+esc(caps[state.rxChart])+'</p><div id="rx-plot" class="plot-shell"></div>'+
 sel("rx-symbol","Trace one transmitted symbol",p.mapped_symbols.map((_,i)=>({value:i,label:"Symbol "+i+" · "+p.frame_bits.slice(i*k,(i+1)*k).join("")})),j)+
 '<div class="summary-kv">'+kv("Ideal decision index",ideal)+kv("Actual decision index",idx)+kv("Sampling error",q+" samples · "+fmt(q/L,5)+" Tₛ")+kv("Selected input window",support?"Complete support":"Partial geometric support")+kv("Raw filtered sample",iqString(d.raw_symbols[j]))+kv("Gain-corrected sample",iqString(d.received_symbols[j]))+kv("Exact expected raw noise variance",fmt(d.noise_variance_raw[j],7))+kv("Expected corrected noise variance",fmt(d.noise_variance_equalized[j],7))+'</div><p class="muted">A boundary sample can have fewer stored noise inputs. Its exact noise variance uses the actual tap support; padded zero taps can make a partial geometric window retain the same variance.</p>'+
 '<details><summary>Trace the selected FIR dot product</summary><div class="detail-body"><p>Each row is the actual r[n−m] and receiver b[m] used in z[n]. Outside the stored noisy signal, the finite convolution uses zero padding.</p><div class="data-table"><table><thead><tr><th>Tap m</th><th>Input index</th><th>b[m]</th><th>Received (I,Q)</th><th>Product (I,Q)</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>Saved raw result: '+iqString(d.raw_symbols[j])+'. Divide by fixed aligned gain '+fmt(g.aligned_gain,7)+' to obtain '+iqString(d.received_symbols[j])+'. Display rounding may differ from exact Python accumulation.</p></div></details></section>'+
 '<section class="panel"><div class="panel-head"><h2>3. Recover symbols and bits</h2>'+status(d.parsed.accepted?"Frame accepted":"Frame rejected",d.parsed.accepted?"replay":"fail")+'</div><div class="mod-receiver"><div><small>Transmitted symbol '+j+'</small><b>'+iqString(p.mapped_symbols[j])+'</b><code>'+tx+'</code></div><div><small>Gain-corrected RX decision</small><b>'+iqString(d.received_symbols[j])+'</b><small>Clean '+iqString(d.clean_symbols[j])+'</small><small>Noise '+iqString(d.symbol_noise[j])+'</small></div><div><small>Hard-demapped group</small><code class="'+(tx===rx?"":"error-label")+'">'+rx+'</code><small>'+(tx===rx?"Correct group":"Group differs")+'</small></div></div><div class="metric-grid">'+tile("RMS EVM",rxNumber(m.evm_rms_percent,"%"))+tile("Noiseless EVM",rxNumber(m.noiseless_evm_rms_percent,"%"))+tile("Wrong symbols",m.symbol_errors+" / "+ns)+tile("Frame-bit errors",m.frame_bit_errors+" / "+p.frame_bits.length)+tile("Geometrically complete sample windows",d.complete_support.filter(Boolean).length+" / "+ns)+tile("Candidate payload errors",m.candidate_payload_bit_errors===null?"Unavailable":m.candidate_payload_bit_errors)+tile("Accepted payload errors",m.accepted_payload_bit_errors===null?"Not delivered":m.accepted_payload_bit_errors)+'</div><div class="frame-checks">'+checks+'</div><p class="note">Actual counts for this frame only. An imposed offset is not synchronization recovery, and accepted payload may be incorrect if no integrity check catches the error. No BER/PER curve is inferred from a single frame.</p><div class="actions" style="margin-top:12px">'+btn("det-open","Continue this symbol to detection","","primary")+'</div><details><summary>Actual recovered bits</summary><div class="detail-body"><p>Transmitted frame</p><pre class="bitstring">'+p.frame_bits.join("")+'</pre><p>Demapped frame</p><pre class="bitstring">'+d.demapped_bits.join("")+'</pre><p>Candidate payload</p><pre class="bitstring">'+(d.parsed.candidate_payload===null?"Not available":d.parsed.candidate_payload.join(""))+'</pre><p>Accepted payload</p><pre class="bitstring">'+(d.parsed.accepted_payload===null?"Not delivered":d.parsed.accepted_payload.join(""))+'</pre></div></details></section>'+
 '<section class="panel"><h2>4. Compare and export</h2><div class="metric-grid">'+tile("Aligned isolated-pulse SNR",rxNumber(m.theoretical_peak_snr_db," dB"))+tile("Offset isolated-pulse SNR (full window)",rxNumber(m.theoretical_sample_snr_db," dB"))+tile("Observed clean/noise symbol ratio",rxNumber(m.observed_matched_symbol_snr_db," dB"))+tile("Selected phase residual ISI tap max",rxNumber(m.residual_isi_max))+'</div><p>Theoretical isolated-pulse SNR does not include ISI. The observed ratio uses the full clean sampled waveform, including ISI, versus the actual sampled noise.</p><details><summary>Independent isolated-pulse optimality validation</summary><div class="detail-body"><p>Fixed QPSK, L=4, TX β=.25, span 8, nominal Es/N₀ 10 dB; seed '+bench.seed+', '+bench.disjoint_windows+' disjoint full-support noise windows for each branch (paired across filters). Unit-energy raw taps; selected current frame is unchanged.</p><div class="data-table"><table><thead><tr><th>Receiver</th><th>Aligned gain</th><th>Target noise power</th><th>Observed noise power</th><th>Theoretical isolated SNR</th><th>Observed isolated SNR</th></tr></thead><tbody>'+benchRows+'</tbody></table></div><p>All variance screens passed. The matched pulse reaches the Cauchy–Schwarz bound, not necessarily the smallest error count in every finite noisy frame.</p></div></details><p>Follow mode reproduces the exact Step 1.4 matched, aligned result. Compare mode allows you to change receiver filters and timing on the same saved channel input. Compare isolated-pulse SNR efficiency, residual distortion and actual symbol/bit decisions, without mistaking one frame for statistical performance.</p><details><summary>Scenario and run identity</summary><div class="detail-body"><p>Upstream AWGN case <span class="id">'+esc(a.id)+'</span></p><p>Upstream AWGN run <span class="id">'+esc(a.run_id)+'</span></p><p>Receiver run <span class="id">'+esc(d.run_id)+'</span></p><p>Experiment ID <span class="id">'+esc(d.experiment_id)+'</span></p></div></details><div class="actions" style="margin-top:12px">'+btn("rx-download","Export exact receiver experiment","","primary")+'<a href="learning/guides/step-1-5.html">Learning guide</a></div><p class="muted">The guide is available without interactive scripts. The browser replays actual Python evidence; no live waveform solver. The learning guides work without interactive chart scripts.</p></section>';
}
function mountReceiverPlot(){
 const s=rxSelected(),el=document.getElementById("rx-plot");if(!s||!el)return;
 const {g,d,p,w,L,q,j}=s,comp=Number(state.rxComponent),cLabel=comp?"Q":"I",A=g.aligned_gain,D=p.statistics.total_delay_samples,ideal=p.sample_indices[j],idx=d.sample_indices[j];
 const point=(z,label)=>({x:z[0],y:z[1],label});
 const seq=(arr,name,color,dash=false)=>({name,color,connect:true,showMarkers:false,dash,points:arr.map((z,i)=>({x:i,y:z[comp]/A,label:"Causal sample "+i}))});
 const scatter=(arr,name,color,style)=>({name,color,connect:false,pointStyle:style,points:arr.map((z,i)=>point(z,"Symbol "+i))});
 const pick=(z,name,color)=>({name,color,connect:false,pointStyle:"ring",markerRadius:7,points:[point(z,"Symbol "+j)]});
 let spec;
 if(state.rxChart==="eye"){
  const segments=rxEyeSegments(s);
  const series=segments.map(t=>({name:"Eye · symbol "+t.j,legendGroup:"Actual interior eye segments",opacity:.34,color:"#2563eb",connect:true,showMarkers:false,points:t.points.map(v=>({x:v.q/L,y:v.noisy[comp],label:"Symbol "+t.j+" · sample "+v.idx}))}));
  if(!segments.length){spec={title:"No interior two-symbol windows for this frame",xLabel:"Offset (Tₛ)",yLabel:"Corrected "+cLabel,mode:"numeric",series:[{name:"Actual selected observation",color:"#c2410c",connect:false,points:[{x:q/L,y:d.received_symbols[j][comp]}]}]};}
  else {
   const points=segments.flatMap(t=>t.points.map(v=>v.noisy[comp])),lo=Math.min(...points),hi=Math.max(...points);
   series.push({name:"Current sampling phase",color:"#c2410c",connect:true,showMarkers:false,dash:true,points:[{x:q/L,y:lo},{x:q/L,y:hi}]});
   const chosen=segments.find(t=>t.j===j);if(chosen){series.push({name:"Selected symbol eye",color:"#16826d",connect:true,showMarkers:false,points:chosen.points.map(v=>({x:v.q/L,y:v.noisy[comp],label:"Sample "+v.idx}))});series.push({name:"Selected decision",color:"#c2410c",connect:false,pointStyle:"ring",markerRadius:7,points:[{x:q/L,y:d.received_symbols[j][comp],label:"Actual n="+idx}]});}
   spec={title:"Actual "+cLabel+" eye diagram",xLabel:"Time from ideal symbol center (Tₛ)",yLabel:"Gain-corrected "+cLabel+" amplitude",mode:"numeric",series};
  }
 }else if(state.rxChart==="waveform"){
  spec={title:"Filtered waveform and actual decision indices",xLabel:"Causal output sample n",yLabel:"Gain-corrected "+cLabel+" amplitude",mode:"numeric",series:[seq(w.clean,"Clean filtered","#8297ac",true),seq(w.out,"Noisy filtered","#2563eb"),{name:"Decision observations",color:"#c2410c",connect:false,pointStyle:"ring",points:d.received_symbols.map((z,i)=>({x:d.sample_indices[i],y:z[comp],label:"Symbol "+i}))},{name:"Selected decision",color:"#16826d",connect:false,pointStyle:"ring",markerRadius:8,points:[{x:idx,y:d.received_symbols[j][comp],label:"Actual n="+idx}]}]};
 }else if(state.rxChart==="filter"){
  const mid=p.statistics.group_delay_samples;
  const sf=(a,name,color,dash)=>({name,color,connect:true,showMarkers:true,dash,points:a.map((v,i)=>({x:(i-mid)/L,y:v,label:"Tap "+i}))});
  spec={title:"TX and RX finite FIR taps",xLabel:"Time from pulse center (Tₛ)",yLabel:"Discrete tap amplitude",mode:"numeric",series:[sf(p.taps,"TX RRC","#2563eb",true),sf(g.rx_taps,"Actual RX filter","#c2410c",false)]};
 }else if(state.rxChart==="cascade"){
  const points=g.cascade.map((v,i)=>({x:(i-D)/L,y:v/A,label:"Cascade tap "+i})),lattice=points.filter((_,i)=>(i-D-q)%L===0);
  spec={title:"Combined pulse and selected sampling lattice",xLabel:"Time from combined pulse center (Tₛ)",yLabel:"Cascade / fixed aligned gain",mode:"numeric",series:[{name:"Actual combined response",color:"#2563eb",connect:true,showMarkers:false,points},{name:"Symbol-spaced taps at q",color:"#c2410c",connect:false,stems:true,pointStyle:"ring",points:lattice}]};
 }else if(state.rxChart==="constellation"){
  const t=MOD.constellations[p.choices.modulation],levels=t.raw_i_levels.map(x=>x/t.normalization_factor),bounds=levels.slice(1).map((v,i)=>(levels[i]+v)/2);
  spec={title:"Actual gain-corrected symbol observations",xLabel:"Normalized I",yLabel:"Normalized Q",mode:"iq",decisionBoundaries:{x:bounds,y:p.choices.modulation==="BPSK"?[]:bounds},series:[{...scatter(t.points,"Nominal constellation","#8297ac","normal"),points:t.points.map((z,i)=>point(z,t.labels[i].join("")))},scatter(d.clean_symbols,"Clean corrected RX","#2563eb","ring"),scatter(d.received_symbols,"Noisy corrected RX","#c2410c","cross"),pick(p.mapped_symbols[j],"Selected TX","#16826d"),pick(d.received_symbols[j],"Selected RX","#c2410c")]};
 }else{
  const energy=p.mapped_symbols.reduce((v,z)=>v+z[0]**2+z[1]**2,0),evm=arr=>100*Math.sqrt(arr.reduce((v,z,i)=>v+(z[0]-p.mapped_symbols[i][0])**2+(z[1]-p.mapped_symbols[i][1])**2,0)/energy),rows=[...g.decisions].sort((a,b)=>a.timing_offset_samples-b.timing_offset_samples);
  spec={title:"Actual paired finite-frame timing sensitivity",xLabel:"Sampling offset q/L (Tₛ)",yLabel:"RMS EVM (%)",mode:"numeric",series:[{name:"Clean RMS EVM",color:"#16826d",connect:true,points:rows.map(v=>({x:v.timing_offset_samples/L,y:evm(v.clean_symbols),label:"Offset "+v.timing_offset_samples}))},{name:"Noisy RMS EVM",color:"#2563eb",connect:true,points:rows.map(v=>({x:v.timing_offset_samples/L,y:v.statistics.evm_rms_percent,label:"Bit errors "+v.statistics.frame_bit_errors}))},{name:"Selected noisy outcome",color:"#c2410c",connect:false,pointStyle:"ring",markerRadius:8,points:[{x:q/L,y:d.statistics.evm_rms_percent}]}]};
 }
 activePlot=PhyPlot.mount(el,spec);
 if(state.rxPlotWindow){activePlot.setWindow(state.rxPlotWindow);state.rxPlotWindow=null;}
}
function downloadReceiver(){
 const s=rxSelected();if(!s)return;
 const data={scope:receiverData().data.scope,prior_awgn_case:s.a,prior_pulse_case:s.p,group:s.g,decision:s.d,filtered_waveforms:s.w,selected_symbol_index:s.j,selected_dot_product:rxContribution(s),eye_segments:rxEyeSegments(s),description:"Actual saved receiver experiment, source waveforms and derived exact tap contributions."};
 const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="receiver-"+s.d.id+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

// Step 1.6: replay actual Python hard and soft detection evidence. Receiver
// state is shared with the prior laboratory, including symbol index.
let detectionCache=null;
function detectionData(){
 if(detectionCache)return detectionCache;
 const data=detStored;
 detectionCache={data,cases:new Map(data.cases.map(c=>[c.id,c]))};return detectionCache;
}
const detBranches=[["hard","Symbol ML"],["exact","Exact LLR signs"],["maxlog","Max-log LLR signs"]];
const detCharts=[{value:"constellation",label:"Selected observation and bit subsets"},{value:"distances",label:"Squared distance to every candidate"},{value:"symbol",label:"Signed LLRs for selected symbol"},{value:"frame",label:"Signed LLRs across the complete frame"},{value:"probe",label:"Model-only exploration · LLR vs I"}];
function detSelected(){
 const s=rxSelected();if(!s)return null;
 const c=detectionData().cases.get(s.d.id);if(!c)return null;
 const t=MOD.constellations[s.p.choices.modulation],k=t.k,j=s.j;
 state.detBit=Math.max(0,Math.min(state.detBit,k-1));
 return {...s,c,t,k,b:state.detBit,j,n:s.p.frame_bits.length,soft:Array.isArray(c.exact_llr)&&Array.isArray(c.maxlog_llr)};
}
function detValue(v){return v===null||v===undefined?"Unavailable":fmt(v,7);}
function detBitLabel(bits){return Array.isArray(bits)?bits.join(""):"Unavailable";}
function detSlice(bits,j,k){return Array.isArray(bits)?bits.slice(j*k,(j+1)*k):null;}
function detField(s,i){return fieldNames[frameField(s.p,i)?.kind]||"Frame";}
function detCandidateRows(s){
 const y=s.d.received_symbols[s.j],b=s.b;
 return s.t.points.map((z,i)=>({index:i,label:s.t.labels[i].join(""),bit:s.t.labels[i][b],point:z,distance2:(z[0]-y[0])**2+(z[1]-y[1])**2,winner:i===s.c.hard_indices[s.j]})).sort((a,b)=>a.distance2-b.distance2||a.index-b.index);
}
function detProbe(){
 const rows=detectionData().data.explorer;
 if(!Array.isArray(rows)||!rows.length)return null;
 const mod=state.detProbeMod,groups=rows.filter(r=>r.modulation===mod&&r.target_db===state.detProbeDb);
 if(!groups.length)return null;
 if(!groups.some(r=>r.q===state.detProbeQ))state.detProbeQ=groups[0].q;
 const r=groups.find(r=>r.q===state.detProbeQ);
 const t=MOD.constellations[mod];state.detProbeBit=Math.max(0,Math.min(state.detProbeBit,t.k-1));return {r,t,b:state.detProbeBit,groups};
}
function detProbeControls(){
 const probe=detProbe();if(!probe)return '<p class="note">No model-only probes in this capture.</p>';
 const {r,t,b,groups}=probe;
 return '<div class="framing-controls">'+
 awgnField("det-probe-mod","Probe modulation",["BPSK","QPSK","16-QAM","64-QAM"].map(v=>({value:v,label:v})),state.detProbeMod,"This separate theoretical likelihood probe is not a received frame.")+
 awgnField("det-probe-db","Nominal Es/N₀ (unit Es)",[0,10,20].map(v=>({value:v,label:v+" dB"})),state.detProbeDb,"Noise power is 10^(−Es/N₀[dB]/10). Output is a saved Python pointwise likelihood, not newly generated AWGN.")+
 awgnField("det-probe-q","Fixed imaginary component Q",groups.map(v=>({value:v.q,label:String(v.q)})),r.q,"Each curve evaluates a horizontal cut across the constellation, with Q held fixed.")+
 awgnField("det-probe-bit","Probe bit index (0 = first)",Array.from({length:t.k},(_,i)=>({value:i,label:"Bit "+i})),b,"The bit's candidate partitions determine the shape of its LLR.")+
 '</div><p class="note">Separate symbol-domain model: Q='+fmt(r.q,6)+', complex noise variance '+fmt(r.noise_variance,6)+'. Exact and max-log curves for independently specified observations; the selected receiver case above is unchanged.</p>';
}
function detOutcome(c,name,parsed,stats){
 const info=stats||{};
 const val=v=>v===null||v===undefined?"—":String(v);
 const txt=parsed?parsed.accepted?"Accepted":"Rejected":"Unavailable";
 return '<tr><th scope="row">'+esc(name)+'</th><td>'+val(info.symbol_errors)+'</td><td>'+val(info.frame_bit_errors)+'</td><td>'+val(info.candidate_payload_bit_errors)+'</td><td>'+val(info.accepted_payload_bit_errors)+'</td><td>'+status(txt,parsed?(parsed.accepted?"replay":"fail"):"")+'</td></tr>';
}
function detParser(parsed){
 if(!parsed)return '<p>Soft branch unavailable for this recording.</p>';
 return '<div class="statusline">'+status(parsed.accepted?"Frame accepted":"Frame rejected",parsed.accepted?"replay":"fail")+'</div>'+
 '<div class="frame-checks">'+Object.entries(parsed.checks).map(([key,v])=>status(key.replaceAll("_"," ")+": "+(v===null?"not used":v===true?"pass":v===false?"fail":String(v)),v===true?"replay":v===false?"fail":"")).join("")+'</div>'+
 '<p class="muted">Candidate payload</p><pre class="bitstring">'+detBitLabel(parsed.candidate_payload)+'</pre><p class="muted">Accepted payload</p><pre class="bitstring">'+(parsed.accepted_payload===null?"Not delivered":detBitLabel(parsed.accepted_payload))+'</pre>';
}
function detView(){
 const s=detSelected(),intro=heading("Symbol detection, demapping and bit recovery","Trace one actual sampled receiver observation to constellation hypotheses, soft-bit reliability, hard bits and the frame parser.","Step 1.6 · recorded Python decisions","replay");
 if(!s)return intro+rxSettings(rxPrior())+'<section class="panel"><p>Select a receiver experiment to begin.</p>'+btn("nav","Open receiver laboratory","receiver","primary")+'</section>';
 const {a,g,d,p,c,t,j,b,k,n,soft,q,L}=s;
 const idx=j*k+b, y=d.received_symbols[j],v=d.noise_variance_equalized[j],h=c.hard_indices[j],tx=p.frame_bits.slice(j*k,(j+1)*k),hard=detSlice(c.hard_bits,j,k),exact=detSlice(c.exact_bits,j,k),maxlog=detSlice(c.maxlog_bits,j,k);
 const candidate=detCandidateRows(s),min0=candidate.find(z=>z.bit===0),min1=candidate.find(z=>z.bit===1);
 const ex=soft?c.exact_llr[j][b]:null,mx=soft?c.maxlog_llr[j][b]:null;
 const mismatch=(x,z)=>Array.isArray(x)&&Array.isArray(z)?x.reduce((m,v,i)=>m+(v!==z[i]?1:0),0):null;
 const opts=detCharts.filter(x=>soft||!["symbol","frame"].includes(x.value)).filter(x=>x.value!=="probe"||detProbe());
 if(!opts.some(o=>o.value===state.detChart))state.detChart="constellation";
 const chartNotes={constellation:"The green ring is the transmitted symbol; the red ring is the actual gain-corrected receiver sample. Candidate points are grouped by the selected bit. The dotted segment links the observation and actual hard decision.",distances:"Each point is the squared Euclidean distance computed directly from this saved Python observation and normalized constellation coordinate. X is the lexicographic table index, not physical distance. Minimize d² to detect a symbol.",symbol:"Positive LLR favors bit 0; negative LLR favors bit 1. The exact likelihood and max-log approximation are recorded Python values for every bit of the selected symbol.",frame:"All frame bits, including training, header, payload, CRC and alignment padding, retain their actual LLR values. Hover to inspect each bit. The selected bit index is highlighted; high |LLR| does not guarantee correctness.",probe:"A separate saved pointwise likelihood experiment shows the threshold and confidence of a selected bit when the in-phase observation moves. Change the probe modulation, noise level or bit without changing this receiver frame."};
 const hardCaption="Nearest point under equal symbol priors and circular AWGN. With ISI or sampling error this is a nominal nearest-point detector, not a sequence-optimal receiver.";
 const rowBits=Array.from({length:k},(_,i)=>{const e=soft?c.exact_llr[j][i]:null,m=soft?c.maxlog_llr[j][i]:null,z=j*k+i;return '<tr class="'+(i===b?'det-selected':'')+'"><th scope="row">'+i+'</th><td>'+esc(detField(s,z))+' · '+z+'</td><td>'+tx[i]+'</td><td>'+hard[i]+'</td><td>'+detValue(e)+'</td><td>'+(exact?exact[i]:"—")+'</td><td>'+detValue(m)+'</td><td>'+(maxlog?maxlog[i]:"—")+'</td></tr>'}).join("");
 const candidateRows=candidate.map(r=>'<tr class="'+(r.winner?"det-selected":"")+'"><td>'+r.index+'</td><td><code>'+r.label+'</code></td><td><span class="det-bit-group det-bit-'+r.bit+'">'+r.bit+'</span></td><td>'+iqString(r.point)+'</td><td>'+fmt(r.distance2,7)+'</td><td>'+(r.winner?"ML selected":r.index===min0.index?"Nearest bit-0":r.index===min1.index?"Nearest bit-1":"")+'</td></tr>').join("");
 const selectedBranch=c[state.detBranch+"_parsed"];
 const selectedBits=c[state.detBranch+"_bits"];
 const allBitRows=p.frame_bits.map((bit,i)=>{const si=Math.floor(i/k),bi=i%k;return '<tr class="'+(i===idx?"det-selected":"")+'"><th scope="row">'+i+'</th><td>'+esc(detField(s,i))+'</td><td>'+si+' / '+bi+'</td><td>'+bit+'</td><td>'+c.hard_bits[i]+'</td><td>'+detValue(soft?c.exact_llr[si][bi]:null)+'</td><td>'+(c.exact_bits?c.exact_bits[i]:"—")+'</td><td>'+detValue(soft?c.maxlog_llr[si][bi]:null)+'</td><td>'+(c.maxlog_bits?c.maxlog_bits[i]:"—")+'</td></tr>'}).join("");
 return intro+
 '<section class="panel" id="det-input" data-receiver-case-id="'+esc(d.id)+'"><div class="panel-head"><h2>1. Continue the selected receiver experiment</h2>'+btn("nav","Return to receiver","receiver","small")+'</div><p>Uses the identical sampled waveform, known fixed aligned gain, sample index and noise variance from Step 1.5. No second channel draw or gain re-fit.</p><div class="summary-kv">'+kv("Noise target",awgnRefs.find(o=>o.value===a.choices.noise_reference).label+" "+a.choices.target_db+" dB")+kv("Source and frame",a.choices.source+" · "+a.choices.payload+" bits · "+a.choices.format.replaceAll("_"," "))+kv("Modulation / receiver",g.choices.modulation+" · "+g.choices.filter_kind)+kv("Sampling offset",q+" samples · "+fmt(q/L,4)+" Tₛ")+'</div><div class="actions">'+btn("det-settings",state.detSettings?"Hide receiver configuration":"Change receiver case","",state.detSettings?"small":"primary small",'aria-expanded="'+state.detSettings+'"')+btn("stat-open","Analyze statistical performance","","small")+'</div></section>'+(state.detSettings?rxSettings(a):"")+
 '<section class="panel"><h2>2. Follow the symbol through the detector</h2><div class="det-controls">'+sel("det-symbol","Selected symbol (same receiver selection)",p.mapped_symbols.map((_,i)=>({value:i,label:"Symbol "+i+" · TX "+p.frame_bits.slice(i*k,(i+1)*k).join("")})),j)+sel("det-bit","Bit index within that symbol (0 = first)",Array.from({length:k},(_,i)=>({value:i,label:"Bit "+i+" · frame "+(j*k+i)})),b)+'</div>'+
 '<div class="det-flow"><div><small>Actual observation yⱼ</small><b>'+iqString(y)+'</b><span>Sample '+d.sample_indices[j]+'</span></div><span aria-hidden="true">→</span><div><small>All nominal constellation hypotheses</small><b>'+t.M+' squared distances</b><span>Nearest point '+iqString(t.points[h])+'</span></div><span aria-hidden="true">→</span><div><small>Parallel symbol/bit decisions</small><b>ML '+detBitLabel(hard)+'</b><span>Exact LLR signs '+detBitLabel(exact)+' · max-log '+detBitLabel(maxlog)+'</span></div></div>'+
 '<div class="metric-grid">'+tile("TX group",detBitLabel(tx))+tile("Complex noise variance",fmt(v,7))+tile("Selected bit / field",idx+" · "+detField(s,idx))+tile("Exact LLR",detValue(ex))+tile("Max-log LLR",detValue(mx))+tile("Nearest candidate d²",fmt(candidate.find(r=>r.winner).distance2,7))+'</div>'+
 '<p class="note">'+esc(hardCaption)+'</p><p class="note amber">Soft likelihood uses the actual gain-corrected marginal noise variance, nominal constellation points and uniform symbol priors. Residual ISI, distorted timing, noise correlation and non-uniform source/framing bits are not modeled in these posteriors. “Exact” means exact log-sum likelihood under this declared model; it is not an exact posterior for the entire impaired waveform.</p>'+
 (!soft?'<p class="note amber">Soft metric unavailable for this case: '+esc(c.soft_status||"no finite positive variance")+'. No artificial finite confidence is inserted.</p>':"")+
 '<details><summary>ML, exact LLR and max-log equations</summary><div class="detail-body"><p>Under y = s + w with w ∼ CN(0, σ²), P(y|s) ∝ exp(−|y−s|²/σ²). This σ² is total complex noise power (each real component variance σ²/2).</p><p>ML: ŝ = arg min<sub>s∈C</sub> |y−s|². Exact computed ties follow the approved smallest lexicographic label rule.</p><p> L(b) = log Σ<sub>s∈C₀</sub> exp(−|y−s|²/σ²) − log Σ<sub>s∈C₁</sub> exp(−|y−s|²/σ²). Python uses stable log-sum-exp. Equal priors are assumed.</p><p> L<sub>max-log</sub> = (min<sub>s∈C₁</sub>|y−s|² − min<sub>s∈C₀</sub>|y−s|²)/σ². Positive favors 0, negative favors 1. A zero LLR uses bit 0 for the recorded sign decision.</p><p>Symbol ML minimizes symbol error under the uniform memoryless model. Exact marginal bit decisions minimize individual bit error under that model. They can differ, especially near boundaries at low signal quality. Soft LLRs convey evidence; no FEC is enabled here.</p></div></details></section>'+
 '<section class="panel"><h2>3. Inspect the detection evidence</h2><div class="det-controls">'+sel("det-chart","Choose chart",opts,state.detChart)+'</div><p class="note">'+chartNotes[state.detChart]+'</p>'+(state.detChart==="probe"?detProbeControls():"")+
 '<div id="det-plot" class="plot-shell"></div><div class="det-controls"><p class="muted">Use plot controls to zoom, inspect exact data or expand the chart.</p></div>'+
 '<div class="summary-kv">'+kv("Nearest hypothesis with bit 0",min0.label+" · d²="+fmt(min0.distance2,7))+kv("Nearest hypothesis with bit 1",min1.label+" · d²="+fmt(min1.distance2,7))+kv("Selected TX bit",tx[b])+kv("Selected ML / exact / max-log bits",hard[b]+" / "+(exact?exact[b]:"—")+" / "+(maxlog?maxlog[b]:"—"))+'</div>'+
 '<h3>One symbol, all bit decisions</h3><div class="data-table det-spaced"><table aria-label="Per-symbol decisions"><thead><tr><th>Bit</th><th>Frame position</th><th>TX</th><th>ML</th><th>Exact LLR</th><th>Exact bit</th><th>Max-log LLR</th><th>Max-log bit</th></tr></thead><tbody>'+rowBits+'</tbody></table></div>'+
 '<details><summary>All '+t.M+' symbol hypotheses and distances</summary><div class="detail-body"><div class="data-table"><table aria-label="Candidate constellation distances"><thead><tr><th>Index</th><th>Label</th><th>Bit '+b+'</th><th>Normalized point</th><th>Distance²</th><th>Role</th></tr></thead><tbody>'+candidateRows+'</tbody></table></div><p class="muted">Distances are derived arithmetic on captured values; displayed rounding may differ from Python accumulation. Equal geometric distances follow the saved hard label.</p></div></details></section>'+
 '<section class="panel"><h2>4. Recover and validate the complete frame</h2><div class="data-table"><table aria-label="Actual frame result by demapper"><thead><tr><th>Branch</th><th>Wrong symbols</th><th>Wrong frame bits</th><th>Candidate payload errors</th><th>Accepted payload errors</th><th>Parser result</th></tr></thead><tbody>'+detBranches.map(([key,name])=>detOutcome(c,name,c[key+"_parsed"],c.statistics[key])).join("")+'</tbody></table></div>'+
 '<div class="metric-grid">'+tile("ML vs exact bit differences",detValue(mismatch(c.hard_bits,c.exact_bits)))+tile("ML vs max-log bit differences",detValue(mismatch(c.hard_bits,c.maxlog_bits)))+tile("Exact vs max-log differences",detValue(mismatch(c.exact_bits,c.maxlog_bits)))+'</div><p class="note">A symbol error counts a k-bit group with ≥1 wrong bit. Each row describes the same finite recorded frame of '+n+' transmitted bits. These are counts, not BER/PER estimates. An accepted frame is not proof of error-free payload; CRC detects but does not correct errors.</p>'+
 sel("det-branch","Inspect parser and payload path",detBranches.map(([value,label])=>({value,label})),state.detBranch)+'<p class="muted">Transmitted frame bits</p><pre class="bitstring">'+p.frame_bits.join("")+'</pre><p class="muted">Recovered frame bits · '+esc(detBranches.find(x=>x[0]===state.detBranch)[1])+'</p><pre class="bitstring">'+detBitLabel(selectedBits)+'</pre>'+detParser(selectedBranch)+
 '<details><summary>Trace every frame bit, including overhead and alignment padding</summary><div class="detail-body"><div class="data-table"><table aria-label="Complete frame bit trace"><thead><tr><th>Frame index</th><th>Field</th><th>Symbol / bit</th><th>TX</th><th>ML</th><th>Exact LLR</th><th>Exact bit</th><th>Max-log LLR</th><th>Max-log bit</th></tr></thead><tbody>'+allBitRows+'</tbody></table></div></div></details></section>'+
 '<section class="panel"><h2>5. Inspect the recorded experiment</h2><p>All '+detectionData().data.cases.length+' approved receiver configurations are available. The UI replays stored model calculations; it does not generate new waveform or random data.</p><details><summary>Case and run identities</summary><div class="detail-body"><p>Receiver decision ID <span class="id">'+esc(d.id)+'</span></p><p>Receiver run ID <span class="id">'+esc(d.run_id)+'</span></p><p>Detection run ID <span class="id">'+esc(c.run_id)+'</span></p><p>Detection experiment ID <span class="id">'+esc(c.experiment_id)+'</span></p></div></details><div class="actions" style="margin-top:12px">'+btn("det-download","Export exact detection experiment","","primary")+'<a href="learning/guides/step-1-6.html">Learning guide</a></div><p class="muted">Read the learning guide to interpret this observation.</p></section>';
}
function detKeepWindow(){if(activePlot&&state.page==="detection")state.detPlotWindow=activePlot.getWindow();}
function mountDetectionPlot(){
 const s=detSelected(),el=document.getElementById("det-plot");if(!s||!el)return;
 const {p,d,c,t,j,b,k,soft,n}=s,idx=j*k+b,h=c.hard_indices[j],y=d.received_symbols[j];
 const point=(z,label)=>({x:z[0],y:z[1],label});
 const row=(name,color,points,style="normal",stems=false,connect=false)=>({name,color,points,pointStyle:style,stems,connect,showMarkers:!connect});
 const candidates=detCandidateRows(s);
 let spec;
 if(state.detChart==="constellation"){
  const levels=t.raw_i_levels.map(x=>x/t.normalization_factor),bounds=levels.slice(1).map((v,i)=>(levels[i]+v)/2);
  spec={title:"Actual observation and selected-bit hypothesis sets",xLabel:"Normalized I",yLabel:"Normalized Q",mode:"iq",decisionBoundaries:{x:bounds,y:p.choices.modulation==="BPSK"?[]:bounds},series:[
   row("Bit "+b+" = 0","#2563eb",candidates.filter(r=>!r.bit).map(r=>point(r.point,r.label)),"normal"),
   row("Bit "+b+" = 1","#c2410c",candidates.filter(r=>r.bit).map(r=>point(r.point,r.label)),"normal"),
   {...row("Observation → ML distance","#64748b",[point(y,"Observed"),point(t.points[h],"ML label "+t.labels[h].join(""))],"normal",false,true),dash:true},
   {...row("Transmitted symbol","#16826d",[point(p.mapped_symbols[j],"TX")],"ring"),markerRadius:9},
   {...row("Actual ML candidate","#172e45",[point(t.points[h],"ML")],"cross"),markerRadius:7},
   {...row("Actual received sample","#9c3425",[point(y,"Sample "+d.sample_indices[j])],"ring"),markerRadius:7}]};
 }else if(state.detChart==="distances"){
  spec={title:"Every constellation hypothesis distance",xLabel:"Constellation table index (lexicographic)",yLabel:"Squared Euclidean distance",mode:"numeric",series:[
   row("Bit "+b+" = 0","#2563eb",candidates.filter(r=>!r.bit).map(r=>({x:r.index,y:r.distance2,label:r.label})),"normal",true),
   row("Bit "+b+" = 1","#c2410c",candidates.filter(r=>r.bit).map(r=>({x:r.index,y:r.distance2,label:r.label})),"normal",true),
   {...row("Saved ML selection","#16826d",candidates.filter(r=>r.winner).map(r=>({x:r.index,y:r.distance2,label:r.label})),"ring"),markerRadius:8}]};
 }else if(state.detChart==="symbol"&&soft){
  const llr=(arr,label)=>arr[j].map((v,i)=>({x:i,y:v,label:label+" bit "+i+" · TX "+p.frame_bits[j*k+i]}));
  spec={title:"Bitwise likelihood for selected symbol "+j,xLabel:"Bit index in symbol",yLabel:"Natural-log likelihood ratio",mode:"numeric",series:[row("Exact LLR","#2563eb",llr(c.exact_llr,"Exact"),"ring",true),row("Max-log LLR","#c2410c",llr(c.maxlog_llr,"Max-log"),"cross",true),{...row("Selected exact value","#16826d",[{x:b,y:c.exact_llr[j][b],label:"Selected bit "+b}],"ring"),markerRadius:8}]};
 }else if(state.detChart==="frame"&&soft){
  const llr=(arr,label)=>arr.flat().map((v,i)=>({x:i,y:v,label:label+" frame bit "+i+" · "+detField(s,i)+" · TX "+p.frame_bits[i]}));
  spec={title:"Actual signed LLRs for complete frame",xLabel:"Frame-bit index",yLabel:"Natural-log likelihood ratio",mode:"numeric",series:[row("Exact LLR","#2563eb",llr(c.exact_llr,"Exact"),"ring",true),row("Max-log LLR","#c2410c",llr(c.maxlog_llr,"Max-log"),"cross"),{...row("Selected exact bit","#16826d",[{x:idx,y:c.exact_llr[j][b],label:"Frame bit "+idx}],"ring"),markerRadius:8}]};
 }else if(state.detChart==="probe"){
  const probe=detProbe();if(!probe)return;
  const {r,b:pb,t:pt}=probe,series=(arr,name,color,dash=false)=>({...row(name,color,r.observations.map((z,i)=>({x:z[0],y:arr[i][pb],label:"I="+fmt(z[0],7)+" · Q="+fmt(z[1],7)})),"normal",false,true),dash});
  spec={title:"Recorded ideal "+pt.modulation+" likelihood cut, bit "+pb,xLabel:"Normalized in-phase observation I, Q="+fmt(r.q),yLabel:"Natural-log likelihood ratio",mode:"numeric",series:[series(r.exact_llr,"Exact LLR","#2563eb"),series(r.maxlog_llr,"Max-log LLR","#c2410c",true),row("Equal-evidence threshold","#64748b",[{x:r.observations[0][0],y:0},{x:r.observations[r.observations.length-1][0],y:0}],"normal",false,true)]};
 }else return;
 activePlot=PhyPlot.mount(el,spec);
 if(state.detPlotWindow){activePlot.setWindow(state.detPlotWindow);state.detPlotWindow=null;}
}
function downloadDetection(){
 const s=detSelected();if(!s)return;
 const {c,d,p,g,j,b}=s;
 const data={scope:detectionData().data.scope,experiment:c,source_frame:{frame_bits:p.frame_bits,payload_bits:p.payload_bits,fields:p.fields,mapped_symbols:p.mapped_symbols},receiver_input:{id:d.id,run_id:d.run_id,experiment_id:d.experiment_id,sample_indices:d.sample_indices,received_symbols:d.received_symbols,noise_variance_equalized:d.noise_variance_equalized,complete_support:d.complete_support,aligned_gain:g.aligned_gain},selected_symbol_index:j,selected_bit_index:b,selected_distances:detCandidateRows(s),description:"Actual saved Python detection experiment; candidate squared distances derived from the captured normalized observation."};
 const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="detection-"+d.id+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

/* Step 1.7 — replay independent saved performance sweeps.
 * Every point, count, confidence interval and theory value comes from Python.
 * UI converts only display coordinates, constructs the chart and filters data.
 */
let statCache=null;
function statData(){if(!statCache)statCache=statStored;return statCache;}
const statMods=["BPSK","QPSK","16-QAM","64-QAM"];
const statColors=["#2563a5","#ba682e","#198075","#9e4178"];
const statNames={ber:"BER",ser:"SER",per:"PER (any mapped frame-bit error)",payload_ber:"Candidate payload BER",rejection:"Parser rejection",crc_failure:"CRC failure",undetected_payload:"Accepted wrong payload",undetected_frame:"Accepted wrong frame",evm:"RMS EVM"};
const statMethodNames={hard:"Symbol ML",exact:"Exact LLR signs",maxlog:"Max-log LLR signs",all:"Compare decision branches"};
const statOptions=(values,f=x=>x)=>values.map(value=>({value,label:f(value)}));
const statPretty=(v,n=7)=>typeof v==="number"&&Number.isFinite(v)?v===0?"0":Math.abs(v)<.001?v.toExponential(n-1):Number(v.toPrecision(n)).toString():"—";
const statInt=v=>Number.isInteger(v)?v.toLocaleString():"—";
const statRate=v=>statPretty(v,7);
const statSNR=v=>typeof v==="number"?Number(v.toFixed(4)).toString():"—";
const statPct=v=>typeof v==="number"?statPretty(v,6)+"%":"—";
const statRxKey=r=>r.filter_kind+"|"+r.timing_offset;
function statRxName(k,brief=false){
 if(k==="compare")return "Compare available receiver settings";
 const [f,qtext]=k.split("|"),q=Number(qtext);
 const name=f==="matched"?"Matched RRC":f==="bypass"?"Delay-aligned bypass":f==="mismatched"?"Mismatched RRC":f;
 if(!q)return name+" · aligned";
 const samples=statData().config.samples_per_symbol;
 return name+" · "+(q>0?"+":"")+q+" sample"+(Math.abs(q)===1?"":"s")+(brief?"":" ("+statSNR(q/samples)+" Tₛ)");
}
function statAvailableMetrics(isIdeal){
 return isIdeal?["ber","ser","evm"]:["ber","ser","per","evm","payload_ber","rejection","crc_failure","undetected_payload","undetected_frame"];
}
function statBaseSelection(){
 const d=statData(),ideal=state.statExperiment==="ideal";
 if(!statAvailableMetrics(ideal).includes(state.statMetric))state.statMetric="ber";
 if(!["all",...statMods].includes(state.statMod))state.statMod="all";
 let rows=ideal?d.ideal:d.framed;
 if(state.statMod!=="all")rows=rows.filter(r=>r.modulation===state.statMod);
 let rxOptions=[];
 if(!ideal){
  // If modulation is "All", offer shared receiver configurations only.
  // Timing comparisons are available for the single modulation that has a sweep.
  const rxKeys=[...new Set(rows.map(statRxKey))];
  const keys=state.statMod==="all"?rxKeys.filter(key=>statMods.every(mod=>rows.some(r=>r.modulation===mod&&statRxKey(r)===key))):rxKeys;
  const primary=keys.includes("matched|0")?"matched|0":keys[0];
  rxOptions=keys.map(value=>({value,label:statRxName(value)}));
  if(state.statMod!=="all"&&keys.length>1)rxOptions.push({value:"compare",label:"Compare these receiver settings"});
  if(!rxOptions.some(o=>o.value===state.statReceiver))state.statReceiver=primary;
  rows=state.statReceiver==="compare"?rows:rows.filter(r=>statRxKey(r)===state.statReceiver);
 }
 const metric=state.statMetric;
 const methodOptions=statOptions(["hard","exact","maxlog"],v=>statMethodNames[v]);
 if(!ideal&&metric!=="evm"&&state.statMod!=="all"&&state.statReceiver!=="compare")methodOptions.push({value:"all",label:statMethodNames.all});
 if(!methodOptions.some(o=>o.value===state.statMethod))state.statMethod="hard";
 const methods=ideal||metric==="evm"?["shared"]:state.statMethod==="all"?["hard","exact","maxlog"]:[state.statMethod];
 const sorted=rows.slice().sort((a,b)=>statMods.indexOf(a.modulation)-statMods.indexOf(b.modulation)||Number(a.timing_offset??0)-Number(b.timing_offset??0)||a.esn0_db-b.esn0_db);
 // Keep the exact point ID on any display-only axis changes. If a cohort changes,
 // select an existing point (prefer 16-QAM/8 dB when available) rather than inventing a point.
 if(!sorted.some(r=>r.id===state.statPoint))state.statPoint=(sorted.find(r=>r.modulation==="16-QAM"&&r.esn0_db===8)||sorted.find(r=>r.esn0_db===8)||sorted[0])?.id||"";
 const point=sorted.find(r=>r.id===state.statPoint);
 let groups=[];
 for(const row of sorted)for(const method of methods){
  const rx=ideal?"ideal":statRxKey(row),key=[row.modulation,rx,method].join(":");
  let group=groups.find(g=>g.key===key);
  if(!group){
   const index=state.statMod==="all"?statMods.indexOf(row.modulation):state.statReceiver==="compare"&&!ideal?rxOptions.findIndex(v=>v.value===rx):method==="shared"?0:["hard","exact","maxlog"].indexOf(method);
   const label=row.modulation+(!ideal&&state.statReceiver==="compare"?" · "+statRxName(rx,true):"")+(!ideal&&metric!=="evm"&&methods.length>1?" · "+statMethodNames[method]:"");
   group={key,rows:[],method,rx,label,color:statColors[(index+statColors.length)%statColors.length]};
   groups.push(group);
  }
  group.rows.push(row);
 }
 return {d,ideal,rows:sorted,point,methodOptions,rxOptions,methods,groups,metric};
}
function statX(row){return state.statAxis==="esn0"?row.esn0_db:row.ebn0_db;}
function statXLabel(){return state.statAxis==="esn0"?"Es/N₀ (dB)":"Mapped Eb/N₀ (dB)";}
function statValue(row,method,isIdeal,metric){
 if(metric==="evm")return row.evm_percent;
 return isIdeal?row.metrics[metric]:row.methods[method][metric];
}
function statTheory(row,metric){return metric==="evm"?row.theory?.evm_percent:row.theory?.[metric];}
function statName(metric,ideal){
 if(metric==="ber"&&!ideal)return "Mapped frame BER";
 if(metric==="ser"&&!ideal)return "Symbol-group SER";
 if(metric==="ber")return "BER";
 return statNames[metric];
}
function statMethodTitle(s){
 const raw=String(s??"").replace(/_/g," ").replace(/ +/g," ").trim();
 if(/hoeffding/i.test(raw))return "Hoeffding interval on independent cluster fractions";
 if(/wilson/i.test(raw))return "Wilson interval on independent binary events";
 return raw||"Not supplied";
}
function statInterval(m){return m&&m.lower!=null&&m.upper!=null?statRate(m.lower)+" – "+statRate(m.upper):"—";}
function statBoundText(m){return m&&m.errors===0&&m.zero_event_upper!=null?statRate(m.zero_event_upper):"—";}
function statDiagnostic(m){return m? (m.target_met?"Reached "+m.target_errors+" events":"Below "+m.target_errors+" events"):"—";}
function statUnit(m,ideal){return m?.cluster_size===1?"independent "+(ideal?"symbol":"frame")+" events":ideal?"independent symbol clusters":"independent frame clusters";}
function statPointName(row,s){
 const cfg=!s.ideal&&state.statReceiver==="compare"?" · "+statRxName(statRxKey(row),true):"";
 return row.modulation+cfg+" · "+statSNR(statX(row))+" dB";
}
function statControls(s){
 const {ideal,metric,rxOptions,methodOptions,point,rows}=s;
 const rate=metric!=="evm";
 return '<div class="stat-controls">'+
  sel("stat-experiment","Experiment",[{value:"ideal",label:"Isolated symbols · ideal coherent AWGN benchmark"},{value:"framed",label:"Framed waveform · actual end-to-end receiver"}],state.statExperiment)+
  sel("stat-mod","Modulation",statOptions(["all",...statMods],m=>m==="all"?"All four modulations":m),state.statMod)+
  sel("stat-metric","Metric",statOptions(statAvailableMetrics(ideal),m=>statName(m,ideal)),metric)+
  (!ideal?sel("stat-receiver","Receiver setting",rxOptions,state.statReceiver):"")+
  (!ideal&&rate?sel("stat-method","Decision branch",methodOptions,state.statMethod):"")+
  sel("stat-axis","SNR axis",[{value:"esn0",label:"Es/N₀ · energy per symbol"},{value:"ebn0",label:"Eb/N₀ · energy per mapped bit"}],state.statAxis)+
  (rate?sel("stat-scale","Rate scale",[{value:"log",label:"Logarithmic (positive rates)"},{value:"linear",label:"Linear (0–1)"}],state.statScale):'')+
  (rate?sel("stat-intervals","Confidence intervals",[{value:"show",label:"Show 95% intervals"},{value:"hide",label:"Hide interval bars"}],state.statIntervals):"")+
  (rate&&state.statScale==="log"&&ideal?sel("stat-range","Default log window",[{value:"measured",label:"Measured range (clip far theory tail)"},{value:"full",label:"Full positive range"}],state.statRange):"")+
  sel("stat-point","Inspect a recorded point ("+statXLabel()+")",rows.map(r=>({value:r.id,label:statPointName(r,s)})),point?.id||"")+
  '</div>';
}
function statMetricDetail(s){
 const p=s.point;if(!p)return '<p class="note">No recorded point for this selection.</p>';
 const {metric,ideal}=s,rate=metric!=="evm";
 const desc='<div class="summary-kv">'+
  kv("Es/N₀ target",statSNR(p.esn0_db)+" dB")+kv("Mapped Eb/N₀",statSNR(p.ebn0_db)+" dB")+
  (!ideal?kv("Payload Eb/N₀ (all frame overhead)",statSNR(p.payload_ebn0_db)+" dB")+kv("Receiver",statRxName(statRxKey(p))):"")+
  kv(ideal?"Independent symbols":"Independent attempted frames",statInt(ideal?p.symbols:p.frames))+
  kv("Compared mapped bits",statInt(p.bits))+
  (!ideal?kv("Frame symbols",statInt(p.symbols))+kv("Compared payload bits",statInt(p.payload_bits)):"")+
  '</div>';
 let panels="";
 if(!rate){
  panels='<div class="metric-grid">'+tile("Pooled RMS EVM",statPct(p.evm_percent))+tile("Pooled error energy",statPretty(p.energy?.error))+tile("Pooled reference energy",statPretty(p.energy?.reference))+(ideal?tile("Ideal RMS EVM",statPct(p.theory.evm_percent)):"")+'</div><p class="note stat-detail-note">EVM compares receiver samples at the selected timing with the indexed transmitted reference, before detection. It is a shared waveform measurement: changing the bit-decision method cannot change it. No EVM confidence interval is supplied.</p>';
 }else{
  const methods=s.methods;
  panels=methods.map(method=>{
   const m=statValue(p,method,ideal,metric);
   const title=ideal?"Observed Monte Carlo estimate":statMethodNames[method];
   if(!m)return '<div class="stat-method-card"><h3>'+esc(title)+'</h3><p>Unavailable for this recorded format.</p></div>';
   const zero=m.errors===0;
   return '<div class="stat-method-card" data-stat-method="'+esc(method)+'" data-errors="'+m.errors+'" data-trials="'+m.trials+'" data-estimate="'+m.estimate+'" data-ci-low="'+m.lower+'" data-ci-high="'+m.upper+'" data-zero-bound="'+esc(m.zero_event_upper??"")+'">'+
    '<h3>'+esc(title)+'</h3><div class="metric-grid">'+
    tile("Observed "+statName(metric,ideal),zero?"0 observed":statRate(m.estimate))+tile("Errors / compared",statInt(m.errors)+" / "+statInt(m.trials))+
    tile("95% interval",statInterval(m))+
    tile("Independent units",statInt(m.independent_units)+" "+statUnit(m,ideal))+
    tile("Error-count diagnostic",statDiagnostic(m))+(ideal?tile("Exact ideal theory",statRate(statTheory(p,metric))):"")+
    (zero?tile("One-sided 95% upper bound",statBoundText(m)):"")+'</div>'+
    '<p class="muted stat-detail-note">'+esc(statMethodTitle(m.method))+' · '+esc(statInt(m.cluster_size))+' compared item'+(m.cluster_size===1?"":"s")+' per independent unit.</p>'+
    (zero?'<p class="note amber stat-detail-note">No '+esc(statName(metric,ideal))+' events observed does not prove zero probability. The open downward triangle marks the exact one-sided upper limit for the event “at least one error in an independent unit”; if a unit contains several compared items this also conservatively upper-bounds their expected error fraction. The observed estimate remains 0 in the table.</p>':!m.target_met?'<p class="note amber stat-detail-note">Fewer than '+esc(m.target_errors)+' events observed. Rare-event precision may be limited; inspect the interval and use a larger predeclared budget in Python for more evidence.</p>':"")+
    '</div>';
  }).join("");
 }
 let packets="";
 if(!ideal){
  const methods=rate?s.methods:["hard","exact","maxlog"];
  packets='<details class="stat-packet-details"><summary>PER and received-frame outcomes (same attempted frames)</summary><div class="detail-body"><p>One attempt is one complete transmitted frame. PER is any wrong mapped frame bit. Rejection is the parser verdict; CRC failure is specifically its CRC check. An accepted wrong payload or accepted wrong frame is counted over all attempts, not only over accepted frames. These metrics are not interchangeable.</p><div class="data-table"><table class="stat-packet-table"><thead><tr><th>Decision branch</th><th>PER</th><th>Parser rejection</th><th>CRC failure</th><th>Accepted wrong payload</th><th>Accepted wrong frame</th></tr></thead><tbody>'+methods.map(method=>'<tr><th scope="row">'+esc(statMethodNames[method])+'</th>'+["per","rejection","crc_failure","undetected_payload","undetected_frame"].map(metric=>{const m=p.methods[method][metric];return '<td data-stat-event="'+metric+'" data-stat-method="'+method+'" '+(m?'data-errors="'+m.errors+'" data-trials="'+m.trials+'"':"")+'>'+esc(m?statInt(m.errors)+" / "+statInt(m.trials):"Unavailable")+'</td>'}).join("")+'</tr>').join("")+'</tbody></table></div></div></details>';
 }
 return '<h3>Selected point · '+esc(p.modulation)+'</h3>'+desc+panels+packets+
 '<details><summary>Recorded point identity and reproducibility</summary><div class="detail-body"><p>Point ID <span class="id">'+esc(p.id)+'</span></p><p>Seed / stream <span class="id">'+esc(p.seed??"—")+' · '+esc(p.stream_id??"—")+'</span></p><p>Recorded budget, counts, interval values and raw per-frame clusters (where applicable) are included in the JSON export. No browser-generated trial is reported.</p></div></details>';
}
function statFullTable(s){
 const rate=s.metric!=="evm";
 const header='<tr><th>Modulation</th>'+(!s.ideal?'<th>Receiver</th>':"")+(!s.ideal&&rate?'<th>Decision</th>':"")+'<th>'+esc(statXLabel())+'</th><th>Es/N₀ (dB)</th>'+
  (rate?'<th>Errors / trials</th><th>Observed rate</th><th>95% lower</th><th>95% upper</th><th>Zero-event upper</th><th>Inference units</th><th>100-error diagnostic</th>':'<th>Measured RMS EVM (%)</th><th>Error energy</th><th>Reference energy</th>')+
  (s.ideal?'<th>Exact ideal '+esc(statNames[s.metric])+(rate?"":" (%)")+'</th>':"")+'</tr>';
 const rows=s.rows.flatMap(p=>s.methods.map(method=>{
  const result=statValue(p,method,s.ideal,s.metric);
  const v=x=>'<td data-value="'+esc(x??"")+'">'+esc(statPretty(x))+'</td>';
  const resultCols=rate?result?'<td data-errors="'+result.errors+'" data-trials="'+result.trials+'">'+statInt(result.errors)+" / "+statInt(result.trials)+'</td>'+v(result.estimate)+v(result.lower)+v(result.upper)+v(result.zero_event_upper)+'<td>'+statInt(result.independent_units)+' '+esc(statUnit(result,s.ideal))+'</td><td>'+esc(statDiagnostic(result))+'</td>':'<td colspan="7">Unavailable</td>':v(result)+v(p.energy?.error)+v(p.energy?.reference);
  return '<tr data-stat-point="'+esc(p.id)+'" data-stat-branch="'+method+'" '+(s.point?.id===p.id?'class="stat-selected-row"':"")+'><th scope="row">'+esc(p.modulation)+'</th>'+(!s.ideal?'<td>'+esc(statRxName(statRxKey(p),true))+'</td>':"")+(!s.ideal&&rate?'<td>'+esc(statMethodNames[method])+'</td>':"")+v(statX(p))+v(p.esn0_db)+resultCols+(s.ideal?v(statTheory(p,s.metric)):"")+'</tr>';
 })).join("");
 return '<details><summary>All recorded data points and exact counts</summary><div class="detail-body"><p class="muted">Numeric values are displayed to seven significant digits for readability; export retains full Python precision. A zero remains an observed 0. A positive upper limit is not a measured error rate.</p><div class="data-table"><table class="stat-full-table" aria-label="Statistical performance recorded results"><thead>'+header+'</thead><tbody>'+rows+'</tbody></table></div></div></details>';
}
function statFormulas(s){
 return '<details><summary>How these measurements and intervals are calculated</summary><div class="detail-body stat-formulas">'+
  '<h3>Metrics and normalization</h3>'+
  '<p>BER = wrong mapped bits / compared mapped bits. SER = wrong symbol groups / compared symbol groups; for soft bit estimates any wrong bit in that symbol group is an error. Candidate payload BER compares payload bits before parser rejection. PER = frames containing any wrong mapped bit / attempted frames; parser rejection and CRC failure are separate events. No packet-error rate is invented for isolated symbols.</p>'+
  '<p class="code">RMS EVM (%) = 100 √[ Σ|yⱼ − xⱼ|² / Σ|xⱼ|² ]<br>Mapped Eb/N₀ (dB) = Es/N₀ (dB) − 10 log₁₀(log₂ M)<br>Payload Eb/N₀ = Es/N₀ + 10 log₁₀(Nsym / Npayload)</p>'+
  '<p>All powers use normalized uniform-constellation mean energy Es = 1. Payload Eb/N₀ charges all mapped symbols (including frame overhead and padding) to the information-bit count. Switching SNR axis relabels the measured Es/N₀ points; it does not change or interpolate a noise draw.</p>'+
  '<h3>Ideal coherent AWGN benchmark</h3>'+
  '<p class="code">Q(x) = ½ erfc(x/√2)<br>BPSK: BER = SER = Q(√(2γₛ))<br>For square M-QAM, let a = √[3γₛ/(M−1)]<br>SER = 1 − [1 − 2(1−1/√M) Q(a)]²<br>Nominal RMS EVM (%) = 100 / √γₛ ; γₛ = 10^(Es/N₀[dB]/10)</p>'+
  '<p>Exact Gray-coded QAM BER in Python sums the Gaussian probability of each axis decision region, weighted by the Hamming distance between its transmitted and decided axis labels. It is not a nearest-neighbor BER approximation. The ideal reference applies to equally likely independent symbols and coherent AWGN ML decisions; the actual waveform includes finite RRC, frame overhead, receive filter, timing and potential residual ISI. No ideal-model theory curve is claimed for the framed experiment.</p>'+
  '<h3>Fixed Monte Carlo budgets and pointwise 95% intervals</h3>'+
  '<p>For binary error events with independent comparable trials, the Wilson interval uses the observed proportion p̂ and n trials. For correlated comparisons within an independent unit, each unit contributes a bounded fraction X∈[0,1]. The fixed-budget average fraction has a conservative Hoeffding interval clipped to [0,1]. Bits of a higher-order symbol and symbols within a finite frame are not counted as independent Bernoulli trials.</p>'+
  '<p class="code">Wilson center = (p̂ + z²/(2n))/(1 + z²/n)<br>Wilson half-width = z√[p̂(1−p̂)/n + z²/(4n²)]/(1+z²/n)<br>Hoeffding half-width = √[ln(2/α)/(2n)]<br>Zero events, one-sided upper = 1 − α^(1/n)<br>For 95% confidence: α=.05, z≈1.96</p>'+
  '<p>Here n is the number of independent symbols or frames, not the total number of correlated bit comparisons. With no observed errors in all independent equal-size clusters, the event-probability upper limit also bounds the average error fraction. The upper bound is a distinct result from a two-sided interval. These are pointwise intervals, not a simultaneous confidence band. Error-count target 100 is a diagnostic only; every point was executed using its predetermined fixed budget. It does not create a sequential stopping rule or guarantee precision.</p>'+
  '<h3>Reproduce instead of tuning the display</h3>'+
  '<p>The Monte Carlo loops use deterministic named streams; repeated frames and noise draws are independent across trials as configured. All detector branches in a framed point see the same sampled observations. Curve connectors only guide reading of discrete sampled points. Changing modulation, axis, interval visibility or receiver in this page selects an archived cohort; it never reruns Python or manufactures additional trials.</p>'+
  '</div></details>';
}
function statView(){
 const s=statBaseSelection(),d=s.d,c=d.config,rate=s.metric!=="evm";
 const experimentText=s.ideal
  ?'<p class="note stat-lab-note">Isolated equiprobable, unit-energy constellation symbols generated independently in complex AWGN (no frame, pulse shaping or timing). <b>'+statInt(c.symbols_per_point)+' independent symbols per SNR point.</b> Hard symbol-ML simulation and its exact analytical reference are directly comparable.</p>'
  :'<p class="note stat-lab-note">Independent random payload frames run through the actual framing, mapping, finite RRC pulse, complex AWGN, receiver sampling, and three detector/parser branches. <b>'+statInt(c.frames_per_point)+' attempted frames per recorded point × '+statInt(c.payload_bits)+' payload bits per frame.</b> Header, CRC and padding are included in mapped-bit denominators. Branches use the same samples; receiver configurations have distinct Monte Carlo cohorts. No ideal waveform theory overlay is asserted.</p>';
 const note=rate?"Open downward triangles represent exact one-sided 95% zero-event upper limits, never substituted BER/PER values. Positive observed rates have pointwise intervals; a zero lower interval is retained in the data table, not drawn at a fake log floor. The observed 0 remains in the table with either scale.":"RMS EVM is a pooled pre-decision measurement, independent of the selected bit-detection branch. No EVM confidence interval is supplied.";
 const logNote=rate&&s.ideal&&state.statScale==="log"&&state.statRange==="measured"?"Measured-range view may clip extremely small theoretical values outside the window; select Full positive range or adjust the chart limits to examine them. Values in the table are never clipped.":"";
 return heading("Statistical performance characterization","Compare independent ideal-symbol trials and complete framed waveform trials using BER, SER, PER, EVM and uncertainty.","Step 1.7 · recorded Python Monte Carlo","replay")+
  '<section class="panel stat-panel"><div class="panel-head"><h2>1. Choose an experiment</h2>'+btn("nav","Original BPSK reference","performance","small")+'</div>'+experimentText+
  statControls(s)+
  (!s.ideal&&state.statMod==="all"?'<p class="muted stat-detail-note">All-modulation view uses common receiver settings and one decision branch. Select QPSK to compare its recorded timing settings; select one modulation and one receiver setting to compare all three detector branches.</p>':"")+
  '<div class="stat-chart-note"><p>'+esc(note)+'</p>'+(s.ideal?'<p>Solid markers: saved measurements. Dashed lines: exact ideal model, at the same tested settings.</p>':'')+(s.methods.length>1?'<p>Decision branches share received samples. Overlapping curves may have identical measured outcomes; inspect each branch in the table.</p>':'')+(logNote?'<p>'+esc(logNote)+'</p>':"")+'</div><div id="stat-plot" class="plot-shell"></div>'+
  '<div class="stat-detail" id="stat-selected-details" aria-live="polite">'+statMetricDetail(s)+'</div>'+
  statFullTable(s)+statFormulas(s)+'</section>'+
  '<section class="panel"><h2>2. Continue the workflow</h2><p>All plotted values are saved executions of Python. The isolated experiment supports exact analytical comparison. The framed experiment executes the existing transmitter, channel, receiver and parser at each trial. This workspace offers the saved parameter combinations and trial budgets.</p><div class="actions" style="margin-top:12px">'+btn("stat-download","Export selected sweep and counts","","primary")+btn("nav","Inspect one detector observation","detection","small")+'<a href="learning/guides/step-1-7.html">Learning guide</a></div><p class="muted">The learning guide explains these results.</p></section>';
}
function mountStatPlot(){
 const s=statBaseSelection(),rate=s.metric!=="evm",log=rate&&state.statScale==="log";
 const container=document.getElementById("stat-plot"),series=[],readable=[];
 if(!container)return;
 for(const group of s.groups){
  const {rows,method,label,color}=group;
  if(s.ideal){
   series.push({name:label+" · exact ideal theory",color,connect:true,showMarkers:false,dash:true,opacity:.85,legendGroup:label,
    points:rows.map(r=>{const y=statTheory(r,s.metric);return y>0?{x:statX(r),y,label:"Exact model; Es/N₀ "+r.esn0_db+" dB"}:null;})});
  }
  const points=rows.map(r=>{
   const m=statValue(r,method,s.ideal,s.metric);
   if(!rate){if(typeof m!=="number"||!Number.isFinite(m))return null;readable.push(m);return {x:statX(r),y:m,label:"Actual pooled pre-decision EVM; Es/N₀ "+r.esn0_db+" dB"};}
   if(!m)return null;
   if(m.errors===0){
    if(typeof m.zero_event_upper!=="number"||m.zero_event_upper<=0)return null;
    readable.push(m.zero_event_upper);
    return {x:statX(r),y:m.zero_event_upper,marker:"upper",label:"0 / "+m.trials+"; one-sided upper limit from "+m.independent_units+" independent units"};
   }
   if(!(m.estimate>0))return null;
   const show=state.statIntervals==="show";
   readable.push(m.estimate);
   if(show&&m.lower>0)readable.push(m.lower);
   if(show&&m.upper>0)readable.push(m.upper);
   return {x:statX(r),y:m.estimate,label:m.errors+" / "+m.trials+"; "+statInt(m.independent_units)+" independent units",...(show?{lo:log&&m.lower===0?null:m.lower,hi:m.upper}:{})};
  });
  series.push({name:label+(s.ideal?" · Monte Carlo":rate&&s.methods.length===1?" · "+statMethodNames[group.method]:" · waveform"),color,points,connect:true,markerRadius:3.8,legendGroup:s.ideal?label:""});
 }
 const name=statName(s.metric,s.ideal),x=statXLabel(),spec={title:name+" versus "+x,xLabel:x,yLabel:rate?name+" / upper limit":"RMS EVM (%)",mode:log?"log":"numeric",series};
 if(rate){
  if(log){
   if(state.statRange==="measured"||!s.ideal){
    const positives=readable.filter(v=>v>0&&Number.isFinite(v));
    spec.bounds={ymin:positives.length?Math.min(.01,10**(Math.floor(Math.log10(Math.min(...positives)))-.15)):1e-6,ymax:1.08};
   }
  }else spec.bounds={ymin:0,ymax:1.04};
 }else spec.bounds={ymin:0};
 activePlot=PhyPlot.mount(container,spec);
 if(state.statWindow){activePlot.setWindow(state.statWindow);state.statWindow=null;}
}
function handleStatChange(action,v){
 const mapping={"stat-experiment":"statExperiment","stat-mod":"statMod","stat-metric":"statMetric","stat-axis":"statAxis","stat-method":"statMethod","stat-receiver":"statReceiver","stat-scale":"statScale","stat-range":"statRange","stat-intervals":"statIntervals","stat-point":"statPoint"};
 const key=mapping[action];if(!key)return;
 if(action==="stat-point"&&activePlot)state.statWindow=activePlot.getWindow();else state.statWindow=null;
 state[key]=v;
 render();
}
function openStatsFromDetection(){
 const selected=detSelected();
 state.statExperiment="framed";state.statMetric="ber";state.statMethod=state.detBranch||"hard";
 if(selected){state.statMod=selected.g?.choices?.modulation||selected.t?.modulation||"all";}
 // This selects a new independent aligned sweep for that modulation,
 // not the individual previously inspected waveform.
 state.statReceiver="matched|0";state.statPoint="";state.statWindow=null;
 navTo("statistics");
}
function downloadStatSweep(){
 const s=statBaseSelection();
 const out={scope:s.d.scope,seed:s.d.seed,configuration:s.d.config,selection:{experiment:state.statExperiment,modulation:state.statMod,receiver:state.statReceiver,metric:state.statMetric,method:state.statMethod,snr_axis:state.statAxis,selected_point:state.statPoint},rows:s.rows,notes:s.d.notes??null,description:"Exact saved Python rows for the selected cohort, including raw framed clusters where applicable. SNR-axis selection does not change the recorded trial."};
 const blob=new Blob([JSON.stringify(out,null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="statistical-performance-"+state.statExperiment+"-"+state.statMod.toLowerCase()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

/* Step 1.8: inspect one actual frame across the chain and compare its fixed-budget cohort. */

const intMethods={hard:"Hard symbol ML",exact:"Exact bit LLR signs",max_log:"Max-log LLR signs"};
const intColors=["#147786","#9b521e","#7053a1","#1c6bb0"];
let intProfiles=null;
const intStages=[
 {id:"source",label:"Information source",step:"1.1",group:"tx",in:"Random fair binary source",out:"Information bits",why:"Create the information to deliver. The actual random payload is preserved throughout this experiment."},
 {id:"frame",label:"Frame + CRC",step:"1.1",group:"tx",in:"Payload bits",out:"Mapped frame bits",why:"Add the educational length header, CRC-16 and any mapping padding. CRC detects corruption; it does not correct errors."},
 {id:"map",label:"Gray mapping",step:"1.2",group:"tx",in:"Groups of k frame bits",out:"Complex symbols",why:"Each k-bit label maps to one normalized constellation point. A larger constellation carries more bits per symbol but packs points closer together at the same nominal symbol energy."},
 {id:"up",label:"Upsample",step:"1.3",group:"tx",in:"Mapped symbols",out:"Sample-rate impulses",why:"Insert L−1 zeros between symbol impulses to represent symbols on the sample-rate grid. This is not another source of information."},
 {id:"shape",label:"TX RRC filter",step:"1.3",group:"tx",in:"Upsampled complex impulses",out:"Pulse-shaped TX samples",why:"Convolve with a finite unit-energy root-raised-cosine FIR. The roll-off controls nominal bandwidth and pulse shape; the finite filter introduces delay and transient samples."},
 {id:"awgn",label:"AWGN",step:"1.4",group:"ch",in:"TX samples and complex noise",out:"Received IQ samples",why:"The channel here is identity propagation plus additive white Gaussian noise. The transmitter is not attenuated, and no RF power or fading is modeled."},
 {id:"filter",label:"RX matched filter",step:"1.5",group:"rx",in:"Received IQ samples",out:"Filtered IQ samples (raw)",why:"Match the receive FIR to the TX pulse; coherent pulse energy is accumulated at the correct clock phase. Noise becomes correlated after the filter."},
 {id:"sample",label:"Symbol sampling",step:"1.5",group:"rx",in:"Matched-filter samples",out:"Complex symbol observations",why:"Extract one sample per symbol at the configured timing. Aligned samples use the nominal cascade gain; an imposed offset changes the sampled waveform and may create ISI."},
 {id:"detect",label:"Detect + demap",step:"1.6",group:"rx",in:"Complex symbol observations",out:"Estimated frame bits",why:"Choose a symbol ML label, or use exact or max-log marginal LLR sign decisions. All three branches see the identical sampled observations. An LLR model assuming ideal marginal AWGN may be mismatched for ISI."},
 {id:"parse",label:"Recover + verify",step:"1.6",group:"rx",in:"Estimated frame bits",out:"Candidate / accepted payload",why:"Extract the candidate information payload and evaluate length, header, CRC and padding. Rejected data is not delivered; acceptance alone does not guarantee the transmitted payload."}
];
const intMetricDefs={
 ber:["Mapped BER","rate","Wrong mapped frame bits / all compared mapped frame bits. Includes header, CRC and padding."],
 payload_ber:["Candidate payload BER","rate","Wrong candidate information bits / all transmitted information bits, even when the parser rejects its frame."],
 ser:["SER","rate","Wrong complete mapped symbol labels / all mapped symbols. For soft-bit branches a group is wrong if any bit differs."],
 per:["True frame PER","rate","Attempted frames with any wrong mapped frame bit / all attempted frames. Different from parser rejection."],
 rejection:["Parser rejection rate","rate","Rejected frame candidates / all attempted frames. A CRC can detect errors but cannot correct them."],
 crc_failure:["CRC failure rate","rate","Frames whose CRC check fails / all attempted frames. Other parser checks are distinct."],
 accepted_wrong_payload:["Accepted wrong payload rate","rate","Frames accepted with wrong candidate payload / all attempted frames."],
 evm:["RMS EVM (%)","number","Pooled pre-decision RMS error relative to actual transmitted symbols, in %. The same observations feed all detector branches."],
 gross_rate_bps:["Gross mapped rate (Mbit/s)","number","k·Rs, before header, CRC, padding or pulse tails. This is not application throughput."],
 nominal_payload_rate_bps:["Nominal payload rate (Mbit/s)","number","Payload bits / nominal symbol occupation time, excluding FIR tails. This is the error-free overhead-limited rate."],
 nominal_bandwidth_hz:["Nominal bandwidth (MHz)","number","Ideal two-sided RRC width (1+α)Rs, not the measured occupied bandwidth of the finite waveform."],
 nominal_spectral_efficiency_bps_hz:["Nominal mapped efficiency (bit/s/Hz)","number","Gross mapped rate divided by nominal ideal RRC bandwidth; does not account for framing, tails or errors."],
 nominal_payload_efficiency_bps_hz:["Nominal payload efficiency (bit/s/Hz)","number","Nominal overhead-limited payload rate divided by ideal nominal bandwidth; excludes tails and errors."],
 burst_payload_rate_bps:["Burst payload ceiling (Mbit/s)","number","Payload bits / actual finite TX record duration, including TX FIR tails, but no idle guard, retransmission or processing time."],
 goodput_bps:["Correct accepted goodput (Mbit/s)","number","Correct accepted payload bits across all attempted frames / finite TX record occupancy across those frames; no guard, retry, processing or MAC model."],
 spectral_goodput_bps_hz:["Spectral goodput (bit/s/Hz)","number","Correct accepted goodput divided by ideal nominal RRC bandwidth."],
 first_frame_papr_db:["First-frame TX PAPR (dB)","number","Peak sample power / mean sample power over this cohort's recorded FIRST finite TX waveform, expressed in dB; not a cohort average, RF PA result or CCDF. Channel Es/N₀ does not change TX PAPR; differences along a curve reflect distinct finite random frames, not a channel-SNR effect."]
};
const intDef={profile:"baseline",mod:"QPSK",db:"8",branch:"hard"};
Object.assign(state,{intPicks:{...intDef},intStage:"source",intPane:"trace",intSymbol:0,intMetric:"per",intCompare:"profiles",intAxis:"esn0",intScale:"log",intCI:true,intComp:0,intSampleView:"timing",intPlotWindow:null});
function intPoint(){
 const k=state.intPicks;
 return INT.points.find(p=>p.profile_id===k.profile&&p.modulation===k.mod&&String(p.esn0_db)===k.db);
}
function intProfileLabel(id){return intProfiles.find(p=>p.id===id)?.label||id;}
function intTxt(n,d=6){return typeof n==="number"&&Number.isFinite(n)?(n===0?"0":Math.abs(n)<.001||Math.abs(n)>=1e5?n.toExponential(d-1):String(Number(n.toPrecision(d)))):"—";}
function intSeq(a,sep=""){return a==null?"Not delivered":a.join(sep);}
function intBits(a,b=null){return (a||[]).map((x,i)=>'<span data-bit="'+i+'" data-v="'+x+'" class="'+(b&&x!==b[i]?"int-bit-diff":"")+'">'+x+'</span>').join("");}
function intList(a){return '<div class="int-bitline">'+intBits(a)+'</div>';}
function intK(p){return p.engineering.bits_per_symbol;}
function intChosenSym(p){return Math.max(0,Math.min(p.trace.tx_symbols.length-1,state.intSymbol));}
function intPair([i,q]){return "("+intTxt(i)+", "+intTxt(q)+")";}
function intFmtMetric(key,val){return intTxt(val);}
function intHasGoodputCI(key){return key==="goodput_bps"||key==="spectral_goodput_bps_hz";}
function intGoodputCI(p,key,b){const m=p.engineering.methods[b],scale=key==="goodput_bps"?1e6:p.engineering.nominal_bandwidth_hz;return {lo:m.goodput_lower_bps/scale,hi:m.goodput_upper_bps/scale};}
function intPickControls(){
 const fields=[
 ["profile","1. Waveform design",intProfiles.map(p=>({value:p.id,label:p.label})),"Try the matched baseline first, then change exactly one design variable: roll-off, timing or payload length."],
 ["mod","2. Modulation",INT.config.modulations.map(m=>({value:m,label:m})),"Choose bits per symbol: BPSK 1, QPSK 2, 16-QAM 4, 64-QAM 6. At fixed Es/N₀, higher order usually needs more SNR."],
 ["db","3. Channel Es/N₀",INT.config.esn0_db.map(db=>({value:String(db),label:db+" dB"})),"Controls the nominal complex AWGN variance 10^(−Es/N₀/10). This is symbol-energy SNR, not sample SNR or RF power."],
 ["branch","4. Receiver decision",Object.entries(intMethods).map(([value,label])=>({value,label})),"The received samples are unchanged by this choice. Exact and max-log signs use an uncoded bitwise likelihood model; no FEC."]
 ];
 return '<div class="int-fields">'+fields.map(([key,label,opts,note],i)=>{
   if(i>0&&!Object.hasOwn(state.intPicks,fields[i-1][0]))return "";
   const cur=state.intPicks[key]||"";
   return '<div class="int-field">'+sel("int-"+key,label,[{value:"",label:"Choose…"},...opts],cur)+'<details class="int-help"><summary>How to choose</summary><div class="detail-body"><p>'+esc(note)+'</p></div></details></div>';
 }).join("")+'</div>';
}
function intOverview(p){
 const e=p.engineering,b=state.intPicks.branch,t=p.trace,pr=t.branches[b].parse;
 return '<div class="int-overview"><div><small>Recorded configuration</small><b>'+esc(p.modulation)+' · '+p.esn0_db+' dB · '+esc(intProfileLabel(p.profile_id))+'</b><span>'+e.payload_bits_per_frame+' information bits · '+e.symbols_per_frame+' symbols/frame · '+p.config.samples_per_symbol+' samples/symbol</span></div><div><small>First frame · '+esc(intMethods[b])+'</small><b>'+esc(pr.accepted?(t.branches[b].payload_bit_errors===0?"Accepted, correct payload":"Accepted, wrong payload"):"Rejected")+'</b><span>'+t.branches[b].bit_errors+' / '+e.frame_bits_per_frame+' mapped bit errors</span></div><div><small>All '+p.statistics.frames+' attempted frames</small><b>'+intTxt(e.methods[b].goodput_bps/1e6)+' Mbit/s goodput</b><span>'+e.methods[b].correct_accepted_frames+' correctly accepted payloads</span></div></div>';
}
function intDiagram(){
 return '<div class="int-diagram">'+["tx","ch","rx"].map((g,i)=>{
   return (i?'<span class="int-diagram-arrow" aria-hidden="true">→</span>':'')+'<div class="int-diagram-group '+g+'"><strong>'+({tx:"Transmitter",ch:"Channel",rx:"Receiver"})[g]+'</strong>'+intStages.filter(s=>s.group===g).map((s,j)=> (j?'<span class="int-inner-arrow" aria-hidden="true">↓</span>':'')+btn("int-stage",s.label,s.id,"int-block",'aria-pressed="'+String(state.intStage===s.id)+'"')).join("")+'</div>';
 }).join("")+'</div>';
}
function intFieldRows(t,b=null){
 const fields=t.layout.fields;
 return '<div class="int-frame-fields">'+fields.map(f=>'<div class="int-ff"><div><b>'+esc(f.kind.replaceAll("_"," "))+'</b><small>bits '+f.start+'–'+(f.stop-1)+' · '+f.length+' bits</small></div><div class="int-bitline" data-field="'+esc(f.kind)+'">'+intBits((b||t.frame_bits).slice(f.start,f.stop), b?t.frame_bits.slice(f.start,f.stop):null)+'</div></div>').join("")+'</div>';
}
function intSymbolDetails(p){
 const t=p.trace,k=intK(p),i=intChosenSym(p),b=t.branches[state.intPicks.branch],idx=t.sample_indices[i],tx=t.frame_bits.slice(i*k,i*k+k),rx=b.bits.slice(i*k,i*k+k);
 return '<div class="int-symbol-box">'+sel("int-symbol","Follow one symbol",t.tx_symbols.map((z,index)=>({value:index,label:"Symbol "+index+" · frame bits "+index*k+"–"+(index*k+k-1)})),i)+
 '<div class="int-symbol-grid"><div><small>Frame group '+i+' · bits '+i*k+'–'+(i*k+k-1)+'</small><div class="int-bitline" id="int-symbol-tx">'+intBits(tx)+'</div></div><div><small>Transmitted IQ (normalized)</small><b id="int-symbol-iq">'+esc(intPair(t.tx_symbols[i]))+'</b></div>'+
 (["sample","detect"].includes(state.intStage)?'<div><small>Observed IQ · raw sample index '+idx+'</small><b id="int-symbol-observed">'+esc(intPair(t.sampled[i]))+'</b></div>':"")+
 (state.intStage==="detect"?'<div><small>Estimated group · '+esc(intMethods[state.intPicks.branch])+'</small><div class="int-bitline" id="int-symbol-rx">'+intBits(rx,tx)+'</div></div>':"")+'</div></div>';
}
function intTraceDetail(p){
 const s=intStages.find(x=>x.id===state.intStage),t=p.trace,e=p.engineering,c=p.config,m=t.branches[state.intPicks.branch],r=m.parse,j=intChosenSym(p);
 let body="";
 switch(s.id){
   case "source":
     body='<div class="int-mini"><b>'+t.payload_bits.length+' information bits</b><span>Fair independently generated binary source · frame seed '+t.seed+'</span></div>'+intList(t.payload_bits);break;
   case "frame":
     body='<div class="metric-grid">'+tile("Payload",e.payload_bits_per_frame+" bits")+tile("Frame total",e.frame_bits_per_frame+" bits")+tile("Mapping padding",e.padding_bits+" bits")+'</div>'+intFieldRows(t);break;
   case "map":
     body=intSymbolDetails(p)+'<p class="muted">Reference points and actual transmitted symbols are both plotted. Repeated point locations overlap; select a symbol to inspect its exact group.</p>';break;
   case "up":
     body=intSymbolDetails(p)+'<p class="muted">L = '+c.samples_per_symbol+'; input symbol '+j+' occurs at sample '+(j*c.samples_per_symbol)+'. Full zero-inserted vector length '+t.upsampled.length+'.</p>';break;
   case "shape":
     body=intSymbolDetails(p)+'<div class="metric-grid">'+tile("Roll-off α",intTxt(c.rolloff))+tile("TX FIR length",t.tx_taps.length+" samples")+tile("TX group delay",(t.tx_taps.length-1)/2+" samples")+tile("TX record",intTxt(e.burst_duration_s*1e6)+" µs")+'</div><p class="muted">First-frame sampled-envelope PAPR (not changed by channel SNR): '+intTxt(e.first_frame_papr_db)+' dB. Nominal (not measured) RRC bandwidth: '+intTxt(e.nominal_bandwidth_hz/1e6)+' MHz.</p>';break;
   case "awgn":
     body='<div class="metric-grid">'+tile("Target Es/N₀",p.esn0_db+" dB")+tile("Mapped Eb/N₀",intTxt(p.statistics.mapped_ebn0_db)+" dB")+tile("Noise complex variance",intTxt(p.statistics.noise_variance))+'</div><p class="muted">Actual r[n] = x[n] + w[n]. Noise variance is the configured complex-sample variance, not an assertion that the finite sample average is exactly that value.</p>';break;
   case "filter":
     body='<div class="metric-grid">'+tile("RX FIR length",t.rx_taps.length+" samples")+tile("RX record",t.filtered.length+" samples")+tile("Timing offset",c.timing_offset+" samples")+'</div><p class="muted">Filtered received, filtered clean and filtered disturbance share the same raw causal sample index.</p>';break;
   case "sample":
     body=intSymbolDetails(p)+'<div class="metric-grid">'+tile("L",c.samples_per_symbol+" samples/symbol")+tile("Imposed q",c.timing_offset+" samples")+tile("Selected raw index",t.sample_indices[j])+tile("Nominal aligned gain",intTxt(t.diagnostics.aligned_gain))+tile("Raw sample IQ",intPair(t.raw_sampled[j]))+'</div><p class="muted">The timing view marks raw decision indices directly on filtered samples. The constellation view uses gain-corrected values y[j] = z[2d + jL + q]/G₀. No fitted gain or phase correction.</p>';break;
   case "detect":
     body=intSymbolDetails(p)+'<div class="metric-grid">'+tile("Wrong frame bits",m.bit_errors+" / "+t.frame_bits.length)+tile("Wrong groups",m.symbol_errors+" / "+t.tx_symbols.length)+tile("Candidate payload errors",m.payload_bit_errors+" / "+t.payload_bits.length)+'</div><p class="muted">Red bit backgrounds mark disagreements with transmitted bits. Plot shows all recovered mapped bits against transmitted frame bits for this branch.</p><details><summary>Actual soft evidence for selected group</summary><div class="detail-body"><p>Natural-log likelihood ratio log(P₀/P₁): positive favors bit 0. These finite marginal AWGN metrics do not correct frame errors or establish calibrated probabilities under timing error.</p><div class="data-table"><table id="int-llr-table"><thead><tr><th>Bit in group</th><th>TX</th><th>Hard ML</th><th>Exact LLR</th><th>Max-log LLR</th></tr></thead><tbody>'+Array.from({length:intK(p)},(_,i)=>{const z=j*intK(p)+i;return '<tr><th scope="row">'+i+'</th><td>'+t.frame_bits[z]+'</td><td>'+t.branches.hard.bits[z]+'</td><td data-value="'+t.exact_llr[z]+'">'+intTxt(t.exact_llr[z])+'</td><td data-value="'+t.max_log_llr[z]+'">'+intTxt(t.max_log_llr[z])+'</td></tr>';}).join("")+'</tbody></table></div></div></details>';break;
   case "parse":
     body='<div class="int-mini"><b id="int-parser-verdict" data-accepted="'+r.accepted+'">'+(r.accepted?"Accepted frame":"Rejected frame")+'</b><span>'+esc(r.accepted?(m.payload_bit_errors===0?"Candidate payload matches source":"Accepted candidate contains payload errors"):"No payload delivered: "+r.failures.join(", "))+'</span></div><div class="frame-checks">'+Object.entries(r.checks).map(([key,val])=>'<div class="check-row"><b>'+esc(key)+'</b>'+status(val===null?"Not applicable":val?"Passed":"Failed",val===null?"":val?"replay":"amber")+'</div>').join("")+'</div><h3>Candidate information bits</h3><div class="int-bitline" id="int-candidate">'+intBits(r.candidate_payload,t.payload_bits)+'</div><h3>Delivered information bits</h3>'+(r.accepted_payload?'<div class="int-bitline" id="int-delivered">'+intBits(r.accepted_payload,t.payload_bits)+'</div>':'<p class="note amber" id="int-delivered">None · parser rejected the frame.</p>')+'<p class="muted">Red backgrounds mark incorrect payload bits. CRC pass alone is not proof of a correct payload; the simulator compares against the known source.</p>';break;
 }
 const component=(s.id==="sample"?sel("int-sample-view","Sampling view",[{value:"timing",label:"Raw filtered waveform and decision instants"},{value:"iq",label:"Gain-corrected sampled constellation"}],state.intSampleView):"")+(["up","shape","awgn","filter"].includes(s.id)||s.id==="sample"&&state.intSampleView==="timing"?sel("int-component","Plot component",[{value:0,label:"In-phase (I)"},{value:1,label:"Quadrature (Q)"}],state.intComp):"");
 const i=intStages.indexOf(s);
 return '<div class="int-inspector" id="int-inspector" data-stage="'+s.id+'" tabindex="-1"><div class="panel-head"><h3>'+esc(s.label)+'</h3>'+status("Step "+s.step,"replay")+'</div><p>'+esc(s.why)+'</p><div class="io"><div><b>Input</b>'+esc(s.in)+'</div><div><b>Output</b>'+esc(s.out)+'</div></div>'+body+'<div class="int-chart-header">'+component+'</div><div class="plot-shell" id="int-plot"></div><div class="actions int-trace-actions">'+(i>0?btn("int-stage","← "+intStages[i-1].label,intStages[i-1].id,"small"):"")+(i<intStages.length-1?btn("int-stage",intStages[i+1].label+" →",intStages[i+1].id,"primary"):btn("int-pane","Compare many frames →","metrics","primary"))+'</div><details><summary>Actual experiment identity</summary><div class="detail-body"><p>Cohort '+esc(p.id)+' · first attempted frame #'+t.frame_index+' · seed '+t.seed+'</p>'+Object.entries(t.experiment_ids).map(([key,id])=>'<p>'+esc(key)+' experiment <span class="id">'+esc(id)+'</span></p>').join("")+'<p>The first frame was deterministically replayed for tracing, retaining its cohort seed and experiment IDs; its run IDs are fresh. One frame is not a statistical BER estimate. Export the point to inspect exact signal arrays and typed port metadata.</p></div></details></div>';
}
function intViewRows(p){
 const compare=state.intCompare;
 if(compare==="profiles")return INT.points.filter(x=>x.modulation===p.modulation);
 if(compare==="modulations")return INT.points.filter(x=>x.profile_id===p.profile_id);
 return INT.points.filter(x=>x.modulation===p.modulation&&x.profile_id===p.profile_id);
}
function intCurves(p){
 const rows=intViewRows(p),compare=state.intCompare;
 const keys=compare==="profiles"?intProfiles.map(v=>v.id):compare==="modulations"?INT.config.modulations:[p.profile_id];
 return keys.map((k,i)=>({name:compare==="modulations"?k:intProfileLabel(k),color:intColors[i],rows:rows.filter(r=>(compare==="modulations"?r.modulation:r.profile_id)===k).sort((a,b)=>a.esn0_db-b.esn0_db)}));
}
function intX(r){return state.intAxis==="mapped"?r.statistics.mapped_ebn0_db:state.intAxis==="payload"?r.statistics.payload_ebn0_db:r.esn0_db;}
function intXLabel(){return state.intAxis==="mapped"?"Mapped Eb/N₀ (dB)":state.intAxis==="payload"?"Payload Eb/N₀ (dB)":"Nominal Es/N₀ (dB)";}
function intValue(p,key,branch){
 if(intMetricDefs[key][1]==="rate")return p.statistics.metrics[branch][key];
 if(key==="evm")return p.statistics.metrics.evm.evm_percent;
 const val=p.engineering[key]??p.engineering.methods[branch][key];
 return key.endsWith("_bps")&&!key.endsWith("_bps_hz")||key==="nominal_bandwidth_hz"?val/1e6:val;
}
function intMetricDetail(p){
 const key=state.intMetric,def=intMetricDefs[key],branch=state.intPicks.branch,v=intValue(p,key,branch),e=p.engineering;
 const gp=intHasGoodputCI(key)?intGoodputCI(p,key,branch):null;
 const desc=def[1]==="rate"?
 '<div class="metric-grid"><div class="metric-tile" id="int-metric-value" data-value="'+v.estimate+'" data-errors="'+v.errors+'" data-trials="'+v.trials+'"><span>Observed '+esc(def[0])+'</span><b>'+intTxt(v.estimate)+'</b></div>'+tile("Error count",v.errors+" / "+v.trials)+tile("95% pointwise interval",intTxt(v.lower)+" – "+intTxt(v.upper))+(v.zero_error_upper!==null?tile("Zero-event upper bound",intTxt(v.zero_error_upper)):"")+tile("Independent frames",v.clusters)+'</div><p class="muted">'+esc(v.interval_method)+'</p>':
 '<div class="metric-grid"><div class="metric-tile" id="int-metric-value" data-value="'+v+'"><span>'+esc(def[0])+'</span><b>'+intFmtMetric(key,v)+'</b></div>'+tile("Independent frames",p.statistics.frames)+(key==="evm"?tile("Error energy",intTxt(p.statistics.energy.error_squared))+tile("Reference energy",intTxt(p.statistics.energy.reference_squared)):"")+(gp?tile("95% scaled Wilson interval",intTxt(gp.lo)+" – "+intTxt(gp.hi)):"")+'</div>';
 return '<div class="int-metric-detail"><h3>Selected recorded point</h3>'+desc+'<div class="summary-kv">'+kv("Configuration",intProfileLabel(p.profile_id)+" · "+p.modulation)+kv("Symbol SNR",p.esn0_db+" dB")+kv("Mapped Eb/N₀",intTxt(p.statistics.mapped_ebn0_db)+" dB")+kv("Payload Eb/N₀ (includes overhead)",intTxt(p.statistics.payload_ebn0_db)+" dB")+kv("Correct accepted payloads",e.methods[branch].correct_accepted_frames+" / "+p.statistics.frames)+'</div></div>';
}
function intMetricTable(p){
 const key=state.intMetric,isRate=intMetricDefs[key][1]==="rate",gp=intHasGoodputCI(key),b=state.intPicks.branch;
 const cell=v=>'<td data-value="'+esc(v??"")+'">'+esc(intTxt(v))+'</td>';
 return '<details><summary>All plotted values and actual counts</summary><div class="detail-body"><div class="data-table"><table class="int-metric-table"><thead><tr><th>Profile</th><th>Modulation</th><th>'+esc(intXLabel())+'</th><th>'+esc(intMetricDefs[key][0])+'</th>'+(isRate?'<th>Errors / trials</th><th>95% lower</th><th>95% upper</th><th>Zero-event upper</th>':gp?'<th>95% lower</th><th>95% upper</th>':'')+'</tr></thead><tbody>'+intViewRows(p).map(r=>{
 const v=intValue(r,key,b);
 return '<tr data-int-point="'+esc(r.id)+'" '+(r.id===p.id?'class="stat-selected-row"':'')+'><th scope="row">'+esc(intProfileLabel(r.profile_id))+'</th><td>'+esc(r.modulation)+'</td>'+cell(intX(r))+(isRate?cell(v.estimate)+'<td data-errors="'+v.errors+'" data-trials="'+v.trials+'">'+v.errors+' / '+v.trials+'</td>'+cell(v.lower)+cell(v.upper)+cell(v.zero_error_upper):cell(v)+(gp?cell(intGoodputCI(r,key,b).lo)+cell(intGoodputCI(r,key,b).hi):""))+'</tr>';
 }).join("")+'</tbody></table></div></div></details>';
}
function intEngineering(p){
 const e=p.engineering,b=e.methods[state.intPicks.branch];
 return '<details><summary>Engineering trade-offs and rate accounting</summary><div class="detail-body">'+
 '<p>Rs = '+intTxt(e.symbol_rate_hz/1e6)+' Msymbol/s; k = '+e.bits_per_symbol+'; L = '+p.config.samples_per_symbol+'; α = '+p.config.rolloff+'. All rates below describe this selected configuration.</p><div class="summary-kv">'+kv("Gross mapped rate",intTxt(e.gross_rate_bps/1e6)+" Mbit/s")+kv("Nominal payload rate",intTxt(e.nominal_payload_rate_bps/1e6)+" Mbit/s")+kv("Finite-burst payload ceiling",intTxt(e.burst_payload_rate_bps/1e6)+" Mbit/s")+kv("Correct accepted goodput",intTxt(b.goodput_bps/1e6)+" Mbit/s")+kv("Nominal RRC bandwidth",intTxt(e.nominal_bandwidth_hz/1e6)+" MHz")+kv("Nominal payload efficiency",intTxt(e.nominal_payload_efficiency_bps_hz)+" bit/s/Hz")+kv("Spectral goodput",intTxt(b.spectral_goodput_bps_hz)+" bit/s/Hz")+kv("First frame PAPR",intTxt(e.first_frame_papr_db)+" dB")+'</div>'+
 '<p class="code">Bnom = (1 + α) Rs\nRgross = k Rs\nRpayload = Npayload Rs / Nsym\nTburst = Ntx_samples / Fs\nRburst = Npayload / Tburst\nGoodput = Ncorrect_accepted Npayload / (Nattempted Tburst)\nSpectral goodput = Goodput / Bnom</p>'+
 '<ul class="list"><li><b>Modulation:</b> larger k can improve raw efficiency but can increase errors at equal symbol SNR. The receiver is actually rerun for each constellation.</li><li><b>Roll-off:</b> larger α increases nominal bandwidth and changes pulse tails and timing sensitivity; the finite waveform does not have strictly compact spectral support.</li><li><b>Timing:</b> the half-symbol late profile introduces deliberate sampling error; increasing SNR does not remove it. No timing recovery algorithm is run.</li><li><b>Payload:</b> larger frames amortize overhead and TX tails but change frame length and error exposure. Goodput counts only correctly accepted information, not all accepted frames.</li></ul><p>Each design point uses a distinct fixed-size pseudorandom cohort. Compare trends, not paired trial differences; only detector decisions within a point are paired. Zero-error points have finite uncertainty and cannot certify rare-event targets. No RF, fading, FEC, users, direction, scheduling, guard/retry or processing model in this phase.</p></div></details>';
}
function intMetrics(p){
 const key=state.intMetric,def=intMetricDefs[key],isRate=def[1]==="rate";
 return '<section class="panel int-metrics"><h2>Performance and engineering trade-offs</h2><p>Each curve is made of '+p.statistics.frames+' complete independently seeded waveform frames per recorded SNR point. The first recorded frame can be inspected in the other view; all attempts contribute to these metrics.</p><div class="int-fields">'+
 sel("int-metric","Metric",Object.entries(intMetricDefs).map(([value,d])=>({value,label:d[0]})),key)+
 sel("int-compare","Compare",[{value:"profiles",label:"Design profiles · same modulation"},{value:"modulations",label:"Modulations · same design profile"},{value:"single",label:"Selected design and modulation"}],state.intCompare)+
 sel("int-axis","Horizontal axis",[{value:"esn0",label:"Nominal Es/N₀"},{value:"mapped",label:"Mapped Eb/N₀"},{value:"payload",label:"Payload Eb/N₀ incl. overhead"}],state.intAxis)+
 (isRate?sel("int-scale","Error rate scale",[{value:"log",label:"Logarithmic"},{value:"linear",label:"Linear"}],state.intScale):"")+(isRate||intHasGoodputCI(key)?sel("int-ci","95% pointwise intervals",[{value:"show",label:"Show"},{value:"hide",label:"Hide"}],state.intCI?"show":"hide"):"")+
 '</div><p class="note">'+esc(def[2])+' '+(isRate?"Open downward triangles are one-sided upper limits at zero events, not measured rates. Intervals are pointwise, not joint confidence bands.":intHasGoodputCI(key)?"Goodput intervals are Wilson intervals for correct accepted-frame probability, scaled by the finite-burst rate and nominal bandwidth as applicable.":"No confidence bars supplied for this displayed quantity.")+' Axis conversion only relabels tested points, not matched-SNR interpolation. Connectors are reading guides, not new trials.</p><div id="int-plot" class="plot-shell"></div>'+intMetricDetail(p)+intMetricTable(p)+intEngineering(p)+'</section>';
}
function integratedView(){
 const p=intPoint(),ready=p&&state.intPicks.branch;
 return heading("Integrated single-carrier laboratory","Choose a design, follow one real frame from source to receiver, then compare the measured performance of many attempted frames.","Step 1.8 · recorded Python","replay")+
 '<section class="panel int-config"><div class="panel-head"><h2>Configure the experiment</h2>'+btn("int-reset","Start guided setup","","small")+'</div><p>One antenna at each end, uncoded normalized baseband. Select the saved cases below; Python supports additional validated settings and trial budgets.</p>'+intPickControls()+
 (state.intPicks.profile?'<p class="note">'+esc(intProfiles.find(v=>v.id===state.intPicks.profile)?.description||"")+'</p>':"")+
 (ready?intOverview(p):'<p class="note">Complete the remaining choice to open a consistent recorded frame and its performance cohort.</p>')+'</section>'+
 (ready?'<section class="panel int-mode"><div class="actions">'+btn("int-pane","Trace one frame","trace",state.intPane==="trace"?"primary":"",'aria-pressed="'+(state.intPane==="trace")+'"')+btn("int-pane","Compare performance","metrics",state.intPane==="metrics"?"primary":"",'aria-pressed="'+(state.intPane==="metrics")+'"')+'</div></section>'+
 (state.intPane==="trace"?'<section class="panel"><h2>Actual end-to-end signal path</h2><p class="muted">Select a block to see its actual input/output relationship and the signal at that point. This is the first attempted frame of the selected Monte Carlo cohort, not a separately selected illustration.</p>'+intDiagram()+intTraceDetail(p)+'</section>':intMetrics(p))+
 '<section class="panel"><h2>Explore a component</h2><p>Every plot replays saved simulation measurements; the available settings select previously generated experiments. The previous component laboratories remain available separately.</p><div class="actions">'+btn("int-download","Export selected point and exact frame","","primary")+btn("nav","Component laboratories / future systems","system","small")+'<a href="learning/guides/step-1-8.html">Learning guide</a></div><p class="muted">The learning guide explains these results. Browser interactions display recorded results; no new PHY sample is simulated in the browser.</p></section>':"");
}
function intTraceSpec(p){
 const t=p.trace,j=intChosenSym(p),e=p.engineering,b=t.branches[state.intPicks.branch],c=state.intComp;
 const series=(name,a,color,opts={})=>({name,color,points:a.map((v,i)=>({x:i,y:Array.isArray(v)?v[c]:v})),...opts});
 const iq=(name,a,color,opts={})=>({name,color,points:a.map((v,i)=>({x:v[0],y:v[1],label:"Index "+i})),connect:false,...opts});
 const iqSpec=(title,rows)=>({title,xLabel:"Normalized I",yLabel:"Normalized Q",mode:"iq",series:rows});
 const bits=(title,sets)=>({title,xLabel:"Bit index",yLabel:"Bit value",mode:"numeric",bounds:{ymin:-.15,ymax:1.15},series:sets});
 const sample=(title,sets)=>({title,xLabel:"Causal sample index (Fs = "+intTxt(e.sample_rate_hz/1e6)+" MHz)",yLabel:(c?"Q":"I")+" · normalized amplitude",mode:"numeric",series:sets});
 const txFocus=iq("Selected TX reference",[t.tx_symbols[j]],"#125e8a",{pointStyle:"ring",markerRadius:9});
 switch(state.intStage){
 case "source":return bits("Information source · exact payload",[series("Payload bits",t.payload_bits,"#175f9c",{stems:true,connect:false})]);
 case "frame":return bits("Framed bits, including header, CRC and padding",[series("Frame bits",t.frame_bits,"#175f9c",{stems:true,connect:false})]);
 case "map":return iqSpec("Reference constellation and transmitted symbols",[iq("Constellation points",t.constellation.points,"#657b8a",{pointStyle:"ring",markerRadius:5}),iq("Actual TX symbols",t.tx_symbols,"#1c73b4",{markerRadius:3.8}),txFocus]);
 case "up":return sample("Zero insertion · "+p.config.samples_per_symbol+" samples per symbol",[series("Upsampled",t.upsampled,"#1c73b4",{stems:true,connect:false}),{name:"Selected impulse",color:"#b15227",points:[{x:j*p.config.samples_per_symbol,y:t.upsampled[j*p.config.samples_per_symbol][c]}],connect:false,pointStyle:"ring",markerRadius:8}]);
 case "shape":return sample("Pulse-shaped TX record · full finite convolution",[series("RRC-shaped TX",t.tx,"#167d89",{showMarkers:false})]);
 case "awgn":return sample("Identity propagation + complex AWGN",[series("TX desired",t.tx,"#64748b",{showMarkers:false}),series("Noise samples",t.noise,"#a76435",{showMarkers:false}),series("Received",t.rx,"#1c73b4",{showMarkers:false})]);
 case "filter":return sample("Raw matched-filter output",[series("Clean filtered",t.clean_filtered,"#64748b",{showMarkers:false}),series("Filtered noise",t.filtered_noise,"#a76435",{showMarkers:false}),series("Filtered received",t.filtered,"#167d89",{showMarkers:false})]);
 case "sample":return state.intSampleView==="timing"?sample("Receiver decision instants on the actual raw filtered record",[series("Filtered received",t.filtered,"#167d89",{showMarkers:false}),{name:"Decision instants",color:"#b15227",connect:false,points:t.sample_indices.map((idx,i)=>({x:idx,y:t.filtered[idx][c],label:"Symbol "+i})),markerRadius:4.5},{name:"Selected sample",color:"#182f55",connect:false,points:[{x:t.sample_indices[j],y:t.filtered[t.sample_indices[j]][c]}],pointStyle:"ring",markerRadius:9}]):iqSpec("Actual sampled observations vs TX references",[iq("TX reference",t.tx_symbols,"#657b8a",{pointStyle:"ring",markerRadius:5}),iq("Actual observed",t.sampled,"#167d89",{markerRadius:4}),txFocus,iq("Selected observed",[t.sampled[j]],"#b15227",{pointStyle:"ring",markerRadius:8})]);
 case "detect":return bits("Transmitted and recovered mapped frame bits",[series("TX reference",t.frame_bits,"#64748b",{pointStyle:"ring",markerRadius:5,connect:false}),series("Estimated bits",b.bits,"#167d89",{connect:false,markerRadius:3.2}),{name:"Incorrect decisions",color:"#b15227",points:b.bits.flatMap((v,i)=>v===t.frame_bits[i]?[]:[{x:i,y:v}]),connect:false,pointStyle:"ring",markerRadius:7}]);
 case "parse":return bits("Source vs parsed candidate payload",[series("Information source",t.payload_bits,"#64748b",{connect:false,pointStyle:"ring",markerRadius:5}),series("Candidate (not necessarily delivered)",b.parse.candidate_payload||[],"#167d89",{connect:false,markerRadius:3.4}),{name:"Incorrect candidate bits",color:"#b15227",points:(b.parse.candidate_payload||[]).flatMap((v,i)=>v===t.payload_bits[i]?[]:[{x:i,y:v}]),connect:false,pointStyle:"ring",markerRadius:7}]);
 }
}
function intMetricSpec(p){
 const key=state.intMetric,def=intMetricDefs[key],rate=def[1]==="rate",log=rate&&state.intScale==="log",branch=state.intPicks.branch,series=intCurves(p).map(g=>({name:g.name,color:g.color,connect:true,points:g.rows.map(r=>{
 const v=intValue(r,key,branch),x=intX(r);
 if(!rate)return {x,y:v,label:r.id,...(intHasGoodputCI(key)&&state.intCI?intGoodputCI(r,key,branch):{})};
 if(v.errors===0)return {x,y:v.zero_error_upper,marker:"upper",label:"0 / "+v.trials+"; 95% one-sided upper bound"};
 return {x,y:v.estimate,label:v.errors+" / "+v.trials, ...(state.intCI?{lo:log&&v.lower===0?null:v.lower,hi:v.upper}:{})};
 })}));
 const spec={title:def[0]+" versus "+intXLabel(),xLabel:intXLabel(),yLabel:def[0]+(rate?" / upper limit":""),mode:log?"log":"numeric",series};
 if(rate&&!log)spec.bounds={ymin:0,ymax:1.04};
 return spec;
}
function mountIntegratedPlot(){
 const p=intPoint(),element=document.getElementById("int-plot");
 if(!p||!element)return;
 const spec=state.intPane==="trace"?intTraceSpec(p):intMetricSpec(p);
 activePlot=PhyPlot.mount(element,spec);
 if(state.intPlotWindow){activePlot.setWindow(state.intPlotWindow);state.intPlotWindow=null;}
}
function intChange(action,value){
 const k=action.slice(4),p=intPoint();
 if(["profile","mod","db","branch"].includes(k)){
  if(value===""){
   const order=["profile","mod","db","branch"],i=order.indexOf(k);
   state.intPicks=Object.fromEntries(order.slice(0,i).filter(z=>Object.hasOwn(state.intPicks,z)).map(z=>[z,state.intPicks[z]]));
  }else state.intPicks[k]=value;
  if(k!=="branch")state.intSymbol=0;
 }else if(k==="symbol"){
  const n=Number(value);if(!p||!Number.isInteger(n)||n<0||n>=p.trace.tx_symbols.length)return;
  state.intSymbol=n;
  if(activePlot)state.intPlotWindow=activePlot.getWindow();
  render();return;
 }else if(k==="component")state.intComp=Number(value);
 else if(k==="sample-view")state.intSampleView=value;
 else if(k==="metric"&&Object.hasOwn(intMetricDefs,value))state.intMetric=value;
 else if(k==="compare")state.intCompare=value;
 else if(k==="axis")state.intAxis=value;
 else if(k==="scale")state.intScale=value;
 else if(k==="ci")state.intCI=value==="show";
 state.intPlotWindow=null;
 render();
}
function intAction(action,v){
 if(action==="int-reset"){
  state.intPicks={};state.intStage="source";state.intPane="trace";state.intSymbol=0;state.intPlotWindow=null;render();focusId("int-profile",false);
 }else if(action==="int-stage"&&intStages.some(s=>s.id===v)){
  state.intStage=v;state.intPane="trace";state.intPlotWindow=null;render();focusId("int-inspector");
 }else if(action==="int-pane"){
  state.intPane=v;state.intPlotWindow=null;render();
 }else if(action==="int-download"){
  const p=intPoint();if(!p)return;
  const data={point:p,selected_branch:state.intPicks.branch,comparison:{axis:state.intAxis,metric:state.intMetric,points:intViewRows(p).map(r=>({id:r.id,profile_id:r.profile_id,modulation:r.modulation,esn0_db:r.esn0_db,value:intValue(r,state.intMetric,state.intPicks.branch),x:intX(r)}))}};
  const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download=p.id+"-integrated.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
 }
}

/* Route-level loading shares only the model dependencies the workspace needs.
 * Data from unrelated workspaces are evicted when leaving them, limiting heap
 * use during long browsing sessions; HTTP caches can retain the compact files.
 */
const routeDependencies={
 system:[],integrated:["integrated"],framing:["framing","modulation"],
 modulation:["modulation"],pulse:["modulation","pulse"],
 awgn:["modulation","pulse","awgn"],receiver:["modulation","pulse","awgn","receiver"],
 detection:["modulation","pulse","awgn","receiver","detection"],statistics:["statistics"],
 signals:["reference-traces"],performance:[],impairments:[],budget:[],learn:[]
};
const workspaceData=new Set();
let routeTicket=0, pendingRoute=null;
function assignData(name,data){
 switch(name){
  case "framing":FR=data;break;
  case "modulation":MOD=data;break;
  case "pulse":PULSE=data;break;
  case "awgn":AWGN=data;awgnCasesByKey=data?new Map(data.cases.map(c=>[[c.prior_pulse_case_id,c.choices.noise_reference,c.choices.target_db].join("|"),c])):null;break;
  case "receiver":rxStored=data;receiverCache=null;break;
  case "detection":detStored=data;detectionCache=null;break;
  case "statistics":statStored=data;statCache=null;break;
  case "integrated":INT=data;intProfiles=data?data.config.profiles:null;break;
  case "reference-traces":referenceTraces=data;C.traces.length=baseTraceCount;if(data)C.traces.push(...data);break;
 }
 if(data)workspaceData.add(name);else workspaceData.delete(name);
}
function readyRoute(){
 return routeDependencies[state.page].every(k=>workspaceData.has(k));
}
function showLoading(page,error){
 if(activePlot&&activePlot.destroy){activePlot.destroy();activePlot=null;}
 nav.innerHTML=pages.map(([id,label])=>btn("nav",label,id,"",`aria-current="${page===id?"page":"false"}"`)).join("");
 app.removeAttribute("data-ready-route");
 app.setAttribute("aria-busy",error?"false":"true");
 const label=pages.find(v=>v[0]===page)[1];
 app.innerHTML='<section class="panel public-loading"><h1>'+esc(label)+'</h1>'+
  (error?'<p class="note" role="alert">Could not load the saved experiment. '+esc(error.message)+'</p><div class="actions">'+btn("nav","Retry",page,"primary")+'<a href="./learning/index.html">Read the learning guides</a></div>':'<p class="note" role="status">Loading exact saved Python data for this workspace. Other experiments remain unloaded.</p>')+'</section>';
}
function render(){
 const page=state.page, required=routeDependencies[page];
 // Clear unrelated decoded arrays before requesting the next workspace.
 for(const name of [...workspaceData])if(!required.includes(name))assignData(name,null);
 if(readyRoute()){
  pendingRoute=null;
  app.setAttribute("aria-busy","false");
  renderWorkspace();
  app.setAttribute("data-ready-route",page);
  return;
 }
 if(pendingRoute===page)return;
 pendingRoute=page;
 const ticket=++routeTicket;
 showLoading(page);
 const missing=required.filter(k=>!workspaceData.has(k));
 Promise.all(missing.map(name=>window.phyData.load(name).then(data=>[name,data]))).then(values=>{
  if(ticket!==routeTicket||state.page!==page)return;
  for(const [name,data] of values)assignData(name,data);
  pendingRoute=null;
  render();
 }).catch(error=>{
  if(ticket!==routeTicket||state.page!==page)return;
  pendingRoute=null;
  showLoading(page,error);
 });
}

function renderWorkspace(){
 if(activePlot&&activePlot.destroy){activePlot.destroy();activePlot=null;}
 nav.innerHTML=pages.map(([id,label])=>btn("nav",label,id,"",`aria-current="${state.page===id?"page":"false"}"`)).join("");
 app.innerHTML=({system,integrated:integratedView,framing:framingView,modulation:modulationView,pulse:pulseView,awgn:awgnView,receiver:rxView,detection:detView,statistics:statView,signals:signalView,performance:perf,impairments:imp,budget,learn})[state.page]();
 if(state.page==="integrated")mountIntegratedPlot();
 if(state.page==="signals")mountSignalPlot();
 if(state.page==="framing")mountFramingPlot();
 if(state.page==="modulation")mountModulationPlot();
 if(state.page==="pulse")mountPulsePlot();
 if(state.page==="awgn")mountAwgnPlot();
 if(state.page==="receiver")mountReceiverPlot();
 if(state.page==="detection")mountDetectionPlot();
 if(state.page==="statistics")mountStatPlot();
 if(state.page==="performance")mountPerformancePlot();
}
document.addEventListener("click",event=>{
 const b=event.target.closest("[data-action]");if(!b||b.disabled)return;
 const a=b.dataset.action,v=b.dataset.value,p=prof(),d=draft();
 if(a==="nav"){navTo(v);return;}
 if(a.startsWith("int-")){intAction(a,v);return;} 
 if(a==="det-open"){state.detBit=0;state.detChart="constellation";state.detPlotWindow=null;state.detSettings=false;navTo("detection");return;}
 if(a==="det-settings"){state.detSettings=!state.detSettings;render();return;}
 if(a==="det-download"){downloadDetection();return;}
 if(a==="stat-open"){openStatsFromDetection();return;}
 if(a==="stat-download"){downloadStatSweep();return;}
 if(a==="rx-open"){state.rxMode="follow";rxReset();state.rxSymbol=state.awgnSymbol;state.rxChart="eye";navTo("receiver");return;}
 if(a==="rx-mode"){state.rxMode=v;rxReset();render();return;}
 if(a==="rx-download"){downloadReceiver();return;}
 if(a==="awgn-open"){state.awgnMode="follow";resetAwgnSelection();state.awgnSymbol=state.pulseSymbol;state.awgnSample=pulseCase()?pulseSampleIndex(pulseCase()):null;state.awgnChart="constellation";navTo("awgn");return;}
 if(a==="awgn-mode"){state.awgnMode=v;resetAwgnSelection();render();return;}
 if(a==="awgn-step"){const p=awgnPrior();if(p){saveAwgnWindow();state.awgnSample=Math.max(0,Math.min(p.shaped_samples.length-1,awgnIndex(p)+Number(v)));render();}return;}
 if(a==="awgn-center"){saveAwgnWindow();state.awgnSample=null;render();return;}
 if(a==="awgn-download"){downloadAwgn();return;}
 if(a==="pulse-open"){state.pulseMode="frame";resetPulseView();const c=modCase();state.pulseConfig=!c;if(c)state.pulseSymbol=state.modIndex;navTo("pulse");return;}
 if(a==="pulse-mode"){if(["frame","design"].includes(v)){state.pulseMode=v;resetPulseView();render();}return;}
 if(a==="pulse-config"){state.pulseConfig=!state.pulseConfig;render();return;}
 if(a==="pulse-isi-demo"){state.pulseMode="design";state.pulseChoices={modulation:"64-QAM",samples_per_symbol:8,rolloff:.25,span_symbols:4};resetPulseView();state.pulseChart="constellation";render();return;}
 if(a==="pulse-sample-step"){const c=pulseCase();if(c){savePulseWindow();state.pulseSample=Math.max(0,Math.min(c.shaped_samples.length-1,pulseSampleIndex(c)+Number(v)));render();}return;}
 if(a==="pulse-center"){savePulseWindow();state.pulseSample=null;render();return;}
 if(a==="pulse-download"){downloadPulse();return;}
 if(a==="mod-open"){const c=frameCase();resetMod();if(c)state.modIndex=Math.floor(state.frameIndex/c.statistics.bits_per_symbol);state.modConfig=!c;navTo("modulation");return;}
 if(a==="mod-config"){state.modConfig=!state.modConfig;render();return;}
 if(a==="mod-offset"){const c=modCase();if(c){saveModWindow();state.modOffset=state.modIndex;render();}return;}
 if(a==="mod-clear"){saveModWindow();state.modOffset=null;render();return;}
 if(a==="mod-download"){downloadModulation();return;}
 if(a==="framing-reset"){state.framePicks={};state.frameIndex=0;state.frameFlip=null;state.framePlotWindow=null;resetMod();resetPulseView();state.modConfig=true;state.pulseConfig=true;render();return;}
 if(a==="framing-bit"){selectFrameBit(Number(v));return;}
 if(a==="framing-flip"){if(frameCase()){if(activePlot)state.framePlotWindow=activePlot.getWindow();state.frameFlip=state.frameIndex;render();}return;}
 if(a==="framing-clear"){if(activePlot)state.framePlotWindow=activePlot.getWindow();state.frameFlip=null;render();return;}
 if(a==="framing-download"){downloadFraming();return;}
 if(a==="load-reference"){loadReference();return;}
 if(a==="open-case"){const [stage,port]=v.split("|");openCase(stage,port);return;}
 if(a==="scroll"){focusId(v);return;}
 if(a==="block"){state.block=v;render();focusId("block-inspector");return;}
 if(a==="mode"){d.mode=v;state.notice="";render();return;}
 if(a==="choose"){const [i,val]=v.split("|");choose(Number(i),val);return;}
 if(a==="edit"){d.picks=prefix(p,d.picks,Number(v));d.reviewed=false;state.notice="Later choices cleared so you can make a new compatible selection.";render();focusId(d.mode==="guided"?"guided-question":`adv-${v}`);return;}
 if(a==="defaults"){d.picks={...p.default_choices};d.reviewed=true;state.notice="Canonical preset defaults restored.";render();focusId("config-review",false);return;}
 if(a==="clear"){d.picks={};d.reviewed=false;state.notice="";render();focusId(d.mode==="guided"?"guided-question":"adv-0");return;}
 if(a==="tracestage"){state.traceStage=v;state.port=isRefCapture()?"output:out":"compare";state.antenna=0;state.window="valid";state.arrayStart=null;render();return;}
 if(a==="bit-step"){state.bit=Math.max(0,Math.min(capture().trace.scenario.frame.payload_bits-1,state.bit+Number(v)));state.arrayStart=null;render();return;}
 if(a==="array-follow"){state.arrayStart=null;render();return;}
 if(a==="array-step"){const primary=selectedSignals().pair[0]?.sig;if(primary){const [lo]=displayBounds(primary);state.arrayStart=lo+Number(v)*state.arraySize;render();}return;}
 if(a==="download"&&complete()){
 const leaf=preview(),blob=new Blob([JSON.stringify(leaf.configuration,null,2)+"\n"],{type:"application/json"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=p.id+"-"+leaf.scenario_id.slice(0,8)+".json";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);return;}
});
document.addEventListener("change",event=>{
 const e=event.target,a=e.dataset?.change;if(!a)return;
 const v=e.value;
 if(a.startsWith("int-")){intChange(a,v);return;}
 if(a.startsWith("stat-")){handleStatChange(a,v);return;}
 if(a==="det-symbol"){const s=detSelected(),i=Number(v);if(s&&Number.isInteger(i)&&i>=0&&i<s.p.mapped_symbols.length){detKeepWindow();state.rxSymbol=i;render();}return;}
 if(a==="det-bit"){const s=detSelected(),i=Number(v);if(s&&Number.isInteger(i)&&i>=0&&i<s.k){state.detBit=i;state.detPlotWindow=null;render();}return;}
 if(a==="det-chart"){state.detChart=v;state.detPlotWindow=null;render();return;}
 if(a==="det-branch"){detKeepWindow();state.detBranch=v;render();return;}
 if(a==="det-probe-mod"){state.detProbeMod=v;state.detProbeBit=0;state.detPlotWindow=null;render();return;}
 if(a==="det-probe-db"){state.detProbeDb=Number(v);state.detPlotWindow=null;render();return;}
 if(a==="det-probe-q"){state.detProbeQ=Number(v);state.detPlotWindow=null;render();return;}
 if(a==="det-probe-bit"){state.detProbeBit=Number(v);state.detPlotWindow=null;render();return;}
 if(a.startsWith("rx-")&&state.page==="detection")state.detPlotWindow=null;
 if(a==="rx-mod"){state.rxMod=v;rxReset();render();return;}
 if(a==="rx-l"){state.rxL=Number(v);rxReset();render();return;}
 if(a==="rx-db"){state.rxDb=Number(v);state.rxPlotWindow=null;render();return;}
 if(a==="rx-filter"){state.rxFilter=v;state.rxPlotWindow=null;render();return;}
 if(a==="rx-offset"){state.rxOffset=Number(v);state.rxPlotWindow=null;render();return;}
 if(a==="rx-symbol"){const s=rxSelected(),i=Number(v);if(s&&i>=0&&i<s.p.mapped_symbols.length){rxKeepWindow();state.rxSymbol=i;render();}return;}
 if(a==="rx-component"){state.rxComponent=Number(v);state.rxPlotWindow=null;render();return;}
 if(a==="rx-chart"){state.rxChart=v;state.rxPlotWindow=null;render();return;}
 if(a==="awgn-mod"){state.awgnMod=v;resetAwgnSelection();render();return;}
 if(a==="awgn-l"){state.awgnL=Number(v);resetAwgnSelection();render();return;}
 if(a==="awgn-ref"){state.awgnRef=v;state.awgnPlotWindow=null;render();return;}
 if(a==="awgn-db"){state.awgnDb=Number(v);state.awgnPlotWindow=null;render();return;}
 if(a==="awgn-chart"){state.awgnChart=v;state.awgnPlotWindow=null;render();return;}
 if(a==="awgn-component"){state.awgnComponent=Number(v);state.awgnPlotWindow=null;render();return;}
 if(a==="awgn-symbol"){const p=awgnPrior(),i=Number(v);if(p&&Number.isInteger(i)&&i>=0&&i<p.mapped_symbols.length){saveAwgnWindow();state.awgnSymbol=i;state.awgnSample=null;render();}return;}
 if(a==="awgn-sample"){const p=awgnPrior(),i=Number(v);if(p&&v!==""&&Number.isInteger(i)&&i>=0&&i<p.shaped_samples.length){saveAwgnWindow();state.awgnSample=i;render();}else if(p){e.value=awgnIndex(p);document.getElementById("awgn-index-note").textContent="Enter a valid integer sample index. The previous selection was restored.";}return;}
 if(a.startsWith("framing-")){
  const key=a.slice(8),idx=framingSteps.findIndex(s=>s.key===key);if(idx<0)return;
  const val=key==="payload"?Number(v):v;if(!framingSteps[idx].options.some(o=>o[0]===val))return;
  const next={};for(const q of framingSteps.slice(0,idx))if(state.framePicks[q.key]!==undefined)next[q.key]=state.framePicks[q.key];next[key]=val;
  state.framePicks=next;state.frameIndex=0;state.frameFlip=null;state.framePlotWindow=null;resetMod();resetPulseView();if(modCase()){state.modConfig=false;state.pulseConfig=false;}render();return;
 }
 if(a==="framingindex"){const n=Number(v),c=frameCase();if(v!==""&&Number.isInteger(n)&&n>=0&&n<c.frame_bits.length){selectFrameBit(n);}else{e.value=state.frameIndex;const msg=document.getElementById("framing-index-note");if(msg)msg.textContent="Invalid index; restored the previously selected bit. Select a valid index before injecting.";document.querySelector('[data-action="framing-flip"]')?.setAttribute("disabled","");}return;}
 if(a==="mod-symbol"){const c=modCase(),i=Number(v);if(c&&Number.isInteger(i)&&i>=0&&i<c.mapped_symbols.length){saveModWindow();state.modIndex=i;state.modOffset=null;render();}return;}
 if(a==="mod-chart"){if(["constellation","sequence"].includes(v)){state.modChart=v;state.modPlotWindow=null;render();}return;}
 if(a.startsWith("pulse-choice-")){const key=a.slice(13),options=pulseChoiceOptions[key],val=key==="modulation"?v:Number(v);if(options&&options.some(o=>o[0]===val)){state.pulseChoices={...state.pulseChoices,[key]:val};resetPulseView();render();}return;}
 if(a==="pulse-symbol"){const c=pulseCase(),i=Number(v);if(c&&Number.isInteger(i)&&i>=0&&i<c.mapped_symbols.length){savePulseWindow();state.pulseSymbol=i;state.pulseSample=null;render();}return;}
 if(a==="pulse-sample"){const c=pulseCase(),i=Number(v);if(c&&v!==""&&Number.isInteger(i)&&i>=0&&i<c.shaped_samples.length){savePulseWindow();state.pulseSample=i;render();}else if(c){e.value=pulseSampleIndex(c);document.getElementById("pulse-index-note").textContent="Enter a valid integer sample index. The previous selection was restored."; }return;}
 if(a==="pulse-chart"){if(pulseChartOptions.some(o=>o.value===v)){state.pulseChart=v;state.pulsePlotWindow=null;render();}return;}
 if(a==="profile"){profileChange(v);return;}
 if(a==="advanced"){if(v)choose(Number(e.dataset.index),v);else{const p=prof();draft().picks=prefix(p,draft().picks,Number(e.dataset.index));draft().reviewed=false;render();}return;}
 if(a==="capture"){state.capture=v;state.traceStage=capture().trace.stages[0].stage_id;state.port=isRefCapture()?"output:out":"compare";state.window="valid";state.antenna=0;state.bit=0;state.arrayStart=null;}
 else if(a==="port"){state.port=v;state.antenna=0;state.window="valid";state.arrayStart=null;}
 else if(a==="antenna")state.antenna=Number(v);
 else if(a==="window"){state.window=v;state.arrayStart=null;}
 else if(a==="inspectbit"){const n=Number(v);if(Number.isInteger(n)&&v!==""&&n>=0&&n<capture().trace.scenario.frame.payload_bits){state.bit=n;state.arrayStart=null;}else{e.value=state.bit;return;}}
 else if(a==="arraysize"){state.arraySize=Number(v);state.arrayStart=null;}
 else if(a==="arraystart"){const n=Number(v);if(Number.isInteger(n)&&v!==""){state.arrayStart=n;}else{e.value=displayBounds(selectedSignals().pair[0].sig)[0];return;}}
 else if(a==="symbolview")state.symbolView=v;
 else if(a==="perfsource"){state.perfSource=v;if(v==="isolated"&&state.perfMetric==="snr")state.perfMetric="ber";} else if(a==="perfmetric")state.perfMetric=v;
 else if(a==="perfpoint"){state.perfPoint=Number(v);const point=bench().points.find(p=>p.ebn0_db===state.perfPoint);document.getElementById("perf-details").innerHTML=performanceDetails(point);return;}
 else if(a==="imp")state.imp=v;
 render();
});
window.addEventListener("hashchange",()=>{const page=location.hash.slice(1)||"system";if(pages.some(p=>p[0]===page)&&state.page!==page){state.page=page;state.notice="";render();}});
const initial=location.hash.slice(1);if(pages.some(p=>p[0]===initial))state.page=initial;
render();
app.addEventListener("input",event=>{const e=event.target;if(e.id!=="framingindex")return;const n=Number(e.value),c=frameCase();const valid=e.value!==""&&Number.isInteger(n)&&n>=0&&n<c.frame_bits.length;const btn=app.querySelector('[data-action="framing-flip"]');if(btn)btn.disabled=!valid;const msg=document.getElementById("framing-index-note");if(msg)msg.textContent=valid?"":"Enter an integer from 0 to "+(c.frame_bits.length-1)+".";});
})();
