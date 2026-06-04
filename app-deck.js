/* ============================================================
   Cognite Sales Experience — deck render, animation, nav, share
   ============================================================ */

/* ---------------- Generate (orchestration) ---------------- */
async function generateDeck() {
  const sectors = state.selectedSectors.length ? state.selectedSectors.join(', ') : '';
  state.industry = sectors || 'industrial operations';

  const overlay = document.getElementById('gen-overlay');
  overlay.classList.add('show');
  document.getElementById('gen-title').textContent = 'Tailoring the experience';
  document.getElementById('gen-sub').innerHTML = 'Building a walkthrough for <span id="gen-company">' + escapeHtml(state.company) + '</span>';

  runGenSteps();
  try {
    const [content, backdrops] = await Promise.all([
      generateDeckContent(),
      generateSlideBackdrops().catch(e => { console.warn('Backdrops:', e); return null; }),
    ]);
    state.content = content;
    state.slideBackdrops = backdrops;
  } catch (e) {
    console.error(e);
    state.content = getFallbackContent();
    state.slideBackdrops = null;
  }
  finishGenSteps();
  await wait(550);
  overlay.classList.remove('show');
  renderDeck();
}

let genTimer = null;
function runGenSteps() {
  const steps = document.querySelectorAll('.gen-step');
  steps.forEach(s=>s.classList.remove('active','done'));
  let i = 0;
  if (steps[0]) steps[0].classList.add('active');
  clearInterval(genTimer);
  genTimer = setInterval(()=>{
    if (i >= steps.length-1) { clearInterval(genTimer); return; }
    steps[i].classList.remove('active'); steps[i].classList.add('done');
    i++; steps[i].classList.add('active');
  }, 720);
}
function finishGenSteps() { clearInterval(genTimer); document.querySelectorAll('.gen-step').forEach(s=>{s.classList.remove('active');s.classList.add('done');}); }

/* ---------------- Render ---------------- */
function setText(id, val) { const el = document.getElementById(id); if (el && val != null) el.textContent = val; }

function renderDeck() {
  const c = state.content || getFallbackContent();

  // nav
  setText('nav-cust-name', state.company);
  const navLogo = document.getElementById('nav-cust-logo');
  if (state.logoUrl && /^(data:|https?:)/.test(state.logoUrl)) {
    navLogo.src = state.logoUrl; navLogo.classList.remove('hidden');
  } else { navLogo.classList.add('hidden'); }

  // slide 0
  setText('s0-body', c.s0_body);
  setText('s0-uca-tag', c.s0_uca_tag); setText('s0-uca-title', c.s0_uca_title); setText('s0-uca-body', c.s0_uca_body); setText('s0-uca-owner', c.s0_uca_owner);
  setText('s0-ucb-tag', c.s0_ucb_tag); setText('s0-ucb-title', c.s0_ucb_title); setText('s0-ucb-body', c.s0_ucb_body); setText('s0-ucb-owner', c.s0_ucb_owner);
  setText('s0-insight', c.s0_insight);

  // slide 1 — RAND table
  renderRand();

  // slide 2 — sources
  setText('s2-body', c.s2_body);
  const sg = document.getElementById('source-grid');
  sg.innerHTML = (c.sources||[]).slice(0,6).map(s=>`
    <div class="source-cell">
      <div class="source-head"><span class="source-type">${escapeHtml(s.type)}</span><span class="source-proto">${escapeHtml(s.protocol)}</span></div>
      <div class="source-name">${escapeHtml(s.name)}</div>
      <div class="source-desc">${escapeHtml(s.desc)}</div>
    </div>`).join('');

  // KG
  renderKG(3, false);
  renderKG(4, true);

  // slide 5 — tabs
  setText('tab0-title', c.tab0_title); setText('tab0-desc', c.tab0_desc);
  setText('tab1-title', c.tab1_title); setText('tab1-desc', c.tab1_desc);
  selectTab(0);

  // slide 6 — chart
  renderChart();

  // slide 7
  setText('s7-label', (c.s7_label||'').replace(/^WHAT IT MEANS(?: FOR)?\s*/i,'What it means for ') || 'What it means');
  setText('s7-body', c.s7_body);
  setText('s7-c2-title', cleanTitle(c.s7_c2_title)); setText('s7-c2-body', c.s7_c2_body);
  setText('s7-c3-title', cleanTitle(c.s7_c3_title)); setText('s7-c3-body', c.s7_c3_body);
  setText('s7-one-liner', c.s7_one_liner);

  // slide 8 — closing
  setText('close-customer', state.company);
  setText('close-company', state.company);
  setText('close-rep', state.repName || 'Your Cognite team');

  hydrateIcons();
  buildActiveSlides();
  buildFootDots();
  prefitAllSlides();

  document.getElementById('setup').style.display = 'none';
  document.getElementById('gen-overlay').classList.remove('show');
  document.getElementById('deck').classList.add('show');
  applySlideBackdrops();
  goToSlide(0, true);
  updateShareUrl();
}

