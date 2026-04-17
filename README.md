# 🌍 WasteTrack — Global Waste Analytics

**World Bank What a Waste 3.0 · 217 Countries · Projections to 2050**

> Interactive dashboard for global municipal solid waste data – search any country, compare nations, explore waste trajectories, and visualize 3D waste hotspots.

---

## 📌 Overview

WasteTrack is a full‑stack data visualization platform built on the **World Bank What a Waste 3.0** dataset. It provides country‑level waste analytics, projections to 2050, side‑by‑side comparison, rankings, an interactive 3D globe, and 8 dynamic charts.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔍 **Analyse** | Search any country → KPIs, waste trajectory, composition, circular economy score, regional overview |
| ⚖️ **Compare** | Two countries side‑by‑side – metric‑by‑metric winner highlights, overlaid charts |
| 🏆 **Rankings** | Top N countries by any metric (total waste, per capita, recycling, GDP, etc.) – click to analyse |
| 🌐 **3D Globe** | Waste hotspots (size/colour = waste volume), drag/zoom, auto‑rotate, spin‑to‑country |
| 📊 **8 Charts** | Trajectory, composition, per‑capita ranking, treatment doughnut, GDP scatter, compare charts |
| ♻️ **Circular Economy Score** | Weighted 0–100 based on recycling, composting, collection coverage, open dumping avoidance |
| 📥 **Export** | Full dataset as CSV/Excel, or single‑country CSV |

---

## 🗂️ Data Source

| Attribute | Details |
|-----------|---------|
| **Dataset** | World Bank – What a Waste 3.0 |
| **Countries** | 217 countries & territories |
| **Years** | 2007–2024 (measured), projections 2022–2050 (BAU) |
| **Metrics** | Total waste (Mt/yr), per capita (kg/yr), recycling rate, organic/plastic shares, treatment methods, GDP per capita, population |
| **License** | [CC‑BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| **Official Link** | [World Bank Data Catalog](https://datacatalog.worldbank.org/search/dataset/0039597) |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, JavaScript (ES6) |
| Charts | Chart.js 4.4.1 |
| 3D Globe | Three.js r128 |
| Fonts | Fraunces, DM Sans, Space Grotesk |
| Data | Embedded JSON + optional live CSV/API enrichment |
| Deployment | Static (any web server) |

---

## 🚀 How to Use

1. **Analyse a country** – type name → click *Analyse →* see full report with charts.
2. **Compare two countries** – switch to *Compare* tab → enter two names → click *Compare Countries →*.
3. **View rankings** – switch to *Rankings* tab → select metric and top N → click *Show Rankings →* click any row to analyse.
4. **Explore globe** – drag to rotate, scroll to zoom, hover over dots for country waste info.
5. **Print / export** – use navbar buttons to print analysis or download full dataset (CSV/Excel).

---

## 📊 Charts Reference

| Chart | Type | What it shows |
|-------|------|----------------|
| Waste Trajectory | Line | Measured waste → 2050 projection (BAU) |
| Waste Composition | Bar | Organic, plastic, recycling, incineration, composting, open dump |
| Per Capita Ranking | Horizontal Bar | Top 12 countries + searched country |
| Treatment Methods | Doughnut | Open dump, landfill, incineration, recycling, composting |
| GDP vs Waste | Scatter | GDP per capita vs waste per capita |
| Compare Trajectory | Line | Two countries’ measured + projected waste |
| Compare Composition | Grouped Bar | Side‑by‑side composition |
| Rankings Distribution | Bar | Top N countries by selected metric |

---

## 📁 Project Structure
wastetrack/
├── index.html # Main page
├── styles.css # Styling, themes, print mode
├── app.js # Logic, charts, search, compare, rankings
├── data.js # 217‑country dataset (JSON)
├── globe.js # 3D globe (Three.js)
└── waste_data.csv # CSV version of dataset

---

## 🌐 Live Demo

Host the folder on any static web server (GitHub Pages, Netlify, Vercel). No build step – just open `index.html`.

---

## 📄 License

- **Data**: World Bank What a Waste 3.0 – [CC‑BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Code**: MIT

---

<div align="center">

**WasteTrack – turning waste data into actionable insight**  
*Data for a circular future*

</div>
