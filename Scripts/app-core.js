/* ============================================================
   Cognite Sales Experience — core: state, setup flow, AI
   ============================================================ */

const state = {
  step: 0,
  company: '',
  repName: '',
  logoUrl: '',
  logoLabel: '',
  custColor: '',
  industry: '',
  selectedSectors: [],
  sectorsLoaded: false,
  pains: [],
  audience: [],
  slideToggles: [true,true,true,true,true,true,true,true,true],
  isDark: false,
  content: null,
  slideBackdrops: null,
  activeSlide: 0,
  activeTab: 0,
};

const ALL_SECTORS = [
  'Upstream Oil & Gas','Midstream Oil & Gas','Downstream / Refining','Oilfield Services',
  'Offshore / Subsea','LNG','Power Generation','Renewables','Nuclear','Chemicals',
  'Petrochemicals','Specialty Chemicals','Mining & Metals','Cement / Building Materials',
  'Pulp & Paper','Food & Beverage','Pharmaceuticals','Medical Devices','Water & Utilities',
  'Ports & Logistics','Aerospace & Defense','Automotive Manufacturing','Semiconductor / Electronics'
];

const PAINS = [
  { key:'data-silos', icon:'silo', title:'Data silos', desc:'OT and IT data trapped in disconnected systems.' },
  { key:'pilot-purgatory', icon:'maze', title:'Pilot purgatory', desc:'POCs that never make it to production.' },
  { key:'manual-reporting', icon:'report', title:'Manual reporting', desc:'Hours lost to hand-built data pulls.' },
  { key:'maintenance-cost', icon:'wrench', title:'Maintenance cost', desc:'Reactive repairs and low asset uptime.' },
  { key:'compliance', icon:'shield', title:'Compliance & traceability', desc:'Audit trails assembled by hand.' },
  { key:'workforce', icon:'brain', title:'Workforce knowledge loss', desc:'Expertise walking out with retirements.' },
];

const AUDIENCE = [
  { key:'exec', label:'C-Suite / VP' },
  { key:'ops', label:'Operations / Plant' },
  { key:'it', label:'IT / Digital' },
  { key:'data', label:'Data / Analytics' },
  { key:'engineering', label:'Engineering' },
  { key:'procurement', label:'Procurement' },
];

const SLIDE_NAMES = ['The setup','The reality check','Raw data comes in','Add context','The knowledge graph','Build on it','The compounding payoff','What it means','In closing'];

/* ---------------- Theme ---------------- */
function applyThemeIcons() {
  const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/></svg>';
  const html = state.isDark ? sun : moon;
  ['theme-btn-setup','theme-btn-deck'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = html; });
}
function toggleTheme() {
  state.isDark = !state.isDark;
  document.documentElement.setAttribute('data-theme', state.isDark ? 'dark' : 'light');
  applyThemeIcons();
  if (state.activeSlide === 3) setTimeout(()=>renderKG(3,false),60);
  if (state.activeSlide === 4) setTimeout(()=>renderKG(4,true),60);
}

/* ---------------- Customer accent ---------------- */
function setCustomerColor(hex) {
  if (!hex) return;
  state.custColor = hex;
  document.documentElement.style.setProperty('--cust', hex);
  document.documentElement.style.setProperty('--cust-soft', hex + '30');
}

/* ---------------- Claude helper (Vercel /api/complete) ---------------- */
let _apiWarned = false;
async function askClaude(prompt, fallback, maxTokens = 1024) {
  try {
    const res = await fetch('/api/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, max_tokens: maxTokens }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (!_apiWarned && (res.status === 404 || res.status === 503)) {
        _apiWarned = true;
        console.warn(
          '[CEC Deck] /api/complete unavailable (' + res.status + '). ' +
          'Use `npm run start` or `vercel dev` — not `npx serve`. ' +
          (err.error || '')
        );
      }
      throw new Error(err.error || 'api-error');
    }
    const data = await res.json();
    return data.text || '';
  } catch (e) {
    console.warn('Claude call failed:', e.message || e);
    return fallback != null ? fallback : '';
  }
}
function extractJSON(text) {
  if (!text) return null;
  let t = text.replace(/```json|```/g,'').trim();
  const objM = t.match(/\{[\s\S]*\}/);
  const arrM = t.match(/\[[\s\S]*\]/);
  const raw = objM ? objM[0] : (arrM ? arrM[0] : null);
  if (!raw) return null;
  try { return JSON.parse(raw); }
  catch (e) {
    // try to repair truncated object
    let s = raw;
    if (!s.trim().endsWith('}') && !s.trim().endsWith(']')) {
      const last = s.lastIndexOf('",');
      if (last > 0) s = s.slice(0, last+1) + '}';
    }
    try { return JSON.parse(s); } catch(e2) { return null; }
  }
}

