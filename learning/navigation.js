/* Learning navigation only. No simulation, data payload, or private source. */
(() => {
  "use strict";
  const catalog = document.querySelector(".guide-catalog");
  if (catalog) {
    const form = document.getElementById("guide-filters");
    const query = document.getElementById("guide-search");
    const phase = document.getElementById("guide-phase");
    const reset = document.getElementById("guide-reset");
    const status = document.getElementById("guide-search-status");
    const groups = [...catalog.querySelectorAll(".guide-phase")];
    // Topic aliases help learners find established steps using common engineering terms.
    const aliases = {
      "0.1":"scenario configuration parameters", "0.2":"signal waveform frame samples bits",
      "0.3":"interfaces transmitter receiver channel", "0.4":"trace signal path", "0.5":"BER PER EVM metrics",
      "0.6":"interface user configuration", "0.7":"end to end",
      "1.1":"payload bits crc header", "1.2":"constellation Gray BPSK QPSK QAM mapping",
      "1.3":"RRC symbol oversampling waveform", "1.4":"noise SNR Es/N0 Eb/N0 Gaussian",
      "1.5":"matched filter timing samples", "1.6":"demapper decisions recovery", "1.7":"BER SER PER error rates",
      "1.8":"beginner start end-to-end connected signal laboratory",
      "2.1":"watts dBm calibration", "2.2":"Friis path loss range", "2.3":"link budget EIRP gain",
      "2.4":"thermal noise noise figure sensitivity margin", "2.5":"Rayleigh Rician fading",
      "2.6":"multipath channel taps delay spread", "2.7":"Doppler mobility temporal correlation",
      "2.8":"outage reliability coverage", "2.9":"physical link integrated",
      "3.1":"DAC sampling quantization", "3.2":"RF mixer conversion", "3.3":"PA nonlinearity PAPR ACLR",
      "3.4":"gain cascaded noise figure Friis", "3.5":"IQ imbalance CFO carrier frequency offset phase noise",
      "3.6":"AGC ADC quantization", "3.7":"RF front end",
      "4.1":"FFT IFFT subcarrier multicarrier orthogonality", "4.2":"CP cyclic prefix ISI ICI",
      "4.3":"ZF MMSE equalizer", "4.4":"pilots CSI LS LMMSE estimation",
      "4.5":"RF impairment CFO phase noise", "4.6":"integrated OFDM",
      "5.1":"timing acquisition synchronization FFT window", "5.2":"CFO carrier frequency offset",
      "5.3":"sampling clock offset SCO fractional timing", "5.4":"acquisition tracking feedback",
      "5.5":"synchronization capstone",
      "6.1":"CRC Hamming linear block code error detection", "6.2":"convolutional encoder trellis Viterbi",
      "6.3":"soft decision LLR likelihood Viterbi", "6.4":"interleaving bursts resilience",
      "6.5":"LDPC parity check iterative belief propagation", "6.6":"polar coding successive cancellation",
      "6.7":"adaptive MCS coded OFDM modulation coding",
      "7.1":"SIMO MRC EGC diversity", "7.2":"spatial antenna correlation",
      "7.3":"CSI selection antenna estimation", "7.4":"MISO Alamouti STBC",
      "7.5":"beamforming TX selection", "7.6":"MIMO spatial multiplexing MMSE ZF",
      "7.7":"MIMO OFDM pilot training CP MMSE ZF channel"
    };
    const normal = value => String(value).toLocaleLowerCase().normalize("NFKD")
      .replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9.]+/g," ").trim();
    const cards = groups.map(group => {
      const title = group.querySelector("h2").textContent;
      return [...group.querySelectorAll(".tile")].map(card => {
        const heading = card.querySelector("h3").textContent;
        const step = heading.match(/^\d+\.\d+/)?.[0] || "";
        return { card, step, search:normal(heading+" "+title+" "+(aliases[step]||"")), topic:normal(heading+" "+(aliases[step]||"")) };
      });
    });
    let previousActive = false;
    const historyKey="wirelessPhyGuideFilters";
    // Each catalog history entry remembers its own filters, not the whole session.
    // This also repairs browsers that restore form values separately from the DOM.
    function remember() {
      try {
        const old=history.state && typeof history.state==="object" ? history.state : {};
        history.replaceState({...old,[historyKey]:{query:query.value,phase:phase.value}},"");
      } catch (_) { /* file/offline privacy limits must not prevent browsing */ }
    }
    function restore() {
      try {
        const stored=history.state?.[historyKey];
        if(!stored || typeof stored.query!=="string" || ![...phase.options].some(o=>o.value===stored.phase))return;
        query.value=stored.query;phase.value=stored.phase;
      } catch (_) {}
    }
    function update() {
      const raw=query.value;
      const steps=[...raw.matchAll(/\b(?:step\s+)?(\d+\.\d+)\b/gi)].map(m=>m[1]);
      const phases=[...raw.matchAll(/\bphase\s+(\d+)\b/gi)].map(m=>m[1]);
      const terms=normal(raw.replace(/\b(?:step\s+)?\d+\.\d+\b/gi," ").replace(/\bphase\s+\d+\b/gi," ")).split(/\s+/).filter(Boolean);
      const selected = phase.value;
      const active = !!raw.trim() || selected!=="all";
      let total=0;
      groups.forEach((group,i) => {
        const eligible = (selected==="all" || selected===group.dataset.phase)&&(!phases.length||phases.includes(group.dataset.phase));
        let count=0;
        for (const entry of cards[i]) {
          const match=eligible && (!steps.length||steps.includes(entry.step)) && terms.every(term => ((steps.length||phases.length||selected!=="all")?entry.topic:entry.search).includes(term));
          entry.card.hidden=!match;
          if(match)count++;
        }
        group.hidden=count===0;
        group.querySelector(".guide-count").textContent=count+(count===1?" guide":" guides");
        if(active)group.open=count>0;
        else if(previousActive)group.open=group.dataset.phase==="1";
        total+=count;
      });
      previousActive=active;
      status.textContent=total
        ? `${total} guide${total===1?"":"s"}${active?(total===1?" matches your filters.":" match your filters."):" across 8 phases. Open any phase to browse."}`
        : "No guides match. Try another topic or clear the filters.";
      remember();
    }
    form.hidden=false;
    status.hidden=false;
    query.addEventListener("input",update);
    phase.addEventListener("change",update);
    form.addEventListener("submit",e=>{e.preventDefault();update()});
    reset.addEventListener("click",()=>{query.value="";phase.value="all";update();query.focus()});
    restore();
    update();
    window.addEventListener("pageshow",()=>{
      restore();update();
      // Some engines restore native search fields just after pageshow.
      // Defer one reconciliation; any meanwhile user edit updates the same entry.
      setTimeout(()=>{restore();update()},100);
    });
    return;
  }

  // Extend the existing bottom pager only where the next/previous guide is missing.
  // Historical pager links and prerequisite links remain unchanged.
  const currentStep=location.pathname.match(/step-(\d+)-(\d+)\.html$/);
  if(currentStep) {
    const sequence=[7,8,9,7,6,5,7,7].flatMap((count,phase)=>
      Array.from({length:count},(_,index)=>[phase,index+1]));
    const at=sequence.findIndex(([p,s])=>p===Number(currentStep[1])&&s===Number(currentStep[2]));
    if(at>=0) {
      let pager=document.querySelector("main .pager");
      const target=document.querySelector("main article:last-of-type")||document.querySelector("main");
      if(!pager&&target) {
        pager=document.createElement("nav");pager.className="pager";
        pager.setAttribute("aria-label","Learning guide sequence");target.append(pager);
      }
      if(pager) {
        function addNeighbor(pair,previous) {
          if(!pair)return;
          const [p,s]=pair;
          const path=`step-${p}-${s}.html`;
          if([...pager.querySelectorAll("a[href]")].some(a=>a.getAttribute("href")===path))return;
          const link=document.createElement("a");link.href=path;
          link.rel=previous?"prev":"next";
          link.textContent=previous?`← Previous guide · ${p}.${s}`:`Next guide · ${p}.${s} →`;
          previous?pager.prepend(link):pager.append(link);
        }
        addNeighbor(sequence[at-1],true);addNeighbor(sequence[at+1],false);
      }
    }
  }

  // Only a guide reached from a matching workspace can restore that session.
  // The simulator validates, consumes and restores the pending state itself.
  let pending;
  try { pending=JSON.parse(sessionStorage.getItem("wireless-phy-guide-resume-v1")||"null"); }
  catch (_) { return; }
  if (!pending || typeof pending.route!=="string") return;
  const route=pending.route.replace(/^#/,"");
  if(!route) return;
  const simulator=new URL("../../index.html",location.href);
  const links=[...document.querySelectorAll("main a[href]")];
  const matching=links.filter(link=>{
    let dest;
    try{dest=new URL(link.getAttribute("href"),location.href)}catch(_){return false}
    return dest.origin===simulator.origin && dest.pathname===simulator.pathname && dest.hash==="#"+route;
  });
  matching.forEach(link=>{
    // Preserve every static destination and only add a return marker to the matching workspace.
    const dest=new URL(link.getAttribute("href"),location.href);
    dest.searchParams.set("resume","guide");
    // Relative links remain compatible with repositories and offline HTTP review.
    link.href="../../index.html"+dest.search+dest.hash;
    if(link.classList.contains("button")) link.textContent="Return to my experiment";
  });
})();
