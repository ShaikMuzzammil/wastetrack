# WasteTrack — Complete Technical Documentation
> **Global Waste Analytics · World Bank What a Waste 3.0 · 217 Countries · Projections to 2050**
> 
> This document covers every file, every formula, every calculation, every feature, and every definition used in the WasteTrack website.
---
## 📁 File Structure
```
wastetrack/
├── index.html                      ← Page structure, layout, HTML skeleton
├── styles.css                      ← All visual styling, themes, animations
├── app.js                          ← All logic, calculations, charts, search
├── data.js                         ← Full 217-country dataset (embedded JSON)
├── globe.js                        ← Interactive 3D globe (Three.js)
```
---
## 📄 1. index.html — Page Structure
### What it does
The main HTML file. It defines every visible section of the page and loads all other files in the correct order.
### Load Order (critical)
```html
<script src="data.js"></script>    <!-- Must load first — defines RAW_DATA -->
<script src="globe.js"></script>   <!-- Needs THREE.js (loaded from CDN) -->
<script src="app.js"></script>     <!-- Needs RAW_DATA from data.js -->
```
**Why this order matters:** `app.js` uses `RAW_DATA` which is defined in `data.js`. If `app.js` loads first, the site breaks.
### External Libraries loaded via CDN
| Library | Version | Purpose |
|---------|---------|---------|
| Chart.js | 4.4.1 | All bar charts, line charts, doughnut charts, scatter plots |
| Three.js | r128 | 3D interactive globe |
| Google Fonts | — | Fraunces (headings), DM Sans, Space Grotesk (body/data) |
### Page Sections
| Section | HTML ID | Description |
|---------|---------|-------------|
| Ticker bar | `.ticker-bar` | Scrolling stats at very top |
| Navbar | `#mainNav` | Logo, pills, print button |
| Hero | `#heroSection` | Title + 3D globe |
| Stats bar | `#statsBar` | 7 global aggregate numbers |
| Search panel | `#searchWrap` | Search / Compare / Rankings tabs |
| Main results | `#mainContent` | Dynamic results area |
| Footer | `#pageFooter` | Links, badges, data sources |
### Ticker Bar Stats (hardcoded global facts from World Bank)
- `+69%` — projected MSW growth 2016–2050 under business-as-usual
- `1.6 GT CO₂e/yr` — greenhouse gas emissions from waste sector
- `~2.1 Bn tonnes/yr` — current global municipal solid waste total
- `~350 kg/person/yr` — global average per capita waste
- `3.4 Bn tonnes/yr` — projected waste by 2050 (BAU)
- `33%` — share of waste openly dumped globally
- `~13.5%` — global average recycling rate
---
## 🎨 2. styles.css — Visual Design
### What it does
Contains ALL styling for the entire website — dark theme, layout, charts, print mode, animations, responsive design.
### CSS Custom Properties (Design Tokens)
Defined on `:root` — these variables control the entire colour theme:
```css
--bg       /* Main dark background */
--bg2      /* Slightly lighter background (cards) */
--bg3      /* Even lighter (hover states) */
--ink      /* Primary text colour */
--ink2     /* Secondary text */
--ink3     /* Muted/hint text */
--accent   /* Orange highlight — #e8834a */
--blue     /* Link/data blue — #60a5fa */
--green    /* Positive/recycling green */
--teal     /* Eco score colour */
--red      /* Warning/high waste red */
--yellow   /* Organic waste yellow */
--purple   /* Plastic waste purple */
--orange   /* Accent orange */
--serif    /* Fraunces font */
--sans     /* DM Sans font */
--grotesk  /* Space Grotesk font */
```
### Key Component Styles
| Class | What it styles |
|-------|---------------|
| `.ticker-bar` | Top scrolling news-style bar |
| `.hero` | Full-width hero with globe |
| `.statsbar` | 7-column global stats strip |
| `.kpi-card` | Individual metric cards (green/blue/yellow etc.) |
| `.acc-section` | Accordion panels — expand/collapse |
| `.chart-box` | Chart canvas containers |
| `.rank-row` | Rankings list rows with bar fill |
| `.compare-metric-row` | Side-by-side comparison rows |
| `.eco-score-circle` | Circular progress ring for eco score |
| `.region-card` | Regional overview cards |
### Print Styles (`@media print`)
When Print / Export is clicked:
- Dark background → white
- All text → black
- All accordions force-opened
- Charts render correctly
- Page title header added
- Formatted for A4 paper
### Responsive Breakpoints
- `max-width: 900px` — tablet: hero stacks vertically, globe moves below text
- `max-width: 600px` — mobile: single column, smaller fonts, condensed stats bar
---
## ⚙️ 3. app.js — All Logic & Calculations
### What it does
The brain of the website. Handles all data processing, search, charts, comparisons, rankings, and UI rendering.
---
### 3.1 Data Filtering
```js
const DATA = RAW_DATA.filter(r => r.country && r.country.length < 60 && r.region && r.region.length < 40);
```
Filters out any malformed rows — countries with missing names or overly long strings (data quality guard).
---
### 3.2 Core Math Helpers
#### `aggSum(list, key)`
**What:** Adds up all values of a field across a list of countries.
```
Total = Σ(value[i]) for all i
```
**Example:** Sum of all `total_waste_mt` = global total waste in Mt/yr
#### `aggAvg(list, key)`
**What:** Calculates the mean of a field, ignoring nulls.
```
Average = Σ(value[i]) / count(non-null values)
```
**Example:** Average of all `per_capita_kg` = global average per capita waste
#### `aggTopN(list, key, n)`
**What:** Sorts countries by a field descending, returns top N.
```
Sort by field DESC → take first N items
```
**Used in:** Rankings mode, per-capita chart, GDP scatter
#### `aggRank(list, key, country)`
**What:** Finds the rank position of a specific country in a sorted list.
```
Sort all countries by field DESC → find index of target country → add 1
```
**Returns:** e.g. "India is rank #3 by total waste"
#### `aggGroup(list, key)`
**What:** Groups countries into buckets by a field value.
```
{ "S. Asia": [...], "Eur. & Cent. Asia": [...], ... }
```
**Used for:** Building regional summaries
---
### 3.3 Global Aggregates (computed once on load)
| Variable | Formula | Meaning |
|----------|---------|---------|
| `GLOBAL_AVG_PERCAP` | `aggAvg(WITH_PERCAP, 'per_capita_kg')` | Mean kg/person/yr across all countries with data |
| `GLOBAL_AVG_RECYCLING` | `aggAvg(WITH_RECYCLING, 'recycling_rate')` | Mean recycling % across countries with data |
| `TOTAL_WASTE` | `aggSum(WITH_WASTE, 'total_waste_mt')` | Sum of all country totals in Mt/yr |
| `TOTAL_2050` | `aggSum(proj_2050_mt)` | Sum of all 2050 projections in Mt |
---
### 3.4 Circular Economy Score Formula
**Function:** `calcEcoScore(r)`
**What it measures:** How circular/sustainable a country's waste management is. Score from 0 to 100.
**Formula (weighted average):**
```
Score = Σ(component_value × weight) / Σ(weights)
```
**Components:**
| Component | Formula | Weight | Rationale |
|-----------|---------|--------|-----------|
| Recycling Rate | `min(100, recycling_rate × 2)` | 3 | Doubled because max recycling rarely exceeds 50% |
| Composting | `min(100, composting_pct × 3)` | 2 | Tripled because composting rates are typically very low |
| Avoiding Open Dumping | `max(0, 100 - open_dump_pct)` | 3 | Inverted — lower open dumping = higher score |
| Collection Coverage | `collection_coverage_pct` | 2 | Direct — higher coverage = better |
**Why weighted:**
- Recycling and avoiding open dumping are weighted 3 (most impactful)
- Composting and collection weighted 2 (important but secondary)
**Example — Germany:**
- Recycling 51.5% → `min(100, 51.5×2)` = 100 × weight 3
- No open dump → `100 - 0` = 100 × weight 3
- Score ≈ 97/100
**Example — Afghanistan:**
- Recycling 18.9% → `min(100, 18.9×2)` = 37.8 × weight 3
- Score is lower due to limited collection data
**Returns:** Integer 0–100, or `null` if insufficient data
---
### 3.5 Waste Trajectory Projections
**What:** Line chart showing waste from current measured year through 2050.
**Data points used:**
| Point | Source | Type |
|-------|--------|------|
| `year` (e.g. 2021) | Measured | Verified World Bank data |
| 2022 | `proj_2022_mt` | World Bank projection model |
| 2030 | `proj_2030_mt` | World Bank projection model |
| 2040 | `proj_2040_mt` | World Bank projection model |
| 2050 | `proj_2050_mt` | BAU scenario |
**Projection methodology (World Bank BAU model):**
```
proj_year = base_waste × (population_growth_factor × gdp_growth_factor)
```
The World Bank uses country-specific population and GDP growth rates to project forward. "Business-as-usual" assumes no new waste reduction policies.
**Percentage growth displayed:**
```
pctChange = ((proj_2050_mt - total_waste_mt) / total_waste_mt) × 100
```
---
### 3.6 Country Search
**Function:** `findCountry(name)`
Two-pass fuzzy search:
1. **Exact match** — `country.toLowerCase() === query`
2. **Partial match** — `country includes query` OR `query includes country`
**Example:** Searching "india" matches "India". Searching "united" matches "United States", "United Kingdom", "United Arab Emirates" (returns first match).
---
### 3.7 GDP vs Waste Scatter Plot
**What:** Shows relationship between national wealth and waste generation.
**X axis:** GDP per capita (USD) — national wealth
**Y axis:** Waste per capita (kg/person/yr)
**Pattern shown:** Wealthier nations generally produce more waste per person (consumption correlation), but exceptions exist (e.g. Singapore is wealthy but efficient).
**Country highlighted:** The searched country shown as large orange dot.
---
### 3.8 Modes
#### Analyse Mode
- Search one country → full 8-section accordion report
- Globe spins to that country's coordinates
#### Compare Mode
**Winner logic per metric:**
```
if lowerBetter:
    winner = country with lower value
else:
    winner = country with higher value
```
- Lower is better for: `total_waste_mt`, `per_capita_kg`, `open_dump_pct`, `proj_2050_mt`
- Higher is better for: `recycling_rate`, `collection_coverage_pct`, `gdp_per_capita`
#### Rankings Mode
- Sorts all countries by selected metric descending
- Bar width = `(value / max_value) × 100%` — visual proportion
- Click any row → opens full Analyse report for that country
---
### 3.9 Per Capita Ranking Chart
Shows top 12 countries by `per_capita_kg` plus the searched country (if not already in top 12).
```
Bar width proportion = value / max_value
Searched country highlighted in orange (#e8834a)
All others in blue (rgba(96,165,250,0.22))
```
---
### 3.10 Waste Composition Chart
Shows breakdown of waste stream by type for the selected country:
| Category | Field | Colour |
|----------|-------|--------|
| Organic/Food | `organic_waste_pct` | Green |
| Plastic | `plastic_waste_pct` | Red |
| Recycled | `recycling_rate` | Blue |
| Incinerated | `incineration_pct` | Orange |
| Composted | `composting_pct` | Yellow |
| Open Dumped | `open_dump_pct` | Purple |
Only categories with non-null, non-zero values are shown.
---
### 3.11 Regional Overview
Groups all 217 countries into 7 World Bank regions:
| Region Code | Full Name |
|-------------|-----------|
| S. Asia | South Asia |
| E. Asia & Pacific | East Asia & Pacific |
| Eur. & Cent. Asia | Europe & Central Asia |
| L. Amer. & the Caribbean | Latin America & Caribbean |
| Mid. East & N. Africa | Middle East & North Africa |
| N. Amer. | North America |
| Sub-Saharan Africa | Sub-Saharan Africa |
Per region calculated:
- `totalWaste` = `aggSum` of all country totals
- `avgPerCapita` = `aggAvg` of per capita values
- `avgRecycling` = `aggAvg` of recycling rates
---
### 3.12 CSV Download
`downloadFullCSV()` — generates a CSV file from `RAW_DATA` in memory.
**How:**
1. Defines field list (20 columns)
2. Maps each country row to CSV format
3. Wraps all values in quotes, escapes internal quotes
4. Creates a `Blob` → triggers browser download
5. Works with no server — pure browser file generation
---
## 🗃️ 4. data.js — Dataset
### What it does
Contains the full 217-country dataset as a JavaScript array named `RAW_DATA`. This is loaded before `app.js` so the data is available immediately.
### Structure
```js
const RAW_DATA = [
  { "country": "India", "region": "S. Asia", "flag": "🇮🇳", ... },
  { "country": "Germany", "region": "Eur. & Cent. Asia", ... },
  // ... 215 more countries
];
```
### All Data Fields
| Field | Type | Unit | Description |
|-------|------|------|-------------|
| `country` | String | — | Country name (World Bank standard) |
| `region` | String | — | World Bank regional classification |
| `flag` | String | — | Country flag emoji |
| `year` | Number | Year | Year the waste data was collected/measured |
| `total_waste_mt` | Number | Mt/yr | Total municipal solid waste generated per year |
| `per_capita_kg` | Number | kg/person/yr | Waste generated per person per year |
| `recycling_rate` | Number | % | Percentage of waste that is recycled |
| `organic_waste_pct` | Number | % | Share of waste that is organic/food waste |
| `plastic_waste_pct` | Number | % | Share of waste that is plastic |
| `gdp_per_capita` | Number | USD | GDP per capita in US dollars |
| `population` | Number | persons | Total population |
| `collection_coverage_pct` | Number | % | Percentage of population with waste collection service |
| `open_dump_pct` | Number | % | Percentage of waste disposed via open dumping |
| `sanitary_landfill_pct` | Number | % | Percentage sent to sanitary/engineered landfill |
| `incineration_pct` | Number | % | Percentage incinerated |
| `composting_pct` | Number | % | Percentage composted |
| `proj_2022_mt` | Number | Mt/yr | World Bank projected waste for 2022 |
| `proj_2030_mt` | Number | Mt/yr | World Bank projected waste for 2030 |
| `proj_2040_mt` | Number | Mt/yr | World Bank projected waste for 2040 |
| `proj_2050_mt` | Number | Mt/yr | World Bank projected waste for 2050 (BAU) |
### Null Values
Many fields are `null` — this means the World Bank did not have verified data for that country+field combination. The app handles nulls gracefully everywhere — showing "N/A" instead of crashing.
### Data Source
**World Bank — What a Waste 3.0**
- URL: https://datacatalog.worldbank.org/search/dataset/0039597
- License: CC-BY 4.0 (free to use with attribution)
- Coverage: 330+ cities, 193+ countries, data years 2007–2024
---
## 🌍 5. globe.js — 3D Interactive Globe
### What it does
Renders an interactive 3D Earth using Three.js. Shows waste hotspots as glowing dots. Spins to a country when searched.
### Class: `SolarEarth`
Instantiated once as `window.solarEarth = new SolarEarth()` when the page loads.
### 3D Components Built
| Component | Method | Description |
|-----------|--------|-------------|
| Earth sphere | `_buildEarth()` | Blue/green sphere with procedural texture |
| Cloud layer | Inside `_buildEarth()` | Slightly larger semi-transparent sphere |
| Atmosphere glow | `_buildAtmosphere()` | Large blue glow sphere around Earth |
| Corona | `_buildCorona()` | Outer halo ring effect |
| Solar wind particles | `_buildSolarWind()` | Animated particle stream |
| Star field | `_buildStars()` | 3000 random background stars |
| Orbit rings | `_buildOrbitRings()` | Decorative rings around globe |
| Waste hotspots | `_buildHotspots()` | Orange/red glowing dots per country |
### Hotspot Calculation
```js
// Converts lat/lon to 3D sphere coordinates
lat_rad = latitude × (π / 180)
lon_rad = longitude × (π / 180)
x = radius × cos(lat_rad) × sin(lon_rad)
y = radius × sin(lat_rad)
z = radius × cos(lat_rad) × cos(lon_rad)
```
**Hotspot size = proportional to waste volume:**
```js
size = 0.04 + (total_waste_mt / max_waste) × 0.22
```
Larger countries by waste get larger dots.
**Hotspot colour by waste level:**
- Low waste → dim orange
- Medium waste → bright orange
- High waste → red/yellow glow
### Globe Interaction
| Action | Effect |
|--------|--------|
| Drag mouse | Rotates globe manually |
| Scroll wheel | Zooms in/out (camera Z position) |
| Auto-rotate | Slow Y-axis spin when not dragging |
| Search country | `spinTo(lat, lon)` — smooth rotation to coordinates |
### `spinTo(lat, lon, label)`
**What:** Animates the globe to rotate until the searched country faces the viewer.
```js
// Target rotation angles from lat/lon
targetRotX = -lat × (π / 180)
targetRotY = -lon × (π / 180)
// Interpolates current rotation → target over ~60 frames
```
### Camera Setup
```
Field of view: 40°
Near clip: 0.1
Far clip: 1000
Default Z position: 16 (zoom level)
Min zoom: 8 (closest)
Max zoom: 30 (furthest)
```
### Animation Loop
`_animate()` runs every frame via `requestAnimationFrame`:
1. Updates auto-rotation
2. Interpolates manual rotation targets (smooth easing)
3. Animates cloud layer (slightly faster rotation than Earth)
4. Pulses hotspot sizes (sin wave breathing effect)
5. Moves solar wind particles
6. Renders scene
---
## 📊 6. All Charts — Full Reference
All charts use **Chart.js 4.4.1**. A chart registry `CHARTS{}` tracks all active charts. Before re-rendering, `dc(id)` destroys the old chart to prevent memory leaks.
### Chart 1 — Waste Trajectory (Line Chart)
- **Type:** Line
- **X axis:** Years (current measured year, 2022, 2030, 2040, 2050)
- **Y axis:** Million tonnes per year (Mt/yr)
- **Orange line:** Measured data point
- **Blue dashed line:** Projected data (World Bank model)
- **Fill:** Shaded area under each line
### Chart 2 — Waste Composition (Bar Chart)
- **Type:** Horizontal grouped bars
- **X axis:** Waste category names
- **Y axis:** Percentage (0–100%)
- Shows organic, plastic, recycled, incinerated, composted, open dumped
### Chart 3 — Per Capita Global Ranking (Horizontal Bar)
- **Type:** Bar (horizontal / `indexAxis: 'y'`)
- **Shows:** Top 12 countries + searched country
- **Orange bar:** Searched country
- **Blue bars:** All others
- **Y axis:** Country names
- **X axis:** kg/person/yr
### Chart 4 — Waste Treatment Doughnut
- **Type:** Doughnut
- **Shows:** How waste is disposed — open dump, landfill, incineration, recycling, composting
- **Only shows** categories with non-zero values
### Chart 5 — GDP vs Waste Scatter
- **Type:** Scatter
- **X axis:** GDP per capita (USD) — log-like distribution
- **Y axis:** Waste per capita (kg/yr)
- **Blue dots:** All countries
- **Orange dot (large):** Searched country
### Chart 6 — Compare Trajectory (Line)
- Same as Chart 1 but overlays **two countries** on same axes
- Orange = Country 1, Blue = Country 2
### Chart 7 — Compare Composition (Grouped Bar)
- Side-by-side bars for both countries
- 5 categories: Organic, Plastic, Recycling, Incineration, Composting
### Chart 8 — Rankings Distribution (Bar)
- Shows top N countries for selected metric
- Each bar a different colour using `hsla(28 + i×10, 80%, 60%, 0.75)`
---
## 📐 7. All Definitions
| Term | Definition |
|------|-----------|
| **MSW** | Municipal Solid Waste — everyday waste from households, offices, markets |
| **Mt/yr** | Million tonnes per year — unit for total country waste |
| **kg/person/yr** | Kilograms per person per year — unit for per capita waste |
| **BAU** | Business-As-Usual — projection assuming no new policies or behaviour change |
| **Recycling Rate** | % of total waste stream that is recycled and reprocessed into new materials |
| **Open Dumping** | Waste disposed in uncontrolled open sites — most harmful method |
| **Sanitary Landfill** | Engineered landfill with liner, leachate collection, gas capture |
| **Incineration** | Burning waste at high temperature — reduces volume, can generate energy |
| **Composting** | Biological decomposition of organic waste into soil amendment |
| **Collection Coverage** | % of population that has access to formal waste collection service |
| **Organic Waste** | Food, garden, and agricultural waste — typically 40–70% of MSW in developing nations |
| **Circular Economy Score** | WasteTrack composite index 0–100 measuring how circular a country's waste system is |
| **GHG** | Greenhouse Gas — CO₂, methane etc. Waste sector produces ~1.6 GT CO₂e/yr globally |
| **WAW 3.0** | What a Waste 3.0 — World Bank's most comprehensive global waste dataset |
| **CC-BY 4.0** | Creative Commons Attribution 4.0 — free to use with attribution |
| **GDP per Capita** | Gross Domestic Product divided by population — measure of average national wealth |
| **World Bank Regions** | 7 geographic groupings used by the World Bank for data classification |
| **Three.js** | JavaScript 3D graphics library used for the interactive globe |
| **Chart.js** | JavaScript charting library used for all data visualisations |
---
## 🔗 8. All Data Sources & Links
| Source | URL | What it provides |
|--------|-----|-----------------|
| World Bank What a Waste 3.0 | https://datatopics.worldbank.org/what-a-waste/ | Main waste dataset |
| WB Data Catalog | https://datacatalog.worldbank.org/search/dataset/0039597 | Download page |
| GDP per Capita (WDI) | https://data.worldbank.org/indicator/NY.GDP.PCAP.CD | GDP data |
| Population (WDI) | https://data.worldbank.org/indicator/SP.POP.TOTL | Population data |
| WB Solid Waste Brief | https://www.worldbank.org/en/topic/urbandevelopment/brief/solid-waste-management | Background |
| Kaza et al. 2018 | https://openknowledge.worldbank.org/handle/10986/30317 | Academic reference |
| CC-BY 4.0 License | https://creativecommons.org/licenses/by/4.0/ | License terms |
---
## 📋 9. Stats Bar — How Each Number is Calculated
| Stat | Calculation |
|------|------------|
| Countries Tracked | `DATA.length` — count of valid filtered rows |
| Total Waste Generated | `aggSum(WITH_WASTE, 'total_waste_mt')` — sum of all country totals |
| Waste Per Person | `aggAvg(WITH_PERCAP, 'per_capita_kg')` — mean across countries with data |
| Average Recycling Rate | `aggAvg(WITH_RECYCLING, 'recycling_rate')` — mean across countries with data |
| World Regions | `Object.keys(REGIONS).length` — count of distinct region values |
| Data Coverage Period | `min(year)` to `max(year)` across all countries |
| Projected Waste by 2050 | `aggSum(proj_2050_mt)` — sum of all country 2050 projections |
---
*WasteTrack · Data: World Bank What a Waste 3.0 · License: CC-BY 4.0 · Code: MIT*