/* ---------------- Step navigation ---------------- */
function goToStep(n) {
  state.step = n;
  [0,1,2,3].forEach(i => { const s = document.getElementById('step-'+i); if (s) s.classList.toggle('hidden', i!==n); });
  // rail state
  document.querySelectorAll('.rail-step').forEach(el => {
    const i = +el.dataset.step;
    el.classList.toggle('active', i===n);
    el.classList.toggle('done', i<n);
  });
  if (n===1) triggerLogoSearch();
  if (n===2) {
    document.getElementById('ctx-company').textContent = state.company || 'them';
    if (!state.sectorsLoaded) detectSectors();
  }
  if (n===3) { document.getElementById('review-company').textContent = state.company || 'them'; buildReview(); }
  enter(document.getElementById('step-'+n), 0);
}

function startLogoSearch() {
  const v = document.getElementById('company-input').value.trim();
  if (!v) { document.getElementById('company-input').focus(); return; }
  state.company = v;
  state.repName = document.getElementById('rep-input').value.trim();
  goToStep(1);
}

/* ============================================================
   LOGO STEP
   ============================================================ */
function loadImage(src, timeout) {
  return new Promise(resolve => {
    const img = new Image();
    let done = false;
    const t = setTimeout(()=>{ if(!done){done=true;resolve(null);} }, timeout||3500);
    img.onload = () => { if(!done){done=true;clearTimeout(t); (img.naturalWidth>2 ? resolve(src) : resolve(null)); } };
    img.onerror = () => { if(!done){done=true;clearTimeout(t);resolve(null);} };
    img.src = src;
  });
}