function cleanTitle(t){ return (t||'').replace(/^[✓✔]\s*/,''); }

function ensureSlideBackdrop(slide) {
  let wrap = slide.querySelector('.slide-backdrop');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'slide-backdrop';
    wrap.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.className = 'slide-backdrop-img';
    img.alt = '';
    img.decoding = 'async';
    wrap.appendChild(img);
    slide.insertBefore(wrap, slide.firstChild);
  }
  return wrap.querySelector('.slide-backdrop-img');
}

function applySlideBackdrops() {
  document.querySelectorAll('#deck-stage .slide').forEach(slide => {
    const idx = +slide.dataset.slide;
    const img = ensureSlideBackdrop(slide);
    const url = (state.slideBackdrops && state.slideBackdrops[idx]) || getFallbackBackdropUrl(idx);
    if (url && img) {
      img.src = url;
      slide.classList.add('has-backdrop');
    } else if (img) {
      img.removeAttribute('src');
      slide.classList.remove('has-backdrop');
    }
  });
}

const RAND_CAUSES = [
  { n:1, cause:'Misaligned or unclear project goals', impact:'no', label:'Not our job' },
  { n:2, cause:'Inadequate or poor-quality data', impact:'yes', label:'Directly' },
  { n:3, cause:'Wrong infrastructure for the problem', impact:'no', label:'Not our job' },
  { n:4, cause:'Data not reusable across use cases', impact:'yes', label:'Directly' },
  { n:5, cause:'Tech outpaces the org\'s readiness', impact:'part', label:'Partly' },
];
function renderRand() {
  const t = document.getElementById('rand-table');
  t.innerHTML = RAND_CAUSES.map(r=>`
    <div class="rand-row">
      <span class="rr-n">#${r.n}</span>
      <span class="rr-cause">${r.cause}</span>
      <span style="text-align:right"><span class="impact ${r.impact}"><span class="dot"></span>${r.label}</span></span>
    </div>`).join('');
}

/* ---------------- Count-up animation (timer-based) ---------------- */
function animateCounts(slideEl) {
  slideEl.querySelectorAll('[data-count]').forEach(el => {
    if (el.dataset.done) return;
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    let i = 0; const steps = 26;
    const timer = setInterval(() => {
      i++; const p = i/steps; const eased = 1 - Math.pow(1-p,3);
      el.textContent = Math.round(eased*target) + suffix;
      if (i >= steps) { clearInterval(timer); el.textContent = target + suffix; el.dataset.done = '1'; }
    }, 22);
  });
}

/* ============================================================
   KNOWLEDGE GRAPH
   ============================================================ */
