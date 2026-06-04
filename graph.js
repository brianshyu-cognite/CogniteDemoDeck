/* ============================================================
   Cognite Sales Experience — Knowledge Graph engine
   Slot 3: animated 2D graph with data-type nodes + flowing links
   Slot 4: interactive 3D rotating knowledge graph
   Overrides the placeholder renderKG/highlightNode from app-deck.js.
   ============================================================ */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = {
    asset:'var(--accent-strong)', unit:'var(--accent-strong)', batch:'var(--fjord-550)',
    quality:'var(--green-500)', event:'var(--orange-500)', sky:'var(--sky-500)',
    fjord:'var(--fjord-550)', dusk:'var(--dusk-550)', orange:'var(--orange-500)'
  };
  const DARKCOLORS = {
    asset:'var(--nordic-300)', unit:'var(--nordic-300)', batch:'var(--fjord-400)',
    quality:'var(--green-400)', event:'var(--orange-400)', sky:'var(--sky-300)',
    fjord:'var(--fjord-400)', dusk:'var(--dusk-400)', orange:'var(--orange-400)'
  };
  function col(c){ return (document.documentElement.getAttribute('data-theme')==='dark' ? DARKCOLORS : COLORS)[c] || 'var(--fg-muted)'; }

  const LEGEND = [
    { c:'asset', label:'Assets & sites' },
    { c:'sky', label:'Time series' },
    { c:'fjord', label:'Documents' },
    { c:'dusk', label:'3D models' },
    { c:'quality', label:'Lab & quality' },
    { c:'event', label:'Events' },
  ];

  function ic(name){ return (window.ICONS && window.ICONS[name]) || ''; }

  /** Inset normalized coords so nodes aren't clipped at canvas edges */
  function layoutP2(p) {
    const m = 0.14;
    return [m + p[0] * (1 - 2 * m), m + p[1] * (1 - 2 * m)];
  }

  function buildData(c) {
    const nodes = [
      { id:'site',   label:c.kg_site,     sub:'Site',           cat:'asset',   icon:'layers',  p2:[0.11,0.17], p3:[0,-0.78,0] },
      { id:'unit',   label:c.kg_line,     sub:'Production unit', cat:'unit',    icon:'gauge',   p2:[0.11,0.52], p3:[-0.05,-0.25,0.15] },
      { id:'a1',     label:c.kg_asset1,   sub:'Equipment',       cat:'asset',   icon:'gauge',   p2:[0.13,0.80], p3:[-0.62,0.18,0.4] },
      { id:'a2',     label:c.kg_asset2,   sub:'Equipment',       cat:'asset',   icon:'gauge',   p2:[0.40,0.81], p3:[0.55,0.22,-0.3] },
      { id:'ts',     label:c.kg_ts,       sub:'Time series',     cat:'sky',     icon:'wave',    p2:[0.34,0.30], p3:[-0.95,0.5,0.05] },
      { id:'doc',    label:'P&ID · O&M manuals', sub:'Documents', cat:'fjord',  icon:'doc',     p2:[0.33,0.62], p3:[-0.5,0.62,0.7] },
      { id:'model',  label:'Plant 3D scan',  sub:'3D model',     cat:'dusk',    icon:'cube',    p2:[0.30,0.05], p3:[-0.2,-0.45,0.82] },
      { id:'image',  label:'Inspection images', sub:'Images',    cat:'orange',  icon:'image',   p2:[0.58,0.84], p3:[0.5,0.62,0.3] },
      { id:'batch',  label:c.kg_batch,    sub:'Production run',  cat:'batch',   icon:'db',      p2:[0.60,0.52], p3:[0.12,0.08,-0.6] },
      { id:'order',  label:'Work order',  sub:'ERP',             cat:'batch',   icon:'db',      p2:[0.84,0.16], p3:[0.7,-0.5,-0.55] },
      { id:'material',label:c.kg_material, sub:'Material',       cat:'quality', icon:'flask',   p2:[0.87,0.50], p3:[0.92,0.2,-0.45] },
      { id:'lab',    label:c.kg_lab,      sub:'Lab result',      cat:'quality', icon:'flask',   p2:[0.87,0.83], p3:[0.9,-0.1,-0.15] },
      { id:'event',  label:c.kg_event,    sub:'Event',           cat:'event',   icon:'alert',   p2:[0.61,0.77], p3:[0.3,0.6,-0.5] },
    ];
    const edges = [
      ['site','unit'],['unit','a1'],['unit','a2'],['unit','batch'],
      ['a1','ts'],['a1','doc'],['a1','model'],['a2','image'],['a2','event'],
      ['batch','order'],['batch','material'],['material','lab'],['batch','event'],['a1','batch'],['site','model']
    ];
    return { nodes, edges };
  }

  function buildLegend(slot) {
    const el = document.getElementById('kg-legend-'+slot);
    if (!el) return;
    el.innerHTML = LEGEND.map(l=>`<span class="kl"><span class="ld" style="background:${col(l.c)}"></span>${l.label}</span>`).join('');
  }

  // ---- per-slot timer registry ----
  const timers = {};
  function clearTimers(slot){ (timers[slot]||[]).forEach(t=>{clearInterval(t);clearTimeout(t);}); timers[slot]=[]; }
  function reg(slot,t){ (timers[slot]=timers[slot]||[]).push(t); return t; }

  /* ===================== 2D animated ===================== */
  function render2D(slot) {
    const c = (window.state && state.content) || (window.getFallbackContent && getFallbackContent());
    const canvas = document.getElementById('kg-canvas-'+slot);
    const svg = document.getElementById('kg-svg-'+slot);
    if (!canvas || !svg || !c) return;
    clearTimers(slot);
    buildLegend(slot);
    Array.from(canvas.querySelectorAll('.kg-node')).forEach(n=>n.remove());
    svg.innerHTML = '';
    const W = canvas.offsetWidth || 900, H = canvas.offsetHeight || 440;
    const { nodes, edges } = buildData(c);
    const byId = id => nodes.find(n=>n.id===id);
    const px = n => { const p = layoutP2(n.p2); return [p[0]*W, p[1]*H]; };

    // edges + pulses
    const pulses = [];
    edges.forEach(([a,b]) => {
      const n1 = byId(a), n2 = byId(b); if (!n1||!n2) return;
      const [x1,y1] = px(n1), [x2,y2] = px(n2);
      const line = document.createElementNS(NS,'line');
      line.setAttribute('x1',x1); line.setAttribute('y1',y1); line.setAttribute('x2',x2); line.setAttribute('y2',y2);
      line.dataset.from=a; line.dataset.to=b;
      svg.appendChild(line);
      const dot = document.createElementNS(NS,'circle');
      dot.setAttribute('r','3'); dot.setAttribute('class','kg-pulse');
      dot.style.fill = col(n2.cat);
      svg.appendChild(dot);
      pulses.push({ dot, x1,y1,x2,y2, t: Math.random() });
    });

    // flowing pulses (setInterval = reliable everywhere)
    reg(slot, setInterval(() => {
      pulses.forEach(p => {
        p.t += 0.018; if (p.t > 1) p.t -= 1;
        const e = p.t<0.5 ? 2*p.t*p.t : 1-Math.pow(-2*p.t+2,2)/2;
        p.dot.setAttribute('cx', p.x1 + (p.x2-p.x1)*e);
        p.dot.setAttribute('cy', p.y1 + (p.y2-p.y1)*e);
        p.dot.style.opacity = (0.35 + 0.65*Math.sin(p.t*Math.PI)).toFixed(2);
      });
    }, 33));

    // nodes
    nodes.forEach((n,i) => {
      const div = document.createElement('div');
      div.className = 'kg-node kg2d';
      div.id = `kg-${slot}-node-${n.id}`;
      const p = layoutP2(n.p2);
      div.style.left = (p[0]*100)+'%';
      div.style.top = (p[1]*100)+'%';
      div.style.setProperty('--node-color', col(n.cat));
      div.innerHTML = `<span class="kn-ic">${ic(n.icon)}</span><span class="kn-txt"><span class="kn-label">${esc(n.label)}</span><span class="kn-sub">${esc(n.sub)}</span></span>`;
      div.onclick = () => highlight2D(slot, n.id, edges, nodes);
      canvas.appendChild(div);
      if (window.enter) enter(div, 0.1 + i*0.05);
    });
  }

  function highlight2D(slot, id, edges, nodes) {
    const conn = new Set([id]);
    edges.forEach(([a,b])=>{ if(a===id)conn.add(b); if(b===id)conn.add(a); });
    nodes.forEach(n=>{
      const el = document.getElementById(`kg-${slot}-node-${n.id}`);
      if (el){ el.classList.toggle('lit', conn.has(n.id)); el.classList.toggle('dim', !conn.has(n.id)); }
    });
    document.querySelectorAll(`#kg-svg-${slot} line`).forEach(l=>{
      l.classList.toggle('lit', l.dataset.from===id || l.dataset.to===id);
    });
  }

  /* ===================== 3D interactive ===================== */
  function render3D(slot) {
    const c = (window.state && state.content) || (window.getFallbackContent && getFallbackContent());
    const canvas = document.getElementById('kg-canvas-'+slot);
    const svg = document.getElementById('kg-svg-'+slot);
    if (!canvas || !svg || !c) return;
    clearTimers(slot);
    buildLegend(slot);
    Array.from(canvas.querySelectorAll('.kg-node')).forEach(n=>n.remove());
    svg.innerHTML = '';
    canvas.classList.add('kg-3d');
    const { nodes, edges } = buildData(c);
    const byId = id => nodes.find(n=>n.id===id);

    // build node divs + edge lines once
    const lineEls = edges.map(([a,b]) => {
      const l = document.createElementNS(NS,'line'); l.dataset.from=a; l.dataset.to=b; svg.appendChild(l); return l;
    });
    nodes.forEach(n => {
      const div = document.createElement('div');
      div.className = 'kg-node kg3d nc-'+n.cat;
      div.id = `kg-${slot}-node-${n.id}`;
      div.style.setProperty('--node-color', col(n.cat));
      div.innerHTML = `<span class="kn-ic">${ic(n.icon)}</span><span class="kn-txt"><span class="kn-label">${esc(n.label)}</span><span class="kn-sub">${esc(n.sub)}</span></span>`;
      canvas.appendChild(div);
      n._el = div;
    });

    let angleY = -0.5, angleX = 0.32, dragging = false, lastX=0, lastY=0, autov = 0.006;

    function project() {
      const W = canvas.offsetWidth || 900, H = canvas.offsetHeight || 440;
      const cx = W/2, cy = H/2, scale = Math.min(W,H)*0.38;
      const cY=Math.cos(angleY), sY=Math.sin(angleY), cX=Math.cos(angleX), sX=Math.sin(angleX);
      nodes.forEach(n => {
        const [x,y,z] = n.p3;
        let x1 = x*cY - z*sY, z1 = x*sY + z*cY, y1 = y;
        let y2 = y1*cX - z1*sX, z2 = y1*sX + z1*cX;
        const persp = 1/(1 + z2*0.42);
        n._sx = cx + x1*scale*persp;
        n._sy = cy + y2*scale*persp;
        n._depth = z2;
        n._persp = persp;
        const opacity = Math.max(0.4, Math.min(1, 1 - (z2+1)*0.32));
        const el = n._el;
        el.style.left = n._sx+'px'; el.style.top = n._sy+'px';
        el.style.transform = `translate(-50%,-50%) scale(${(0.72+persp*0.36).toFixed(3)})`;
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = Math.round((2-z2)*100);
      });
      lineEls.forEach((l,i) => {
        const n1 = byId(edges[i][0]), n2 = byId(edges[i][1]);
        l.setAttribute('x1',n1._sx); l.setAttribute('y1',n1._sy);
        l.setAttribute('x2',n2._sx); l.setAttribute('y2',n2._sy);
        l.style.opacity = Math.max(0.12, 0.5 - (n1._depth+n2._depth)*0.18).toFixed(2);
      });
    }
    project();
    reg(slot, setInterval(() => { if (!dragging) { angleY += autov; project(); } }, 33));

    // drag to rotate
    function down(e){ dragging=true; const p=pt(e); lastX=p.x; lastY=p.y; canvas.classList.add('grabbing'); }
    function move(e){ if(!dragging) return; const p=pt(e); angleY += (p.x-lastX)*0.01; angleX += (p.y-lastY)*0.008; angleX=Math.max(-0.9,Math.min(0.9,angleX)); lastX=p.x; lastY=p.y; project(); e.preventDefault(); }
    function up(){ dragging=false; canvas.classList.remove('grabbing'); }
    function pt(e){ const t=e.touches?e.touches[0]:e; return {x:t.clientX,y:t.clientY}; }
    canvas.onpointerdown = down; window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    canvas.ontouchstart = down; canvas.ontouchmove = move; canvas.ontouchend = up;
    // store cleanup for listeners
    reg(slot, { });
    canvas._cleanup = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }

  function esc(s){ return (s==null?'':String(s)).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  // public override
  window.renderKG = function (slot, showAll) {
    const canvas = document.getElementById('kg-canvas-'+slot);
    if (canvas && canvas._cleanup) { try{canvas._cleanup();}catch(e){} canvas._cleanup=null; }
    if (slot === 4) render3D(slot); else render2D(slot);
  };
  window.highlightNode = function(){};
})();