async function triggerLogoSearch() {
  const company = state.company;
  document.getElementById('logo-title').textContent = 'Finding logos for ' + company;
  document.getElementById('logo-sub').textContent = 'Searching the web for the right mark…';
  document.getElementById('logo-grid').innerHTML = '';
  document.getElementById('logo-grid').classList.add('hidden');
  document.getElementById('logo-loading').classList.remove('hidden');
  document.getElementById('logo-next').disabled = true;
  state.logoSelected = false;

  // 1) Ask Claude for the company's domain(s) + brand color
  const prompt = `For the company "${company}", return ONLY raw JSON (no markdown):
{"domain":"primary domain like slb.com","alts":["other plausible domains, max 2"],"color":"#hex primary brand color","label":"clean display name"}
If unsure, give your best guess.`;
  let meta = extractJSON(await askClaude(prompt, '')) || {};
  const domain = (meta.domain || (company.toLowerCase().replace(/[^a-z0-9]/g,'') + '.com')).replace(/^https?:\/\//,'').replace(/\/$/,'');
  const alts = Array.isArray(meta.alts) ? meta.alts.slice(0,2) : [];
  if (meta.color && /^#?[0-9a-f]{6}$/i.test(meta.color.replace('#',''))) {
    setCustomerColor(meta.color.startsWith('#') ? meta.color : '#'+meta.color);
  }
  const label = meta.label || company;

  // 2) Try to load real logos from public sources (graceful if blocked)
  const domains = [domain, ...alts];
  const candidates = [];
  const tried = new Set();
  await Promise.all(domains.map(async d => {
    if (!d || tried.has(d)) return; tried.add(d);
    const url = 'https://logo.clearbit.com/' + d + '?size=200';
    const ok = await loadImage(url, 3500);
    if (ok) candidates.push({ type:'web', src: ok, label: d });
  }));

  // 3) Generated SVG wordmark fallback (always attempt)
  document.getElementById('logo-loading').classList.add('hidden');
  renderLogoCandidates(candidates, label, domain);

  // background: generate a clean SVG wordmark and append when ready
  generateWordmark(company, state.custColor).then(svgUrl => {
    if (svgUrl) appendLogoCandidate({ type:'wordmark', src: svgUrl, label:'generated wordmark' });
  });
}

async function generateWordmark(company, color) {
  const prompt = `Generate a clean, minimal SVG wordmark for "${company}". viewBox="0 0 240 60", transparent background, a single <text> in a bold sans-serif${color ? ', fill '+color : ''}, optionally a small simple geometric glyph. Inline attributes only, no external refs.
Return ONLY raw JSON (no markdown): {"svg64":"<the entire SVG string base64-encoded>"}`;
  const res = extractJSON(await askClaude(prompt, ''));
  if (!res || !res.svg64) return null;
  try {
    const svg = atob(res.svg64);
    if (!/<svg/i.test(svg)) return null;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  } catch(e) { return null; }
}

function logoInitials(company) {
  return (company.replace(/[^A-Za-z0-9 ]/g,'').trim().split(/\s+/).map(w=>w[0]).join('') || company.slice(0,2)).slice(0,3).toUpperCase();
}

function renderLogoCandidates(candidates, label, domain) {
  const grid = document.getElementById('logo-grid');
  grid.classList.remove('hidden');
  grid.innerHTML = '';
  const sub = document.getElementById('logo-sub');
  // always include an initials option
  const list = candidates.slice();
  list.push({ type:'initials', label: domain || (label.toLowerCase()+'.com') });

  sub.textContent = candidates.length
    ? `Found ${candidates.length} option${candidates.length>1?'s':''} — pick the right one, or upload your own.`
    : `No exact match online — choose a generated mark below, or upload the real logo.`;

  list.forEach((c, i) => appendLogoCandidate(c, i));
  // auto-select first
  setTimeout(()=>{ const f = grid.querySelector('.logo-opt'); if (f && !state.logoSelected) f.click(); }, 120);
}

function appendLogoCandidate(c, idx) {
  const grid = document.getElementById('logo-grid');
  const div = document.createElement('div');
  div.className = 'logo-opt';
  div.style.animationDelay = ((idx||0)*0.06) + 's';
  const tagLabel = { web:'Found online', wordmark:'Generated', initials:'Monogram', upload:'Uploaded' }[c.type] || '';
  let art;
  if (c.type === 'initials') {
    art = `<div class="lo-initials">${logoInitials(state.company)}</div>`;
  } else {
    art = `<div class="lo-art"><img src="${c.src}" alt=""></div>`;
  }
  div.innerHTML = `<span class="lo-check">${ICONS.check}</span>${art}<div class="lo-label">${c.label||''}</div><div class="lo-tag">${tagLabel}</div>`;
  div.onclick = () => {
    document.querySelectorAll('.logo-opt').forEach(el=>el.classList.remove('selected'));
    div.classList.add('selected');
    state.logoUrl = c.type==='initials' ? '' : (c.src||'');
    state.logoLabel = c.label || '';
    state.logoType = c.type;
    state.logoSelected = true;
    document.getElementById('logo-next').disabled = false;
  };
  grid.appendChild(div);
  enter(div, (idx||0)*0.06);
}

function skipLogo() { state.logoUrl=''; state.logoType='initials'; goToStep(2); }

/* upload */
function initUpload() {
  const dz = document.getElementById('dropzone');
  const input = document.getElementById('logo-file');
  if (!dz) return;
  dz.addEventListener('click', ()=>input.click());
  input.addEventListener('change', e => { if (e.target.files[0]) readLogoFile(e.target.files[0]); });
  ['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev, e=>{e.preventDefault();dz.classList.add('drag');}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev, e=>{e.preventDefault();dz.classList.remove('drag');}));
  dz.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) readLogoFile(f); });
}
function readLogoFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById('logo-grid').classList.remove('hidden');
    appendLogoCandidate({ type:'upload', src: reader.result, label: file.name }, 99);
    const opts = document.querySelectorAll('.logo-opt');
    if (opts.length) opts[opts.length-1].click();
  };
  reader.readAsDataURL(file);
}