const KG_LEGEND = [
  { cls:'nc-asset', label:'Asset hierarchy', color:'var(--node-color)' },
  { cls:'nc-batch', label:'Production / batch' },
  { cls:'nc-quality', label:'Quality' },
  { cls:'nc-event', label:'Events' },
];
function kgNodes(c) {
  return [
    { id:'site', label:c.kg_site, sub:'Site', x:0.10, y:0.16, color:'asset' },
    { id:'line', label:c.kg_line, sub:'Production unit', x:0.10, y:0.50, color:'asset' },
    { id:'a1', label:c.kg_asset1, sub:'Equipment', x:0.12, y:0.84, color:'asset' },
    { id:'a2', label:c.kg_asset2, sub:'Equipment', x:0.36, y:0.84, color:'asset' },
    { id:'recipe', label:'Recipe / Spec', sub:'Spec', x:0.56, y:0.14, color:'batch' },
    { id:'order', label:'Work order', sub:'ERP', x:0.84, y:0.14, color:'batch' },
    { id:'batch', label:c.kg_batch, sub:'Production run', x:0.62, y:0.46, color:'batch' },
    { id:'material', label:c.kg_material, sub:'Material', x:0.86, y:0.46, color:'quality' },
    { id:'lab', label:c.kg_lab, sub:'Lab result', x:0.86, y:0.80, color:'quality' },
    { id:'ts', label:c.kg_ts, sub:'Time-series', x:0.10, y:0.84, color:'asset', hide:true },
    { id:'event', label:c.kg_event, sub:'Event', x:0.60, y:0.80, color:'event' },
  ].filter(n=>!n.hide);
}
const KG_EDGES = [
  ['site','line'],['line','a1'],['line','a2'],
  ['recipe','batch'],['order','batch'],
  ['batch','material'],['material','lab'],
  ['a1','event'],['batch','event'],['a2','batch'],['line','batch']
];

function renderKG(slot, showAll) {
  const c = state.content || getFallbackContent();
  const canvas = document.getElementById('kg-canvas-'+slot);
  const svg = document.getElementById('kg-svg-'+slot);
  const legend = document.getElementById('kg-legend-'+slot);
  if (!canvas || !svg) return;
  const W = canvas.offsetWidth || 900, H = canvas.offsetHeight || 420;

  // legend
  if (legend && !legend.dataset.built) {
    legend.innerHTML = KG_LEGEND.map(l=>`<span class="kl ${l.cls}"><span class="ld" style="background:var(--node-color)"></span>${l.label}</span>`).join('');
    legend.dataset.built = '1';
  }

  // clear
  Array.from(canvas.querySelectorAll('.kg-node')).forEach(n=>n.remove());
  svg.innerHTML = '';
  const nodes = kgNodes(c);
  const pos = id => nodes.find(n=>n.id===id);

  // edges
  KG_EDGES.forEach(([a,b], i) => {
    const n1 = pos(a), n2 = pos(b); if(!n1||!n2) return;
    const x1=n1.x*W, y1=n1.y*H, x2=n2.x*W, y2=n2.y*H;
    const line = document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1',x1); line.setAttribute('y1',y1); line.setAttribute('x2',x2); line.setAttribute('y2',y2);
    line.dataset.from=a; line.dataset.to=b;
    if (showAll) line.classList.add('lit');
    const len = Math.hypot(x2-x1,y2-y1);
    line.style.setProperty('--len', len);
    line.style.animationDelay = (i*0.05) + 's';
    line.classList.add('draw');
    svg.appendChild(line);
  });

  // nodes
  nodes.forEach((n,i) => {
    const div = document.createElement('div');
    div.className = 'kg-node nc-'+n.color;
    div.id = `kg-${slot}-node-${n.id}`;
    div.style.left = (n.x*100)+'%';
    div.style.top = (n.y*100)+'%';
    div.innerHTML = `<div class="kn-label">${escapeHtml(n.label||'')}</div><div class="kn-sub">${escapeHtml(n.sub)}</div><span class="kn-tsdot"></span>`;
    if (!showAll) div.onclick = () => highlightNode(slot, n.id, nodes);
    canvas.appendChild(div);
    enter(div, 0.12 + i*0.05);
  });
}
function highlightNode(slot, nodeId, nodes) {
  const connected = new Set([nodeId]);
  KG_EDGES.forEach(([a,b])=>{ if(a===nodeId)connected.add(b); if(b===nodeId)connected.add(a); });
  nodes.forEach(n=>{
    const el = document.getElementById(`kg-${slot}-node-${n.id}`);
    if (el) { el.classList.toggle('lit', connected.has(n.id)); el.classList.toggle('dim', !connected.has(n.id)); }
  });
  document.querySelectorAll(`#kg-svg-${slot} line`).forEach(l=>{
    l.classList.toggle('lit', l.dataset.from===nodeId || l.dataset.to===nodeId);
  });
}

