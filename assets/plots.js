/* Wireless PHY Lab: reusable, local SVG scientific plots (Step 0.6).
 * No external runtime, no data substitutions, no execution of PHY algorithms.
 * PhyPlot.mount(container, spec) -> {setWindow, getWindow, reset, setExpanded, destroy}.
 * mode "log" means logarithmic Y with strictly positive actual data/limits.
 */
(function (global) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const PALETTE = ["#167D89", "#BA682E", "#6456A3", "#AE4058", "#256BAD", "#6B803E", "#516C86"];
  const LOG_MIN = Math.log10(Number.MIN_VALUE);
  const LOG_MAX = Math.log10(Number.MAX_VALUE);
  const controllers = new WeakMap();
  let serial = 0;
  const finite = (x) => typeof x === "number" && Number.isFinite(x);
  const text = (v, fallback = "") => typeof v === "string" ? v : fallback;
  const positive = (v) => finite(v) && v > 0;
  function power10(v) {
    if (v <= LOG_MIN) return Number.MIN_VALUE;
    if (v >= LOG_MAX) return Number.MAX_VALUE;
    return Math.pow(10, v);
  }
  function requireRange(min, max, label) {
    if (!finite(min) || !finite(max) || max <= min || !finite(max - min)) throw new Error(label + " limits must be finite, with maximum greater than minimum.");
  }
  function fmt(v, digits = 6) {
    if (!finite(v)) return "Unavailable";
    if (v === 0) return "0";
    const a = Math.abs(v);
    const n = Math.max(1, Math.min(16, digits));
    if (a < 0.001 || a >= 100000) return v.toExponential(n - 1).replace(/(\.\d*?[1-9])0+e/, "$1e").replace(/\.0+e/, "e").replace("e+", "e");
    return Number(v.toPrecision(n)).toString();
  }
  function extent(lo, hi, log) {
    if (!finite(lo) || !finite(hi)) return log ? [-1, 1] : [-1, 1];
    if (lo === hi) {
      const delta = log ? 0.5 : (lo === 0 ? 0.5 : Math.abs(lo) * 0.08 || Number.MIN_VALUE);
      lo -= delta; hi += delta;
    } else {
      const span = hi - lo;
      if (!finite(span)) throw new Error("Plot data range is too large to represent safely.");
      const delta = span * (log ? 0.035 : 0.055);
      const l = lo - delta, h = hi + delta;
      if (finite(l)) lo = l;
      if (finite(h)) hi = h;
    }
    if (log) { lo = Math.max(LOG_MIN, lo); hi = Math.min(LOG_MAX, hi); }
    requireRange(lo, hi, log ? "Log-axis" : "Axis");
    return [lo, hi];
  }
  function normalizeSpec(spec) {
    if (!spec || typeof spec !== "object" || !Array.isArray(spec.series)) throw new Error("Plot requires a series array.");
    const mode = spec.mode || "numeric";
    if (!["numeric", "iq", "log"].includes(mode)) throw new Error("Unsupported plot mode.");
    const log = mode === "log";
    let bad = 0, badLog = 0, badError = 0, logError = 0, stemsSkipped = 0, total = 0;
    const series = spec.series.map((s, i) => {
      if (!s || !Array.isArray(s.points)) throw new Error("Every plot series requires a points array.");
      const color = typeof s.color === "string" && (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s.color) || /^[a-zA-Z]{3,20}$/.test(s.color)) ? s.color : PALETTE[i % PALETTE.length];
      let stems = s.stems === true;
      if (stems && log) { stems = false; stemsSkipped++; }
      const points = s.points.map((p) => {
        total++;
        if (!p || !finite(p.x) || !finite(p.y)) { bad++; return null; }
        if (log && p.y <= 0) { badLog++; return null; }
        let lo = null, hi = null;
        if (p.lo !== undefined && p.lo !== null) {
          if (!finite(p.lo) || p.lo > p.y) badError++;
          else if (log && p.lo <= 0) logError++;
          else lo = p.lo;
        }
        if (p.hi !== undefined && p.hi !== null) {
          if (!finite(p.hi) || p.hi < p.y) badError++;
          else if (log && p.hi <= 0) logError++;
          else hi = p.hi;
        }
        return {x:p.x, y:p.y, z:log ? Math.log10(p.y) : p.y,
                lo, hi, lz:lo == null ? null : (log ? Math.log10(lo) : lo),
                hz:hi == null ? null : (log ? Math.log10(hi) : hi),
                marker:p.marker === "upper" ? "upper" : "point", label:text(p.label)};
      });
      return {name:text(s.name, "Series " + (i + 1)), color, points,legendGroup:text(s.legendGroup,""),opacity:finite(s.opacity)?Math.max(.05,Math.min(1,s.opacity)):1,
              connect: typeof s.connect === "boolean" ? s.connect : mode !== "iq", stems, pointStyle:["ring","cross"].includes(s.pointStyle)?s.pointStyle:"normal", markerRadius:finite(s.markerRadius)?Math.max(2,Math.min(12,s.markerRadius)):null,showMarkers:s.showMarkers!==false||s.connect===false,dash:s.dash===true};
    });
    let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity, valid = 0;
    let hasUpper = false;
    for (const s of series) for (const p of s.points) {
      if (p === null) continue;
      valid++;
      xmin = Math.min(xmin, p.x); xmax = Math.max(xmax, p.x);
      ymin = Math.min(ymin, p.z, p.lz == null ? p.z : p.lz);
      ymax = Math.max(ymax, p.z, p.hz == null ? p.z : p.hz);
      if (s.stems) { ymin = Math.min(ymin, 0); ymax = Math.max(ymax, 0); }
      if (p.marker === "upper") hasUpper = true;
    }
    const xextent = extent(xmin, xmax, false), yextent = extent(ymin, ymax, log);
    const result = {
      title:text(spec.title, "Scientific plot"), caption:text(spec.caption), xLabel:text(spec.xLabel, "X"), yLabel:text(spec.yLabel, "Y"),
      mode, log, series, valid, total, bad, badLog, badError, logError, stemsSkipped, hasUpper,
      decisionBoundaries:{x:mode==="iq"&&Array.isArray(spec.decisionBoundaries?.x)?spec.decisionBoundaries.x.filter(finite):[],y:mode==="iq"&&Array.isArray(spec.decisionBoundaries?.y)?spec.decisionBoundaries.y.filter(finite):[]},
      defaultWindow:{xmin:xextent[0], xmax:xextent[1], zmin:yextent[0], zmax:yextent[1]}
    };
    if (spec.bounds != null) {
      if (!spec.bounds || typeof spec.bounds !== "object") throw new Error("Plot bounds must be an object.");
      const raw = actualWindow(result.defaultWindow, log);
      for (const key of ["xmin","xmax","ymin","ymax"]) if (spec.bounds[key] !== undefined) raw[key] = spec.bounds[key];
      result.defaultWindow = internalWindow(raw, log);
    }
    return result;
  }
  function actualWindow(w, log) { return {xmin:w.xmin, xmax:w.xmax, ymin:log ? power10(w.zmin) : w.zmin, ymax:log ? power10(w.zmax) : w.zmax}; }
  function internalWindow(w, log) {
    if (!w || typeof w !== "object") throw new Error("Provide X and Y minimum and maximum.");
    requireRange(w.xmin,w.xmax,"X");
    if (log) {
      if (!positive(w.ymin) || !positive(w.ymax) || w.ymin >= w.ymax) throw new Error("Log Y limits must be strictly positive with maximum greater than minimum.");
      const zmin=Math.log10(w.ymin), zmax=Math.log10(w.ymax);
      requireRange(zmin,zmax,"Log Y");
      return {xmin:w.xmin,xmax:w.xmax,zmin,zmax};
    }
    requireRange(w.ymin,w.ymax,"Y");
    return {xmin:w.xmin,xmax:w.xmax,zmin:w.ymin,zmax:w.ymax};
  }
  function validateInternal(w, log) {
    requireRange(w.xmin,w.xmax,"X"); requireRange(w.zmin,w.zmax,"Y");
    if (log && (w.zmin < LOG_MIN || w.zmax > LOG_MAX || power10(w.zmin) >= power10(w.zmax))) throw new Error("This log Y window exceeds finite positive number limits.");
    return w;
  }
  function linearTicks(lo,hi,count) {
    requireRange(lo,hi,"Tick");
    const span=hi-lo, approx=span/Math.max(1,count-1);
    if (!finite(approx) || approx <= 0) return [lo,hi];
    const base=Math.pow(10,Math.floor(Math.log10(approx)));
    if (!finite(base) || base <= 0) return [lo,hi];
    const m=approx/base;
    const step=(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*base;
    if (!finite(step) || step<=0) return [lo,hi];
    const first=Math.ceil(lo/step)*step, ticks=[];
    for (let i=0;i<80;i++) {
      const v=first+i*step;
      if (!finite(v) || v > hi + Math.abs(step)*1e-10 || (i && v<=ticks[ticks.length-1])) break;
      if (v >= lo - Math.abs(step)*1e-10 && v<=hi + Math.abs(step)*1e-10) ticks.push(Math.abs(v)<Math.abs(step)*1e-12 ? 0 : Math.min(hi,Math.max(lo,v)));
    }
    return ticks.length>=2 ? [...new Set(ticks)] : [lo,hi];
  }
  function yTicks(zmin,zmax,count,log) {
    if (!log) return linearTicks(zmin,zmax,count);
    const span=zmax-zmin, step=Math.max(1,Math.ceil(span/Math.max(1,count-1))), ticks=[];
    if (span>=1) {
      const first=Math.ceil(zmin/step)*step;
      for(let z=first; z<=zmax && ticks.length<80; z+=step) ticks.push(z);
    }
    return ticks.length>=2 ? ticks : linearTicks(zmin,zmax,count);
  }
  function precisionFor(ticks) {
    let gap=Infinity, max=0;
    for(let i=0;i<ticks.length;i++) {max=Math.max(max,Math.abs(ticks[i])); if(i)gap=Math.min(gap,Math.abs(ticks[i]-ticks[i-1]));}
    if (!positive(gap) || max===0) return 6;
    return Math.max(5,Math.min(16,Math.ceil(Math.log10(max/gap))+3));
  }
  function geometry(width,height,w,mode,margins={left:width<440?61:77,right:18,top:17,bottom:55}) {
    const avw=Math.max(1,width-margins.left-margins.right), avh=Math.max(1,height-margins.top-margins.bottom);
    if(mode!=="iq") return {x:margins.left,y:margins.top,w:avw,h:avh};
    const dx=w.xmax-w.xmin,dy=w.zmax-w.zmin;
    // Equal data-unit scale, preserving requested bounds. Letterbox instead of
    // stretching I and Q or silently changing either data-domain limit.
    const ratio=dx/dy;
    let pw=avw,ph=avh;
    if (ratio>=avw/avh) ph=Math.max(Number.MIN_VALUE,avw/ratio);
    else pw=Math.max(Number.MIN_VALUE,avh*ratio);
    return {x:margins.left+(avw-pw)/2,y:margins.top+(avh-ph)/2,w:pw,h:ph};
  }
  function node(tag,cls,value) { const n=document.createElement(tag); if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n; }
  function svgNode(tag,attrs,value) { const n=document.createElementNS(NS,tag); for(const [key,v] of Object.entries(attrs||{}))if(v!==undefined&&v!==null)n.setAttribute(key,String(v)); if(value!==undefined)n.textContent=value;return n; }
  const append=(p,...children)=>{for(const n of children)p.appendChild(n);return p;};
  // Use the actual SVG font metrics. Keep captions in the original data plot,
  // wrap rather than abbreviate scientific terms/units, and reserve label space
  // before computing the coordinate transform. On narrow plots the Y caption
  // sits horizontally above the frame, not clipped beside it.
  function plotLayout(svg,width,requestedHeight,w,data) {
    const measuring=svgNode("text",{visibility:"hidden","aria-hidden":"true"});
    svg.appendChild(measuring);
    const cache=new Map();
    const measure=(value,cls)=>{
      const key=cls+"|"+value;
      if(cache.has(key))return cache.get(key);
      measuring.setAttribute("class",cls);measuring.textContent=value;
      const length=measuring.getComputedTextLength?.()||value.length*(cls==="phy-axis-label"?7:6.4);
      cache.set(key,length);return length;
    };
    const labelWidth=s=>measure(s,"phy-axis-label"),tickWidth=s=>measure(s,"phy-axis-tick");
    const wrap=(value,max)=>{
      const lines=[];let line="";
      for(const word of value.split(/\s+/)){
        const trial=line?line+" "+word:word;
        if(line&&labelWidth(trial)>max){lines.push(line);line="";}
        // Preserve every character even for exceptionally long unbroken labels.
        if(labelWidth(word)>max){let part="";for(const ch of word){if(part&&labelWidth(part+ch)>max){lines.push(part);part="";}part+=ch;}line=part;}
        else line=line?line+" "+word:word;
      }
      if(line)lines.push(line);return lines.length?lines:[""];
    };
    const xLines=wrap(data.xLabel,width-16),yText=data.yLabel+(data.log?" (log scale)":"");
    let horizontalY=width<400||labelWidth(yText)>requestedHeight-70;
    let g,xt,zt,yvals,xprec,yprec,xTicks,height,yLines,margins;
    // Calculate the ticks from the final numeric plot area, not the whole SVG.
    // Reflow a second time if the rotated Y caption is taller than the frame
    // or longer numeric tick text needs more margin.
    for(let attempt=0;attempt<5;attempt++){
      yLines=horizontalY?wrap("Y: "+yText,width-16):[yText];
      const top=horizontalY?10+15*yLines.length:17;
      const bottom=42+15*xLines.length+6;
      const leftBase=horizontalY?36:(width<440?61:77);
      if(!margins)margins={left:leftBase,right:18,top,bottom};
      else {margins.top=top;margins.bottom=bottom;margins.left=Math.max(leftBase,margins.left);}
      height=Math.max(requestedHeight,top+bottom+120);
      if(data.mode==="iq"){
        const ratio=(w.xmax-w.xmin)/(w.zmax-w.zmin);
        // Short/wide IQ records need no extra empty vertical letterboxing on
        // phones or in expanded mode; equal scale still comes from geometry.
        const fit=(width-margins.left-margins.right)/ratio;
        if(finite(fit))height=Math.min(height,Math.max(top+bottom+100,Math.ceil(fit)+top+bottom));
      }
      g=geometry(width,height,w,data.mode,margins);
      if(!horizontalY&&labelWidth(yText)>g.h-6){horizontalY=true;margins=null;continue;}
      zt=yTicks(w.zmin,w.zmax,Math.max(2,Math.min(7,Math.floor(g.h/47)+1)),data.log);
      yvals=data.log?zt.map(power10):zt;yprec=precisionFor(yvals);
      const maxTick=Math.max(0,...yvals.map(v=>tickWidth(fmt(v,yprec))));
      const required=Math.min(width-65,Math.ceil(maxTick+(horizontalY?15:31)));
      if(required>margins.left&&attempt<4){margins.left=required;continue;}
      // A long endpoint label is shifted just enough to stay within the SVG.
      // Reduce tick density if adjacent labels would collide; never change the
      // scale, bounds, data samples or exact-value table.
      let count=Math.max(2,Math.min(7,Math.floor(g.w/82)+1));
      const getXTicks=()=>{
        xt=linearTicks(w.xmin,w.xmax,count);xprec=precisionFor(xt);
        return xt.map(t=>{
          const pos=g.x+(t-w.xmin)/(w.xmax-w.xmin)*g.w,formatted=fmt(t,xprec);
          const tw=tickWidth(formatted),center=Math.max(4+tw/2,Math.min(width-4-tw/2,pos));
          return {t,pos,center,formatted,tw};
        });
      };
      const overlaps=ts=>ts.some((t,i)=>i&&t.center-t.tw/2<ts[i-1].center+ts[i-1].tw/2+5);
      xTicks=getXTicks();
      while(count>2&&overlaps(xTicks)){count--;xTicks=getXTicks();}
      // If precision-heavy endpoint labels still overlap, alternate baselines.
      // Bottom space reserved above includes this additional tick row.
      if(overlaps(xTicks))xTicks.forEach((t,i)=>{t.row=i%2;});
      break;
    }
    const halfCaption=Math.max(...xLines.map(labelWidth))/2;
    const xCaptionCenter=Math.max(4+halfCaption,Math.min(width-4-halfCaption,g.x+g.w/2));
    measuring.remove();
    return {height,g,xTicks,zt,yvals,yprec,xLines,yLines,horizontalY,xCaptionCenter};
  }
  function multilineLabel(svg,lines,x,y,anchor,extra={}) {
    const label=svgNode("text",{x,y,"text-anchor":anchor,class:"phy-axis-label",...extra});
    lines.forEach((line,i)=>label.appendChild(svgNode("tspan",{x,dy:i?15:0},line+(i<lines.length-1?" ":""))));
    svg.appendChild(label);
  }
  // Deterministic signature of the chart semantics and supplied points. Compute
  // only on snapshot/restore, cache for the controller lifetime. Two mixed
  // 32-bit hashes plus the serialized length avoid retaining bulk chart samples
  // in session state; this is a state compatibility key, not an integrity hash.
  function plotSignature(data) {
    const payload=JSON.stringify([data.title,data.xLabel,data.yLabel,data.mode,data.defaultWindow,data.decisionBoundaries,data.series]);
    let a=2166136261,b=0x9e3779b9;
    for(let i=0;i<payload.length;i++){const c=payload.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x85ebca6b);}
    return payload.length+":"+(a>>>0).toString(16)+":"+(b>>>0).toString(16);
  }
  const scrollCueStates=new WeakMap();
  function updateScrollableTable(wrap) {
    if(!wrap.isConnected||!wrap.clientWidth)return;
    const overflow=wrap.scrollWidth>wrap.clientWidth+2;
    const previous=scrollCueStates.get(wrap);
    if(overflow&&!previous){
      const cue=node("div","phy-table-scroll-cue","↔ Scroll horizontally for more columns");
      const original={cue,tabindex:wrap.getAttribute("tabindex"),role:wrap.getAttribute("role"),label:wrap.getAttribute("aria-label")};
      scrollCueStates.set(wrap,original);
      wrap.prepend(cue);
      if(original.tabindex===null)wrap.tabIndex=0;
      if(original.role===null)wrap.setAttribute("role","region");
      if(original.label===null)wrap.setAttribute("aria-label","Scrollable data table; more columns horizontally");
    }else if(overflow&&previous&&!previous.cue.isConnected){wrap.prepend(previous.cue);}
    else if(!overflow&&previous){
      previous.cue.remove();
      for(const [attr,value] of [["tabindex",previous.tabindex],["role",previous.role],["aria-label",previous.label]]){
        if(value===null)wrap.removeAttribute(attr);else wrap.setAttribute(attr,value);
      }
      scrollCueStates.delete(wrap);
    }
  }
  function enhanceScrollableTables(scope=document) {
    for(const wrap of scope.querySelectorAll(".data-table,.phy-plot-table-wrap"))updateScrollableTable(wrap);
  }
  function watchScrollableTables() {
    const app=document.getElementById("app");if(!app)return;
    let pending=false;
    const schedule=()=>{if(pending)return;pending=true;window.requestAnimationFrame(()=>{pending=false;enhanceScrollableTables(app);});};
    if(typeof MutationObserver==="function"){
      const obs=new MutationObserver(schedule);obs.observe(app,{childList:true,subtree:true});
    }
    app.addEventListener("toggle",schedule,true);
    window.addEventListener("resize",schedule);
    schedule();
  }
  function mount(container,spec) {
    if(!container||typeof container.replaceChildren!=="function")throw new Error("Mount requires a DOM element.");
    const data=normalizeSpec(spec); const prior=controllers.get(container); if(prior)prior.destroy();
    const root=node("section","phy-plot");
    root.setAttribute("aria-label",data.title);
    const uid="phy-plot-clip-"+(++serial);
    const heading=node("h3","phy-plot-title",data.title);
    const top=node("div","phy-plot-header");
    const expand=node("button","phy-plot-button","Expand chart"); expand.type="button"; expand.setAttribute("aria-expanded","false");
    append(top,heading,expand); root.appendChild(top);
    const context=node("p","phy-plot-context",data.mode==="iq"?"Equal I/Q axis scale":data.log?"Logarithmic Y axis · positive actual values":"Linear axes");
    root.appendChild(context);
    const legend=node("ul","phy-plot-legend"); legend.setAttribute("aria-label","Series legend");
    const seenLegendGroups=new Set();
    for(const s of data.series){if(s.legendGroup&&seenLegendGroups.has(s.legendGroup))continue;if(s.legendGroup)seenLegendGroups.add(s.legendGroup);const li=node("li","phy-plot-legend-item");const sw=node("span","phy-plot-swatch");sw.style.backgroundColor=s.color;sw.setAttribute("aria-hidden","true");append(li,sw,node("span","",s.legendGroup||s.name)); legend.appendChild(li);}
    if(data.hasUpper)legend.appendChild(node("li","phy-plot-bound-legend","▽ Upper limit · not an observed point"));
    root.appendChild(legend);
    if(data.caption)root.appendChild(node("p","phy-plot-caption",data.caption));
    const visual=node("div","phy-plot-visual"); root.appendChild(visual);
    const status=node("p","phy-plot-status");status.setAttribute("role","status");root.appendChild(status);
    const notes=[];
    if(data.bad)notes.push(data.bad+" unavailable/nonfinite point(s) omitted; values not replaced.");
    if(data.badLog)notes.push(data.badLog+" nonpositive Y point(s) omitted on log axis; no zero substitution.");
    if(data.badError)notes.push(data.badError+" invalid interval endpoint(s) omitted.");
    if(data.logError)notes.push(data.logError+" nonpositive interval endpoint(s) omitted on log axis.");
    if(data.stemsSkipped)notes.push("Zero-based stems omitted on log axis.");
    if(notes.length)root.appendChild(node("p","phy-plot-notice",notes.join(" ")));
    const controls=node("div","phy-plot-controls"); controls.setAttribute("aria-label","Chart viewport controls");
    const buttons=node("div","phy-plot-button-row");
    let current={...data.defaultWindow}, expanded=false, observer=null, resizeRaf=null, destroyed=false,lastWidth=-1,lastHeight=-1,lastVisible=[],signature=null;
    function makeButton(label,tooltip,handler){const b=node("button","phy-plot-button",label);b.type="button";b.title=tooltip;b.setAttribute("aria-label",tooltip);b.addEventListener("click",handler);buttons.appendChild(b);return b;}
    makeButton("Zoom in","Zoom in around window center",()=>scaleWindow(0.65));
    makeButton("Zoom out","Zoom out around window center",()=>scaleWindow(1/0.65));
    makeButton("◀","Pan window left",()=>pan(-.25,0));makeButton("▶","Pan window right",()=>pan(.25,0));
    makeButton("▲","Pan window up",()=>pan(0,.25));makeButton("▼","Pan window down",()=>pan(0,-.25));
    makeButton("Reset view","Reset chart to original limits",reset);
    controls.appendChild(buttons);
    const form=node("form","phy-plot-window-form");form.setAttribute("aria-label","Enter exact plot limits in data units");
    const fields={};
    const fieldNames={xmin:"X min",xmax:"X max",ymin:"Y min",ymax:"Y max"};
    for(const key of Object.keys(fieldNames)){const label=node("label","phy-plot-window-label",fieldNames[key]);const input=node("input","phy-plot-limit");input.type="number";input.step="any";input.required=true;input.inputMode="decimal";if(data.log&&key.startsWith("y"))input.title="Strictly positive actual Y value, not logarithm.";label.appendChild(input);form.appendChild(label);fields[key]=input;}
    const apply=node("button","phy-plot-button phy-plot-apply","Apply window");apply.type="submit";form.appendChild(apply);
    form.addEventListener("submit",e=>{e.preventDefault();try{const w={};for(const key of Object.keys(fields))w[key]=fields[key].value.trim()===""?NaN:Number(fields[key].value);setWindow(w);}catch(ex){status.textContent=String(ex.message||ex);status.classList.add("phy-plot-error");}});
    controls.appendChild(form);
    controls.appendChild(node("p","phy-plot-hint",data.log?"Enter actual positive Y values (e.g. 0.001), not log exponents. Pan and zoom operate in log Y." :"Use exact data-domain limits or the buttons. Arrow controls shift the visible window; data are unchanged."));
    root.appendChild(controls);
    const details=node("details","phy-plot-values");const summary=node("summary","", "Inspect visible point values"); const tablewrap=node("div","phy-plot-table-wrap");append(details,summary,tablewrap);root.appendChild(details);
    details.addEventListener("toggle",()=>{if(details.open)renderTable();});
    container.replaceChildren(root);
    function syncFields(){const w=actualWindow(current,data.log);for(const key of Object.keys(fields))fields[key].value=String(w[key]);}
    function change(w){try{validateInternal(w,data.log);current={...w};syncFields();redraw();return true;}catch(ex){status.textContent=String(ex.message||ex);status.classList.add("phy-plot-error");return false;}}
    function setWindow(w){return change(internalWindow(w,data.log));}
    function getWindow(){return actualWindow(current,data.log);}
    function getSignature(){return signature||(signature=plotSignature(data));}
    function snapshot(){return {signature:getSignature(),window:getWindow(),detailsOpen:details.open,expanded};}
    function restore(state,options={}){
      if(!state||typeof state!=="object")return false;
      let matched=false;
      if(state.signature===getSignature()&&state.window){
        try{matched=setWindow(state.window);}catch(ex){matched=false;}
      }
      if(typeof state.detailsOpen==="boolean"){details.open=state.detailsOpen;if(details.open)renderTable();}
      if(options.restoreExpanded&&state.expanded&&matched)setExpanded(true);
      return matched;
    }
    function reset(){return change({...data.defaultWindow});}
    function scaleWindow(factor){const w=current;const dx=w.xmax-w.xmin,dz=w.zmax-w.zmin,cx=w.xmin+dx/2,cz=w.zmin+dz/2;change({xmin:cx-dx*factor/2,xmax:cx+dx*factor/2,zmin:cz-dz*factor/2,zmax:cz+dz*factor/2});}
    function pan(x,z){const w=current,dx=(w.xmax-w.xmin)*x,dz=(w.zmax-w.zmin)*z;change({xmin:w.xmin+dx,xmax:w.xmax+dx,zmin:w.zmin+dz,zmax:w.zmax+dz});}
    function setExpanded(next){expanded=!!next;root.classList.toggle("phy-plot-expanded",expanded);expand.textContent=expanded?"Close expanded chart":"Expand chart";expand.setAttribute("aria-expanded",String(expanded));redraw();return expanded;}
    expand.addEventListener("click",()=>setExpanded(!expanded));
    root.addEventListener("keydown",e=>{if(e.key==="Escape"&&expanded){e.preventDefault();setExpanded(false);expand.focus();}});
    function renderTable(){
      tablewrap.replaceChildren();if(!lastVisible.length){tablewrap.appendChild(node("p","", "No point centres inside the current window."));updateScrollableTable(tablewrap);return;}
      const shown=lastVisible.slice(0,250);const table=node("table","phy-plot-table");const thead=node("thead");const tr=node("tr");for(const k of ["Series","X","Y","Lower","Upper","Meaning"])tr.appendChild(node("th","",k));thead.appendChild(tr);table.appendChild(thead);
      const tbody=node("tbody");for(const item of shown){const p=item.p, row=node("tr");for(const s of [item.s.name,fmt(p.x,12),fmt(p.y,12),p.lo===null?"—":fmt(p.lo,12),p.hi===null?"—":fmt(p.hi,12),(p.marker==="upper"?"Upper limit": "Point")+(p.label?": "+p.label:"")])row.appendChild(node("td","",s));tbody.appendChild(row);}table.appendChild(tbody);tablewrap.appendChild(table);
      if(lastVisible.length>shown.length)tablewrap.appendChild(node("p","phy-plot-hint","First "+shown.length+" of "+lastVisible.length+" visible values listed; all are plotted. Zoom to inspect additional points."));
      updateScrollableTable(tablewrap);
    }
    function redraw(){
      if(destroyed)return;
      const box=visual.getBoundingClientRect();const measured=Math.round(box.width||root.clientWidth||container.clientWidth||640);
      const width=Math.max(180,Math.min(1400,measured));
      const requestedHeight=expanded?Math.max(330,Math.min(700,(window.innerHeight||700)-250)):Math.max(270,Math.min(470,Math.round(width*.61)));
      const w=current;
      const svg=svgNode("svg",{viewBox:`0 0 ${width} ${requestedHeight}`,width:"100%",height:requestedHeight,"role":"img","aria-label":data.title+"; "+data.xLabel+" versus "+data.yLabel+(data.log?", logarithmic Y":"")});
      append(svg,svgNode("title",{},data.title),svgNode("desc",{},data.mode==="iq"?"I and Q rendered at equal scale. Use viewport controls to zoom or pan.":"Use viewport controls to zoom or pan. "+notes.join(" ")));
      visual.replaceChildren(svg);
      const layout=plotLayout(svg,width,requestedHeight,w,data);
      const {height,g,xTicks,zt,yvals,yprec,xLines,yLines,horizontalY,xCaptionCenter}=layout;
      svg.setAttribute("viewBox",`0 0 ${width} ${height}`);svg.setAttribute("height",String(height));
      lastWidth=measured;lastHeight=height;
      const px=x=>g.x+(x-w.xmin)/(w.xmax-w.xmin)*g.w, py=z=>g.y+g.h-(z-w.zmin)/(w.zmax-w.zmin)*g.h;
      const inside=(p)=>p.x>=w.xmin&&p.x<=w.xmax&&p.z>=w.zmin&&p.z<=w.zmax;
      const defs=svgNode("defs"),clip=svgNode("clipPath",{id:uid});clip.appendChild(svgNode("rect",{x:g.x,y:g.y,width:g.w,height:g.h}));defs.appendChild(clip);svg.appendChild(defs);
      svg.appendChild(svgNode("rect",{x:g.x,y:g.y,width:g.w,height:g.h,class:"phy-plot-bg"}));
      for(const tick of xTicks){const x=tick.pos;if(!finite(x))continue;svg.appendChild(svgNode("line",{x1:x,x2:x,y1:g.y,y2:g.y+g.h,class:"phy-gridline"}));svg.appendChild(svgNode("text",{x:tick.center,y:g.y+g.h+18+(tick.row||0)*13,"text-anchor":"middle",class:"phy-axis-tick"},tick.formatted));}
      for(let i=0;i<zt.length;i++){const y=py(zt[i]);if(!finite(y))continue;svg.appendChild(svgNode("line",{x1:g.x,x2:g.x+g.w,y1:y,y2:y,class:"phy-gridline"}));svg.appendChild(svgNode("text",{x:g.x-8,y:y+4,"text-anchor":"end",class:"phy-axis-tick"},fmt(yvals[i],yprec)));}
      if(!data.log&&w.zmin<0&&w.zmax>0)svg.appendChild(svgNode("line",{x1:g.x,x2:g.x+g.w,y1:py(0),y2:py(0),class:"phy-zero-line"}));
      if(data.mode==="iq"&&w.xmin<0&&w.xmax>0)svg.appendChild(svgNode("line",{x1:px(0),x2:px(0),y1:g.y,y2:g.y+g.h,class:"phy-zero-line"}));
      const plots=svgNode("g",{"clip-path":"url(#"+uid+")"}); lastVisible=[];
      for(const x of data.decisionBoundaries.x)if(x>=w.xmin&&x<=w.xmax)plots.appendChild(svgNode("line",{x1:px(x),x2:px(x),y1:g.y,y2:g.y+g.h,stroke:"#64748b","stroke-dasharray":"5 4","stroke-width":1.1,class:"phy-decision-boundary"}));
      for(const y of data.decisionBoundaries.y)if(y>=w.zmin&&y<=w.zmax)plots.appendChild(svgNode("line",{x1:g.x,x2:g.x+g.w,y1:py(y),y2:py(y),stroke:"#64748b","stroke-dasharray":"5 4","stroke-width":1.1,class:"phy-decision-boundary"}));
      // Lines use supplied point order; unavailable values/bounds break curves.
      for(const s of data.series){
        let path=[],previous=null;
        const drawPath=()=>{if(path.length>1)plots.appendChild(svgNode("path",{d:path.join(" "),fill:"none",stroke:s.color,opacity:s.opacity,"stroke-width":1.9,"stroke-linecap":"round","stroke-linejoin":"round","stroke-dasharray":s.dash?"6 4":"none",class:"phy-plot-data-line"}));path=[];};
        if(s.connect){
          for(const p of s.points){
            if(!p||p.marker==="upper"){drawPath();previous=null;continue;}
            let x=px(p.x),y=py(p.z);
            if(!finite(x)||!finite(y)){drawPath();previous=null;continue;}
            // Keep finite off-screen coordinates; ordinary clipping is delegated to SVG.
            path.push((previous?"L":"M")+x+" "+y);previous=p;
          }
          drawPath();
        }
        for(const p of s.points){if(!p)continue;const x=px(p.x),y=py(p.z);if(!finite(x)||!finite(y))continue;
          if(s.stems&&p.x>=w.xmin&&p.x<=w.xmax){const baseline=py(0);if(finite(baseline))plots.appendChild(svgNode("line",{x1:x,x2:x,y1:baseline,y2:y,stroke:s.color,"stroke-width":1.4,opacity:.68}));}
          if(p.x>=w.xmin&&p.x<=w.xmax&&(p.lz!==null||p.hz!==null)){
            const low=py(p.lz===null?p.z:p.lz),high=py(p.hz===null?p.z:p.hz);
            if(finite(low)&&finite(high)){
              plots.appendChild(svgNode("line",{x1:x,x2:x,y1:low,y2:high,stroke:s.color,"stroke-width":1.35}));
              if(p.lz!==null)plots.appendChild(svgNode("line",{x1:x-4,x2:x+4,y1:low,y2:low,stroke:s.color,"stroke-width":1.35}));
              if(p.hz!==null)plots.appendChild(svgNode("line",{x1:x-4,x2:x+4,y1:high,y2:high,stroke:s.color,"stroke-width":1.35}));
            }
          }
          if(!inside(p))continue;
          lastVisible.push({s,p});
          if(!s.showMarkers&&p.marker!=="upper")continue;
          let marker;
          if(p.marker==="upper")marker=svgNode("path",{d:`M ${x-5} ${y-5} L ${x+5} ${y-5} L ${x} ${y+5} Z`,fill:"white",stroke:s.color,"stroke-width":1.8,class:"phy-upper-marker"});
          else if(s.pointStyle==="ring")marker=svgNode("circle",{cx:x,cy:y,r:s.markerRadius||7,fill:"none",stroke:s.color,"stroke-width":2.6,class:"phy-data-marker phy-ring-marker"});
          else if(s.pointStyle==="cross"){const a=s.markerRadius||6;marker=svgNode("path",{d:"M "+(x-a)+" "+(y-a)+" L "+(x+a)+" "+(y+a)+" M "+(x-a)+" "+(y+a)+" L "+(x+a)+" "+(y-a),stroke:s.color,"stroke-width":2.6,"stroke-linecap":"round",fill:"none",class:"phy-data-marker phy-cross-marker"});}
          else marker=svgNode("circle",{cx:x,cy:y,r:s.markerRadius||(s.connect?3.1:3.9),fill:s.color,stroke:"#ffffff","stroke-width":.65,class:"phy-data-marker"});
          const tooltip=s.name+" · x="+fmt(p.x,12)+", y="+fmt(p.y,12)+(p.marker==="upper"?" (upper limit)":"")+(p.lo!==null?", lower="+fmt(p.lo,12):"")+(p.hi!==null?", upper="+fmt(p.hi,12):"")+(p.label?" · "+p.label:"");
          marker.appendChild(svgNode("title",{},tooltip));plots.appendChild(marker);
        }
      }
      svg.appendChild(plots);svg.appendChild(svgNode("rect",{x:g.x,y:g.y,width:g.w,height:g.h,class:"phy-plot-frame",fill:"none"}));
      // Center a wrapped X caption over the frame when possible without
      // allowing the complete caption or the unit suffix outside the SVG.
      const xCaptionY=g.y+g.h+36+(xTicks.some(t=>t.row)?13:0);
      multilineLabel(svg,xLines,xCaptionCenter,xCaptionY,"middle",{"aria-label":data.xLabel,"data-axis":"x"});
      const yCaption=data.yLabel+(data.log?" (log scale)":"");
      if(horizontalY)multilineLabel(svg,yLines,8,13,"start",{"aria-label":yCaption,"data-axis":"y"});
      else {const vy=g.y+g.h/2;svg.appendChild(svgNode("text",{x:15,y:vy,transform:`rotate(-90 15 ${vy})`,"text-anchor":"middle",class:"phy-axis-label","data-axis":"y"},yCaption));}
      if(!data.valid)svg.appendChild(svgNode("text",{x:g.x+g.w/2,y:g.y+g.h/2,"text-anchor":"middle",class:"phy-plot-empty"},data.log?"No positive Y values to plot":"No plottable values"));
      status.classList.remove("phy-plot-error");status.textContent=lastVisible.length+" of "+data.valid+" plottable point centres in the current window."+(data.mode==="iq"?" Equal I/Q scale.":"")+(data.valid&&!lastVisible.length?" Reset view to return to the original domain.":"");
      if(details.open)renderTable();
    }
    function destroy(){if(destroyed)return;destroyed=true;if(observer)observer.disconnect();if(resizeRaf!==null)window.cancelAnimationFrame(resizeRaf);resizeRaf=null;if(controllers.get(container)===api)controllers.delete(container);if(root.parentNode===container)root.remove();}
    const api={setWindow,getWindow,reset,setExpanded,destroy,snapshot,restore};
    controllers.set(container,api);syncFields();redraw();
    // Defer any SVG mutation until the next animation frame. Drawing inside a
    // ResizeObserver callback can trigger Safari's undelivered-notification loop
    // when changing orientation or viewport. Coalesce and cancel on unmount.
    if(typeof ResizeObserver==="function"){observer=new ResizeObserver(()=>{
      if(destroyed||resizeRaf!==null)return;
      const width=Math.round(visual.getBoundingClientRect().width);
      if(!width||width===lastWidth)return;
      resizeRaf=window.requestAnimationFrame(()=>{
        resizeRaf=null;if(destroyed)return;
        const next=Math.round(visual.getBoundingClientRect().width);
        if(next&&next!==lastWidth)redraw();
      });
    });observer.observe(visual);}
    return api;
  }
  const api={mount,snapshot:container=>controllers.get(container)?.snapshot()||null,restore:(container,state,options)=>controllers.get(container)?.restore(state,options)||false,enhanceScrollableTables,_test:{normalizeSpec,actualWindow,internalWindow,linearTicks,yTicks,geometry,fmt,validateInternal}};
  global.PhyPlot=api;
  if(typeof document!=="undefined"){
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",watchScrollableTables,{once:true});
    else watchScrollableTables();
  }
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