/* ============================================================
   SECTOR DETECTION
   ============================================================ */
async function detectSectors() {
  const loading = document.getElementById('sector-loading');
  const placeholder = document.getElementById('sector-placeholder');
  const wrap = document.getElementById('sector-pills');
  if (loading) loading.classList.remove('hidden');

  const prompt = `Which of these industrial sectors does "${state.company}" operate in? Pick the 1-4 most relevant.
Return ONLY a raw JSON array of exact strings from this list (no markdown): ${JSON.stringify(ALL_SECTORS)}`;
  const parsed = extractJSON(await askClaude(prompt, '[]'));
  const suggested = Array.isArray(parsed) ? parsed.filter(s=>ALL_SECTORS.includes(s)) : [];
  state.selectedSectors = [...suggested];
  state.sectorsLoaded = true;
  if (loading) loading.classList.add('hidden');
  if (placeholder) placeholder.style.display = 'none';

  wrap.innerHTML = '';
  const ordered = [...new Set([...suggested, ...ALL_SECTORS])];
  ordered.forEach(sec => {
    const pill = document.createElement('div');
    pill.className = 'pill' + (suggested.includes(sec) ? ' selected' : '');
    pill.innerHTML = `<span class="pill-check">${ICONS.check}</span>${sec}`;
    pill.onclick = () => toggleSector(pill, sec);
    wrap.appendChild(pill);
  });
}
function toggleSector(el, sec) {
  el.classList.toggle('selected');
  if (el.classList.contains('selected')) { if(!state.selectedSectors.includes(sec)) state.selectedSectors.push(sec); }
  else state.selectedSectors = state.selectedSectors.filter(s=>s!==sec);
}

/* pains + audience */
function buildPains() {
  const grid = document.getElementById('pain-grid');
  grid.innerHTML = '';
  PAINS.forEach(p => {
    const card = document.createElement('div');
    card.className = 'pain-card' + (state.pains.includes(p.key)?' selected':'');
    card.innerHTML = `<span class="pc-icon">${ICONS[p.icon]}</span><div><div class="pc-title">${p.title}</div><div class="pc-desc">${p.desc}</div></div>`;
    card.onclick = () => { card.classList.toggle('selected'); if (card.classList.contains('selected')) { if(!state.pains.includes(p.key)) state.pains.push(p.key);} else state.pains = state.pains.filter(x=>x!==p.key); };
    grid.appendChild(card);
  });
}
function buildAudience() {
  const wrap = document.getElementById('audience-pills');
  wrap.innerHTML = '';
  AUDIENCE.forEach(a => {
    const pill = document.createElement('div');
    pill.className = 'pill' + (state.audience.includes(a.key)?' selected':'');
    pill.innerHTML = `<span class="pill-check">${ICONS.check}</span>${a.label}`;
    pill.onclick = () => { pill.classList.toggle('selected'); if (pill.classList.contains('selected')) { if(!state.audience.includes(a.key)) state.audience.push(a.key);} else state.audience = state.audience.filter(x=>x!==a.key); };
    wrap.appendChild(pill);
  });
}

/* review */
function buildReview() {
  const list = document.getElementById('review-list');
  list.innerHTML = SLIDE_NAMES.map((name,i)=>`
    <div class="review-item">
      <div class="ri-meta"><span class="ri-num">${String(i).padStart(2,'0')}</span>
        <div><div class="ri-name">${name}</div></div>
      </div>
      <div class="toggle ${state.slideToggles[i]?'on':''}" onclick="flipToggle(${i},this)"></div>
    </div>`).join('');
}
function flipToggle(i, el) { state.slideToggles[i] = !state.slideToggles[i]; el.classList.toggle('on', state.slideToggles[i]); }

/* ============================================================
   CONTENT GENERATION  (split across parallel calls — 1024 cap)
   ============================================================ */