/* ============================================================
   TABS (slide 5)
   ============================================================ */
function selectTab(i) {
  state.activeTab = i;
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active', +t.dataset.tab===i));
  const c = state.content || getFallbackContent();
  const data = [
    { trad: c.trad_items, cog: c.cog_items },
    { trad:['Build a bespoke pipeline per app','Dashboards show stale exports','Manual escalation and response loops','Re-integrate for every new feature'],
      cog:['The app reads live data from the graph API','Asset, batch and spec are always in context','Triggers fire automatically from graph changes','New features inherit the same data contract'] },
    { trad:['Tell the agent where data lives each query','Answers hallucinate or miss context','No audit trail on where answers came from','Knowledge lives in people\'s heads'],
      cog:['The agent queries the graph — all sources, one call','Answers are grounded and traceable to source nodes','Every response cites graph provenance','Knowledge is encoded in the model, not the person'] },
  ][i];
  const trad = (data.trad||[]).map(t=>`<div class="cmp-item"><span class="cmp-ic">${ICONS.x}</span><span>${escapeHtml(t)}</span></div>`).join('');
  const cog = (data.cog||[]).map(t=>`<div class="cmp-item"><span class="cmp-ic">${ICONS.check}</span><span>${escapeHtml(t)}</span></div>`).join('');
  document.getElementById('trad-items').innerHTML = trad;
  document.getElementById('cog-items').innerHTML = cog;
}

/* ============================================================
   CHART (slide 6)
   ============================================================ */
