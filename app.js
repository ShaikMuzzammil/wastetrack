/* ═══════════════════════════════════════════════════════
   WasteTrack — app.js  v2.0
   Global Waste Analytics · World Bank WAW 3.0
   ═══════════════════════════════════════════════════════ */
'use strict';
// ── Data Engine ───────────────────────────────────────
const DATA = RAW_DATA.filter(r => r.country && r.country.length < 60 && r.region && r.region.length < 40);
const n    = v => (v !== null && v !== undefined && !isNaN(v)) ? v : null;
const f    = (v, s='') => n(v) !== null ? v + s : 'N/A';
const fNum = (v, dec=1) => n(v) !== null ? Number(v).toFixed(dec) : 'N/A';
const aggSum  = (list, key) => list.reduce((s, r) => s + (r[key] || 0), 0);
const aggAvg  = (list, key) => { const vs = list.map(r => r[key]).filter(v => v !== null && !isNaN(v)); return vs.length ? +(vs.reduce((s,x) => s+x,0)/vs.length).toFixed(2) : null; };
const aggTopN = (list, key, n) => [...list].sort((a, b) => (b[key]||0) - (a[key]||0)).slice(0, n);
const aggRank = (list, key, country) => [...list].sort((a,b) => (b[key]||0)-(a[key]||0)).findIndex(r => r.country === country) + 1;
const aggGroup= (list, key) => list.reduce((acc, r) => { const k = r[key]||'Unknown'; acc[k] = acc[k]?[...acc[k],r]:[r]; return acc; }, {});
const WITH_WASTE    = DATA.filter(r => r.total_waste_mt);
const WITH_PERCAP   = DATA.filter(r => r.per_capita_kg);
const WITH_RECYCLING= DATA.filter(r => r.recycling_rate);
const WITH_GDP      = DATA.filter(r => r.gdp_per_capita && r.per_capita_kg);
const REGIONS       = aggGroup(DATA, 'region');
const GLOBAL_AVG_PERCAP    = aggAvg(WITH_PERCAP, 'per_capita_kg');
const GLOBAL_AVG_RECYCLING = aggAvg(WITH_RECYCLING, 'recycling_rate');
const TOTAL_WASTE          = aggSum(WITH_WASTE, 'total_waste_mt');
const TOTAL_2050           = aggSum(DATA.filter(r => r.proj_2050_mt), 'proj_2050_mt');
const REGIONS_SORTED = Object.entries(REGIONS).map(([region, recs]) => ({
  region,
  countryCount : recs.length,
  totalWaste   : aggSum(recs.filter(r => r.total_waste_mt), 'total_waste_mt'),
  avgPerCapita : aggAvg(recs.filter(r => r.per_capita_kg),  'per_capita_kg'),
  avgRecycling : aggAvg(recs.filter(r => r.recycling_rate), 'recycling_rate'),
})).sort((a, b) => b.totalWaste - a.totalWaste);
// ── Country coords (for globe) ───────────────────────
const COORDS = {
  "Afghanistan":[33.9,67.7],"Albania":[41.2,20.2],"Algeria":[28.0,1.7],"Angola":[-11.2,17.9],
  "Argentina":[-38.4,-63.6],"Armenia":[40.1,45.0],"Australia":[-25.3,133.8],"Austria":[47.5,14.6],
  "Azerbaijan":[40.1,47.6],"Bangladesh":[23.7,90.4],"Belgium":[50.5,4.5],"Bolivia":[-16.3,-63.6],
  "Brazil":[-14.2,-51.9],"Bulgaria":[42.7,25.5],"Burkina Faso":[12.4,-1.6],"Cambodia":[12.6,104.9],
  "Cameroon":[3.9,11.5],"Canada":[56.1,-106.3],"Chile":[-35.7,-71.5],"China":[35.9,104.2],
  "Colombia":[4.6,-74.1],"Costa Rica":[9.7,-83.8],"Croatia":[45.1,15.2],"Czech Republic":[49.8,15.5],
  "Denmark":[56.3,9.5],"Ecuador":[-1.8,-78.2],"Egypt, Arab Rep.":[26.8,30.8],
  "El Salvador":[13.8,-88.9],"Estonia":[58.6,25.0],"Ethiopia":[9.1,40.5],"Finland":[61.9,25.7],
  "France":[46.2,2.2],"Germany":[51.2,10.5],"Ghana":[7.9,-1.0],"Greece":[39.1,21.8],
  "Guatemala":[15.8,-90.2],"Hungary":[47.2,19.5],"India":[20.6,78.9],
  "Indonesia":[-0.8,113.9],"Iran":[32.4,53.7],"Iraq":[33.2,43.7],"Ireland":[53.4,-8.2],
  "Israel":[31.0,34.9],"Italy":[41.9,12.6],"Japan":[36.2,138.3],"Jordan":[30.6,36.2],
  "Kazakhstan":[48.0,66.9],"Kenya":[0.0,37.9],"Kuwait":[29.3,47.5],"Lebanon":[33.9,35.5],
  "Malaysia":[4.2,109.5],"Mexico":[23.6,-102.6],"Morocco":[31.8,-7.1],"Mozambique":[-18.7,35.5],
  "Myanmar":[16.9,96.1],"Nepal":[28.4,84.1],"Netherlands":[52.1,5.3],"New Zealand":[-40.9,174.9],
  "Nigeria":[9.1,8.7],"Norway":[60.5,8.5],"Pakistan":[30.4,69.4],"Panama":[8.5,-80.8],
  "Peru":[-9.2,-75.0],"Philippines":[12.9,121.8],"Poland":[51.9,19.1],"Portugal":[39.4,-8.2],
  "Romania":[45.9,24.9],"Russian Federation":[61.5,105.3],"Saudi Arabia":[23.9,45.1],
  "Senegal":[14.5,-14.5],"Serbia":[44.0,21.0],"Singapore":[1.4,103.8],
  "Slovak Republic":[48.7,19.7],"South Africa":[-30.6,22.9],"Spain":[40.5,-3.7],
  "Sri Lanka":[7.9,80.8],"Sudan":[12.9,30.2],"Sweden":[60.1,18.6],"Switzerland":[46.8,8.2],
  "Tanzania":[6.4,34.9],"Thailand":[15.9,101.0],"Tunisia":[33.9,9.5],"Türkiye":[38.9,35.2],
  "Ukraine":[48.4,31.2],"United Arab Emirates":[23.4,53.8],"United Kingdom":[55.4,-3.4],
  "United States":[37.1,-95.7],"Uruguay":[-32.5,-55.8],"Uzbekistan":[41.4,64.6],
  "Venezuela, RB":[6.4,-66.6],"Viet Nam":[14.1,108.3],"Yemen, Rep.":[15.6,48.5],
  "Zambia":[-13.1,27.9],"Zimbabwe":[-19.0,29.9]
};
function getCoords(country) {
  if (COORDS[country]) return COORDS[country];
  const m = Object.keys(COORDS).find(c =>
    country.toLowerCase().includes(c.toLowerCase()) || c.toLowerCase().includes(country.toLowerCase())
  );
  return m ? COORDS[m] : [20, 0];
}
// ── Helpers ───────────────────────────────────────────
function findCountry(name) {
  const q = name.toLowerCase().trim();
  return DATA.find(r => r.country.toLowerCase() === q) ||
         DATA.find(r => r.country.toLowerCase().includes(q) || q.includes(r.country.toLowerCase()));
}
function calcEcoScore(r) {
  const scores = [];
  if (r.recycling_rate !== null)          scores.push({ w:3, v: Math.min(100, r.recycling_rate * 2) });
  if (r.composting_pct !== null)          scores.push({ w:2, v: Math.min(100, r.composting_pct * 3) });
  if (r.open_dump_pct !== null)           scores.push({ w:3, v: Math.max(0, 100 - r.open_dump_pct) });
  if (r.collection_coverage_pct !== null) scores.push({ w:2, v: r.collection_coverage_pct });
  if (!scores.length) return null;
  const tw = scores.reduce((s, x) => s + x.w, 0);
  return Math.round(scores.reduce((s, x) => s + x.v * x.w, 0) / tw);
}
// Chart registry
let CHARTS = {};
function dc(id) { if (CHARTS[id]) { CHARTS[id].destroy(); delete CHARTS[id]; } }
const TK = { font: { family: 'Space Grotesk', size: 11 }, color: '#6b6760' };
const GC = 'rgba(255,255,255,0.04)';
// UI state
let CURRENT_DATA = null;
let CURRENT_MODE = 'analyse';
let SELECTED_YEAR = 'current';
// ── ACCORDION helper ──────────────────────────────────
function makeAccordion(id, icon, title, subtitle, badge, bodyHtml, startOpen = false) {
  const openCls = startOpen ? ' open' : '';
  return `
  <div class="acc-section${openCls}" id="acc-${id}">
    <div class="acc-header" onclick="toggleAcc('${id}')">
      <div class="acc-header-left">
        <span class="acc-icon">${icon}</span>
        <div>
          <div class="acc-title">${title}${badge ? `<span class="acc-badge">${badge}</span>` : ''}</div>
          <div class="acc-sub">${subtitle}</div>
        </div>
      </div>
      <span class="acc-chevron">▼</span>
    </div>
    <div class="acc-body">
      <div class="acc-inner">${bodyHtml}</div>
    </div>
  </div>`;
}
function toggleAcc(id) {
  const el = document.getElementById('acc-' + id);
  if (!el) return;
  el.classList.toggle('open');
  // After opening, trigger chart redraws if needed
  if (el.classList.contains('open')) {
    setTimeout(() => { Object.values(CHARTS).forEach(c => { try { c.resize(); } catch(e){} }); }, 350);
  }
}
function openAcc(id) {
  const el = document.getElementById('acc-' + id);
  if (el && !el.classList.contains('open')) el.classList.add('open');
}
function openAllAcc() {
  document.querySelectorAll('.acc-section').forEach(el => el.classList.add('open'));
}
// ── PRINT ─────────────────────────────────────────────
function doPrint() {
  // Force all accordions open before printing
  openAllAcc();
  // Let the DOM update, then print
  setTimeout(() => {
    window.print();
  }, 400);
}
// ── INIT ──────────────────────────────────────────────
function init() {
  // Stats bar
  document.getElementById('g1').textContent = DATA.length;
  document.getElementById('g2').textContent = TOTAL_WASTE.toFixed(0) + ' Mt';
  document.getElementById('g3').textContent = GLOBAL_AVG_PERCAP ? GLOBAL_AVG_PERCAP.toFixed(0) + ' kg' : '—';
  document.getElementById('g4').textContent = GLOBAL_AVG_RECYCLING ? GLOBAL_AVG_RECYCLING.toFixed(1) + '%' : '—';
  document.getElementById('g5').textContent = Object.keys(REGIONS).length;
  const years = DATA.map(r => r.year).filter(y => y && y > 1900);
  document.getElementById('g6').textContent = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : '—';
  document.getElementById('g7').textContent = TOTAL_2050.toFixed(0) + ' Mt';
  // Dropdowns
  setupDropdown(document.getElementById('ci'),  document.getElementById('dd'),  () => doSearch());
  setupDropdown(document.getElementById('cc1'), document.getElementById('dd1'));
  setupDropdown(document.getElementById('cc2'), document.getElementById('dd2'));
  document.getElementById('ci').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
  // Insert print header into body (hidden on screen, shown in print)
  const ph = document.createElement('div');
  ph.className = 'print-header';
  ph.innerHTML = `<span class="print-h1">WasteTrack — Global Waste Generation Trajectories &amp; Aggregation Analytics</span>
    <span class="print-h2">World Bank · What a Waste 3.0 · 217 Countries · CC-BY 4.0 · datacatalog.worldbank.org</span>`;
  document.body.insertBefore(ph, document.getElementById('mainContent'));
}
function setupDropdown(input, dd, onSelect) {
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { dd.style.display = 'none'; return; }
    const matches = DATA.filter(r => r.country.toLowerCase().includes(q)).slice(0, 9);
    if (!matches.length) { dd.style.display = 'none'; return; }
    dd.innerHTML = matches.map(c =>
      `<div class="dd-item" onclick="pickDD('${input.id}','${dd.id}','${c.country.replace(/'/g,"\\'")}')">
        <span>${c.flag || '🌐'}</span>
        <span style="flex:1">${c.country}</span>
        <span class="dd-region">${c.region}</span>
      </div>`
    ).join('');
    dd.style.display = 'block';
  });
  document.addEventListener('click', e => { if (!e.target.closest('.input-wrap')) dd.style.display = 'none'; });
}
function pickDD(inputId, ddId, name) {
  document.getElementById(inputId).value = name;
  document.getElementById(ddId).style.display = 'none';
}
// ── MODE SWITCHING ────────────────────────────────────
function switchMode(mode) {
  CURRENT_MODE = mode;
  ['analyse','compare','top'].forEach(m => {
    document.getElementById('tab' + m.charAt(0).toUpperCase() + m.slice(1))?.classList.toggle('active', m === mode);
    document.getElementById('panel' + m.charAt(0).toUpperCase() + m.slice(1))?.classList.toggle('hidden', m !== mode);
  });
  const titles = {
    analyse: ['Country Analysis',   'Search any country for detailed waste analytics'],
    compare: ['Compare Countries',  'Select two countries to see side-by-side metrics'],
    top:     ['Global Rankings',    'Top countries by any waste metric'],
  };
  document.getElementById('modeTitle').textContent = titles[mode][0];
  document.getElementById('modeDesc').textContent  = titles[mode][1];
}
// ── ANALYSE MODE ──────────────────────────────────────
function doSearch() {
  const name = document.getElementById('ci').value.trim();
  if (!name) return;
  SELECTED_YEAR = 'current';
  document.getElementById('mc').innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading analysis…</p></div>';
  const d = findCountry(name);
  if (!d) {
    document.getElementById('mc').innerHTML = `<div class="err-box"><h3>Country Not Found</h3><p>No record for "<strong>${name}</strong>". Use dropdown suggestions while typing.</p></div>`;
    return;
  }
  CURRENT_DATA = d;
  // Spin globe
  if (window.solarEarth) {
    const [lat, lon] = getCoords(d.country);
    window.solarEarth.spinTo(lat, lon, d.country);
  }
  const cmp = {
    rankTotal  : aggRank(WITH_WASTE, 'total_waste_mt', d.country),
    rankPercap : aggRank(WITH_PERCAP, 'per_capita_kg', d.country),
    total      : DATA.length
  };
  const ecoScore  = calcEcoScore(d);
  const pctChange = d.total_waste_mt && d.proj_2050_mt
    ? ((d.proj_2050_mt - d.total_waste_mt) / d.total_waste_mt * 100).toFixed(0) : null;
  const projList = [
    { key:'current', label:`Current (${d.year||'N/A'})`, val:d.total_waste_mt },
    { key:'2022',    label:'2022 Projection',             val:d.proj_2022_mt  },
    { key:'2030',    label:'2030 Projection',             val:d.proj_2030_mt  },
    { key:'2040',    label:'2040 Projection',             val:d.proj_2040_mt  },
    { key:'2050',    label:'2050 Projection (BAU)',       val:d.proj_2050_mt  },
  ];
  const kpiList = [
    { cls:'c-green',  lbl:'Waste Per Person',       val: d.per_capita_kg !== null ? d.per_capita_kg.toFixed(0) : 'N/A', unit:'kg / person / year', note:`Rank #${cmp.rankPercap} · World avg ${GLOBAL_AVG_PERCAP?.toFixed(0)||'—'} kg` },
    { cls:'c-blue',   lbl:'Recycling Rate',         val: d.recycling_rate !== null ? d.recycling_rate + '%' : 'N/A',                             unit:'share of waste recycled' },
    { cls:'c-yellow', lbl:'Organic Waste Share',    val: d.organic_waste_pct !== null ? d.organic_waste_pct + '%' : 'N/A',                       unit:'food & garden waste' },
    { cls:'c-purple', lbl:'Plastic Waste Share',    val: d.plastic_waste_pct !== null ? d.plastic_waste_pct + '%' : 'N/A',                       unit:'% of total waste stream' },
    { cls:'c-teal',   lbl:'Collection Coverage',   val: d.collection_coverage_pct !== null ? d.collection_coverage_pct + '%' : 'N/A',           unit:'population with service' },
    { cls:'c-orange', lbl:'Open Dumping Rate',      val: d.open_dump_pct !== null ? d.open_dump_pct + '%' : 'N/A',                              unit:'waste openly disposed' },
  ];
  // ── Section 1: Key Metrics (open by default) ──
  const kpiBody = `
    <div class="kpi-grid" style="margin-top:4px;">
      ${kpiList.map(k => `
        <div class="kpi-card ${k.cls}">
          <div class="kpi-lbl">${k.lbl}</div>
          <div class="kpi-val">${k.val}</div>
          <div class="kpi-unit">${k.unit}</div>
          ${k.note ? `<div class="kpi-note">${k.note}</div>` : ''}
        </div>`).join('')}
    </div>`;
  // ── Section 2: Waste Trajectory ──
  const trajBody = `
    <div style="margin-bottom:14px;">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
        ${projList.map(p => `<button class="yr-btn${p.key==='current'?' active':''}" data-year="${p.key}" onclick="selectYear('${p.key}')">${p.label}</button>`).join('')}
        <span class="yr-note">World Bank model · Mt/yr</span>
      </div>
      <div class="year-focus-card" id="yfCard">
        <div class="yfc-label">Waste — Current (${d.year||'N/A'}) · Measured data</div>
        <div class="yfc-row">
          <div class="yfc-val">${f(d.total_waste_mt)}</div>
          <div class="yfc-unit">million tonnes/yr</div>
        </div>
        <div class="yfc-note">Verified World Bank data · Data year ${d.year||'N/A'}</div>
      </div>
    </div>
    <div class="traj-box"><canvas id="trajC"></canvas></div>
    ${pctChange ? `<div style="margin-top:12px;font-family:var(--grotesk);font-size:12px;color:var(--ink3)">📈 Projected waste growth to 2050: <strong style="color:var(--red)">+${pctChange}%</strong> under business-as-usual scenario</div>` : ''}
    <div class="proj-grid" style="margin-top:18px;">
      ${projList.map(p => `
        <div class="proj-item${p.key==='current'?' current':''}" data-year="${p.key}" onclick="selectYear('${p.key}')">
          <div class="proj-year-lbl">${p.label}</div>
          <div class="proj-val">${f(p.val)}</div>
          <div class="proj-unit">Mt/yr</div>
        </div>`).join('')}
    </div>`;
  // ── Section 3: Waste Composition Charts ──
  const chartsBody = `
    <div class="chart-grid">
      <div class="chart-card full">
        <div class="chart-title">Waste Composition Breakdown</div>
        <div class="chart-sub">${d.country} · ${d.year||'N/A'} · Percentage of total waste stream by type</div>
        <div class="chart-box"><canvas id="compC"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Per Capita — Global Ranking</div>
        <div class="chart-sub">Top countries by kg/person/year · ${d.country} highlighted in orange</div>
        <div class="chart-box"><canvas id="rankC"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Waste Treatment Methods</div>
        <div class="chart-sub">${d.country} · How waste is disposed — landfill, incineration, recycling, composting</div>
        <div class="chart-box"><canvas id="treatC"></canvas></div>
      </div>
    </div>`;
  // ── Section 4: Wealth vs Waste ──
  const gdpBody = `
    <div style="font-family:var(--grotesk);font-size:12px;color:var(--ink3);margin-bottom:14px;">
      Each dot represents one country. Wealthier nations often generate more waste per person — but exceptions exist.
      <strong style="color:var(--accent)">${d.country}</strong> is highlighted in orange.
    </div>
    <div class="chart-box-tall"><canvas id="gdpC"></canvas></div>`;
  // ── Section 5: Circular Economy Score ──
  const ecoBody = ecoScore !== null ? `
    <div class="eco-score-grid">
      <div class="eco-score-circle" style="--score-pct:${ecoScore}%">
        <div class="eco-score-inner">
          <div class="eco-score-num">${ecoScore}</div>
          <div class="eco-score-max">/100</div>
        </div>
      </div>
      <div>
        <div style="font-family:var(--grotesk);font-size:12px;color:var(--ink2);margin-bottom:14px;">
          Composite score based on recycling, composting, collection coverage, and avoidance of open dumping.
          Higher = more circular economy practices.
        </div>
        <div class="eco-components" id="ecoComps"></div>
      </div>
    </div>` : `<div style="color:var(--ink3);font-family:var(--grotesk);font-size:13px;">Insufficient data to calculate circular economy score for ${d.country}.</div>`;
  // ── Section 6: Global Comparison ──
  const peers  = [
    { label: d.country,                    val: d.per_capita_kg,   hi: true  },
    { label: 'World Average',              val: GLOBAL_AVG_PERCAP, hi: false },
    { label: 'Highest — Barbados (~1402)', val: 1402,              hi: false },
    { label: 'Lowest — Burkina Faso (~21)',val: 21,                hi: false },
  ];
  const maxP   = Math.max(...peers.map(p => p.val || 0));
  const cmpBody = `
    <div style="font-family:var(--grotesk);font-size:12px;color:var(--ink3);margin-bottom:18px;">
      Per capita waste generated (kg/person/year) — comparing ${d.country} with global benchmarks.
    </div>
    ${peers.map(p => `
    <div class="cmp-row">
      <div class="cmp-meta">
        <span class="cmp-label">${p.label}</span>
        <span class="cmp-value">${p.val ? p.val + ' kg/cap' : 'N/A'}</span>
      </div>
      <div class="cmp-track">
        <div class="cmp-fill" data-p="${p.val ? (p.val/maxP).toFixed(3) : 0}" style="background:${p.hi?'var(--accent)':'rgba(255,255,255,0.18)'}"></div>
      </div>
    </div>`).join('')}`;
  // ── Section 7: Regional Overview ──
  const maxRegW = Math.max(...REGIONS_SORTED.map(r => r.totalWaste));
  const regBody = `
    <div style="font-family:var(--grotesk);font-size:12px;color:var(--ink3);margin-bottom:18px;">
      Waste totals aggregated across ${DATA.length} countries by World Bank region.
      <strong style="color:var(--accent)">${d.region}</strong> is highlighted below.
    </div>
    <div class="region-grid">
      ${REGIONS_SORTED.map(r => `
        <div class="region-card${r.region === d.region ? ' active' : ''}">
          <div class="region-name">${r.region}</div>
          <div class="region-count">${r.countryCount} countries tracked</div>
          <div class="region-stat"><span>Total Waste Generated</span><span class="region-val">${r.totalWaste.toFixed(1)} Mt/yr</span></div>
          <div class="region-stat"><span>Avg Per Capita</span><span class="region-val">${r.avgPerCapita ? r.avgPerCapita + ' kg' : 'N/A'}</span></div>
          <div class="region-stat"><span>Avg Recycling Rate</span><span class="region-val">${r.avgRecycling ? r.avgRecycling + '%' : 'N/A'}</span></div>
        </div>`).join('')}
    </div>`;
  // ── Section 8: Full Data Summary ──
  const summaryBody = `
    <div style="font-family:var(--grotesk);font-size:12px;color:var(--ink3);margin-bottom:16px;">
      All verified data fields for ${d.country} from the World Bank What a Waste 3.0 dataset.
    </div>
    <div class="stats-grid">
      ${[
        {lbl:'Total Waste',          val: d.total_waste_mt ? d.total_waste_mt + ' Mt/yr' : 'N/A'},
        {lbl:'Per Capita',           val: d.per_capita_kg ? d.per_capita_kg + ' kg/yr' : 'N/A'},
        {lbl:'Recycling Rate',       val: d.recycling_rate !== null ? d.recycling_rate + '%' : 'N/A'},
        {lbl:'Organic Waste',        val: d.organic_waste_pct !== null ? d.organic_waste_pct + '%' : 'N/A'},
        {lbl:'Plastic Waste',        val: d.plastic_waste_pct !== null ? d.plastic_waste_pct + '%' : 'N/A'},
        {lbl:'Collection Coverage',  val: d.collection_coverage_pct !== null ? d.collection_coverage_pct + '%' : 'N/A'},
        {lbl:'Open Dumping',         val: d.open_dump_pct !== null ? d.open_dump_pct + '%' : 'N/A'},
        {lbl:'Sanitary Landfill',    val: d.sanitary_landfill_pct !== null ? d.sanitary_landfill_pct + '%' : 'N/A'},
        {lbl:'Incineration',         val: d.incineration_pct !== null ? d.incineration_pct + '%' : 'N/A'},
        {lbl:'Composting',           val: d.composting_pct !== null ? d.composting_pct + '%' : 'N/A'},
        {lbl:'GDP per Capita',       val: d.gdp_per_capita ? '$' + d.gdp_per_capita.toLocaleString() : 'N/A'},
        {lbl:'Population',           val: d.population ? (d.population/1e6).toFixed(2) + 'M' : 'N/A'},
        {lbl:'2022 Projection',      val: d.proj_2022_mt ? d.proj_2022_mt + ' Mt' : 'N/A'},
        {lbl:'2030 Projection',      val: d.proj_2030_mt ? d.proj_2030_mt + ' Mt' : 'N/A'},
        {lbl:'2040 Projection',      val: d.proj_2040_mt ? d.proj_2040_mt + ' Mt' : 'N/A'},
        {lbl:'2050 Projection',      val: d.proj_2050_mt ? d.proj_2050_mt + ' Mt' : 'N/A'},
        {lbl:'Circular Eco Score',   val: ecoScore !== null ? ecoScore + ' / 100' : 'N/A'},
        {lbl:'Global Rank (Total)',  val: '#' + cmp.rankTotal + ' of ' + cmp.total},
      ].map(s => `<div class="stats-item"><div class="stats-lbl">${s.lbl}</div><div class="stats-val">${s.val}</div></div>`).join('')}
    </div>
    <div style="margin-top:18px;font-family:var(--grotesk);font-size:11px;color:var(--ink3);">
      Source: World Bank What a Waste 3.0 ·
      <a href="https://datacatalog.worldbank.org/search/dataset/0039597" target="_blank" rel="noopener" style="color:var(--blue)">datacatalog.worldbank.org</a>
      · Data year: ${d.year||'N/A'} · License: CC-BY 4.0
    </div>
    <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
    </div>`;
  // ── ASSEMBLE ALL SECTIONS ──
  document.getElementById('mc').innerHTML = `
    <div class="source-banner">
      <div class="source-dot"></div>
      <div class="source-txt">
        <strong>World Bank · What a Waste 3.0</strong> ·
        ${d.flag||'🌐'} ${d.country} · ${d.region} · Data Year: ${d.year||'N/A'} ·
        Global Rank by Waste Volume: <strong>#${cmp.rankTotal} of ${cmp.total}</strong>
      </div>
    </div>
    <div class="result-header">
      <div>
        <div class="country-name">${d.flag||'🌐'} ${d.country}</div>
        <div class="country-sub">${d.region} · World Bank WAW 3.0 · Data Year ${d.year||'N/A'}</div>
      </div>
      <div class="rh-actions">
        <div class="rank-badge">Rank #${cmp.rankTotal} / ${cmp.total}</div>
      </div>
    </div>
    ${makeAccordion('kpi', '📊', 'Key Waste Metrics', `Core waste indicators for ${d.country} — volume, composition, recycling, and infrastructure`, 'Verified data', kpiBody, true)}
    ${makeAccordion('traj', '📈', 'Waste Generation Trajectory', `How much waste ${d.country} generates now and projections through 2050 under business-as-usual`, pctChange ? `+${pctChange}% to 2050` : '', trajBody, true)}
    ${makeAccordion('charts', '🗂️', 'Waste Composition & Rankings', `Breakdown of waste types, treatment methods, and how ${d.country} ranks globally per person`, '', chartsBody, false)}
    ${makeAccordion('gdp', '💰', 'GDP vs Waste Correlation', `Relationship between national wealth and per capita waste generation across ${WITH_GDP.length} countries`, '', gdpBody, false)}
    ${ecoScore !== null ? makeAccordion('eco', '♻️', 'Circular Economy Score', `Composite circular economy index for ${d.country} — recycling, composting, collection, open dumping`, `Score: ${ecoScore}/100`, ecoBody, false) : ''}
    ${makeAccordion('cmp', '🌍', 'Global Comparison', `How ${d.country}'s per capita waste compares to world average, highest, and lowest nations`, '', cmpBody, false)}
    ${makeAccordion('reg', '🗺️', 'Regional Overview', `Waste totals across all ${Object.keys(REGIONS).length} World Bank regions — ${d.region} highlighted`, '', regBody, false)}
    ${makeAccordion('sum', '📋', 'Complete Data Summary', `All verified data fields for ${d.country} from World Bank What a Waste 3.0`, 'All fields', summaryBody, false)}
  `;
  // Eco score components
  if (ecoScore !== null) {
    const comps = [
      { lbl:'Recycling Rate',       val:d.recycling_rate,           max:100, unit:'%', col:'var(--blue)'   },
      { lbl:'Composting Rate',      val:d.composting_pct,           max:40,  unit:'%', col:'var(--green)'  },
      { lbl:'Collection Coverage',  val:d.collection_coverage_pct,  max:100, unit:'%', col:'var(--teal)'   },
      { lbl:'Avoiding Open Dumps',  val:d.open_dump_pct !== null ? (100-d.open_dump_pct) : null, max:100, unit:'%', col:'var(--accent)' },
    ];
    const ecEl = document.getElementById('ecoComps');
    if (ecEl) ecEl.innerHTML = comps.map(c => `
      <div class="eco-comp">
        <div class="eco-comp-lbl">${c.lbl}</div>
        <div class="eco-comp-bar-wrap">
          <div class="eco-comp-bar" data-w="${c.val!==null?(c.val/c.max).toFixed(3):0}" style="background:${c.col};width:0%"></div>
        </div>
        <div class="eco-comp-val">${c.val!==null?c.val.toFixed(1)+c.unit:'N/A'}</div>
      </div>`).join('');
  }
  // Animate comparison bars
  requestAnimationFrame(() => {
    document.querySelectorAll('.cmp-fill').forEach(el => el.style.transform = `scaleX(${el.dataset.p})`);
    document.querySelectorAll('.eco-comp-bar').forEach(el => el.style.width = `${el.dataset.w * 100}%`);
  });
  // Render charts (KPI + Trajectory sections are open, charts lazy-load on open)
  renderCharts(d);
}
// ── CHARTS ───────────────────────────────────────────
function renderCharts(d) {
  ['comp','rank','treat','traj','gdp'].forEach(id => dc(id));
  // Trajectory (section 2, open by default)
  const trajPoints = [
    { year: d.year||2020, val: d.total_waste_mt, measured:true  },
    { year: 2022,          val: d.proj_2022_mt,  measured:false },
    { year: 2030,          val: d.proj_2030_mt,  measured:false },
    { year: 2040,          val: d.proj_2040_mt,  measured:false },
    { year: 2050,          val: d.proj_2050_mt,  measured:false },
  ].filter(p => p.val !== null);
  if (trajPoints.length >= 2) {
    const mIdx = trajPoints.findIndex(p => !p.measured);
    CHARTS['traj'] = new Chart(document.getElementById('trajC'), {
      type:'line',
      data:{ labels:trajPoints.map(p=>p.year), datasets:[
        { label:'Measured',  data:trajPoints.map((p,i)=>i<=(mIdx>0?mIdx-1:0)?p.val:null),
          borderColor:'#e8834a', backgroundColor:'rgba(232,131,74,0.12)', borderWidth:3,
          pointRadius:7, pointBackgroundColor:'#e8834a', fill:true, tension:0.4 },
        { label:'Projected', data:trajPoints.map((p,i)=>i>=(mIdx>0?mIdx-1:0)?p.val:null),
          borderColor:'#60a5fa', backgroundColor:'rgba(96,165,250,0.08)', borderWidth:2.5,
          borderDash:[7,4], pointRadius:5, pointBackgroundColor:'#60a5fa', fill:true, tension:0.4 },
      ]},
      options:{ responsive:true, maintainAspectRatio:false,
        interaction:{mode:'index',intersect:false},
        plugins:{ legend:{labels:{color:'#a8a4a0',font:{family:'Space Grotesk',size:11}}},
          tooltip:{callbacks:{label:ctx=>`${ctx.dataset.label}: ${ctx.raw?.toFixed(2)||''} Mt/yr`}} },
        scales:{ x:{grid:{color:GC},ticks:TK}, y:{grid:{color:GC},ticks:{...TK,callback:v=>v+' Mt'}} }
      }
    });
  }
  // Composition — only render when section is visible
  setTimeout(() => {
    const compList = [
      {label:'Organic/Food', val:d.organic_waste_pct,  color:'#4ade80'},
      {label:'Plastic',      val:d.plastic_waste_pct,  color:'#f87171'},
      {label:'Recycled',     val:d.recycling_rate,     color:'#60a5fa'},
      {label:'Incinerated',  val:d.incineration_pct,   color:'#fb923c'},
      {label:'Composted',    val:d.composting_pct,     color:'#facc15'},
      {label:'Open Dumped',  val:d.open_dump_pct,      color:'#a78bfa'},
    ].filter(c => c.val !== null && c.val > 0);
    if (document.getElementById('compC') && compList.length) {
      CHARTS['comp'] = new Chart(document.getElementById('compC'), {
        type:'bar',
        data:{ labels:compList.map(c=>c.label), datasets:[{data:compList.map(c=>c.val||0), backgroundColor:compList.map(c=>c.color), borderRadius:6}] },
        options:{ responsive:true, maintainAspectRatio:false,
          plugins:{legend:{display:false}},
          scales:{x:{grid:{display:false},ticks:TK},y:{grid:{color:GC},ticks:{...TK,callback:v=>v+'%'},max:100}} }
      });
    }
    // Per capita ranking
    const top12 = aggTopN(WITH_PERCAP,'per_capita_kg',12);
    if (!top12.some(t => t.country === d.country) && d.per_capita_kg) top12.push(d);
    const ranked = [...top12].sort((a,b)=>(b.per_capita_kg||0)-(a.per_capita_kg||0)).slice(0,12);
    if (document.getElementById('rankC')) {
      CHARTS['rank'] = new Chart(document.getElementById('rankC'), {
        type:'bar',
        data:{ labels:ranked.map(r=>r.country.length>13?r.country.slice(0,13)+'…':r.country),
          datasets:[{data:ranked.map(r=>r.per_capita_kg),
            backgroundColor:ranked.map(r=>r.country===d.country?'#e8834a':'rgba(96,165,250,0.22)'),borderRadius:4}] },
        options:{ indexAxis:'y', responsive:true, maintainAspectRatio:false,
          plugins:{legend:{display:false}},
          scales:{x:{grid:{color:GC},ticks:TK},y:{grid:{display:false},ticks:{...TK,font:{size:10}}}} }
      });
    }
    // Treatment doughnut
    const treatList = [
      {label:'Open Dump',        val:d.open_dump_pct,          color:'#f87171'},
      {label:'Sanitary Landfill',val:d.sanitary_landfill_pct,  color:'#60a5fa'},
      {label:'Incineration',     val:d.incineration_pct,       color:'#fb923c'},
      {label:'Recycling',        val:d.recycling_rate,         color:'#4ade80'},
      {label:'Composting',       val:d.composting_pct,         color:'#facc15'},
    ].filter(t => t.val && t.val > 0);
    if (document.getElementById('treatC') && treatList.length) {
      CHARTS['treat'] = new Chart(document.getElementById('treatC'), {
        type:'doughnut',
        data:{labels:treatList.map(t=>t.label),datasets:[{data:treatList.map(t=>t.val),backgroundColor:treatList.map(t=>t.color),borderWidth:0,hoverOffset:8}]},
        options:{responsive:true,maintainAspectRatio:false,
          plugins:{legend:{position:'bottom',labels:{font:{size:10},color:'#a8a4a0',padding:12}}}}
      });
    }
    // GDP scatter
    const scatterData = WITH_GDP.map(r => ({x:r.gdp_per_capita,y:r.per_capita_kg,country:r.country,flag:r.flag||'🌐'}));
    const myPt = scatterData.find(s => s.country === d.country);
    if (document.getElementById('gdpC')) {
      CHARTS['gdp'] = new Chart(document.getElementById('gdpC'), {
        type:'scatter',
        data:{datasets:[
          {label:'All Countries', data:scatterData.filter(s=>s.country!==d.country),
            backgroundColor:'rgba(96,165,250,0.14)', borderColor:'rgba(96,165,250,0.3)', pointRadius:4, pointHoverRadius:6},
          ...(myPt?[{label:d.country, data:[myPt],
            backgroundColor:'#e8834a', borderColor:'#e8834a', pointRadius:10, pointHoverRadius:13}]:[])
        ]},
        options:{responsive:true,maintainAspectRatio:false,
          plugins:{legend:{labels:{color:'#a8a4a0',font:{family:'Space Grotesk',size:11}}},
            tooltip:{callbacks:{label:ctx=>{const p=ctx.raw; const match=scatterData.find(s=>s.x===p.x&&s.y===p.y); return `${match?.country||''}: GDP $${p.x?.toFixed(0)}, ${p.y?.toFixed(0)} kg/cap`;} }}},
          scales:{
            x:{grid:{color:GC},ticks:{...TK,callback:v=>'$'+v.toLocaleString()},title:{display:true,text:'GDP per Capita (USD)',color:'#6b6760',font:{size:11}}},
            y:{grid:{color:GC},ticks:{...TK,callback:v=>v+' kg'},title:{display:true,text:'Waste per Capita (kg/yr)',color:'#6b6760',font:{size:11}}}
          }}
      });
    }
  }, 100);
}
// ── YEAR SELECTOR ─────────────────────────────────────
function selectYear(key) {
  if (!CURRENT_DATA) return;
  SELECTED_YEAR = key;
  const d = CURRENT_DATA;
  document.querySelectorAll('.yr-btn').forEach(b => b.classList.toggle('active', b.dataset.year === key));
  document.querySelectorAll('.proj-item').forEach(el => el.classList.toggle('sel', el.dataset.year === key));
  const projMap = {
    current: { label:`Current (${d.year||'N/A'})`, val:d.total_waste_mt,   note:'Verified World Bank measured data'     },
    '2022':  { label:'2022 Projection',             val:d.proj_2022_mt,    note:'World Bank projection model (2022)'    },
    '2030':  { label:'2030 Projection',             val:d.proj_2030_mt,    note:'World Bank projection model (2030)'    },
    '2040':  { label:'2040 Projection',             val:d.proj_2040_mt,    note:'World Bank projection model (2040)'    },
    '2050':  { label:'2050 Projection (BAU)',        val:d.proj_2050_mt,    note:'Business-as-usual scenario to 2050'    },
  };
  const yr = projMap[key] || projMap.current;
  const card = document.getElementById('yfCard');
  if (card) card.innerHTML = `
    <div class="yfc-label">Waste — ${yr.label} · ${key==='current'?'Measured':'Projected'}</div>
    <div class="yfc-row">
      <div class="yfc-val">${yr.val!==null&&yr.val!==undefined?yr.val:'N/A'}</div>
      <div class="yfc-unit">million tonnes/yr</div>
    </div>
    <div class="yfc-note">${yr.note}</div>`;
}
// ── CSV DOWNLOAD ──────────────────────────────────────
function downloadCSV() {
  if (!CURRENT_DATA) return;
  const d = CURRENT_DATA;
  const fields = [
    ['Country',d.country],['Region',d.region],['Data Year',d.year],
    ['Total Waste (Mt/yr)',d.total_waste_mt],['Per Capita (kg/yr)',d.per_capita_kg],
    ['Recycling Rate (%)',d.recycling_rate],['Organic Waste (%)',d.organic_waste_pct],
    ['Plastic Waste (%)',d.plastic_waste_pct],['GDP per Capita (USD)',d.gdp_per_capita],
    ['Population',d.population],['Collection Coverage (%)',d.collection_coverage_pct],
    ['Open Dumping (%)',d.open_dump_pct],['Sanitary Landfill (%)',d.sanitary_landfill_pct],
    ['Incineration (%)',d.incineration_pct],['Composting (%)',d.composting_pct],
    ['Projection 2022 (Mt)',d.proj_2022_mt],['Projection 2030 (Mt)',d.proj_2030_mt],
    ['Projection 2040 (Mt)',d.proj_2040_mt],['Projection 2050 (Mt)',d.proj_2050_mt],
    ['Circular Economy Score',calcEcoScore(d)],
    ['Global Rank (Total Waste)',aggRank(WITH_WASTE,'total_waste_mt',d.country)],
    ['Global Rank (Per Capita)',aggRank(WITH_PERCAP,'per_capita_kg',d.country)],
    ['Total Countries in Dataset',DATA.length],
    ['World Avg Per Capita (kg)',GLOBAL_AVG_PERCAP],
    ['Source','World Bank What a Waste 3.0'],
    ['Dataset URL','https://datacatalog.worldbank.org/search/dataset/0039597'],
    ['License','CC-BY 4.0'],
  ];
  const csvContent = fields.map(f => f[0]).join(',') + '\n' + fields.map(f => f[1]!=null?`"${f[1]}"`:'""').join(',');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csvContent], {type:'text/csv'}));
  a.download = `WasteTrack_${d.country.replace(/\s+/g,'_')}_WorldBank.csv`;
  a.click();
}
// ── COMPARE MODE ──────────────────────────────────────
function doCompare() {
  const n1 = document.getElementById('cc1').value.trim();
  const n2 = document.getElementById('cc2').value.trim();
  if (!n1 || !n2) { alert('Please enter two countries to compare.'); return; }
  const d1 = findCountry(n1), d2 = findCountry(n2);
  if (!d1 || !d2) {
    document.getElementById('mc').innerHTML = `<div class="err-box"><h3>Country Not Found</h3><p>Could not find "<strong>${!d1?n1:n2}</strong>". Use dropdown suggestions.</p></div>`;
    return;
  }
  renderCompare(d1, d2);
  if (window.solarEarth) {
    const [lat1,lon1] = getCoords(d1.country);
    window.solarEarth.spinTo(lat1, lon1, `${d1.country} vs ${d2.country}`);
  }
}
function renderCompare(d1, d2) {
  const metrics = [
    {key:'total_waste_mt',       label:'Total Waste Generated',    fmt:v=>v!=null?v.toFixed(2)+' Mt':'N/A',   lowerBetter:true },
    {key:'per_capita_kg',        label:'Waste Per Person (kg/yr)', fmt:v=>v!=null?v.toFixed(0)+' kg':'N/A',   lowerBetter:true },
    {key:'recycling_rate',       label:'Recycling Rate',           fmt:v=>v!=null?v.toFixed(1)+'%':'N/A',     lowerBetter:false},
    {key:'organic_waste_pct',    label:'Organic Waste Share',      fmt:v=>v!=null?v.toFixed(1)+'%':'N/A',     lowerBetter:false},
    {key:'open_dump_pct',        label:'Open Dumping Rate',        fmt:v=>v!=null?v.toFixed(1)+'%':'N/A',     lowerBetter:true },
    {key:'collection_coverage_pct',label:'Collection Coverage',   fmt:v=>v!=null?v.toFixed(1)+'%':'N/A',     lowerBetter:false},
    {key:'gdp_per_capita',       label:'GDP per Capita (USD)',     fmt:v=>v?'$'+v.toFixed(0):'N/A',           lowerBetter:false},
    {key:'proj_2050_mt',         label:'2050 Waste Projection',    fmt:v=>v!=null?v.toFixed(2)+' Mt':'N/A',   lowerBetter:true },
  ];
  const eco1 = calcEcoScore(d1), eco2 = calcEcoScore(d2);
  // Metric rows HTML
  const metricRows = metrics.map(m => {
    const v1=d1[m.key], v2=d2[m.key];
    const max=Math.max(v1||0,v2||0)||1;
    const winner=v1===null||v2===null?null:m.lowerBetter?(v1<v2?d1.country:v1>v2?d2.country:'tie'):(v1>v2?d1.country:v1<v2?d2.country:'tie');
    return `<div class="compare-metric-row">
      <div class="cmr-label">${m.label}</div>
      <div class="cmr-bars">
        <div class="cmr-bar-wrap right">
          <div class="cmr-val" style="color:${winner===d1.country?'var(--accent)':winner===d2.country?'var(--ink3)':'var(--ink)'}">${m.fmt(v1)}</div>
          <div class="cmr-bar-track" style="direction:rtl">
            <div class="cmr-bar-fill" data-w="${v1?(v1/max).toFixed(3):0}" style="background:var(--accent);transform-origin:right;width:0%"></div>
          </div>
        </div>
        <div class="cmr-winner ${winner==='tie'?'tie':''}">${winner==='tie'?'TIE':winner?'✓':''}</div>
        <div class="cmr-bar-wrap">
          <div class="cmr-bar-track">
            <div class="cmr-bar-fill" data-w="${v2?(v2/max).toFixed(3):0}" style="background:var(--blue);width:0%"></div>
          </div>
          <div class="cmr-val" style="color:${winner===d2.country?'var(--blue)':winner===d1.country?'var(--ink3)':'var(--ink)'}">${m.fmt(v2)}</div>
        </div>
      </div>
    </div>`;
  }).join('');
  // Charts HTML
  const cmpChartsHtml = `
    <div class="compare-charts-grid">
      <div class="chart-card">
        <div class="chart-title">Waste Trajectory Comparison</div>
        <div class="chart-sub">Current to 2050 projected waste · million tonnes/year</div>
        <div class="chart-box"><canvas id="cmpTrajC"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Waste Composition Side-by-Side</div>
        <div class="chart-sub">Organic, plastic, recycling, incineration, composting — percentage breakdown</div>
        <div class="chart-box"><canvas id="cmpCompC"></canvas></div>
      </div>
    </div>`;
  const cmpMetricsBody = metricRows + `<div style="margin-top:10px;font-family:var(--grotesk);font-size:11px;color:var(--ink3)">✓ = better value for that metric · Lower is better for waste volume, open dumping | Higher is better for recycling, collection</div>`;
  document.getElementById('mc').innerHTML = `
    <div class="result-header" style="margin-bottom:16px;">
      <div>
        <div class="country-name" style="font-size:28px;">${d1.flag||'🌐'} ${d1.country} <span style="color:var(--ink3);font-size:20px;font-style:italic">vs</span> ${d2.flag||'🌐'} ${d2.country}</div>
        <div class="country-sub">World Bank WAW 3.0 · Side-by-side comparison</div>
      </div>
    </div>
    <div class="compare-countries-header">
      <div class="cc-side">
        <div class="cc-flag">${d1.flag||'🌐'}</div>
        <div class="cc-name">${d1.country}</div>
        <div class="cc-meta">${d1.region} · Data year ${d1.year||'N/A'}</div>
        ${eco1!==null?`<div style="margin-top:8px;font-family:var(--grotesk);font-size:11px;color:var(--teal)">♻ Eco Score: <strong>${eco1}/100</strong></div>`:''}
      </div>
      <div class="cc-vs">vs</div>
      <div class="cc-side b">
        <div class="cc-flag">${d2.flag||'🌐'}</div>
        <div class="cc-name">${d2.country}</div>
        <div class="cc-meta">${d2.region} · Data year ${d2.year||'N/A'}</div>
        ${eco2!==null?`<div style="margin-top:8px;font-family:var(--grotesk);font-size:11px;color:var(--teal)">♻ Eco Score: <strong>${eco2}/100</strong></div>`:''}
      </div>
    </div>
    ${makeAccordion('cmpMetrics','⚖️','Metric-by-Metric Comparison',`${d1.country} vs ${d2.country} — all key waste indicators compared side by side`,'',cmpMetricsBody,true)}
    ${makeAccordion('cmpCharts','📊','Trajectory & Composition Charts',`Visual comparison of waste growth trajectories and waste stream composition`,'',cmpChartsHtml,true)}
  `;
  requestAnimationFrame(() => {
    document.querySelectorAll('.cmr-bar-fill').forEach(el => { el.style.width = `${parseFloat(el.dataset.w||0)*100}%`; });
  });
  ['cmpTraj','cmpComp'].forEach(id => dc(id));
  const years = [d1.year||2020, 2022, 2030, 2040, 2050];
  const v1arr = [d1.total_waste_mt,d1.proj_2022_mt,d1.proj_2030_mt,d1.proj_2040_mt,d1.proj_2050_mt];
  const v2arr = [d2.total_waste_mt,d2.proj_2022_mt,d2.proj_2030_mt,d2.proj_2040_mt,d2.proj_2050_mt];
  CHARTS['cmpTraj'] = new Chart(document.getElementById('cmpTrajC'), {
    type:'line',
    data:{labels:years, datasets:[
      {label:d1.country,data:v1arr,borderColor:'#e8834a',backgroundColor:'rgba(232,131,74,0.08)',borderWidth:2.5,pointRadius:5,fill:true,tension:0.4},
      {label:d2.country,data:v2arr,borderColor:'#60a5fa',backgroundColor:'rgba(96,165,250,0.08)',borderWidth:2.5,pointRadius:5,fill:true,tension:0.4},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{labels:{color:'#a8a4a0',font:{family:'Space Grotesk',size:11}}}},
      scales:{x:{grid:{color:GC},ticks:TK},y:{grid:{color:GC},ticks:{...TK,callback:v=>v+' Mt'}}}
    }
  });
  const cats = ['Organic','Plastic','Recycling','Incineration','Composting'];
  const keys = ['organic_waste_pct','plastic_waste_pct','recycling_rate','incineration_pct','composting_pct'];
  CHARTS['cmpComp'] = new Chart(document.getElementById('cmpCompC'), {
    type:'bar',
    data:{labels:cats, datasets:[
      {label:d1.country,data:keys.map(k=>d1[k]||0),backgroundColor:'rgba(232,131,74,0.7)',borderRadius:4},
      {label:d2.country,data:keys.map(k=>d2[k]||0),backgroundColor:'rgba(96,165,250,0.7)',borderRadius:4},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{labels:{color:'#a8a4a0',font:{family:'Space Grotesk',size:11}}}},
      scales:{x:{grid:{display:false},ticks:TK},y:{grid:{color:GC},ticks:{...TK,callback:v=>v+'%'}}}
    }
  });
}
// ── RANKINGS MODE ─────────────────────────────────────
function doTop() {
  const metric = document.getElementById('topMetric').value;
  const nVal   = parseInt(document.getElementById('topN').value) || 10;
  const valid  = DATA.filter(r => r[metric] !== null && !isNaN(r[metric]));
  const list   = aggTopN(valid, metric, nVal);
  const maxVal = list[0] ? list[0][metric] : 1;
  const mlabels = {
    total_waste_mt:'Total Waste Generated (Mt/yr)',
    per_capita_kg:'Waste Per Person (kg/yr)',
    recycling_rate:'Recycling Rate (%)',
    gdp_per_capita:'GDP per Capita (USD)',
    collection_coverage_pct:'Waste Collection Coverage (%)',
    open_dump_pct:'Open Dumping Rate (%)',
    proj_2050_mt:'Projected Waste in 2050 (Mt)',
  };
  const mfmt = {
    total_waste_mt:v=>v.toFixed(2)+' Mt',
    per_capita_kg:v=>v.toFixed(0)+' kg',
    recycling_rate:v=>v.toFixed(1)+'%',
    gdp_per_capita:v=>'$'+v.toLocaleString(),
    collection_coverage_pct:v=>v.toFixed(1)+'%',
    open_dump_pct:v=>v.toFixed(1)+'%',
    proj_2050_mt:v=>v.toFixed(2)+' Mt',
  };
  const rankListHtml = list.map((r, i) => `
    <div class="rank-row" onclick="document.getElementById('ci').value='${r.country.replace(/'/g,"\\'")}';switchMode('analyse');doSearch()">
      <div class="rank-num">#${i+1}</div>
      <div class="rank-flag">${r.flag||'🌐'}</div>
      <div style="flex:1">
        <div class="rank-name">${r.country}</div>
        <div class="rank-reg">${r.region}</div>
      </div>
      <div class="rank-val">${(mfmt[metric]||String)(r[metric])}</div>
      <div class="rank-bar-wrap">
        <div class="rank-bar-fill" style="width:${(r[metric]/maxVal*100).toFixed(1)}%"></div>
      </div>
    </div>`).join('');
  const rankListBody = `
    <div style="font-family:var(--grotesk);font-size:12px;color:var(--ink3);margin-bottom:16px;">
      Click any country row to open its full analysis. Data source: World Bank What a Waste 3.0.
    </div>
    ${rankListHtml}`;
  const chartBody = `<div class="chart-box-tall"><canvas id="topChartC"></canvas></div>`;
  document.getElementById('mc').innerHTML = `
    ${makeAccordion('topList','🏆',`Top ${nVal} Countries — ${mlabels[metric]||metric}`,`World Bank WAW 3.0 · Click any country row to explore full analysis`,'',rankListBody,true)}
    ${makeAccordion('topChart','📊','Distribution Chart',`${mlabels[metric]||metric} across top ${nVal} countries — visual comparison`,'',chartBody,true)}
  `;
  dc('topChart');
  CHARTS['topChart'] = new Chart(document.getElementById('topChartC'), {
    type:'bar',
    data:{
      labels:list.map(r=>r.country.length>16?r.country.slice(0,16)+'…':r.country),
      datasets:[{data:list.map(r=>r[metric]),backgroundColor:list.map((_,i)=>`hsla(${28+i*10},80%,60%,0.75)`),borderRadius:6}]
    },
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false}},
      scales:{x:{grid:{display:false},ticks:{...TK,maxRotation:45}},y:{grid:{color:GC},ticks:TK}}
    }
  });
}
// ── BOOT ─────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', init);
// ── FULL DATASET CSV DOWNLOAD (works with file://) ────
function downloadFullCSV() {
  if (!window.RAW_DATA || !RAW_DATA.length) {
    alert('Dataset not loaded yet. Please wait a moment and try again.');
    return;
  }
  const fields = [
    'country','region','flag','year','total_waste_mt','per_capita_kg','recycling_rate',
    'organic_waste_pct','plastic_waste_pct','gdp_per_capita','population',
    'collection_coverage_pct','open_dump_pct','sanitary_landfill_pct',
    'incineration_pct','composting_pct','proj_2022_mt','proj_2030_mt','proj_2040_mt','proj_2050_mt'
  ];
  const headers = [
    'Country','Region','Flag','Year','Total Waste (Mt/yr)','Per Capita (kg/yr)',
    'Recycling Rate (%)','Organic Waste (%)','Plastic Waste (%)','GDP per Capita (USD)',
    'Population','Collection Coverage (%)','Open Dumping (%)','Sanitary Landfill (%)',
    'Incineration (%)','Composting (%)','Proj 2022 (Mt)','Proj 2030 (Mt)',
    'Proj 2040 (Mt)','Proj 2050 (Mt)'
  ];
  const rows = [headers.join(',')];
  RAW_DATA.forEach(r => {
    rows.push(fields.map(f => {
      const v = r[f];
      return v !== null && v !== undefined ? `"${String(v).replace(/"/g,'""')}"` : '""';
    }).join(','));
  });
  const blob = new Blob([rows.join('\n')], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'WasteTrack_WorldBank_WAW3_FullDataset.csv';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}