function painText() {
  const lab = { 'data-silos':'data silos / OT-IT integration','pilot-purgatory':'pilot purgatory / no path to production','manual-reporting':'manual reporting and data pulls','maintenance-cost':'reactive maintenance and low uptime','compliance':'compliance, traceability and audit trails','workforce':'workforce knowledge loss' };
  const extra = (document.getElementById('pain-extra')?.value||'').trim();
  const base = state.pains.map(p=>lab[p]||p).join(', ') || 'general operational efficiency';
  return extra ? base + '. Also: ' + extra : base;
}
function audText() {
  const lab = { exec:'C-Suite/VP (ROI, strategic risk)', ops:'Operations/Plant (daily workflow)', it:'IT/Digital (infrastructure, integration)', data:'Data/Analytics (data quality)', engineering:'Engineering (asset reliability)', procurement:'Procurement (cost, vendor risk)' };
  const extra = (document.getElementById('audience-extra')?.value||'').trim();
  const base = state.audience.map(a=>lab[a]||a).join(', ') || 'a mixed industrial audience';
  return extra ? base + '. Also: ' + extra : base;
}

async function callContentA(ctx) {
  const p = `${ctx}
Return ONLY raw JSON (no markdown), concise (each value 1-2 sentences):
{"site_name":"realistic plant/site name for this company & sector",
"s0_body":"2 sentences: this company's operations generate constant data; two teams want to use it, each building from scratch",
"s0_uca_tag":"one word e.g. QUALITY","s0_uca_title":"<=8 words tied to pain #1","s0_uca_body":"2 sentences, their industry","s0_uca_owner":"realistic team name",
"s0_ucb_tag":"one word e.g. PERFORMANCE","s0_ucb_title":"<=8 words tied to pain #2","s0_ucb_body":"2 sentences","s0_ucb_owner":"realistic team name",
"s0_insight":"1 sentence: the foundation is built once and reused across every use case",
"s2_body":"2 sentences about their specific data sources landing in silos"}`;
  return extractJSON(await askClaude(p, ''));
}
async function callContentB(ctx) {
  const p = `${ctx}
Return ONLY raw JSON (no markdown), very concise:
{"sources":[{"type":"SHORT TYPE","protocol":"PROTOCOL","name":"system","desc":"<=6 words"} x6 realistic for this sector],
"kg_site":"site","kg_line":"production unit","kg_asset1":"equipment","kg_asset2":"equipment","kg_batch":"batch/run id","kg_material":"material/lot","kg_lab":"lab system","kg_ts":"3 signals e.g. Temp · Pressure · Flow","kg_event":"an event e.g. Downtime D-881"}`;
  return extractJSON(await askClaude(p, ''));
}
async function callContentC(ctx) {
  const p = `${ctx}
Return ONLY raw JSON (no markdown), concise:
{"tab0_title":"ML use case title for this sector","tab0_desc":"1 short sentence",
"tab1_title":"Flows app title","tab1_desc":"1 short sentence",
"trad_items":["4 short traditional-way pain steps"],"cog_items":["4 short Cognite advantages"],
"s7_label":"WHAT IT MEANS FOR ${state.company.toUpperCase()}",
"s7_body":"2 sentences wrapping the argument for this company",
"s7_c2_title":"<team A> gets a model","s7_c2_body":"1 sentence",
"s7_c3_title":"<team B> gets a Flow","s7_c3_body":"1 sentence",
"s7_one_liner":"the one-line argument: don't fund N separate data projects, fund one foundation"}`;
  return extractJSON(await askClaude(p, ''));
}

async function generateDeckContent() {
  const ctx = `You write tailored content for a Cognite industrial-AI sales deck for "${state.company}", sector: ${state.industry}. Top pains: ${painText()}. Audience: ${audText()}.`;
  const [a,b,c] = await Promise.all([callContentA(ctx), callContentB(ctx), callContentC(ctx)]);
  const fb = getFallbackContent();
  const merged = Object.assign({}, fb, a||{}, b||{}, c||{});
  if (!Array.isArray(merged.sources) || merged.sources.length < 3) merged.sources = fb.sources;
  if (!Array.isArray(merged.trad_items) || merged.trad_items.length < 3) merged.trad_items = fb.trad_items;
  if (!Array.isArray(merged.cog_items) || merged.cog_items.length < 3) merged.cog_items = fb.cog_items;
  return merged;
}