const TIMELINE_MAX = 16;
const TRAD_TOTAL = 16;
const COG_TOTAL = 6;
const TRAD_BARS = [
  { label:'UC3 · Agent', val:5, desc:'Agent project #3 — built from scratch again: re-integrate every source, re-establish context, re-validate.' },
  { label:'UC2 · App', val:5, desc:'App project #2 — another bespoke pipeline, another five months of plumbing before any value lands.' },
  { label:'UC1 · ML', val:6, desc:'ML project #1 — six months, most of it spent finding, cleaning and joining data by hand.' },
];
const COG_BARS = [
  { label:'Foundation', val:3, cls:'foundation', desc:'The one-time investment: contextualize the data into the knowledge graph. Every use case after this builds on it.' },
  { label:'UC1 · ML', val:1.5, desc:'First model ships in about six weeks — features arrive pre-joined and labeled from the graph.' },
  { label:'UC2 · App', val:1, desc:'The app reads live context from the same graph — roughly a month, with no new pipeline to build.' },
  { label:'UC3 · Agent', val:0.5, desc:'The agent queries what already exists — days, not months. The third use case is nearly free.' },
];
function chartRowsHTML(bars, scaleMax) {
  const max = scaleMax || TIMELINE_MAX;
  return bars.map(b=>`
    <div class="bar-row" data-label="${escapeHtml(b.label)}" data-desc="${escapeHtml(b.desc||'')}">
      <div class="br-label">${b.label}</div>
      <div class="bar-track"><div class="bar-fill ${b.cls||''}" data-w="${(b.val/max*100).toFixed(1)}" style="width:${(b.val/max*100).toFixed(1)}%"><span class="bf-val">${b.val}mo</span></div></div>
    </div>`).join('');
}
function renderChartCompare() {
  const wrap = document.querySelector('.chart-wrap');
  if (!wrap) return;
  let el = document.getElementById('chart-timeline-compare');
  if (!el) {
    el = document.createElement('div');
    el.id = 'chart-timeline-compare';
    el.className = 'chart-timeline-compare';
    wrap.insertBefore(el, wrap.firstChild);
  }
  const tradW = (TRAD_TOTAL / TIMELINE_MAX * 100).toFixed(1);
  const cogW = (COG_TOTAL / TIMELINE_MAX * 100).toFixed(1);
  el.innerHTML = `
    <div class="ctc-head">
      <span class="ctc-axis">Same timeline scale (0–${TIMELINE_MAX} months)</span>
      <span class="ctc-saving"><strong>${(TRAD_TOTAL / COG_TOTAL).toFixed(1)}×</strong> faster to three use cases</span>
    </div>
    <div class="ctc-rows">
      <div class="ctc-row">
        <span class="ctc-label">Traditional — built from scratch each time</span>
        <div class="ctc-track"><div class="ctc-fill trad" style="width:${tradW}%"><span>${TRAD_TOTAL} mo total</span></div></div>
      </div>
      <div class="ctc-row">
        <span class="ctc-label">Cognite — one foundation, then reuse</span>
        <div class="ctc-track"><div class="ctc-fill cog" style="width:${cogW}%"><span>${COG_TOTAL} mo total</span></div></div>
      </div>
    </div>`;
}
let chartLock = null;
function renderChart() {
  renderChartCompare();
  document.getElementById('trad-bars').innerHTML = chartRowsHTML(TRAD_BARS, 6);
  document.getElementById('cog-bars').innerHTML = chartRowsHTML(COG_BARS, 3);
  wireChart();
}
function wireChart() {
  const cap = document.getElementById('chart-caption');
  const def = 'Each phase below uses the same 16‑month axis — hover for detail.';
  const rows = Array.from(document.querySelectorAll('#deck-stage .bar-row'));
  chartLock = null;
  const show = r => { rows.forEach(x=>{ x.classList.toggle('dim', x!==r); x.classList.toggle('hot', x===r); }); if (cap) cap.innerHTML = '<strong>'+r.dataset.label+'</strong> — '+r.dataset.desc; };
  const clear = () => { rows.forEach(x=>x.classList.remove('dim','hot')); if (cap) cap.textContent = def; };
  rows.forEach(r => {
    r.onmouseenter = () => { if (!chartLock) show(r); };
    r.onmouseleave = () => { if (!chartLock) clear(); };
    r.onclick = () => { if (chartLock===r) { chartLock=null; clear(); } else { chartLock=r; show(r); } };
  });
  clear();
}
function animateChart() {
  document.querySelectorAll('#deck-stage .bar-fill').forEach((el, idx) => {
    const target = parseFloat(el.dataset.w);
    el.style.width = '0%';
    setTimeout(() => {
      let i = 0; const steps = 24;
      const timer = setInterval(() => {
        i++; const p = i/steps; const eased = 1 - Math.pow(1-p,3);
        el.style.width = (eased*target).toFixed(1) + '%';
        if (i >= steps) { clearInterval(timer); el.style.width = target + '%'; }
      }, 20);
    }, idx*90);
  });
}

/* ============================================================
   SLIDE FIT — pre-fit before show (no post-transition shrink)
   ============================================================ */
function slideContentBottom(slide, inner) {
  const sr = slide.getBoundingClientRect();
  let bottom = sr.top + inner.offsetTop;
  inner.querySelectorAll(':scope > *').forEach(ch => {
    const r = ch.getBoundingClientRect();
    if (r.height > 0) bottom = Math.max(bottom, r.bottom);
  });
  return bottom;
}

function resetSlideFit(inner) {
  inner.classList.remove('slide-scaled', 'slide-distribute', 'is-fit');
  inner.style.removeProperty('transform');
  inner.style.removeProperty('width');
  inner.style.removeProperty('margin-bottom');
}

function applySlideFit(slide, inner, scale, distribute) {
  resetSlideFit(inner);
  if (distribute) {
    inner.classList.add('slide-distribute', 'is-fit');
    return;
  }
  if (scale >= 0.998) {
    inner.classList.add('is-fit');
    return;
  }
  const needed = inner.scrollHeight;
  inner.classList.add('slide-scaled', 'is-fit');
  inner.style.transform = `scale(${scale})`;
  inner.style.transformOrigin = 'top center';
  inner.style.width = `${(100 / scale).toFixed(3)}%`;
  inner.style.marginBottom = `${Math.round(needed * (scale - 1))}px`;
}

function computeSlideFit(slide, inner) {
  resetSlideFit(inner);
  const id = slide.dataset.slide;
  const buffer = id === '1' ? 22 : 14;
  const avail = slide.clientHeight - buffer;
  const dense = id === '1' || id === '6';
  const minScale = id === '1' ? 0.72 : 0.78;

  let needed = inner.scrollHeight;
  let scale = needed > avail ? Math.max(minScale, avail / needed) : 1;

  applySlideFit(slide, inner, scale, !dense && scale >= 0.998);

  for (let i = 0; i < 8; i++) {
    const overflow = slideContentBottom(slide, inner) - slide.getBoundingClientRect().bottom + 4;
    if (overflow <= 0) break;
    scale = Math.max(minScale, scale * 0.96);
    applySlideFit(slide, inner, scale, false);
  }

  return scale;
}

function prepareSlideFit(slideEl) {
  if (!slideEl) return;
  const inner = slideEl.querySelector('.slide-inner');
  if (!inner) return;
  const scale = computeSlideFit(slideEl, inner);
  slideEl.dataset.fitScale = String(scale);
}

function prefitAllSlides() {
  document.querySelectorAll('#deck-stage .slide').forEach(prepareSlideFit);
}

function fitActiveSlide() {
  const slide = document.querySelector('.slide.active');
  if (slide) prepareSlideFit(slide);
}

let fitSlideTimer = null;
function scheduleFitActiveSlide(delay) {
  clearTimeout(fitSlideTimer);
  fitSlideTimer = setTimeout(fitActiveSlide, delay == null ? 80 : delay);
}

window.addEventListener('resize', () => {
  if (document.getElementById('deck').classList.contains('show')) {
    prefitAllSlides();
    fitActiveSlide();
  }
});

/* ============================================================
   SLIDE NAVIGATION
   ============================================================ */
function buildActiveSlides() {
  state.activeSlides = [];
  for (let i=0;i<state.slideToggles.length;i++) if (state.slideToggles[i]) state.activeSlides.push(i);
  if (!state.activeSlides.length) state.activeSlides = [0];
}
function buildFootDots() {
  const wrap = document.getElementById('foot-dots');
  wrap.innerHTML = state.activeSlides.map((s,p)=>`<span class="foot-dot" data-pos="${p}" onclick="goToSlide(${p})"></span>`).join('');
}
const NEXT_LABELS = ['Build the foundation','Show me the data','Now add meaning','Assemble the model','Build on it','See the payoff','Wrap up','In closing','Restart'];

const SLIDE_FADE_MS = 520;