function getFallbackContent() {
  const ind = state.industry || 'industrial operations';
  const co = state.company || 'the customer';
  return {
    site_name: `${co} Site 1`,
    s0_body: `${co}'s ${ind} generate a continuous stream of operational data every shift — sensor readings, process logs, lab results and downtime events. Two teams want to use it today, and each is building from scratch.`,
    s0_uca_tag:'QUALITY', s0_uca_title:'Predict quality deviations before release', s0_uca_body:'Flag out-of-spec output and process anomalies before they reach the customer — instead of catching them at audit.', s0_uca_owner:'QA / Quality Management',
    s0_ucb_tag:'PERFORMANCE', s0_ucb_title:'Lift uptime and recover yield', s0_ucb_body:'Real-time performance, automatic downtime attribution and loss reduction — value going out the door every shift.', s0_ucb_owner:'Operations / Plant Leadership',
    s0_insight:`The value isn't any single model — it's that the contextualized data foundation is built once and reused across every ${ind} use case.`,
    s2_body:`Every system on site emits data, but it lands in separate silos with no shared meaning. Cognite ingests it as-is with prebuilt extractors for ${ind}.`,
    sources:[
      {type:'SENSOR / PLC', protocol:'OPC-UA', name:'SCADA Historian', desc:'Equipment time-series'},
      {type:'INLINE QA', protocol:'REST', name:'Inline QC', desc:'Per-unit measurements'},
      {type:'VISION', protocol:'FILES', name:'Camera System', desc:'Inspection images'},
      {type:'EXECUTION', protocol:'PostgreSQL', name:'MES', desc:'Batches, recipes, downtime'},
      {type:'LAB / LIMS', protocol:'ODBC', name:'Quality LIMS', desc:'Lab results & certificates'},
      {type:'ENTERPRISE', protocol:'SAP', name:'ERP & CMMS', desc:'Orders, assets, work orders'},
    ],
    kg_site:`${co} HQ`, kg_line:'Production Unit 1', kg_asset1:'Asset A-101', kg_asset2:'Asset B-202',
    kg_batch:'Batch B-001', kg_material:'Material lot M-001', kg_lab:'Lab QC-001', kg_ts:'Temp · Pressure · Flow', kg_event:'Downtime D-001, 42m',
    tab0_title:'Defect & spec prediction model', tab0_desc:'Use case A · Quality',
    tab1_title:'Performance & yield app', tab1_desc:'Use case B · Operations',
    trad_items:['Hunt for data across historian, MES, LIMS and ERP by hand','Manually align timestamps and join sources','Hand-label which runs were out of spec','Re-do all the plumbing for the next model'],
    cog_items:['Features arrive pre-joined and labeled from the graph','Pull a training set with the SDK in minutes','Write predictions back as graph properties','The next model reuses the exact same foundation'],
    s7_label:`WHAT IT MEANS FOR ${co.toUpperCase()}`,
    s7_body:`The data ${co} already produces becomes a foundation that quality, operations and maintenance all build on — without re-integrating it each time.`,
    s7_c2_title:'QA gets a model', s7_c2_body:'With cross-source features that are otherwise impractical to assemble.',
    s7_c3_title:'Ops gets a Flow', s7_c3_body:'With automatic downtime attribution and a loop that closes without an analyst in the middle.',
    s7_one_liner:`Don't fund three separate data projects. Fund one foundation — then harvest use cases off it, each faster and cheaper than the last.`,
  };
}

/* ============================================================
   SLIDE BACKDROPS — per-slide AI SVG scenes (company + industry)
   ============================================================ */
const SLIDE_BACKDROP_SPECS = [
  { slide: 0, topic: 'The setup', scene: 'wide industrial site with two production areas (quality lab + operations line), {industry} setting' },
  { slide: 1, topic: 'Data readiness reality check', scene: 'fragmented data silos, disconnected pipes and spreadsheets, industrial plant outline' },
  { slide: 2, topic: 'Raw data sources', scene: 'sensors, control room, lab, ERP icons as abstract equipment silhouettes on a plant' },
  { slide: 3, topic: 'Adding context', scene: 'connected nodes linking assets, batches, and signals — soft network over {industry} facility' },
  { slide: 4, topic: 'Industrial knowledge graph', scene: '3D-leaning abstract graph over rotating equipment cluster, {industry}' },
  { slide: 5, topic: 'Build on it (ML, apps, agents)', scene: 'layered digital layers over plant: model, dashboard, agent halo' },
  { slide: 6, topic: 'Compounding payoff / timelines', scene: 'timeline motif with accelerating curves over industrial skyline' },
  { slide: 7, topic: 'What it means', scene: 'foundation platform with multiple teams benefiting, {industry} campus' },
  { slide: 8, topic: 'Closing', scene: 'heroic wide {industry} landscape at dusk, optimistic, no text' },
];

function svg64ToDataUrl(svg64) {
  if (!svg64) return '';
  try {
    const svg = atob(svg64);
    if (!/<svg/i.test(svg)) return '';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  } catch (e) { return ''; }
}

function backdropContextLine() {
  const sectors = state.selectedSectors.length ? state.selectedSectors.join(', ') : state.industry;
  const pains = state.pains.length ? painText() : 'operational efficiency';
  const aud = state.audience.length ? audText() : 'mixed industrial stakeholders';
  const accent = state.custColor || '#1ca587';
  return `Company: ${state.company}. Target industry/business unit focus: ${sectors}. Pains: ${pains}. Audience: ${aud}. Brand accent color: ${accent}.`;
}