function goToSlide(pos, instant) {
  const slidesActive = state.activeSlides || [0];
  pos = Math.max(0, Math.min(slidesActive.length-1, pos));
  const prevPos = state.pos != null ? state.pos : 0;
  state.pos = pos;
  const slideIdx = slidesActive[pos];
  state.activeSlide = slideIdx;

  const prevIdx = slidesActive[prevPos];
  const prevEl = document.querySelector(`.slide[data-slide="${prevIdx}"]`);
  const el = document.querySelector(`.slide[data-slide="${slideIdx}"]`);

  if (el) prepareSlideFit(el);

  if (prevEl && el && prevEl !== el && !instant) {
    prevEl.classList.remove('active');
    prevEl.classList.add('leaving');
    el.classList.add('active');
    el.scrollTop = 0;
    clearTimeout(goToSlide._leaveTimer);
    goToSlide._leaveTimer = setTimeout(() => prevEl.classList.remove('leaving'), SLIDE_FADE_MS + 40);
  } else {
    document.querySelectorAll('.slide').forEach(s => s.classList.remove('active', 'leaving', 'back'));
    if (el) { el.classList.add('active'); el.scrollTop = 0; }
  }

  if (el && (instant || !prevEl || prevEl === el)) staggerReveals(el);

  // counter + progress
  document.getElementById('nav-counter').textContent = `${String(pos+1).padStart(2,'0')} / ${String(slidesActive.length).padStart(2,'0')}`;
  document.getElementById('dp-fill').style.width = ((pos+1)/slidesActive.length*100) + '%';
  document.getElementById('btn-back').disabled = pos===0;
  const isLast = pos === slidesActive.length-1;
  document.getElementById('btn-next').innerHTML = isLast ? 'Restart' : (NEXT_LABELS[slideIdx]||'Next') + ' <span data-icon="arrow"></span>';
  hydrateIcons();
  document.querySelectorAll('.foot-dot').forEach(d=>d.classList.toggle('active', +d.dataset.pos===pos));

  // per-slide effects
  if (slideIdx === 1) animateCounts(el);
  if (slideIdx === 3) {
    setTimeout(() => { renderKG(3, false); prepareSlideFit(el); }, 60);
  } else if (slideIdx === 4) {
    setTimeout(() => { renderKG(4, true); prepareSlideFit(el); }, 60);
  } else if (slideIdx === 6) {
    animateCounts(el);
    setTimeout(() => { animateChart(); prepareSlideFit(el); }, 180);
  }
}
function changeSlide(dir) {
  const n = state.pos + dir;
  if (dir>0 && n >= state.activeSlides.length) { goToSlide(0); return; }
  if (n < 0) return;
  goToSlide(n);
}

/* keyboard */
document.addEventListener('keydown', e => {
  if (!document.getElementById('deck').classList.contains('show')) return;
  if (e.key==='ArrowRight' || e.key===' ' || e.key==='PageDown') { e.preventDefault(); changeSlide(1); }
  if (e.key==='ArrowLeft' || e.key==='PageUp') { e.preventDefault(); changeSlide(-1); }
  if (e.key==='Escape') closeShareModal();
});

/* ============================================================
   SHARE
   ============================================================ */
function updateShareUrl() {
  const payload = { v:3, c:state.company, r:state.repName, i:state.industry, p:state.pains, a:state.audience, s:state.selectedSectors, t:state.slideToggles, col:state.custColor, l:(state.logoUrl && state.logoUrl.length<2000)?state.logoUrl:'' };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  const base = window.location.href.split('#')[0];
  const url = base + '#deck=' + encoded;
  document.getElementById('share-url').textContent = url;
  return url;
}
function openShareModal() {
  updateShareUrl();
  document.getElementById('share-sub').innerHTML = `A link tailored to <strong>${escapeHtml(state.company)}</strong> — it opens straight into their personalized story.`;
  document.getElementById('share-modal').classList.add('open');
}
function closeShareModal() { document.getElementById('share-modal').classList.remove('open'); }
function handleShareModalClick(e) { if (e.target === document.getElementById('share-modal')) closeShareModal(); }
function copyUrl() {
  const url = document.getElementById('share-url').textContent;
  const done = () => showToast('Link copied');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done).catch(done);
  else { const ta=document.createElement('textarea'); ta.value=url; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(e){} ta.remove(); done(); }
}
function showToast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer); t._timer = setTimeout(()=>t.classList.remove('show'), 2200);
}