function getFallbackBackdropUrl(slideIdx) {
  const ind = (state.industry || 'industrial').replace(/[^a-z0-9]+/gi, ' ').trim().slice(0, 40);
  const accent = state.custColor || '#1ca587';
  const motifs = {
    0: `<rect width="1200" height="800" fill="#e8edf2"/><circle cx="200" cy="520" r="200" fill="${accent}" opacity="0.18"/><rect x="460" y="260" width="440" height="240" rx="28" fill="${accent}" opacity="0.12"/><path d="M60 640 L380 400 L720 480 L1140 620" stroke="${accent}" stroke-width="3" fill="none" opacity="0.28"/><path d="M200 200 L350 320 L520 180" stroke="#64748b" stroke-width="2" fill="none" opacity="0.2"/>`,
    1: `<rect width="1200" height="800" fill="#eef1f5"/><rect x="100" y="140" width="220" height="160" rx="10" fill="#94a3b8" opacity="0.22"/><rect x="400" y="200" width="200" height="140" rx="10" fill="#94a3b8" opacity="0.26"/><rect x="680" y="160" width="240" height="180" rx="10" fill="#94a3b8" opacity="0.18"/><path d="M180 340 L500 280 L820 360" stroke="#64748b" stroke-width="2" opacity="0.3" stroke-dasharray="10 12"/>`,
    2: `<rect width="1200" height="800" fill="#edf2f7"/><circle cx="280" cy="380" r="140" fill="${accent}" opacity="0.16"/><circle cx="680" cy="340" r="110" fill="${accent}" opacity="0.2"/><circle cx="980" cy="460" r="85" fill="${accent}" opacity="0.14"/><path d="M120 620 L1080 620" stroke="${accent}" opacity="0.25" stroke-width="4"/><rect x="500" y="120" width="200" height="80" rx="6" fill="#64748b" opacity="0.12"/>`,
    3: `<rect width="1200" height="800" fill="#ecf4f2"/><circle cx="380" cy="390" r="12" fill="${accent}" opacity="0.45"/><circle cx="580" cy="310" r="12" fill="${accent}" opacity="0.45"/><circle cx="780" cy="440" r="12" fill="${accent}" opacity="0.45"/><line x1="380" y1="390" x2="580" y2="310" stroke="${accent}" opacity="0.28" stroke-width="2"/><line x1="580" y1="310" x2="780" y2="440" stroke="${accent}" opacity="0.28" stroke-width="2"/><ellipse cx="600" cy="520" rx="280" ry="120" fill="none" stroke="${accent}" opacity="0.15" stroke-width="2"/>`,
    4: `<rect width="1200" height="800" fill="#eaf0f8"/><ellipse cx="600" cy="420" rx="340" ry="220" fill="none" stroke="${accent}" opacity="0.22" stroke-width="2"/><circle cx="460" cy="370" r="32" fill="${accent}" opacity="0.2"/><circle cx="620" cy="350" r="24" fill="${accent}" opacity="0.24"/><circle cx="720" cy="450" r="28" fill="${accent}" opacity="0.22"/>`,
    5: `<rect width="1200" height="800" fill="#edf5f2"/><rect x="180" y="520" width="840" height="12" fill="${accent}" opacity="0.2"/><rect x="260" y="400" width="680" height="10" fill="${accent}" opacity="0.26"/><rect x="340" y="280" width="520" height="8" fill="${accent}" opacity="0.32"/><circle cx="600" cy="180" r="60" fill="${accent}" opacity="0.1"/>`,
    6: `<rect width="1200" height="800" fill="#f0f2f6"/><path d="M100 640 Q380 500 600 520 T1100 400" fill="none" stroke="${accent}" stroke-width="5" opacity="0.28"/><path d="M100 680 Q450 600 650 580 T1100 480" fill="none" stroke="${accent}" stroke-width="3" opacity="0.18"/><line x1="200" y1="700" x2="1000" y2="700" stroke="#94a3b8" opacity="0.2" stroke-width="2"/>`,
    7: `<rect width="1200" height="800" fill="#ecf3f1"/><path d="M80 660 L600 220 L1120 660 Z" fill="${accent}" opacity="0.14"/><circle cx="600" cy="440" r="160" fill="${accent}" opacity="0.1"/><rect x="320" y="480" width="160" height="100" rx="8" fill="${accent}" opacity="0.08"/><rect x="720" y="480" width="160" height="100" rx="8" fill="${accent}" opacity="0.08"/>`,
    8: `<rect width="1200" height="800" fill="url(#g)"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d4ebe4"/><stop offset="1" stop-color="#dde4f5"/></linearGradient></defs><path d="M0 500 Q320 360 600 440 T1200 380 L1200 800 L0 800Z" fill="${accent}" opacity="0.2"/><circle cx="900" cy="200" r="120" fill="${accent}" opacity="0.08"/>`,
  };
  const body = motifs[slideIdx] || motifs[0];
  const label = `<text x="600" y="760" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#94a3b8" opacity="0.35">${ind}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">${body}${label}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

async function generateBackdropBatch(batch) {
  const ctx = backdropContextLine();
  const items = batch.map(b => ({
    slide: b.slide,
    topic: b.topic,
    scene: b.scene.replace(/\{industry\}/g, state.industry || 'industrial operations'),
  }));
  const prompt = `${ctx}

Generate subtle BACKGROUND illustrations (one per slide) for a Cognite sales deck.
Each is shown at ~18% opacity behind UI — minimalist, soft, NO text, NO logos, NO people faces. Use medium-contrast shapes (not invisible washes).
Use the brand accent sparingly. Prefer line-art / soft shapes / light gradients. viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice".

Slides:
${items.map(i => `- slide ${i.slide} (${i.topic}): ${i.scene}`).join('\n')}

Return ONLY raw JSON array (no markdown):
[{"slide":0,"svg64":"<entire SVG base64-encoded>"}, ...]
Keep each SVG under 4KB decoded — simple paths only.`;

  const parsed = extractJSON(await askClaude(prompt, '[]', 4096));
  const out = {};
  if (!Array.isArray(parsed)) return out;
  parsed.forEach(row => {
    if (row == null || row.slide == null) return;
    const url = svg64ToDataUrl(row.svg64);
    if (url) out[row.slide] = url;
  });
  return out;
}

async function generateSlideBackdrops() {
  const batches = [
    SLIDE_BACKDROP_SPECS.slice(0, 3),
    SLIDE_BACKDROP_SPECS.slice(3, 6),
    SLIDE_BACKDROP_SPECS.slice(6, 9),
  ];
  const merged = {};
  const results = await Promise.all(
    batches.map(batch => generateBackdropBatch(batch).catch(() => ({})))
  );
  results.forEach(part => Object.assign(merged, part));
  for (let i = 0; i < 9; i++) {
    if (!merged[i]) merged[i] = getFallbackBackdropUrl(i);
  }
  return merged;
}