async function downloadStandalone() {
  showToast('Packaging…');
  try {
    const [css, ic, core, deck, logo] = await Promise.all([
      fetch('styles.css').then(r=>r.text()),
      fetch('icons.js').then(r=>r.text()),
      fetch('app-core.js').then(r=>r.text()),
      fetch('app-deck.js').then(r=>r.text()),
      fetch('assets/cognite-logo-white.svg').then(r=>r.text()).catch(()=>''),
    ]);
    const shell = document.documentElement.cloneNode(true);
    // strip external refs
    shell.querySelectorAll('link[rel="stylesheet"], script[src]').forEach(n=>n.remove());
    // inline the logo so it survives offline
    if (logo) {
      const logoData = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logo);
      shell.querySelectorAll('img.cognite-logo').forEach(im=>im.setAttribute('src', logoData));
    }
    const baked = { company:state.company, repName:state.repName, logoUrl:state.logoUrl, custColor:state.custColor, industry:state.industry, selectedSectors:state.selectedSectors, pains:state.pains, audience:state.audience, slideToggles:state.slideToggles, content:state.content, slideBackdrops:state.slideBackdrops, isDark:state.isDark };
    const head = shell.querySelector('head');
    const styleEl = document.createElement('style'); styleEl.textContent = css; head.appendChild(styleEl);
    const body = shell.querySelector('body');
    const s = document.createElement('script');
    s.textContent = `window.__BAKED__=${JSON.stringify(baked)};\n${ic}\n${core}\n${deck}`;
    body.appendChild(s);
    const html = '<!DOCTYPE html>\n' + shell.outerHTML;
    const blob = new Blob([html], { type:'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Cognite × ${state.company} — Walkthrough.html`;
    document.body.appendChild(a); a.click(); a.remove();
    showToast('Downloaded');
  } catch (e) {
    console.error(e); showToast('Could not package — use the link instead');
  }
}

/* ============================================================
   UTILITIES
   ============================================================ */
function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }
function escapeHtml(s){ return (s==null?'':String(s)).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
/* transition-based entrance: end state is the visible base, so it never traps content */
function enter(el, delay){
  if(!el) return;
  el.classList.add('flash-tr','flash-init');
  el.style.transitionDelay = (delay||0)+'s';
  // setTimeout fires reliably even when rAF is throttled; reveals the visible base state
  setTimeout(()=>{ if(el) el.classList.remove('flash-init'); }, 30);
  setTimeout(()=>{ if(el){ el.style.transitionDelay=''; el.classList.remove('flash-tr'); } }, 780+(delay||0)*1000);
}
function staggerReveals(slideEl){
  if(!slideEl) return;
  slideEl.querySelectorAll('.reveal').forEach((el,i)=>{ el.style.transitionDelay=(0.04+i*0.05)+'s'; });
}

/* ============================================================
   INIT
   ============================================================ */
async function init() {
  hydrateIcons();
  buildPains();
  buildAudience();
  applyThemeIcons();
  initUpload();
  document.getElementById('company-input').addEventListener('keydown', e=>{ if(e.key==='Enter') startLogoSearch(); });

  // Baked standalone file → render directly
  if (window.__BAKED__) {
    const b = window.__BAKED__;
    Object.assign(state, b);
    if (b.custColor) setCustomerColor(b.custColor);
    if (b.isDark) { document.documentElement.setAttribute('data-theme','dark'); applyThemeIcons(); }
    renderDeck();
    return;
  }

  // Shared link → regenerate
  const hash = window.location.hash;
  if (hash.startsWith('#deck=')) {
    try {
      const p = JSON.parse(decodeURIComponent(escape(atob(hash.slice(6)))));
      state.company = p.c||''; state.repName = p.r||''; state.industry = p.i||'';
      state.pains = p.p||[]; state.audience = p.a||[]; state.selectedSectors = p.s||[];
      if (Array.isArray(p.t)) state.slideToggles = p.t;
      if (p.col) setCustomerColor(p.col);
      if (p.l) state.logoUrl = p.l;
      if (state.company) {
        document.getElementById('setup').style.display='none';
        const overlay = document.getElementById('gen-overlay');
        overlay.classList.add('show');
        document.getElementById('gen-title').textContent = 'Preparing your experience';
        document.getElementById('gen-sub').innerHTML = 'Personalizing for <span>'+escapeHtml(state.company)+'</span>';
        runGenSteps();
        try {
          const [content, backdrops] = await Promise.all([
            generateDeckContent(),
            generateSlideBackdrops().catch(() => null),
          ]);
          state.content = content;
          state.slideBackdrops = backdrops;
        } catch (e) {
          state.content = getFallbackContent();
          state.slideBackdrops = null;
        }
        finishGenSteps(); await wait(500);
        overlay.classList.remove('show');
        renderDeck();
        return;
      }
    } catch(e){ console.warn('hash load failed', e); }
  }
  goToStep(0);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
