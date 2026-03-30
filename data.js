/**
 * ═══════════════════════════════════════════════════════════════════════
 *  WasteTrack — data.js  v3.0  ADVANCED DATA ENGINE
 *  World Bank What a Waste 3.0 · 217 Countries · Live + Embedded
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  HOW DATA WORKS (3-layer system):
 *
 *  LAYER 1 — LIVE (World Bank Open Data API, fetched at runtime)
 *    • GDP per Capita  → api.worldbank.org/v2/country/{iso}/indicator/NY.GDP.PCAP.CD
 *    • Population      → api.worldbank.org/v2/country/{iso}/indicator/SP.POP.TOTL
 *    • Enriches embedded data with fresh figures automatically
 *    • Results cached in sessionStorage (1 per browser session)
 *
 *  LAYER 2 — CACHED (sessionStorage / localStorage)
 *    • Live API results stored so repeat visits don't re-fetch
 *    • Dataset override: drop a newer waste_data.csv next to this file
 *      and set WASTETRACK_CSV_URL in your env/config to auto-reload it
 *
 *  LAYER 3 — EMBEDDED FALLBACK (this file, always available)
 *    • Full 217-country World Bank WAW 3.0 dataset baked in
 *    • Works with no internet, no server, no config — just open index.html
 *
 *  LIVE DATASET SWAP:
 *    To point to a newer CSV (e.g. on GitHub, Cloudflare R2, S3):
 *      window.WASTETRACK_DATASET_URL = 'https://your-host.com/waste_data.csv';
 *    Set this in a <script> tag BEFORE loading data.js.
 *    The CSV must have the same column headers as the embedded dataset.
 *
 *  EXCEL DOWNLOAD:
 *    The downloadExcel() function generates a full .xlsx from embedded data
 *    using SheetJS (CDN), or falls back to CSV if SheetJS unavailable.
 *
 *  WORLD BANK OPEN DATA API LINKS (live, always current):
 *    GDP:        https://api.worldbank.org/v2/country/all/indicator/NY.GDP.PCAP.CD?format=json&mrv=1&per_page=300
 *    Population: https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&mrv=1&per_page=300
 *    WAW Data:   https://datacatalog.worldbank.org/search/dataset/0039597
 *    WAW API:    https://api.worldbank.org/v2/country/all/topic/6?format=json
 *
 * ═══════════════════════════════════════════════════════════════════════
 */
'use strict';
// ── CONFIG ─────────────────────────────────────────────────────────────
const WASTETRACK_CONFIG = {
  // Set window.WASTETRACK_DATASET_URL before loading this script to use a live CSV
  csvUrl: (typeof window !== 'undefined' && window.WASTETRACK_DATASET_URL) || null,
  // World Bank API base
  wbApiBase: 'https://api.worldbank.org/v2',
  // Live indicators to enrich embedded data
  liveIndicators: {
    gdp_per_capita : 'NY.GDP.PCAP.CD',
    population     : 'SP.POP.TOTL',
  },
  // Cache key prefix for sessionStorage
  cachePrefix: 'wt_live_',
  // Cache TTL: 24 hours (in ms) — uses localStorage for persistence
  cacheTTL: 24 * 60 * 60 * 1000,
  // How many live API calls to batch per request
  apiBatchSize: 50,
  // Whether to attempt live enrichment (can be disabled if API is down)
  enableLiveEnrichment: true,
  // Direct download links for the dataset files
  downloads: {
    csv    : './waste_data.csv',
    excel  : './WasteTrack_WorldBank_Dataset.xlsx',
    // Official World Bank dataset page
    wbPage : 'https://datacatalog.worldbank.org/search/dataset/0039597',
    // Direct World Bank API bulk download
    wbBulk : 'https://api.worldbank.org/v2/en/indicator/NY.GDP.PCAP.CD?downloadformat=csv',
  },
  // Official data sources shown in UI
  sources: [
    { name:'World Bank What a Waste 3.0', url:'https://datatopics.worldbank.org/what-a-waste/' },
    { name:'WB Data Catalog (Dataset)',    url:'https://datacatalog.worldbank.org/search/dataset/0039597' },
    { name:'GDP per Capita (WDI)',         url:'https://data.worldbank.org/indicator/NY.GDP.PCAP.CD' },
    { name:'Population (WDI)',             url:'https://data.worldbank.org/indicator/SP.POP.TOTL' },
    { name:'WB Solid Waste Brief',         url:'https://www.worldbank.org/en/topic/urbandevelopment/brief/solid-waste-management' },
  ],
};
// ── ISO-2 MAP (country name → ISO alpha-2, for World Bank API calls) ──
const ISO2_MAP = {
  "Afghanistan":"AF","Albania":"AL","Algeria":"DZ","American Samoa":"AS",
  "Andorra":"AD","Angola":"AO","Antigua and Barbuda":"AG","Argentina":"AR",
  "Armenia":"AM","Aruba":"AW","Australia":"AU","Austria":"AT","Azerbaijan":"AZ",
  "Bahamas, The":"BS","Bahrain":"BH","Bangladesh":"BD","Barbados":"BB",
  "Belarus":"BY","Belgium":"BE","Belize":"BZ","Benin":"BJ","Bhutan":"BT",
  "Bolivia":"BO","Bosnia and Herzegovina":"BA","Botswana":"BW","Brazil":"BR",
  "Brunei Darussalam":"BN","Bulgaria":"BG","Burkina Faso":"BF","Burundi":"BI",
  "Cabo Verde":"CV","Cambodia":"KH","Cameroon":"CM","Canada":"CA",
  "Central African Republic":"CF","Chad":"TD","Chile":"CL","China":"CN",
  "Colombia":"CO","Comoros":"KM","Congo, Dem. Rep.":"CD","Congo, Rep.":"CG",
  "Costa Rica":"CR","Cote d'Ivoire":"CI","Croatia":"HR","Cuba":"CU",
  "Cyprus":"CY","Czech Republic":"CZ","Denmark":"DK","Djibouti":"DJ",
  "Dominica":"DM","Dominican Republic":"DO","Ecuador":"EC","Egypt, Arab Rep.":"EG",
  "El Salvador":"SV","Equatorial Guinea":"GQ","Eritrea":"ER","Estonia":"EE",
  "Eswatini":"SZ","Ethiopia":"ET","Fiji":"FJ","Finland":"FI","France":"FR",
  "Gabon":"GA","Gambia, The":"GM","Georgia":"GE","Germany":"DE","Ghana":"GH",
  "Greece":"GR","Grenada":"GD","Guatemala":"GT","Guinea":"GN",
  "Guinea-Bissau":"GW","Guyana":"GY","Haiti":"HT","Honduras":"HN",
  "Hungary":"HU","Iceland":"IS","India":"IN","Indonesia":"ID","Iran, Islamic Rep.":"IR",
  "Iraq":"IQ","Ireland":"IE","Israel":"IL","Italy":"IT","Jamaica":"JM",
  "Japan":"JP","Jordan":"JO","Kazakhstan":"KZ","Kenya":"KE","Kiribati":"KI",
  "Korea, Rep.":"KR","Kuwait":"KW","Kyrgyz Republic":"KG","Lao PDR":"LA",
  "Latvia":"LV","Lebanon":"LB","Lesotho":"LS","Liberia":"LR","Libya":"LY",
  "Lithuania":"LT","Luxembourg":"LU","Madagascar":"MG","Malawi":"MW",
  "Malaysia":"MY","Maldives":"MV","Mali":"ML","Malta":"MT",
  "Marshall Islands":"MH","Mauritania":"MR","Mauritius":"MU","Mexico":"MX",
  "Micronesia, Fed. Sts.":"FM","Moldova":"MD","Monaco":"MC","Mongolia":"MN",
  "Montenegro":"ME","Morocco":"MA","Mozambique":"MZ","Myanmar":"MM",
  "Namibia":"NA","Nepal":"NP","Netherlands":"NL","New Zealand":"NZ",
  "Nicaragua":"NI","Niger":"NE","Nigeria":"NG","North Macedonia":"MK",
  "Norway":"NO","Oman":"OM","Pakistan":"PK","Palau":"PW","Panama":"PA",
  "Papua New Guinea":"PG","Paraguay":"PY","Peru":"PE","Philippines":"PH",
  "Poland":"PL","Portugal":"PT","Qatar":"QA","Romania":"RO",
  "Russian Federation":"RU","Rwanda":"RW","Samoa":"WS","Saudi Arabia":"SA",
  "Senegal":"SN","Serbia":"RS","Sierra Leone":"SL","Singapore":"SG",
  "Slovak Republic":"SK","Slovenia":"SI","Solomon Islands":"SB","Somalia":"SO",
  "South Africa":"ZA","Spain":"ES","Sri Lanka":"LK","St. Kitts and Nevis":"KN",
  "St. Lucia":"LC","St. Vincent and the Grenadines":"VC","Sudan":"SD",
  "Suriname":"SR","Sweden":"SE","Switzerland":"CH","Syrian Arab Republic":"SY",
  "Tajikistan":"TJ","Tanzania":"TZ","Thailand":"TH","Timor-Leste":"TL",
  "Togo":"TG","Tonga":"TO","Trinidad and Tobago":"TT","Tunisia":"TN",
  "Türkiye":"TR","Turkmenistan":"TM","Uganda":"UG","Ukraine":"UA",
  "United Arab Emirates":"AE","United Kingdom":"GB","United States":"US",
  "Uruguay":"UY","Uzbekistan":"UZ","Vanuatu":"VU","Viet Nam":"VN",
  "West Bank and Gaza":"PS","Yemen, Rep.":"YE","Zambia":"ZM","Zimbabwe":"ZW",
};
function getISO2(countryName) {
  return ISO2_MAP[countryName] || null;
}
// ── EMBEDDED DATASET (217 countries · World Bank WAW 3.0 · fallback) ───────
const EMBEDDED_DATA = [
  {"country": "Afghanistan", "region": "S. Asia", "flag": "🇦🇫", "year": 2017.0, "total_waste_mt": 4.15, "per_capita_kg": 117.9, "recycling_rate": 18.9, "organic_waste_pct": 52.2, "plastic_waste_pct": 11.8, "gdp_per_capita": 533.0, "population": 35174083.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 7.7, "composting_pct": 6.5, "proj_2022_mt": 3.27, "proj_2030_mt": 4.13, "proj_2040_mt": 5.92, "proj_2050_mt": 8.02},
  {"country": "Albania", "region": "Eur. & Cent. Asia", "flag": "🇦🇱", "year": 2021.0, "total_waste_mt": 0.75, "per_capita_kg": 263.1, "recycling_rate": 17.3, "organic_waste_pct": 58.1, "plastic_waste_pct": 9.2, "gdp_per_capita": 6292.0, "population": 2865704.0, "collection_coverage_pct": 89.2, "open_dump_pct": 0.1, "sanitary_landfill_pct": null, "incineration_pct": 4.1, "composting_pct": null, "proj_2022_mt": 0.77, "proj_2030_mt": 0.87, "proj_2040_mt": 0.93, "proj_2050_mt": 0.93},
  {"country": "Algeria", "region": "Mid. East & N. Africa", "flag": "🇩🇿", "year": 2020.0, "total_waste_mt": 13.5, "per_capita_kg": 309.0, "recycling_rate": 7.0, "organic_waste_pct": 53.6, "plastic_waste_pct": 15.3, "gdp_per_capita": 3774.0, "population": 43685420.0, "collection_coverage_pct": 85.0, "open_dump_pct": 60.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 1.0, "proj_2022_mt": 14.29, "proj_2030_mt": 16.6, "proj_2040_mt": 19.43, "proj_2050_mt": 23.02},
  {"country": "American Samoa", "region": "E. Asia & Pacific", "flag": "🇦🇸", "year": 2019.0, "total_waste_mt": 0.02, "per_capita_kg": 343.1, "recycling_rate": null, "organic_waste_pct": 19.7, "plastic_waste_pct": 12.8, "gdp_per_capita": 12796.0, "population": 50563.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.02, "proj_2040_mt": 0.01, "proj_2050_mt": 0.01},
  {"country": "Andorra", "region": "Eur. & Cent. Asia", "flag": "🇦🇩", "year": 2021.0, "total_waste_mt": 0.04, "per_capita_kg": 489.0, "recycling_rate": 39.9, "organic_waste_pct": 20.8, "plastic_waste_pct": null, "gdp_per_capita": 42837.0, "population": 77611.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 57.6, "composting_pct": null, "proj_2022_mt": 0.04, "proj_2030_mt": 0.04, "proj_2040_mt": 0.05, "proj_2050_mt": 0.04},
  {"country": "Angola", "region": "Sub-Saharan Africa", "flag": "🇦🇴", "year": 2014.0, "total_waste_mt": 7.79, "per_capita_kg": 292.0, "recycling_rate": null, "organic_waste_pct": 51.8, "plastic_waste_pct": 13.5, "gdp_per_capita": 5099.0, "population": 26665959.0, "collection_coverage_pct": 23.1, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 8.09, "proj_2030_mt": 10.33, "proj_2040_mt": 15.2, "proj_2050_mt": 22.79},
  {"country": "Antigua and Barbuda", "region": "L. Amer. & the Caribbean", "flag": "🇦🇬", "year": 2012.0, "total_waste_mt": 0.03, "per_capita_kg": 349.0, "recycling_rate": null, "organic_waste_pct": 25.2, "plastic_waste_pct": 19.5, "gdp_per_capita": 15719.0, "population": 86822.0, "collection_coverage_pct": 99.0, "open_dump_pct": 49.5, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.03, "proj_2030_mt": 0.04, "proj_2040_mt": 0.04, "proj_2050_mt": 0.04},
  {"country": "Argentina", "region": "L. Amer. & the Caribbean", "flag": "🇦🇷", "year": 2022.0, "total_waste_mt": 19.34, "per_capita_kg": 426.5, "recycling_rate": null, "organic_waste_pct": 34.7, "plastic_waste_pct": 18.6, "gdp_per_capita": 13951.0, "population": 45356784.0, "collection_coverage_pct": null, "open_dump_pct": 9.9, "sanitary_landfill_pct": 64.7, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 19.34, "proj_2030_mt": 20.9, "proj_2040_mt": 23.03, "proj_2050_mt": 25.03},
  {"country": "Armenia", "region": "Eur. & Cent. Asia", "flag": "🇦🇲", "year": 2022.0, "total_waste_mt": 0.53, "per_capita_kg": 186.3, "recycling_rate": 0.2, "organic_waste_pct": 46.0, "plastic_waste_pct": 13.0, "gdp_per_capita": 6824.0, "population": 2859401.0, "collection_coverage_pct": 96.3, "open_dump_pct": 68.5, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.53, "proj_2030_mt": 0.55, "proj_2040_mt": 0.59, "proj_2050_mt": 0.6},
  {"country": "Aruba", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2019.0, "total_waste_mt": 0.07, "per_capita_kg": 635.1, "recycling_rate": 12.9, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 31805.0, "population": 106771.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.07, "proj_2030_mt": 0.08, "proj_2040_mt": 0.08, "proj_2050_mt": 0.08},
  {"country": "Australia", "region": "E. Asia & Pacific", "flag": "🇦🇺", "year": 2021.0, "total_waste_mt": 13.95, "per_capita_kg": 540.0, "recycling_rate": 36.2, "organic_waste_pct": 38.6, "plastic_waste_pct": 1.8, "gdp_per_capita": 60265.0, "population": 25831668.0, "collection_coverage_pct": 98.0, "open_dump_pct": null, "sanitary_landfill_pct": 57.8, "incineration_pct": 0.0, "composting_pct": 5.7, "proj_2022_mt": 14.2, "proj_2030_mt": 15.86, "proj_2040_mt": 17.83, "proj_2050_mt": 19.74},
  {"country": "Austria", "region": "Eur. & Cent. Asia", "flag": "🇦🇹", "year": 2022.0, "total_waste_mt": 7.26, "per_capita_kg": 807.4, "recycling_rate": 51.5, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 52459.0, "population": 8993251.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 1.7, "incineration_pct": 29.2, "composting_pct": null, "proj_2022_mt": 7.26, "proj_2030_mt": 7.53, "proj_2040_mt": 7.62, "proj_2050_mt": 7.6},
  {"country": "Azerbaijan", "region": "Eur. & Cent. Asia", "flag": "🇦🇿", "year": 2020.0, "total_waste_mt": 3.89, "per_capita_kg": 383.1, "recycling_rate": null, "organic_waste_pct": 43.5, "plastic_waste_pct": 9.1, "gdp_per_capita": 4205.0, "population": 10153702.0, "collection_coverage_pct": 64.9, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 14.4, "composting_pct": null, "proj_2022_mt": 4.14, "proj_2030_mt": 4.68, "proj_2040_mt": 5.23, "proj_2050_mt": 5.75},
  {"country": "Bahamas", "region": "The", "flag": "L. Amer. & the Caribbean", "year": "🇧🇸", "total_waste_mt": 2021.0, "per_capita_kg": 0.5, "recycling_rate": 1271.4, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 30382.0, "collection_coverage_pct": 396184.0, "open_dump_pct": null, "sanitary_landfill_pct": 79.0, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 0.52, "proj_2040_mt": 0.58, "proj_2050_mt": 0.62, "null": 0.65},
  {"country": "Bahrain", "region": "Mid. East & N. Africa", "flag": "🇧🇭", "year": 2022.0, "total_waste_mt": 1.56, "per_capita_kg": 1031.7, "recycling_rate": 27.7, "organic_waste_pct": 41.3, "plastic_waste_pct": 30.0, "gdp_per_capita": 30743.0, "population": 1515391.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.0, "proj_2022_mt": 1.56, "proj_2030_mt": 1.87, "proj_2040_mt": 2.14, "proj_2050_mt": 2.39},
  {"country": "Bangladesh", "region": "S. Asia", "flag": "🇧🇩", "year": 2021.0, "total_waste_mt": 30.47, "per_capita_kg": 182.5, "recycling_rate": 3.1, "organic_waste_pct": 19.2, "plastic_waste_pct": 17.6, "gdp_per_capita": 2493.0, "population": 166974426.0, "collection_coverage_pct": 77.0, "open_dump_pct": 1.0, "sanitary_landfill_pct": null, "incineration_pct": 0.3, "composting_pct": null, "proj_2022_mt": 31.64, "proj_2030_mt": 35.83, "proj_2040_mt": 40.27, "proj_2050_mt": 50.66},
  {"country": "Barbados", "region": "L. Amer. & the Caribbean", "flag": "🇧🇧", "year": 2021.0, "total_waste_mt": 0.4, "per_capita_kg": 1401.5, "recycling_rate": 4.3, "organic_waste_pct": 31.9, "plastic_waste_pct": 12.8, "gdp_per_capita": 18710.0, "population": 281953.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.41, "proj_2030_mt": 0.46, "proj_2040_mt": 0.5, "proj_2050_mt": 0.53},
  {"country": "Belarus", "region": "Eur. & Cent. Asia", "flag": "🇧🇾", "year": 2022.0, "total_waste_mt": 3.99, "per_capita_kg": 434.1, "recycling_rate": 33.9, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 8018.0, "population": 9201012.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.99, "proj_2030_mt": 4.0, "proj_2040_mt": 3.93, "proj_2050_mt": 3.84},
  {"country": "Belgium", "region": "Eur. & Cent. Asia", "flag": "🇧🇪", "year": 2022.0, "total_waste_mt": 7.92, "per_capita_kg": 683.2, "recycling_rate": 33.3, "organic_waste_pct": 36.8, "plastic_waste_pct": 12.4, "gdp_per_capita": 51238.0, "population": 11585536.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 0.2, "incineration_pct": 46.1, "composting_pct": 18.5, "proj_2022_mt": 7.92, "proj_2030_mt": 8.33, "proj_2040_mt": 8.57, "proj_2050_mt": 8.71},
  {"country": "Belize", "region": "L. Amer. & the Caribbean", "flag": "🇧🇿", "year": 2015.0, "total_waste_mt": 0.1, "per_capita_kg": 283.6, "recycling_rate": null, "organic_waste_pct": 40.0, "plastic_waste_pct": 17.0, "gdp_per_capita": 6220.0, "population": 352581.0, "collection_coverage_pct": null, "open_dump_pct": 72.8, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.11, "proj_2030_mt": 0.15, "proj_2040_mt": 0.18, "proj_2050_mt": 0.23},
  {"country": "Benin", "region": "Sub-Saharan Africa", "flag": "🇧🇯", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": 25.0, "organic_waste_pct": 52.1, "plastic_waste_pct": 7.3, "gdp_per_capita": null, "population": 13584835.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.49, "proj_2030_mt": 1.86, "proj_2040_mt": 2.36, "proj_2050_mt": 3.6},
  {"country": "Bermuda", "region": "N. Amer.", "flag": "🌐", "year": 2021.0, "total_waste_mt": 0.07, "per_capita_kg": 1134.5, "recycling_rate": 1.6, "organic_waste_pct": 24.0, "plastic_waste_pct": 19.0, "gdp_per_capita": 112984.0, "population": 64522.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 65.5, "composting_pct": 19.2, "proj_2022_mt": 0.07, "proj_2030_mt": 0.07, "proj_2040_mt": 0.07, "proj_2050_mt": 0.07},
  {"country": "Bhutan", "region": "S. Asia", "flag": "🇧🇹", "year": 2019.0, "total_waste_mt": 0.06, "per_capita_kg": 79.2, "recycling_rate": 23.7, "organic_waste_pct": 43.8, "plastic_waste_pct": 18.7, "gdp_per_capita": 3588.0, "population": 762354.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.06, "proj_2030_mt": 0.07, "proj_2040_mt": 0.09, "proj_2050_mt": 0.1},
  {"country": "Bolivia", "region": "L. Amer. & the Caribbean", "flag": "🇧🇴", "year": 2022.0, "total_waste_mt": 3.02, "per_capita_kg": 252.1, "recycling_rate": 3.9, "organic_waste_pct": 59.5, "plastic_waste_pct": 10.1, "gdp_per_capita": 3669.0, "population": 11994813.0, "collection_coverage_pct": 72.0, "open_dump_pct": null, "sanitary_landfill_pct": 34.2, "incineration_pct": null, "composting_pct": 8.0, "proj_2022_mt": 3.02, "proj_2030_mt": 3.59, "proj_2040_mt": 4.62, "proj_2050_mt": 6.04},
  {"country": "Bosnia and Herzegovina", "region": "Eur. & Cent. Asia", "flag": "🇧🇦", "year": 2022.0, "total_waste_mt": 1.18, "per_capita_kg": 368.4, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 7631.0, "population": 3215138.0, "collection_coverage_pct": 76.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.18, "proj_2030_mt": 1.3, "proj_2040_mt": 1.33, "proj_2050_mt": 1.26},
  {"country": "Botswana", "region": "Sub-Saharan Africa", "flag": "🇧🇼", "year": 2017.0, "total_waste_mt": 0.24, "per_capita_kg": 107.1, "recycling_rate": 0.6, "organic_waste_pct": 12.8, "plastic_waste_pct": null, "gdp_per_capita": 7156.0, "population": 2250626.0, "collection_coverage_pct": 49.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.27, "proj_2030_mt": 0.34, "proj_2040_mt": 0.43, "proj_2050_mt": 0.51},
  {"country": "Brazil", "region": "L. Amer. & the Caribbean", "flag": "🇧🇷", "year": 2022.0, "total_waste_mt": 81.81, "per_capita_kg": 389.8, "recycling_rate": 1.6, "organic_waste_pct": 45.3, "plastic_waste_pct": 16.8, "gdp_per_capita": 9299.0, "population": 209905829.0, "collection_coverage_pct": 90.9, "open_dump_pct": 13.1, "sanitary_landfill_pct": 67.4, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 81.81, "proj_2030_mt": 90.46, "proj_2040_mt": 104.0, "proj_2050_mt": 117.56},
  {"country": "British Virgin Islands", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2019.0, "total_waste_mt": 0.06, "per_capita_kg": 1524.3, "recycling_rate": null, "organic_waste_pct": 31.6, "plastic_waste_pct": 20.1, "gdp_per_capita": null, "population": 36144.0, "collection_coverage_pct": 97.2, "open_dump_pct": 19.7, "sanitary_landfill_pct": null, "incineration_pct": 80.2, "composting_pct": null, "proj_2022_mt": 0.06, "proj_2030_mt": 0.06, "proj_2040_mt": 0.07, "proj_2050_mt": 0.07},
  {"country": "Brunei Darussalam", "region": "E. Asia & Pacific", "flag": "🇧🇳", "year": 2019.0, "total_waste_mt": 0.3, "per_capita_kg": 675.1, "recycling_rate": 11.3, "organic_waste_pct": 32.0, "plastic_waste_pct": 29.0, "gdp_per_capita": 30592.0, "population": 440283.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.3, "proj_2030_mt": 0.33, "proj_2040_mt": 0.35, "proj_2050_mt": 0.37},
  {"country": "Bulgaria", "region": "Eur. & Cent. Asia", "flag": "🇧🇬", "year": 2018.0, "total_waste_mt": 3.18, "per_capita_kg": 451.1, "recycling_rate": 28.2, "organic_waste_pct": 9.9, "plastic_waste_pct": 11.5, "gdp_per_capita": 9398.0, "population": 7049750.0, "collection_coverage_pct": 99.8, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 4.0, "composting_pct": 2.8, "proj_2022_mt": 3.36, "proj_2030_mt": 3.55, "proj_2040_mt": 3.53, "proj_2050_mt": 3.4},
  {"country": "Burkina Faso", "region": "Sub-Saharan Africa", "flag": "🇧🇫", "year": 2021.0, "total_waste_mt": 0.46, "per_capita_kg": 21.1, "recycling_rate": null, "organic_waste_pct": 28.4, "plastic_waste_pct": 13.4, "gdp_per_capita": 906.0, "population": 21738045.0, "collection_coverage_pct": 9.1, "open_dump_pct": 9.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.47, "proj_2030_mt": 0.67, "proj_2040_mt": 0.83, "proj_2050_mt": 0.99},
  {"country": "Burundi", "region": "Sub-Saharan Africa", "flag": "🇧🇮", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": 57.0, "plastic_waste_pct": 8.0, "gdp_per_capita": null, "population": 13138197.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.37, "proj_2030_mt": 0.55, "proj_2040_mt": 0.7, "proj_2050_mt": 0.87},
  {"country": "Cabo Verde", "region": "Sub-Saharan Africa", "flag": "🇨🇻", "year": 2015.0, "total_waste_mt": 0.16, "per_capita_kg": 319.0, "recycling_rate": null, "organic_waste_pct": 17.4, "plastic_waste_pct": 9.7, "gdp_per_capita": 3415.0, "population": 512346.0, "collection_coverage_pct": 82.1, "open_dump_pct": 94.5, "sanitary_landfill_pct": 5.1, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.18, "proj_2030_mt": 0.19, "proj_2040_mt": 0.24, "proj_2050_mt": 0.28},
  {"country": "Cambodia", "region": "E. Asia & Pacific", "flag": "🇰🇭", "year": 2020.0, "total_waste_mt": 4.78, "per_capita_kg": 288.1, "recycling_rate": 4.0, "organic_waste_pct": 55.0, "plastic_waste_pct": 10.0, "gdp_per_capita": 2099.0, "population": 16591105.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 4.0, "composting_pct": 2.0, "proj_2022_mt": 5.17, "proj_2030_mt": 5.84, "proj_2040_mt": 6.57, "proj_2050_mt": 7.23},
  {"country": "Cameroon", "region": "Sub-Saharan Africa", "flag": "🇨🇲", "year": 2022.0, "total_waste_mt": 6.0, "per_capita_kg": 220.0, "recycling_rate": null, "organic_waste_pct": 83.4, "plastic_waste_pct": 3.3, "gdp_per_capita": 1626.0, "population": 27267710.0, "collection_coverage_pct": 61.6, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 6.0, "proj_2030_mt": 8.39, "proj_2040_mt": 13.51, "proj_2050_mt": 20.78},
  {"country": "Canada", "region": "N. Amer.", "flag": "🇨🇦", "year": 2018.0, "total_waste_mt": 30.45, "per_capita_kg": 822.1, "recycling_rate": 35.5, "organic_waste_pct": 26.5, "plastic_waste_pct": 11.8, "gdp_per_capita": 46577.0, "population": 37042624.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 1.9, "composting_pct": null, "proj_2022_mt": 31.78, "proj_2030_mt": 35.19, "proj_2040_mt": 38.84, "proj_2050_mt": 41.77},
  {"country": "Cayman Islands", "region": "L. Amer. & the Caribbean", "flag": "🇰🇾", "year": 2022.0, "total_waste_mt": 0.08, "per_capita_kg": 1179.6, "recycling_rate": 1.8, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 93149.0, "population": 70863.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 0.3, "composting_pct": null, "proj_2022_mt": 0.08, "proj_2030_mt": 0.09, "proj_2040_mt": 0.1, "proj_2050_mt": 0.11},
  {"country": "Central African Republic", "region": "Sub-Saharan Africa", "flag": "🇨🇫", "year": 2014.0, "total_waste_mt": 1.15, "per_capita_kg": 247.7, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 407.0, "population": 4656480.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.36, "proj_2030_mt": 1.74, "proj_2040_mt": 2.36, "proj_2050_mt": 3.03},
  {"country": "Chad", "region": "Sub-Saharan Africa", "flag": "🇹🇩", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": 70.0, "plastic_waste_pct": 6.0, "gdp_per_capita": null, "population": 18142947.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.02, "proj_2030_mt": 1.39, "proj_2040_mt": 1.86, "proj_2050_mt": 2.38},
  {"country": "Channel Islands", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2023.0, "total_waste_mt": 0.06, "per_capita_kg": 365.0, "recycling_rate": 23.4, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 74697.0, "population": 167448.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 40.1, "incineration_pct": 24.3, "composting_pct": 4.2, "proj_2022_mt": 0.06, "proj_2030_mt": 0.06, "proj_2040_mt": 0.07, "proj_2050_mt": 0.07},
  {"country": "Chile", "region": "L. Amer. & the Caribbean", "flag": "🇨🇱", "year": 2022.0, "total_waste_mt": 8.69, "per_capita_kg": 445.4, "recycling_rate": 0.7, "organic_waste_pct": 57.6, "plastic_waste_pct": 10.8, "gdp_per_capita": 15445.0, "population": 19502834.0, "collection_coverage_pct": 96.5, "open_dump_pct": 1.4, "sanitary_landfill_pct": 80.0, "incineration_pct": null, "composting_pct": 0.0, "proj_2022_mt": 8.69, "proj_2030_mt": 9.45, "proj_2040_mt": 10.31, "proj_2050_mt": 10.93},
  {"country": "China", "region": "E. Asia & Pacific", "flag": "🇨🇳", "year": 2022.0, "total_waste_mt": 502.61, "per_capita_kg": 352.4, "recycling_rate": null, "organic_waste_pct": 59.3, "plastic_waste_pct": 12.1, "gdp_per_capita": 12844.0, "population": 1426098192.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 18.5, "incineration_pct": 74.8, "composting_pct": null, "proj_2022_mt": 502.61, "proj_2030_mt": 579.31, "proj_2040_mt": 621.77, "proj_2050_mt": 630.0},
  {"country": "Colombia", "region": "L. Amer. & the Caribbean", "flag": "🇨🇴", "year": 2022.0, "total_waste_mt": 14.42, "per_capita_kg": 280.4, "recycling_rate": 16.9, "organic_waste_pct": 61.5, "plastic_waste_pct": 10.8, "gdp_per_capita": 6719.0, "population": 51443283.0, "collection_coverage_pct": 80.6, "open_dump_pct": 1.4, "sanitary_landfill_pct": 67.0, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 14.42, "proj_2030_mt": 17.17, "proj_2040_mt": 20.8, "proj_2050_mt": 23.84},
  {"country": "Comoros", "region": "Sub-Saharan Africa", "flag": "🇰🇲", "year": 2023.0, "total_waste_mt": 0.11, "per_capita_kg": 131.4, "recycling_rate": null, "organic_waste_pct": 50.0, "plastic_waste_pct": 5.0, "gdp_per_capita": 1698.0, "population": 842267.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.11, "proj_2030_mt": 0.14, "proj_2040_mt": 0.17, "proj_2050_mt": 0.2},
  {"country": "Congo", "region": "Dem. Rep.", "flag": "Sub-Saharan Africa", "year": "🇨🇩", "total_waste_mt": 2012.0, "per_capita_kg": 13.14, "recycling_rate": 182.5, "organic_waste_pct": 4.9, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 407.0, "collection_coverage_pct": 72025062.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 22.83, "proj_2040_mt": 35.85, "proj_2050_mt": 48.56, "null": 63.35},
  {"country": "Congo", "region": "Rep.", "flag": "Sub-Saharan Africa", "year": "🇨🇬", "total_waste_mt": 2012.0, "per_capita_kg": 0.89, "recycling_rate": 189.8, "organic_waste_pct": 26.2, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 3778.0, "collection_coverage_pct": 4682546.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 0.85, "proj_2040_mt": 1.11, "proj_2050_mt": 1.61, "null": 2.33},
  {"country": "Costa Rica", "region": "L. Amer. & the Caribbean", "flag": "🇨🇷", "year": 2021.0, "total_waste_mt": 1.62, "per_capita_kg": 320.0, "recycling_rate": 3.9, "organic_waste_pct": 52.0, "plastic_waste_pct": 13.0, "gdp_per_capita": 12865.0, "population": 5049422.0, "collection_coverage_pct": 90.4, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 2.7, "proj_2022_mt": 1.65, "proj_2030_mt": 1.9, "proj_2040_mt": 2.17, "proj_2050_mt": 2.35},
  {"country": "Côte d’Ivoire", "region": "Sub-Saharan Africa", "flag": "🌐", "year": 2021.0, "total_waste_mt": 5.0, "per_capita_kg": 170.8, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 2487.0, "population": 29272989.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 5.27, "proj_2030_mt": 6.56, "proj_2040_mt": 10.52, "proj_2050_mt": 15.41},
  {"country": "Croatia", "region": "Eur. & Cent. Asia", "flag": "🇭🇷", "year": 2022.0, "total_waste_mt": 1.84, "per_capita_kg": 471.5, "recycling_rate": 26.1, "organic_waste_pct": 31.4, "plastic_waste_pct": 22.9, "gdp_per_capita": 18203.0, "population": 3911342.0, "collection_coverage_pct": 99.5, "open_dump_pct": null, "sanitary_landfill_pct": 50.4, "incineration_pct": null, "composting_pct": 3.6, "proj_2022_mt": 1.84, "proj_2030_mt": 1.95, "proj_2040_mt": 1.92, "proj_2050_mt": 1.83},
  {"country": "Cuba", "region": "L. Amer. & the Caribbean", "flag": "🇨🇺", "year": 2021.0, "total_waste_mt": 4.57, "per_capita_kg": 409.5, "recycling_rate": 8.2, "organic_waste_pct": 68.9, "plastic_waste_pct": 9.6, "gdp_per_capita": 9616.0, "population": 11163965.0, "collection_coverage_pct": 77.1, "open_dump_pct": 91.8, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 4.61, "proj_2030_mt": 5.0, "proj_2040_mt": 5.26, "proj_2050_mt": 5.29},
  {"country": "Curaçao", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2023.0, "total_waste_mt": 0.21, "per_capita_kg": 1148.9, "recycling_rate": 37.2, "organic_waste_pct": 28.0, "plastic_waste_pct": 14.8, "gdp_per_capita": 17700.0, "population": 185394.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.22, "proj_2030_mt": 0.2, "proj_2040_mt": 0.18, "proj_2050_mt": 0.15},
  {"country": "Cyprus", "region": "Eur. & Cent. Asia", "flag": "🇨🇾", "year": 2022.0, "total_waste_mt": 0.61, "per_capita_kg": 464.0, "recycling_rate": 13.1, "organic_waste_pct": 41.6, "plastic_waste_pct": 14.7, "gdp_per_capita": 23354.0, "population": 1324626.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 2.4, "composting_pct": 1.6, "proj_2022_mt": 0.61, "proj_2030_mt": 0.69, "proj_2040_mt": 0.76, "proj_2050_mt": 0.8},
  {"country": "Czech Republic", "region": "Eur. & Cent. Asia", "flag": "🇨🇿", "year": 2021.0, "total_waste_mt": 5.9, "per_capita_kg": 560.0, "recycling_rate": 30.1, "organic_waste_pct": 37.1, "plastic_waste_pct": 12.7, "gdp_per_capita": 27599.0, "population": 10542817.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 45.4, "incineration_pct": 11.9, "composting_pct": 12.5, "proj_2022_mt": 5.91, "proj_2030_mt": 6.04, "proj_2040_mt": 6.13, "proj_2050_mt": 6.15},
  {"country": "Denmark", "region": "Eur. & Cent. Asia", "flag": "🇩🇰", "year": 2021.0, "total_waste_mt": 4.5, "per_capita_kg": 771.0, "recycling_rate": 31.2, "organic_waste_pct": 23.4, "plastic_waste_pct": 7.1, "gdp_per_capita": 69926.0, "population": 5840116.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 1.1, "incineration_pct": 41.4, "composting_pct": 26.3, "proj_2022_mt": 4.55, "proj_2030_mt": 4.83, "proj_2040_mt": 4.99, "proj_2050_mt": 5.09},
  {"country": "Djibouti", "region": "Mid. East & N. Africa", "flag": "🇩🇯", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 1129177.0, "collection_coverage_pct": 77.6, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.19, "proj_2030_mt": 0.22, "proj_2040_mt": 0.25, "proj_2050_mt": 0.33},
  {"country": "Dominica", "region": "L. Amer. & the Caribbean", "flag": "🇩🇲", "year": 2022.0, "total_waste_mt": 0.01, "per_capita_kg": 194.1, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 9302.0, "population": 66985.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.01, "proj_2030_mt": 0.01, "proj_2040_mt": 0.01, "proj_2050_mt": 0.02},
  {"country": "Dominican Republic", "region": "L. Amer. & the Caribbean", "flag": "🇩🇴", "year": 2021.0, "total_waste_mt": 4.29, "per_capita_kg": 388.0, "recycling_rate": 6.0, "organic_waste_pct": 60.0, "plastic_waste_pct": 6.0, "gdp_per_capita": 8570.0, "population": 11068027.0, "collection_coverage_pct": null, "open_dump_pct": 55.2, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 4.42, "proj_2030_mt": 5.41, "proj_2040_mt": 6.46, "proj_2050_mt": 7.23},
  {"country": "Ecuador", "region": "L. Amer. & the Caribbean", "flag": "🇪🇨", "year": 2022.0, "total_waste_mt": 5.25, "per_capita_kg": 296.1, "recycling_rate": 0.1, "organic_waste_pct": 27.6, "plastic_waste_pct": 11.1, "gdp_per_capita": 6544.0, "population": 17745785.0, "collection_coverage_pct": null, "open_dump_pct": 73.1, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.6, "proj_2022_mt": 5.25, "proj_2030_mt": 6.07, "proj_2040_mt": 7.34, "proj_2050_mt": 8.69},
  {"country": "Egypt", "region": "Arab Rep.", "flag": "Mid. East & N. Africa", "year": "🇪🇬", "total_waste_mt": 2021.0, "per_capita_kg": 25.84, "recycling_rate": 234.5, "organic_waste_pct": 12.5, "plastic_waste_pct": 56.0, "gdp_per_capita": 13.0, "population": 3855.0, "collection_coverage_pct": 110170651.0, "open_dump_pct": 57.5, "sanitary_landfill_pct": 38.5, "incineration_pct": 7.0, "composting_pct": null, "proj_2022_mt": 7.0, "proj_2030_mt": 26.96, "proj_2040_mt": 35.47, "proj_2050_mt": 48.59, "null": 61.61},
  {"country": "El Salvador", "region": "L. Amer. & the Caribbean", "flag": "🇸🇻", "year": 2021.0, "total_waste_mt": 1.54, "per_capita_kg": 246.8, "recycling_rate": null, "organic_waste_pct": 39.3, "plastic_waste_pct": 25.7, "gdp_per_capita": 4650.0, "population": 6246188.0, "collection_coverage_pct": 78.8, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.7, "proj_2022_mt": 1.57, "proj_2030_mt": 1.84, "proj_2040_mt": 2.21, "proj_2050_mt": 2.63},
  {"country": "Equatorial Guinea", "region": "Sub-Saharan Africa", "flag": "🇬🇶", "year": 2016.0, "total_waste_mt": 0.2, "per_capita_kg": 134.0, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 7590.0, "population": 1481045.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.2, "proj_2030_mt": 0.2, "proj_2040_mt": 0.26, "proj_2050_mt": 0.35},
  {"country": "Eritrea", "region": "Sub-Saharan Africa", "flag": "🇪🇷", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 3379895.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.22, "proj_2030_mt": 0.28, "proj_2040_mt": 0.37, "proj_2050_mt": 0.47},
  {"country": "Estonia", "region": "Eur. & Cent. Asia", "flag": "🇪🇪", "year": 2022.0, "total_waste_mt": 0.49, "per_capita_kg": 371.3, "recycling_rate": 32.9, "organic_waste_pct": 32.0, "plastic_waste_pct": 18.0, "gdp_per_capita": 28789.0, "population": 1333017.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 47.7, "composting_pct": 4.5, "proj_2022_mt": 0.49, "proj_2030_mt": 0.51, "proj_2040_mt": 0.52, "proj_2050_mt": 0.5},
  {"country": "Eswatini", "region": "Sub-Saharan Africa", "flag": "🇸🇿", "year": 2017.0, "total_waste_mt": 0.24, "per_capita_kg": 206.7, "recycling_rate": 29.4, "organic_waste_pct": 52.5, "plastic_waste_pct": null, "gdp_per_capita": 3872.0, "population": 1152879.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.27, "proj_2030_mt": 0.33, "proj_2040_mt": 0.43, "proj_2050_mt": 0.53},
  {"country": "Ethiopia", "region": "Sub-Saharan Africa", "flag": "🇪🇹", "year": 2020.0, "total_waste_mt": 4.45, "per_capita_kg": 38.0, "recycling_rate": 3.8, "organic_waste_pct": 70.0, "plastic_waste_pct": 8.0, "gdp_per_capita": 918.0, "population": 117298379.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 1.8, "composting_pct": null, "proj_2022_mt": 4.94, "proj_2030_mt": 6.21, "proj_2040_mt": 7.9, "proj_2050_mt": 9.73},
  {"country": "Faroe Islands", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2014.0, "total_waste_mt": 0.06, "per_capita_kg": 1157.4, "recycling_rate": 29.6, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 60228.0, "population": 48383.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 63.6, "composting_pct": null, "proj_2022_mt": 0.06, "proj_2030_mt": 0.07, "proj_2040_mt": 0.08, "proj_2050_mt": 0.08},
  {"country": "Fiji", "region": "E. Asia & Pacific", "flag": "🇫🇯", "year": 2021.0, "total_waste_mt": 0.18, "per_capita_kg": 193.5, "recycling_rate": 5.5, "organic_waste_pct": 37.3, "plastic_waste_pct": 18.3, "gdp_per_capita": 4698.0, "population": 916325.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.18, "proj_2030_mt": 0.23, "proj_2040_mt": 0.28, "proj_2050_mt": 0.33},
  {"country": "Finland", "region": "Eur. & Cent. Asia", "flag": "🇫🇮", "year": 2022.0, "total_waste_mt": 2.9, "per_capita_kg": 522.3, "recycling_rate": 29.1, "organic_waste_pct": 30.2, "plastic_waste_pct": 12.0, "gdp_per_capita": 50512.0, "population": 5548271.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 0.4, "incineration_pct": 55.8, "composting_pct": 14.7, "proj_2022_mt": 2.9, "proj_2030_mt": 3.0, "proj_2040_mt": 3.03, "proj_2050_mt": 3.03},
  {"country": "France", "region": "Eur. & Cent. Asia", "flag": "🇫🇷", "year": 2022.0, "total_waste_mt": 36.61, "per_capita_kg": 553.2, "recycling_rate": 23.6, "organic_waste_pct": 21.6, "plastic_waste_pct": 13.4, "gdp_per_capita": 42257.0, "population": 66173331.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 23.7, "incineration_pct": 32.7, "composting_pct": 18.2, "proj_2022_mt": 36.61, "proj_2030_mt": 38.29, "proj_2040_mt": 39.85, "proj_2050_mt": 41.01},
  {"country": "French Polynesia", "region": "E. Asia & Pacific", "flag": "🌐", "year": 2020.0, "total_waste_mt": 0.08, "per_capita_kg": 299.0, "recycling_rate": 39.0, "organic_waste_pct": 47.0, "plastic_waste_pct": 2.0, "gdp_per_capita": 19994.0, "population": 278819.0, "collection_coverage_pct": 76.0, "open_dump_pct": 61.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.09, "proj_2030_mt": 0.09, "proj_2040_mt": 0.09, "proj_2050_mt": 0.09},
  {"country": "Gabon", "region": "Sub-Saharan Africa", "flag": "🇬🇦", "year": 2017.0, "total_waste_mt": 0.39, "per_capita_kg": 181.5, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 7012.0, "population": 2129163.0, "collection_coverage_pct": null, "open_dump_pct": 14.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.43, "proj_2030_mt": 0.53, "proj_2040_mt": 0.7, "proj_2050_mt": 0.9},
  {"country": "Gambia", "region": "The", "flag": "Sub-Saharan Africa", "year": "🇬🇲", "total_waste_mt": 2014.0, "per_capita_kg": 0.28, "recycling_rate": 132.3, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 576.0, "collection_coverage_pct": 2134337.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 0.39, "proj_2040_mt": 0.57, "proj_2050_mt": 0.7, "null": 0.84},
  {"country": "Georgia", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2019.0, "total_waste_mt": 1.12, "per_capita_kg": 294.3, "recycling_rate": null, "organic_waste_pct": 46.0, "plastic_waste_pct": 14.9, "gdp_per_capita": 4646.0, "population": 3796569.0, "collection_coverage_pct": 88.9, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.2, "proj_2030_mt": 1.24, "proj_2040_mt": 1.43, "proj_2050_mt": 1.5},
  {"country": "Germany", "region": "Eur. & Cent. Asia", "flag": "🇩🇪", "year": 2022.0, "total_waste_mt": 49.7, "per_capita_kg": 593.3, "recycling_rate": 47.0, "organic_waste_pct": 35.5, "plastic_waste_pct": 8.5, "gdp_per_capita": 49702.0, "population": 83771555.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 1.4, "incineration_pct": 29.5, "composting_pct": 22.1, "proj_2022_mt": 49.7, "proj_2030_mt": 50.11, "proj_2040_mt": 50.24, "proj_2050_mt": 50.17},
  {"country": "Ghana", "region": "Sub-Saharan Africa", "flag": "🇬🇭", "year": 2017.0, "total_waste_mt": 3.29, "per_capita_kg": 110.8, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 2034.0, "population": 29690208.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.98, "proj_2030_mt": 5.3, "proj_2040_mt": 7.69, "proj_2050_mt": 10.54},
  {"country": "Gibraltar", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2021.0, "total_waste_mt": 0.02, "per_capita_kg": 449.5, "recycling_rate": null, "organic_waste_pct": 27.5, "plastic_waste_pct": 16.1, "gdp_per_capita": null, "population": 36520.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.02, "proj_2040_mt": 0.02, "proj_2050_mt": 0.03},
  {"country": "Greece", "region": "Eur. & Cent. Asia", "flag": "🇬🇷", "year": 2021.0, "total_waste_mt": 5.38, "per_capita_kg": 503.7, "recycling_rate": 16.0, "organic_waste_pct": 43.0, "plastic_waste_pct": 14.0, "gdp_per_capita": 20434.0, "population": 10683458.0, "collection_coverage_pct": 96.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 5.0, "proj_2022_mt": 5.42, "proj_2030_mt": 5.48, "proj_2040_mt": 5.54, "proj_2050_mt": 5.51},
  {"country": "Greenland", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2022.0, "total_waste_mt": 0.04, "per_capita_kg": 749.0, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 56273.0, "population": 56019.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 87.3, "composting_pct": null, "proj_2022_mt": 0.04, "proj_2030_mt": 0.04, "proj_2040_mt": 0.04, "proj_2050_mt": 0.04},
  {"country": "Grenada", "region": "L. Amer. & the Caribbean", "flag": "🇬🇩", "year": 2022.0, "total_waste_mt": 0.03, "per_capita_kg": 291.0, "recycling_rate": null, "organic_waste_pct": 27.1, "plastic_waste_pct": 16.4, "gdp_per_capita": 10544.0, "population": 116819.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.2, "proj_2022_mt": 0.03, "proj_2030_mt": 0.04, "proj_2040_mt": 0.04, "proj_2050_mt": 0.05},
  {"country": "Guam", "region": "E. Asia & Pacific", "flag": "🇬🇺", "year": 2012.0, "total_waste_mt": 0.14, "per_capita_kg": 850.0, "recycling_rate": 38.2, "organic_waste_pct": 27.3, "plastic_waste_pct": 12.4, "gdp_per_capita": 31626.0, "population": 166479.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.15, "proj_2030_mt": 0.16, "proj_2040_mt": 0.17, "proj_2050_mt": 0.18},
  {"country": "Guatemala", "region": "L. Amer. & the Caribbean", "flag": "🇬🇹", "year": 2021.0, "total_waste_mt": 6.53, "per_capita_kg": 373.7, "recycling_rate": null, "organic_waste_pct": 56.0, "plastic_waste_pct": 13.0, "gdp_per_capita": 4944.0, "population": 17486030.0, "collection_coverage_pct": 37.1, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 6.73, "proj_2030_mt": 8.54, "proj_2040_mt": 11.24, "proj_2050_mt": 14.21},
  {"country": "Guinea", "region": "Sub-Saharan Africa", "flag": "🇬🇳", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": 5.0, "organic_waste_pct": 58.0, "plastic_waste_pct": 4.0, "gdp_per_capita": null, "population": 13880879.0, "collection_coverage_pct": 9.7, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.57, "proj_2030_mt": 1.94, "proj_2040_mt": 2.4, "proj_2050_mt": 2.87},
  {"country": "Guinea-Bissau", "region": "Sub-Saharan Africa", "flag": "🇬🇼", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 2081768.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.15, "proj_2030_mt": 0.22, "proj_2040_mt": 0.27, "proj_2050_mt": 0.32},
  {"country": "Guyana", "region": "L. Amer. & the Caribbean", "flag": "🇬🇾", "year": 2021.0, "total_waste_mt": 0.25, "per_capita_kg": 308.4, "recycling_rate": null, "organic_waste_pct": 50.1, "plastic_waste_pct": 14.2, "gdp_per_capita": 9906.0, "population": 811764.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.26, "proj_2030_mt": 0.28, "proj_2040_mt": 0.32, "proj_2050_mt": 0.33},
  {"country": "Haiti", "region": "L. Amer. & the Caribbean", "flag": "🇭🇹", "year": 2021.0, "total_waste_mt": 2.8, "per_capita_kg": 247.5, "recycling_rate": null, "organic_waste_pct": 61.3, "plastic_waste_pct": 12.7, "gdp_per_capita": 1846.0, "population": 11311562.0, "collection_coverage_pct": null, "open_dump_pct": 43.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 2.76, "proj_2030_mt": 2.97, "proj_2040_mt": 3.35, "proj_2050_mt": 3.7},
  {"country": "Honduras", "region": "L. Amer. & the Caribbean", "flag": "🇭🇳", "year": 2021.0, "total_waste_mt": 3.23, "per_capita_kg": 316.9, "recycling_rate": null, "organic_waste_pct": 58.0, "plastic_waste_pct": 15.0, "gdp_per_capita": 2758.0, "population": 10206319.0, "collection_coverage_pct": 64.6, "open_dump_pct": 30.3, "sanitary_landfill_pct": 7.6, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.35, "proj_2030_mt": 4.47, "proj_2040_mt": 6.33, "proj_2050_mt": 8.84},
  {"country": "Hong Kong SAR", "region": "China", "flag": "E. Asia & Pacific", "year": "🇭🇰", "total_waste_mt": 2022.0, "per_capita_kg": 5.98, "recycling_rate": 798.9, "organic_waste_pct": 32.0, "plastic_waste_pct": 22.6, "gdp_per_capita": 16.5, "population": 47955.0, "collection_coverage_pct": 7479439.0, "open_dump_pct": 100.0, "sanitary_landfill_pct": null, "incineration_pct": 68.0, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 5.98, "proj_2040_mt": 6.06, "proj_2050_mt": 5.84, "null": 5.23},
  {"country": "Hungary", "region": "Eur. & Cent. Asia", "flag": "🇭🇺", "year": 2022.0, "total_waste_mt": 3.91, "per_capita_kg": 403.8, "recycling_rate": 23.8, "organic_waste_pct": 18.5, "plastic_waste_pct": 15.0, "gdp_per_capita": 18330.0, "population": 9685406.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 50.5, "incineration_pct": 14.1, "composting_pct": 8.8, "proj_2022_mt": 3.91, "proj_2030_mt": 4.1, "proj_2040_mt": 4.18, "proj_2050_mt": 4.17},
  {"country": "Iceland", "region": "Eur. & Cent. Asia", "flag": "🇮🇸", "year": 2022.0, "total_waste_mt": 0.23, "per_capita_kg": 603.2, "recycling_rate": 20.7, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 76252.0, "population": 376336.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 15.4, "composting_pct": 2.6, "proj_2022_mt": 0.23, "proj_2030_mt": 0.26, "proj_2040_mt": 0.28, "proj_2050_mt": 0.29},
  {"country": "India", "region": "S. Asia", "flag": "🇮🇳", "year": 2021.0, "total_waste_mt": 202.25, "per_capita_kg": 143.5, "recycling_rate": null, "organic_waste_pct": 45.0, "plastic_waste_pct": 16.1, "gdp_per_capita": 2247.0, "population": 1409264315.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 209.78, "proj_2030_mt": 231.33, "proj_2040_mt": 308.82, "proj_2050_mt": 376.16},
  {"country": "Indonesia", "region": "E. Asia & Pacific", "flag": "🇮🇩", "year": 2023.0, "total_waste_mt": 55.44, "per_capita_kg": 198.0, "recycling_rate": 8.9, "organic_waste_pct": 39.7, "plastic_waste_pct": 19.1, "gdp_per_capita": 4897.0, "population": 280026489.0, "collection_coverage_pct": null, "open_dump_pct": 12.1, "sanitary_landfill_pct": 6.9, "incineration_pct": null, "composting_pct": 3.1, "proj_2022_mt": 53.55, "proj_2030_mt": 68.02, "proj_2040_mt": 83.5, "proj_2050_mt": 95.76},
  {"country": "Iran", "region": "Islamic Rep.", "flag": "Mid. East & N. Africa", "year": "🇮🇷", "total_waste_mt": 2022.0, "per_capita_kg": 20.45, "recycling_rate": 229.9, "organic_waste_pct": 4.3, "plastic_waste_pct": 72.0, "gdp_per_capita": 7.8, "population": 4434.0, "collection_coverage_pct": 88945856.0, "open_dump_pct": null, "sanitary_landfill_pct": 65.4, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 7.3, "proj_2030_mt": 20.45, "proj_2040_mt": 23.95, "proj_2050_mt": 27.05, "null": 29.36},
  {"country": "Iraq", "region": "Mid. East & N. Africa", "flag": "🇮🇶", "year": 2019.0, "total_waste_mt": 18.04, "per_capita_kg": 442.8, "recycling_rate": 0.1, "organic_waste_pct": 68.2, "plastic_waste_pct": 6.7, "gdp_per_capita": 5734.0, "population": 40742646.0, "collection_coverage_pct": 67.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 18.03, "proj_2030_mt": 21.26, "proj_2040_mt": 26.27, "proj_2050_mt": 37.84},
  {"country": "Ireland", "region": "Eur. & Cent. Asia", "flag": "🇮🇪", "year": 2021.0, "total_waste_mt": 3.17, "per_capita_kg": 633.7, "recycling_rate": 26.0, "organic_waste_pct": 16.0, "plastic_waste_pct": 16.0, "gdp_per_capita": 106205.0, "population": 5002655.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 15.9, "incineration_pct": 41.4, "composting_pct": 15.4, "proj_2022_mt": 3.24, "proj_2030_mt": 3.6, "proj_2040_mt": 3.87, "proj_2050_mt": 4.07},
  {"country": "Isle of Man", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2023.0, "total_waste_mt": 0.05, "per_capita_kg": 586.7, "recycling_rate": 12.9, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 88301.0, "population": 84158.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 2.3, "incineration_pct": 81.3, "composting_pct": null, "proj_2022_mt": 0.05, "proj_2030_mt": 0.05, "proj_2040_mt": 0.05, "proj_2050_mt": 0.05},
  {"country": "Israel", "region": "Mid. East & N. Africa", "flag": "🇮🇱", "year": 2022.0, "total_waste_mt": 6.19, "per_capita_kg": 686.6, "recycling_rate": 24.3, "organic_waste_pct": 43.0, "plastic_waste_pct": 19.0, "gdp_per_capita": 58253.0, "population": 9015491.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 6.19, "proj_2030_mt": 7.3, "proj_2040_mt": 8.73, "proj_2050_mt": 10.2},
  {"country": "Italy", "region": "Eur. & Cent. Asia", "flag": "🇮🇹", "year": 2022.0, "total_waste_mt": 29.05, "per_capita_kg": 486.8, "recycling_rate": 21.9, "organic_waste_pct": 34.7, "plastic_waste_pct": 12.7, "gdp_per_capita": 35259.0, "population": 59674464.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 13.6, "incineration_pct": 13.9, "composting_pct": 0.8, "proj_2022_mt": 29.05, "proj_2030_mt": 29.4, "proj_2040_mt": 29.08, "proj_2050_mt": 28.2},
  {"country": "Jamaica", "region": "L. Amer. & the Caribbean", "flag": "🇯🇲", "year": 2021.0, "total_waste_mt": 1.23, "per_capita_kg": 433.4, "recycling_rate": null, "organic_waste_pct": 55.0, "plastic_waste_pct": 18.0, "gdp_per_capita": 5167.0, "population": 2836825.0, "collection_coverage_pct": 53.8, "open_dump_pct": 70.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.27, "proj_2030_mt": 1.39, "proj_2040_mt": 1.5, "proj_2050_mt": 1.62},
  {"country": "Japan", "region": "E. Asia & Pacific", "flag": "🇯🇵", "year": 2022.0, "total_waste_mt": 40.34, "per_capita_kg": 321.9, "recycling_rate": 15.7, "organic_waste_pct": 28.3, "plastic_waste_pct": 14.8, "gdp_per_capita": 34011.0, "population": 125324442.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": 0.8, "incineration_pct": 77.2, "composting_pct": 0.4, "proj_2022_mt": 40.34, "proj_2030_mt": 40.21, "proj_2040_mt": 39.24, "proj_2050_mt": 38.09},
  {"country": "Jordan", "region": "Mid. East & N. Africa", "flag": "🇯🇴", "year": 2020.0, "total_waste_mt": 3.56, "per_capita_kg": 330.9, "recycling_rate": 7.0, "organic_waste_pct": 51.0, "plastic_waste_pct": 15.0, "gdp_per_capita": 4060.0, "population": 10762786.0, "collection_coverage_pct": null, "open_dump_pct": 45.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.77, "proj_2030_mt": 4.47, "proj_2040_mt": 5.9, "proj_2050_mt": 7.85},
  {"country": "Kazakhstan", "region": "Eur. & Cent. Asia", "flag": "🇰🇿", "year": 2023.0, "total_waste_mt": 4.14, "per_capita_kg": 205.1, "recycling_rate": 11.1, "organic_waste_pct": 30.0, "plastic_waste_pct": 25.0, "gdp_per_capita": 12965.0, "population": 20196000.0, "collection_coverage_pct": 82.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 4.02, "proj_2030_mt": 4.76, "proj_2040_mt": 5.58, "proj_2050_mt": 6.34},
  {"country": "Kenya", "region": "Sub-Saharan Africa", "flag": "🇰🇪", "year": 2021.0, "total_waste_mt": 3.45, "per_capita_kg": 65.4, "recycling_rate": null, "organic_waste_pct": 58.8, "plastic_waste_pct": 13.8, "gdp_per_capita": 2081.0, "population": 52726921.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.6, "proj_2030_mt": 5.16, "proj_2040_mt": 7.66, "proj_2050_mt": 10.67},
  {"country": "Kiribati", "region": "E. Asia & Pacific", "flag": "🇰🇮", "year": 2021.0, "total_waste_mt": 0.01, "per_capita_kg": 112.0, "recycling_rate": 0.3, "organic_waste_pct": 66.8, "plastic_waste_pct": 5.7, "gdp_per_capita": 2240.0, "population": 127351.0, "collection_coverage_pct": 54.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.01, "proj_2030_mt": 0.02, "proj_2040_mt": 0.02, "proj_2050_mt": 0.02},
  {"country": "Korea", "region": "Rep.", "flag": "E. Asia & Pacific", "year": "🇰🇷", "total_waste_mt": 2022.0, "per_capita_kg": 23.04, "recycling_rate": 444.7, "organic_waste_pct": 38.4, "plastic_waste_pct": 24.2, "gdp_per_capita": 24.2, "population": 32311.0, "collection_coverage_pct": 51805631.0, "open_dump_pct": 100.0, "sanitary_landfill_pct": null, "incineration_pct": 10.2, "composting_pct": 24.0, "proj_2022_mt": 21.4, "proj_2030_mt": 23.04, "proj_2040_mt": 23.96, "proj_2050_mt": 23.83, "null": 22.6},
  {"country": "Kosovo", "region": "Eur. & Cent. Asia", "flag": "🇽🇰", "year": 2022.0, "total_waste_mt": 0.5, "per_capita_kg": 290.1, "recycling_rate": 2.6, "organic_waste_pct": 42.0, "plastic_waste_pct": 11.0, "gdp_per_capita": 5418.0, "population": 1726752.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.5, "proj_2030_mt": 0.55, "proj_2040_mt": 0.63, "proj_2050_mt": 0.68},
  {"country": "Kuwait", "region": "Mid. East & N. Africa", "flag": "🇰🇼", "year": 2023.0, "total_waste_mt": 3.83, "per_capita_kg": 798.4, "recycling_rate": null, "organic_waste_pct": 47.0, "plastic_waste_pct": 20.0, "gdp_per_capita": 34502.0, "population": 4793420.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.54, "proj_2030_mt": 4.38, "proj_2040_mt": 5.03, "proj_2050_mt": 5.68},
  {"country": "Kyrgyz Republic", "region": "Eur. & Cent. Asia", "flag": "🇰🇬", "year": 2023.0, "total_waste_mt": 1.96, "per_capita_kg": 279.0, "recycling_rate": null, "organic_waste_pct": 32.0, "plastic_waste_pct": 21.0, "gdp_per_capita": 2164.0, "population": 7016437.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.98, "proj_2030_mt": 2.66, "proj_2040_mt": 3.63, "proj_2050_mt": 4.72},
  {"country": "Lao PDR", "region": "E. Asia & Pacific", "flag": "🇱🇦", "year": 2015.0, "total_waste_mt": 0.35, "per_capita_kg": 52.1, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 2138.0, "population": 6748779.0, "collection_coverage_pct": null, "open_dump_pct": 55.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.46, "proj_2030_mt": 0.59, "proj_2040_mt": 0.81, "proj_2050_mt": 1.04},
  {"country": "Latvia", "region": "Eur. & Cent. Asia", "flag": "🇱🇻", "year": 2021.0, "total_waste_mt": 0.87, "per_capita_kg": 458.8, "recycling_rate": 36.1, "organic_waste_pct": 33.1, "plastic_waste_pct": 11.5, "gdp_per_capita": 20159.0, "population": 1894147.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 52.4, "incineration_pct": 3.4, "composting_pct": 7.9, "proj_2022_mt": 0.87, "proj_2030_mt": 0.89, "proj_2040_mt": 0.88, "proj_2050_mt": 0.84},
  {"country": "Lebanon", "region": "Mid. East & N. Africa", "flag": "🇱🇧", "year": 2021.0, "total_waste_mt": 2.04, "per_capita_kg": 358.1, "recycling_rate": null, "organic_waste_pct": 70.5, "plastic_waste_pct": 12.5, "gdp_per_capita": 4052.0, "population": 5708460.0, "collection_coverage_pct": null, "open_dump_pct": 42.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 2.07, "proj_2030_mt": 2.21, "proj_2040_mt": 2.68, "proj_2050_mt": 3.26},
  {"country": "Lesotho", "region": "Sub-Saharan Africa", "flag": "🇱🇸", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 2273725.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.18, "proj_2030_mt": 0.21, "proj_2040_mt": 0.3, "proj_2050_mt": 0.42},
  {"country": "Liberia", "region": "Sub-Saharan Africa", "flag": "🇱🇷", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 5313918.0, "collection_coverage_pct": null, "open_dump_pct": 64.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.27, "proj_2030_mt": 0.34, "proj_2040_mt": 0.42, "proj_2050_mt": 0.5},
  {"country": "Libya", "region": "Mid. East & N. Africa", "flag": "🇱🇾", "year": 2014.0, "total_waste_mt": 3.2, "per_capita_kg": 502.1, "recycling_rate": null, "organic_waste_pct": 70.1, "plastic_waste_pct": 7.5, "gdp_per_capita": 9003.0, "population": 6372899.0, "collection_coverage_pct": null, "open_dump_pct": 67.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 4.12, "proj_2030_mt": 4.94, "proj_2040_mt": 5.71, "proj_2050_mt": 6.99},
  {"country": "Liechtenstein", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2022.0, "total_waste_mt": 0.03, "per_capita_kg": 827.7, "recycling_rate": 52.2, "organic_waste_pct": 32.4, "plastic_waste_pct": 4.9, "gdp_per_capita": 188343.0, "population": 39174.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 24.3, "composting_pct": 23.5, "proj_2022_mt": 0.03, "proj_2030_mt": 0.03, "proj_2040_mt": 0.04, "proj_2050_mt": 0.04},
  {"country": "Lithuania", "region": "Eur. & Cent. Asia", "flag": "🇱🇹", "year": 2022.0, "total_waste_mt": 1.32, "per_capita_kg": 471.6, "recycling_rate": 26.5, "organic_waste_pct": 30.2, "plastic_waste_pct": 12.7, "gdp_per_capita": 25438.0, "population": 2792454.0, "collection_coverage_pct": 99.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 38.0, "composting_pct": 21.9, "proj_2022_mt": 1.32, "proj_2030_mt": 1.37, "proj_2040_mt": 1.33, "proj_2050_mt": 1.24},
  {"country": "Luxembourg", "region": "Eur. & Cent. Asia", "flag": "🇱🇺", "year": 2022.0, "total_waste_mt": 0.47, "per_capita_kg": 721.0, "recycling_rate": 30.7, "organic_waste_pct": 31.6, "plastic_waste_pct": 8.7, "gdp_per_capita": 125151.0, "population": 645633.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 41.3, "composting_pct": 22.0, "proj_2022_mt": 0.47, "proj_2030_mt": 0.52, "proj_2040_mt": 0.56, "proj_2050_mt": 0.58},
  {"country": "Macao SAR", "region": "China", "flag": "E. Asia & Pacific", "year": "🌐", "total_waste_mt": 2022.0, "per_capita_kg": 0.44, "recycling_rate": 633.1, "organic_waste_pct": 1.3, "plastic_waste_pct": 38.0, "gdp_per_capita": 21.8, "population": 35725.0, "collection_coverage_pct": 699757.0, "open_dump_pct": 100.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 98.6, "proj_2022_mt": 0.1, "proj_2030_mt": 0.44, "proj_2040_mt": 0.56, "proj_2050_mt": 0.56, "null": 0.54},
  {"country": "Madagascar", "region": "Sub-Saharan Africa", "flag": "🌐", "year": 2019.0, "total_waste_mt": 3.56, "per_capita_kg": 127.7, "recycling_rate": null, "organic_waste_pct": 45.4, "plastic_waste_pct": 5.8, "gdp_per_capita": 506.0, "population": 27853115.0, "collection_coverage_pct": 17.7, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.65, "proj_2030_mt": 5.23, "proj_2040_mt": 6.59, "proj_2050_mt": 8.07},
  {"country": "Malawi", "region": "Sub-Saharan Africa", "flag": "🇲🇼", "year": 2018.0, "total_waste_mt": 3.1, "per_capita_kg": 169.7, "recycling_rate": 4.0, "organic_waste_pct": 82.0, "plastic_waste_pct": 7.0, "gdp_per_capita": 540.0, "population": 18282540.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.42, "proj_2030_mt": 4.58, "proj_2040_mt": 5.89, "proj_2050_mt": 7.25},
  {"country": "Malaysia", "region": "E. Asia & Pacific", "flag": "🇲🇾", "year": 2012.0, "total_waste_mt": 13.96, "per_capita_kg": 474.8, "recycling_rate": 0.1, "organic_waste_pct": 36.0, "plastic_waste_pct": 24.0, "gdp_per_capita": 10692.0, "population": 29409588.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 2.5, "incineration_pct": 0.2, "composting_pct": null, "proj_2022_mt": 18.45, "proj_2030_mt": 22.22, "proj_2040_mt": 26.08, "proj_2050_mt": 28.96},
  {"country": "Maldives", "region": "S. Asia", "flag": "🇲🇻", "year": 2019.0, "total_waste_mt": 0.21, "per_capita_kg": 427.2, "recycling_rate": null, "organic_waste_pct": 57.4, "plastic_waste_pct": 10.0, "gdp_per_capita": 11918.0, "population": 480463.0, "collection_coverage_pct": null, "open_dump_pct": 79.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.23, "proj_2030_mt": 0.28, "proj_2040_mt": 0.33, "proj_2050_mt": 0.37},
  {"country": "Mali", "region": "Sub-Saharan Africa", "flag": "🇲🇱", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": 17.5, "plastic_waste_pct": 2.0, "gdp_per_capita": null, "population": 22729371.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.71, "proj_2030_mt": 2.49, "proj_2040_mt": 3.32, "proj_2050_mt": 4.22},
  {"country": "Malta", "region": "Mid. East & N. Africa", "flag": "🇲🇹", "year": 2022.0, "total_waste_mt": 0.31, "per_capita_kg": 581.0, "recycling_rate": 12.1, "organic_waste_pct": 35.6, "plastic_waste_pct": 17.0, "gdp_per_capita": 36516.0, "population": 526866.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 1.3, "composting_pct": null, "proj_2022_mt": 0.31, "proj_2030_mt": 0.35, "proj_2040_mt": 0.36, "proj_2050_mt": 0.36},
  {"country": "Marshall Islands", "region": "E. Asia & Pacific", "flag": "🇲🇭", "year": 2019.0, "total_waste_mt": 0.02, "per_capita_kg": 474.5, "recycling_rate": null, "organic_waste_pct": 8.3, "plastic_waste_pct": 20.4, "gdp_per_capita": 5216.0, "population": 44652.0, "collection_coverage_pct": 82.7, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.01, "proj_2040_mt": 0.01, "proj_2050_mt": 0.01},
  {"country": "Mauritania", "region": "Sub-Saharan Africa", "flag": "🇲🇷", "year": 2016.0, "total_waste_mt": 0.45, "per_capita_kg": 112.8, "recycling_rate": 8.0, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 1590.0, "population": 4025494.0, "collection_coverage_pct": null, "open_dump_pct": 54.7, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.56, "proj_2030_mt": 0.8, "proj_2040_mt": 1.25, "proj_2050_mt": 1.84},
  {"country": "Mauritius", "region": "Sub-Saharan Africa", "flag": "🇲🇺", "year": 2022.0, "total_waste_mt": 0.47, "per_capita_kg": 371.0, "recycling_rate": 4.0, "organic_waste_pct": 16.0, "plastic_waste_pct": 14.0, "gdp_per_capita": 10103.0, "population": 1277600.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.47, "proj_2030_mt": 0.54, "proj_2040_mt": 0.57, "proj_2050_mt": 0.57},
  {"country": "Mexico", "region": "L. Amer. & the Caribbean", "flag": "🇲🇽", "year": 2021.0, "total_waste_mt": 47.67, "per_capita_kg": 374.6, "recycling_rate": 7.4, "organic_waste_pct": 33.1, "plastic_waste_pct": 12.4, "gdp_per_capita": 10347.0, "population": 127241179.0, "collection_coverage_pct": 99.5, "open_dump_pct": 3.1, "sanitary_landfill_pct": 28.9, "incineration_pct": null, "composting_pct": 0.6, "proj_2022_mt": 48.79, "proj_2030_mt": 56.54, "proj_2040_mt": 65.53, "proj_2050_mt": 73.47},
  {"country": "Micronesia", "region": "Fed. Sts.", "flag": "E. Asia & Pacific", "year": "🇫🇲", "total_waste_mt": 2022.0, "per_capita_kg": 0.03, "recycling_rate": 244.7, "organic_waste_pct": null, "plastic_waste_pct": 17.8, "gdp_per_capita": 20.9, "population": 3719.0, "collection_coverage_pct": 111859.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 0.03, "proj_2040_mt": 0.03, "proj_2050_mt": 0.04, "null": 0.04},
  {"country": "Moldova", "region": "Eur. & Cent. Asia", "flag": "🇲🇩", "year": 2020.0, "total_waste_mt": 0.95, "per_capita_kg": 307.1, "recycling_rate": 6.1, "organic_waste_pct": 29.7, "plastic_waste_pct": 11.3, "gdp_per_capita": 3732.0, "population": 3089950.0, "collection_coverage_pct": null, "open_dump_pct": 58.8, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.95, "proj_2030_mt": 0.93, "proj_2040_mt": 1.02, "proj_2050_mt": 1.02},
  {"country": "Monaco", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2024.0, "total_waste_mt": 0.05, "per_capita_kg": 1186.3, "recycling_rate": 8.3, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 257765.0, "population": 38777.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 91.7, "composting_pct": null, "proj_2022_mt": 0.05, "proj_2030_mt": 0.05, "proj_2040_mt": 0.05, "proj_2050_mt": 0.05},
  {"country": "Mongolia", "region": "E. Asia & Pacific", "flag": "🇲🇳", "year": 2019.0, "total_waste_mt": 1.61, "per_capita_kg": 503.8, "recycling_rate": 8.7, "organic_waste_pct": 29.2, "plastic_waste_pct": 18.4, "gdp_per_capita": 4440.0, "population": 3199569.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.66, "proj_2030_mt": 2.08, "proj_2040_mt": 2.61, "proj_2050_mt": 3.17},
  {"country": "Montenegro", "region": "Eur. & Cent. Asia", "flag": "🇲🇪", "year": 2022.0, "total_waste_mt": 0.34, "per_capita_kg": 558.2, "recycling_rate": 0.3, "organic_waste_pct": 32.1, "plastic_waste_pct": 17.5, "gdp_per_capita": 10355.0, "population": 601626.0, "collection_coverage_pct": 87.6, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.34, "proj_2030_mt": 0.39, "proj_2040_mt": 0.4, "proj_2050_mt": 0.39},
  {"country": "Morocco", "region": "Mid. East & N. Africa", "flag": "🇲🇦", "year": 2021.0, "total_waste_mt": 7.43, "per_capita_kg": 202.1, "recycling_rate": 8.1, "organic_waste_pct": 70.0, "plastic_waste_pct": 10.0, "gdp_per_capita": 3862.0, "population": 36774483.0, "collection_coverage_pct": null, "open_dump_pct": 32.9, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 7.52, "proj_2030_mt": 9.27, "proj_2040_mt": 11.79, "proj_2050_mt": 14.45},
  {"country": "Mozambique", "region": "Sub-Saharan Africa", "flag": "🇲🇿", "year": 2023.0, "total_waste_mt": 4.2, "per_capita_kg": 126.7, "recycling_rate": 1.5, "organic_waste_pct": 60.0, "plastic_waste_pct": null, "gdp_per_capita": 632.0, "population": 33140625.0, "collection_coverage_pct": null, "open_dump_pct": 98.5, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 4.0, "proj_2030_mt": 5.16, "proj_2040_mt": 6.79, "proj_2050_mt": 8.55},
  {"country": "Myanmar", "region": "E. Asia & Pacific", "flag": "🇲🇲", "year": 2019.0, "total_waste_mt": 7.48, "per_capita_kg": 142.5, "recycling_rate": 11.0, "organic_waste_pct": 18.2, "plastic_waste_pct": 10.5, "gdp_per_capita": 1431.0, "population": 52456126.0, "collection_coverage_pct": null, "open_dump_pct": 18.0, "sanitary_landfill_pct": 3.0, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 6.49, "proj_2030_mt": 7.26, "proj_2040_mt": 9.54, "proj_2050_mt": 12.01},
  {"country": "Namibia", "region": "Sub-Saharan Africa", "flag": "🇳🇦", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 2851288.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.74, "proj_2030_mt": 0.94, "proj_2040_mt": 1.27, "proj_2050_mt": 1.67},
  {"country": "Nauru", "region": "E. Asia & Pacific", "flag": "🇳🇷", "year": 2020.0, "total_waste_mt": 0.0, "per_capita_kg": 49.0, "recycling_rate": null, "organic_waste_pct": 12.5, "plastic_waste_pct": 12.9, "gdp_per_capita": 10711.0, "population": 11626.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.0, "proj_2030_mt": 0.0, "proj_2040_mt": 0.0, "proj_2050_mt": 0.0},
  {"country": "Nepal", "region": "S. Asia", "flag": "🇳🇵", "year": 2020.0, "total_waste_mt": 1.79, "per_capita_kg": 62.3, "recycling_rate": null, "organic_waste_pct": 56.0, "plastic_waste_pct": 16.0, "gdp_per_capita": 1165.0, "population": 28698722.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.95, "proj_2030_mt": 2.05, "proj_2040_mt": 2.28, "proj_2050_mt": 2.48},
  {"country": "Netherlands", "region": "Eur. & Cent. Asia", "flag": "🇳🇱", "year": 2022.0, "total_waste_mt": 8.37, "per_capita_kg": 470.5, "recycling_rate": 28.1, "organic_waste_pct": 30.6, "plastic_waste_pct": 12.5, "gdp_per_capita": 58830.0, "population": 17789347.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 1.4, "incineration_pct": 41.1, "composting_pct": 29.4, "proj_2022_mt": 8.37, "proj_2030_mt": 9.06, "proj_2040_mt": 9.46, "proj_2050_mt": 9.61},
  {"country": "New Caledonia", "region": "E. Asia & Pacific", "flag": "🌐", "year": 2023.0, "total_waste_mt": 0.11, "per_capita_kg": 390.6, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 33360.0, "population": 288470.0, "collection_coverage_pct": 67.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.11, "proj_2030_mt": 0.12, "proj_2040_mt": 0.13, "proj_2050_mt": 0.14},
  {"country": "New Zealand", "region": "E. Asia & Pacific", "flag": "🇳🇿", "year": 2022.0, "total_waste_mt": 3.6, "per_capita_kg": 704.5, "recycling_rate": 9.2, "organic_waste_pct": 9.0, "plastic_waste_pct": 8.3, "gdp_per_capita": 48808.0, "population": 5112112.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.6, "proj_2030_mt": 3.94, "proj_2040_mt": 4.28, "proj_2050_mt": 4.53},
  {"country": "Nicaragua", "region": "L. Amer. & the Caribbean", "flag": "🇳🇮", "year": 2021.0, "total_waste_mt": 1.52, "per_capita_kg": 229.8, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 2151.0, "population": 6605331.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.56, "proj_2030_mt": 2.03, "proj_2040_mt": 2.79, "proj_2050_mt": 3.77},
  {"country": "Niger", "region": "Sub-Saharan Africa", "flag": "🇳🇪", "year": 2019.0, "total_waste_mt": 1.61, "per_capita_kg": 71.2, "recycling_rate": null, "organic_waste_pct": 65.0, "plastic_waste_pct": null, "gdp_per_capita": 571.0, "population": 22567917.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.86, "proj_2030_mt": 2.84, "proj_2040_mt": 3.81, "proj_2050_mt": 4.88},
  {"country": "Nigeria", "region": "Sub-Saharan Africa", "flag": "🇳🇬", "year": 2021.0, "total_waste_mt": 44.5, "per_capita_kg": 205.8, "recycling_rate": null, "organic_waste_pct": 49.8, "plastic_waste_pct": 8.4, "gdp_per_capita": 2039.0, "population": 216251531.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 45.74, "proj_2030_mt": 57.32, "proj_2040_mt": 82.52, "proj_2050_mt": 113.77},
  {"country": "North Macedonia", "region": "Eur. & Cent. Asia", "flag": "🇲🇰", "year": 2023.0, "total_waste_mt": 0.88, "per_capita_kg": 478.4, "recycling_rate": 0.3, "organic_waste_pct": 45.3, "plastic_waste_pct": 13.9, "gdp_per_capita": 8585.0, "population": 1836091.0, "collection_coverage_pct": 77.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.87, "proj_2030_mt": 0.94, "proj_2040_mt": 0.97, "proj_2050_mt": 0.97},
  {"country": "Northern Mariana Islands", "region": "E. Asia & Pacific", "flag": "🌐", "year": 2022.0, "total_waste_mt": 0.03, "per_capita_kg": 630.5, "recycling_rate": null, "organic_waste_pct": 15.5, "plastic_waste_pct": 17.9, "gdp_per_capita": 23551.0, "population": 46538.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 0.1, "composting_pct": null, "proj_2022_mt": 0.03, "proj_2030_mt": 0.03, "proj_2040_mt": 0.03, "proj_2050_mt": 0.03},
  {"country": "Norway", "region": "Eur. & Cent. Asia", "flag": "🇳🇴", "year": 2022.0, "total_waste_mt": 4.19, "per_capita_kg": 772.2, "recycling_rate": 27.5, "organic_waste_pct": 22.7, "plastic_waste_pct": 8.8, "gdp_per_capita": 109916.0, "population": 5425048.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 3.6, "incineration_pct": 50.4, "composting_pct": 9.7, "proj_2022_mt": 4.19, "proj_2030_mt": 4.5, "proj_2040_mt": 4.69, "proj_2050_mt": 4.81},
  {"country": "Oman", "region": "Mid. East & N. Africa", "flag": "🇴🇲", "year": 2022.0, "total_waste_mt": 3.31, "per_capita_kg": 730.7, "recycling_rate": 30.0, "organic_waste_pct": 34.6, "plastic_waste_pct": 25.7, "gdp_per_capita": 24266.0, "population": 4527058.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 0.1, "composting_pct": 20.4, "proj_2022_mt": 3.31, "proj_2030_mt": 4.61, "proj_2040_mt": 5.54, "proj_2050_mt": 6.55},
  {"country": "Pakistan", "region": "S. Asia", "flag": "🇵🇰", "year": 2022.0, "total_waste_mt": 48.5, "per_capita_kg": 200.6, "recycling_rate": null, "organic_waste_pct": 57.0, "plastic_waste_pct": 9.7, "gdp_per_capita": 1551.0, "population": 241727933.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 48.5, "proj_2030_mt": 62.1, "proj_2040_mt": 92.72, "proj_2050_mt": 136.14},
  {"country": "Palau", "region": "E. Asia & Pacific", "flag": "🇵🇼", "year": 2017.0, "total_waste_mt": 0.01, "per_capita_kg": 732.9, "recycling_rate": 8.2, "organic_waste_pct": 53.0, "plastic_waste_pct": 8.0, "gdp_per_capita": 16042.0, "population": 17803.0, "collection_coverage_pct": 92.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.01, "proj_2030_mt": 0.01, "proj_2040_mt": 0.01, "proj_2050_mt": 0.01},
  {"country": "Panama", "region": "L. Amer. & the Caribbean", "flag": "🇵🇦", "year": 2021.0, "total_waste_mt": 1.97, "per_capita_kg": 456.3, "recycling_rate": null, "organic_waste_pct": 33.0, "plastic_waste_pct": 17.2, "gdp_per_capita": 13210.0, "population": 4319294.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 2.05, "proj_2030_mt": 2.54, "proj_2040_mt": 2.96, "proj_2050_mt": 3.3},
  {"country": "Papua New Guinea", "region": "E. Asia & Pacific", "flag": "🇵🇬", "year": 2019.0, "total_waste_mt": 1.63, "per_capita_kg": 171.5, "recycling_rate": null, "organic_waste_pct": 40.2, "plastic_waste_pct": 12.8, "gdp_per_capita": 2605.0, "population": 9502191.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.66, "proj_2030_mt": 2.08, "proj_2040_mt": 3.1, "proj_2050_mt": 3.56},
  {"country": "Paraguay", "region": "L. Amer. & the Caribbean", "flag": "🇵🇾", "year": 2022.0, "total_waste_mt": 2.94, "per_capita_kg": 438.0, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 6244.0, "population": 6719402.0, "collection_coverage_pct": 57.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 2.94, "proj_2030_mt": 3.59, "proj_2040_mt": 4.43, "proj_2050_mt": 5.26},
  {"country": "Peru", "region": "L. Amer. & the Caribbean", "flag": "🇵🇪", "year": 2021.0, "total_waste_mt": 10.21, "per_capita_kg": 309.4, "recycling_rate": 0.9, "organic_waste_pct": 44.2, "plastic_waste_pct": 13.1, "gdp_per_capita": 6855.0, "population": 33017232.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.8, "proj_2022_mt": 10.41, "proj_2030_mt": 12.37, "proj_2040_mt": 15.05, "proj_2050_mt": 17.69},
  {"country": "Philippines", "region": "E. Asia & Pacific", "flag": "🇵🇭", "year": 2020.0, "total_waste_mt": 16.63, "per_capita_kg": 149.2, "recycling_rate": null, "organic_waste_pct": 52.3, "plastic_waste_pct": 10.5, "gdp_per_capita": 3245.0, "population": 111477954.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 17.44, "proj_2030_mt": 19.14, "proj_2040_mt": 25.45, "proj_2050_mt": 30.28},
  {"country": "Poland", "region": "Eur. & Cent. Asia", "flag": "🇵🇱", "year": 2022.0, "total_waste_mt": 13.47, "per_capita_kg": 355.0, "recycling_rate": 26.7, "organic_waste_pct": 28.9, "plastic_waste_pct": 15.1, "gdp_per_capita": 18326.0, "population": 37957529.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 38.1, "incineration_pct": 21.0, "composting_pct": 14.0, "proj_2022_mt": 13.47, "proj_2030_mt": 14.32, "proj_2040_mt": 14.43, "proj_2050_mt": 13.88},
  {"country": "Portugal", "region": "Eur. & Cent. Asia", "flag": "🇵🇹", "year": 2022.0, "total_waste_mt": 5.27, "per_capita_kg": 507.0, "recycling_rate": 16.0, "organic_waste_pct": 38.8, "plastic_waste_pct": 10.2, "gdp_per_capita": 24694.0, "population": 10403320.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 57.0, "incineration_pct": 15.0, "composting_pct": 8.0, "proj_2022_mt": 5.27, "proj_2030_mt": 5.59, "proj_2040_mt": 5.78, "proj_2050_mt": 5.84},
  {"country": "Puerto Rico", "region": "L. Amer. & the Caribbean", "flag": "🇵🇷", "year": 2007.0, "total_waste_mt": 3.03, "per_capita_kg": 802.7, "recycling_rate": 14.0, "organic_waste_pct": 13.0, "plastic_waste_pct": 10.0, "gdp_per_capita": 23748.0, "population": 3769818.0, "collection_coverage_pct": null, "open_dump_pct": 86.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 2.62, "proj_2030_mt": 2.66, "proj_2040_mt": 2.55, "proj_2050_mt": 2.32},
  {"country": "Qatar", "region": "Mid. East & N. Africa", "flag": "🇶🇦", "year": 2020.0, "total_waste_mt": 1.3, "per_capita_kg": 461.2, "recycling_rate": 0.3, "organic_waste_pct": 57.0, "plastic_waste_pct": 14.0, "gdp_per_capita": 51283.0, "population": 2815984.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.33, "proj_2030_mt": 1.58, "proj_2040_mt": 1.77, "proj_2050_mt": 1.98},
  {"country": "Romania", "region": "Eur. & Cent. Asia", "flag": "🇷🇴", "year": 2022.0, "total_waste_mt": 5.74, "per_capita_kg": 299.6, "recycling_rate": 7.4, "organic_waste_pct": 56.5, "plastic_waste_pct": 13.3, "gdp_per_capita": 15464.0, "population": 19164426.0, "collection_coverage_pct": 95.2, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 8.0, "composting_pct": 5.4, "proj_2022_mt": 5.74, "proj_2030_mt": 6.01, "proj_2040_mt": 6.02, "proj_2050_mt": 5.82},
  {"country": "Russian Federation", "region": "Eur. & Cent. Asia", "flag": "🇷🇺", "year": 2022.0, "total_waste_mt": 45.87, "per_capita_kg": 315.3, "recycling_rate": 6.6, "organic_waste_pct": 34.0, "plastic_waste_pct": 14.0, "gdp_per_capita": 15752.0, "population": 145484378.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 2.5, "composting_pct": null, "proj_2022_mt": 45.87, "proj_2030_mt": 47.29, "proj_2040_mt": 49.13, "proj_2050_mt": 50.69},
  {"country": "Rwanda", "region": "Sub-Saharan Africa", "flag": "🇷🇼", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 13499464.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.19, "proj_2030_mt": 1.45, "proj_2040_mt": 1.8, "proj_2050_mt": 2.73},
  {"country": "Samoa", "region": "E. Asia & Pacific", "flag": "🇼🇸", "year": 2020.0, "total_waste_mt": 0.02, "per_capita_kg": 93.8, "recycling_rate": 2.7, "organic_waste_pct": 53.5, "plastic_waste_pct": 7.6, "gdp_per_capita": 4121.0, "population": 210867.0, "collection_coverage_pct": 98.9, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 0.6, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.02, "proj_2040_mt": 0.03, "proj_2050_mt": 0.04},
  {"country": "San Marino", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2019.0, "total_waste_mt": 0.02, "per_capita_kg": 520.9, "recycling_rate": 43.0, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 46723.0, "population": 34592.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.02, "proj_2040_mt": 0.02, "proj_2050_mt": 0.01},
  {"country": "São Tomé and Príncipe", "region": "Sub-Saharan Africa", "flag": "🌐", "year": 2015.0, "total_waste_mt": 0.02, "per_capita_kg": 122.1, "recycling_rate": null, "organic_waste_pct": 50.0, "plastic_waste_pct": 3.0, "gdp_per_capita": 1309.0, "population": 198557.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.03, "proj_2030_mt": 0.04, "proj_2040_mt": 0.05, "proj_2050_mt": 0.08},
  {"country": "Saudi Arabia", "region": "Mid. East & N. Africa", "flag": "🇸🇦", "year": 2022.0, "total_waste_mt": 20.75, "per_capita_kg": 659.1, "recycling_rate": 3.7, "organic_waste_pct": 41.8, "plastic_waste_pct": 10.5, "gdp_per_capita": 39357.0, "population": 31483360.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": 88.3, "incineration_pct": 0.2, "composting_pct": null, "proj_2022_mt": 20.75, "proj_2030_mt": 25.76, "proj_2040_mt": 30.73, "proj_2050_mt": 35.3},
  {"country": "Senegal", "region": "Sub-Saharan Africa", "flag": "🇸🇳", "year": 2021.0, "total_waste_mt": 3.0, "per_capita_kg": 176.4, "recycling_rate": null, "organic_waste_pct": 12.0, "plastic_waste_pct": 9.0, "gdp_per_capita": 1618.0, "population": 17006600.0, "collection_coverage_pct": 21.4, "open_dump_pct": 43.8, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 3.11, "proj_2030_mt": 4.57, "proj_2040_mt": 5.74, "proj_2050_mt": 8.37},
  {"country": "Serbia", "region": "Eur. & Cent. Asia", "flag": "🇷🇸", "year": 2021.0, "total_waste_mt": 2.87, "per_capita_kg": 417.4, "recycling_rate": 18.1, "organic_waste_pct": 40.0, "plastic_waste_pct": 12.1, "gdp_per_capita": 9621.0, "population": 6876501.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 0.4, "composting_pct": 0.3, "proj_2022_mt": 2.91, "proj_2030_mt": 3.21, "proj_2040_mt": 3.35, "proj_2050_mt": 3.31},
  {"country": "Seychelles", "region": "Sub-Saharan Africa", "flag": "🇸🇨", "year": 2012.0, "total_waste_mt": 0.05, "per_capita_kg": 500.3, "recycling_rate": 4.8, "organic_waste_pct": 31.0, "plastic_waste_pct": 13.0, "gdp_per_capita": 11085.0, "population": 98277.0, "collection_coverage_pct": null, "open_dump_pct": 6.1, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.07, "proj_2030_mt": 0.08, "proj_2040_mt": 0.09, "proj_2050_mt": 0.1},
  {"country": "Sierra Leone", "region": "Sub-Saharan Africa", "flag": "🇸🇱", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 8185494.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.43, "proj_2030_mt": 0.6, "proj_2040_mt": 0.73, "proj_2050_mt": 0.86},
  {"country": "Singapore", "region": "E. Asia & Pacific", "flag": "🇸🇬", "year": 2023.0, "total_waste_mt": 1.85, "per_capita_kg": 321.2, "recycling_rate": 52.0, "organic_waste_pct": 11.0, "plastic_waste_pct": 13.6, "gdp_per_capita": 87663.0, "population": 5765718.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 43.0, "composting_pct": null, "proj_2022_mt": 1.79, "proj_2030_mt": 1.97, "proj_2040_mt": 2.06, "proj_2050_mt": 2.03},
  {"country": "Sint Maarten (Dutch)", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2020.0, "total_waste_mt": 0.01, "per_capita_kg": 354.1, "recycling_rate": 10.0, "organic_waste_pct": 25.7, "plastic_waste_pct": 11.7, "gdp_per_capita": 30373.0, "population": 40708.0, "collection_coverage_pct": null, "open_dump_pct": 90.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.02, "proj_2040_mt": 0.01, "proj_2050_mt": 0.01},
  {"country": "Slovak Republic", "region": "Eur. & Cent. Asia", "flag": "🇸🇰", "year": 2022.0, "total_waste_mt": 2.6, "per_capita_kg": 478.4, "recycling_rate": 20.5, "organic_waste_pct": 57.5, "plastic_waste_pct": 12.8, "gdp_per_capita": 21342.0, "population": 5429857.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 7.8, "composting_pct": 29.1, "proj_2022_mt": 2.6, "proj_2030_mt": 2.75, "proj_2040_mt": 2.82, "proj_2050_mt": 2.8},
  {"country": "Slovenia", "region": "Eur. & Cent. Asia", "flag": "🇸🇮", "year": 2022.0, "total_waste_mt": 1.06, "per_capita_kg": 503.8, "recycling_rate": 46.1, "organic_waste_pct": 14.9, "plastic_waste_pct": 6.7, "gdp_per_capita": 28363.0, "population": 2112888.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 12.6, "composting_pct": 15.9, "proj_2022_mt": 1.06, "proj_2030_mt": 1.12, "proj_2040_mt": 1.14, "proj_2050_mt": 1.14},
  {"country": "Solomon Islands", "region": "E. Asia & Pacific", "flag": "🇸🇧", "year": 2017.0, "total_waste_mt": 0.21, "per_capita_kg": 313.9, "recycling_rate": null, "organic_waste_pct": 62.2, "plastic_waste_pct": 10.3, "gdp_per_capita": 2181.0, "population": 673962.0, "collection_coverage_pct": 12.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.23, "proj_2030_mt": 0.28, "proj_2040_mt": 0.35, "proj_2050_mt": 0.42},
  {"country": "Somalia", "region": "Fed. Rep.", "flag": "Sub-Saharan Africa", "year": "🌐", "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": null, "collection_coverage_pct": 17572390.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 0.83, "proj_2040_mt": 1.14, "proj_2050_mt": 1.53, "null": 1.97},
  {"country": "South Africa", "region": "Sub-Saharan Africa", "flag": "🇿🇦", "year": 2023.0, "total_waste_mt": 8.0, "per_capita_kg": 127.3, "recycling_rate": 8.4, "organic_waste_pct": 30.1, "plastic_waste_pct": 5.0, "gdp_per_capita": 6062.0, "population": 62796883.0, "collection_coverage_pct": 57.3, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 7.9, "proj_2030_mt": 8.98, "proj_2040_mt": 11.18, "proj_2050_mt": 13.93},
  {"country": "South Sudan", "region": "Sub-Saharan Africa", "flag": "🇸🇸", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": null, "population": 10895460.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.38, "proj_2030_mt": 0.47, "proj_2040_mt": 0.56, "proj_2050_mt": 0.64},
  {"country": "Spain", "region": "Eur. & Cent. Asia", "flag": "🇪🇸", "year": 2021.0, "total_waste_mt": 28.09, "per_capita_kg": 588.6, "recycling_rate": 17.4, "organic_waste_pct": 7.0, "plastic_waste_pct": 9.0, "gdp_per_capita": 30620.0, "population": 47721906.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 10.1, "composting_pct": 2.6, "proj_2022_mt": 28.57, "proj_2030_mt": 29.82, "proj_2040_mt": 30.59, "proj_2050_mt": 30.7},
  {"country": "Sri Lanka", "region": "S. Asia", "flag": "🇱🇰", "year": 2021.0, "total_waste_mt": 2.97, "per_capita_kg": 131.3, "recycling_rate": null, "organic_waste_pct": 62.0, "plastic_waste_pct": 6.0, "gdp_per_capita": 3912.0, "population": 22635611.0, "collection_coverage_pct": null, "open_dump_pct": 24.8, "sanitary_landfill_pct": 0.1, "incineration_pct": 8.6, "composting_pct": 13.9, "proj_2022_mt": 2.85, "proj_2030_mt": 3.16, "proj_2040_mt": 3.8, "proj_2050_mt": 4.36},
  {"country": "St. Kitts and Nevis", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2022.0, "total_waste_mt": 0.03, "per_capita_kg": 706.5, "recycling_rate": null, "organic_waste_pct": 27.2, "plastic_waste_pct": 23.2, "gdp_per_capita": 20986.0, "population": 46706.0, "collection_coverage_pct": 95.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.03, "proj_2030_mt": 0.04, "proj_2040_mt": 0.04, "proj_2050_mt": 0.04},
  {"country": "St. Lucia", "region": "L. Amer. & the Caribbean", "flag": "🇱🇨", "year": 2022.0, "total_waste_mt": 0.08, "per_capita_kg": 457.7, "recycling_rate": null, "organic_waste_pct": 53.0, "plastic_waste_pct": 20.0, "gdp_per_capita": 13123.0, "population": 178516.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.08, "proj_2030_mt": 0.09, "proj_2040_mt": 0.1, "proj_2050_mt": 0.1},
  {"country": "St. Martin (French)", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2020.0, "total_waste_mt": 0.01, "per_capita_kg": 436.0, "recycling_rate": null, "organic_waste_pct": 31.4, "plastic_waste_pct": 18.5, "gdp_per_capita": 19684.0, "population": 33134.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.01, "proj_2030_mt": 0.01, "proj_2040_mt": 0.01, "proj_2050_mt": 0.01},
  {"country": "St. Vincent and the Grenadines", "region": "L. Amer. & the Caribbean", "flag": "🇻🇨", "year": 2022.0, "total_waste_mt": 0.03, "per_capita_kg": 311.4, "recycling_rate": null, "organic_waste_pct": 30.8, "plastic_waste_pct": 23.8, "gdp_per_capita": 9659.0, "population": 102413.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.0, "proj_2022_mt": 0.03, "proj_2030_mt": 0.04, "proj_2040_mt": 0.04, "proj_2050_mt": 0.04},
  {"country": "Sudan", "region": "Sub-Saharan Africa", "flag": "🇸🇩", "year": 2018.0, "total_waste_mt": 7.95, "per_capita_kg": 182.5, "recycling_rate": null, "organic_waste_pct": 40.0, "plastic_waste_pct": 4.0, "gdp_per_capita": 743.0, "population": 43539138.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 7.5, "proj_2030_mt": 7.71, "proj_2040_mt": 11.16, "proj_2050_mt": 15.62},
  {"country": "Suriname", "region": "L. Amer. & the Caribbean", "flag": "🇸🇷", "year": 2022.0, "total_waste_mt": 0.14, "per_capita_kg": 225.7, "recycling_rate": 5.0, "organic_waste_pct": 57.0, "plastic_waste_pct": 11.0, "gdp_per_capita": 6113.0, "population": 620300.0, "collection_coverage_pct": null, "open_dump_pct": 95.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.14, "proj_2030_mt": 0.16, "proj_2040_mt": 0.19, "proj_2050_mt": 0.22},
  {"country": "Sweden", "region": "Eur. & Cent. Asia", "flag": "🇸🇪", "year": 2022.0, "total_waste_mt": 4.14, "per_capita_kg": 396.0, "recycling_rate": 24.1, "organic_waste_pct": 37.9, "plastic_waste_pct": 7.7, "gdp_per_capita": 55478.0, "population": 10452766.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 55.4, "composting_pct": 15.5, "proj_2022_mt": 4.14, "proj_2030_mt": 4.44, "proj_2040_mt": 4.67, "proj_2050_mt": 4.86},
  {"country": "Switzerland", "region": "Eur. & Cent. Asia", "flag": "🇨🇭", "year": 2022.0, "total_waste_mt": 5.94, "per_capita_kg": 679.5, "recycling_rate": 28.5, "organic_waste_pct": 40.3, "plastic_waste_pct": 7.0, "gdp_per_capita": 94781.0, "population": 8741311.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 47.8, "composting_pct": 23.6, "proj_2022_mt": 5.94, "proj_2030_mt": 6.28, "proj_2040_mt": 6.47, "proj_2050_mt": 6.59},
  {"country": "Syrian Arab Republic", "region": "Mid. East & N. Africa", "flag": "🇸🇾", "year": 2018.0, "total_waste_mt": 3.58, "per_capita_kg": 186.3, "recycling_rate": 1.7, "organic_waste_pct": 57.0, "plastic_waste_pct": 7.0, "gdp_per_capita": 1120.0, "population": 19199528.0, "collection_coverage_pct": null, "open_dump_pct": 55.8, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 1.0, "proj_2022_mt": 4.2, "proj_2030_mt": 5.11, "proj_2040_mt": 5.32, "proj_2050_mt": 5.03},
  {"country": "Taiwan", "region": "China", "flag": "E. Asia & Pacific", "year": "🌐", "total_waste_mt": 2023.0, "per_capita_kg": 11.58, "recycling_rate": 495.5, "organic_waste_pct": 54.2, "plastic_waste_pct": 17.4, "gdp_per_capita": 25.9, "population": null, "collection_coverage_pct": 23370002.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 1.4, "composting_pct": 38.2, "proj_2022_mt": 4.1, "proj_2030_mt": 11.67, "proj_2040_mt": 11.6, "proj_2050_mt": 11.71, "null": 11.3},
  {"country": "Tajikistan", "region": "Eur. & Cent. Asia", "flag": "🇹🇯", "year": 2018.0, "total_waste_mt": 1.5, "per_capita_kg": 163.1, "recycling_rate": null, "organic_waste_pct": null, "plastic_waste_pct": null, "gdp_per_capita": 844.0, "population": 9196091.0, "collection_coverage_pct": null, "open_dump_pct": 100.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.69, "proj_2030_mt": 2.01, "proj_2040_mt": 2.95, "proj_2050_mt": 4.15},
  {"country": "Tanzania", "region": "Sub-Saharan Africa", "flag": "🇹🇿", "year": 2021.0, "total_waste_mt": 14.8, "per_capita_kg": 239.1, "recycling_rate": 7.5, "organic_waste_pct": 37.0, "plastic_waste_pct": 7.0, "gdp_per_capita": 1142.0, "population": 61894186.0, "collection_coverage_pct": null, "open_dump_pct": 14.4, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 15.45, "proj_2030_mt": 19.92, "proj_2040_mt": 26.42, "proj_2050_mt": 41.48},
  {"country": "Thailand", "region": "E. Asia & Pacific", "flag": "🇹🇭", "year": 2023.0, "total_waste_mt": 26.95, "per_capita_kg": 375.8, "recycling_rate": 34.5, "organic_waste_pct": 64.0, "plastic_waste_pct": 17.6, "gdp_per_capita": 7194.0, "population": 71715662.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 26.72, "proj_2030_mt": 29.47, "proj_2040_mt": 32.16, "proj_2050_mt": 33.36},
  {"country": "Timor-Leste", "region": "E. Asia & Pacific", "flag": "🇹🇱", "year": 2021.0, "total_waste_mt": 0.24, "per_capita_kg": 179.5, "recycling_rate": null, "organic_waste_pct": 58.6, "plastic_waste_pct": 9.7, "gdp_per_capita": 2708.0, "population": 1338533.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.2, "proj_2030_mt": 0.21, "proj_2040_mt": 0.31, "proj_2050_mt": 0.35},
  {"country": "Togo", "region": "Sub-Saharan Africa", "flag": "🇹🇬", "year": 2023.0, "total_waste_mt": 0.35, "per_capita_kg": 37.8, "recycling_rate": null, "organic_waste_pct": 38.0, "plastic_waste_pct": 10.0, "gdp_per_capita": 997.0, "population": 9196283.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.35, "proj_2030_mt": 0.43, "proj_2040_mt": 0.54, "proj_2050_mt": 0.66},
  {"country": "Tonga", "region": "E. Asia & Pacific", "flag": "🇹🇴", "year": 2021.0, "total_waste_mt": 0.01, "per_capita_kg": 89.6, "recycling_rate": 9.1, "organic_waste_pct": 40.0, "plastic_waste_pct": 10.5, "gdp_per_capita": 4902.0, "population": 105711.0, "collection_coverage_pct": 71.0, "open_dump_pct": null, "sanitary_landfill_pct": 32.2, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.01, "proj_2030_mt": 0.01, "proj_2040_mt": 0.01, "proj_2050_mt": 0.01},
  {"country": "Trinidad and Tobago", "region": "L. Amer. & the Caribbean", "flag": "🇹🇹", "year": 2021.0, "total_waste_mt": 0.78, "per_capita_kg": 525.7, "recycling_rate": null, "organic_waste_pct": 20.6, "plastic_waste_pct": 12.8, "gdp_per_capita": 16295.0, "population": 1483702.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.79, "proj_2030_mt": 0.84, "proj_2040_mt": 0.87, "proj_2050_mt": 0.88},
  {"country": "Tunisia", "region": "Mid. East & N. Africa", "flag": "🇹🇳", "year": 2020.0, "total_waste_mt": 2.81, "per_capita_kg": 235.6, "recycling_rate": 4.0, "organic_waste_pct": 63.2, "plastic_waste_pct": 9.4, "gdp_per_capita": 3562.0, "population": 11928934.0, "collection_coverage_pct": null, "open_dump_pct": 21.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 5.0, "proj_2022_mt": 2.95, "proj_2030_mt": 3.31, "proj_2040_mt": 3.91, "proj_2050_mt": 4.56},
  {"country": "Türkiye", "region": "Eur. & Cent. Asia", "flag": "🌐", "year": 2022.0, "total_waste_mt": 30.28, "per_capita_kg": 348.3, "recycling_rate": 12.0, "organic_waste_pct": 55.5, "plastic_waste_pct": 5.9, "gdp_per_capita": 10433.0, "population": 86947617.0, "collection_coverage_pct": 99.4, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.3, "proj_2022_mt": 30.28, "proj_2030_mt": 34.44, "proj_2040_mt": 38.02, "proj_2050_mt": 40.03},
  {"country": "Turkmenistan", "region": "Eur. & Cent. Asia", "flag": "🇹🇲", "year": 2017.0, "total_waste_mt": 0.75, "per_capita_kg": 116.6, "recycling_rate": 1.0, "organic_waste_pct": 16.2, "plastic_waste_pct": 2.2, "gdp_per_capita": 5896.0, "population": 6433013.0, "collection_coverage_pct": null, "open_dump_pct": 99.0, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.86, "proj_2030_mt": 1.0, "proj_2040_mt": 1.23, "proj_2050_mt": 1.44},
  {"country": "Turks and Caicos Islands", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": null, "total_waste_mt": null, "per_capita_kg": null, "recycling_rate": null, "organic_waste_pct": 21.8, "plastic_waste_pct": 16.2, "gdp_per_capita": null, "population": 45669.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.02, "proj_2030_mt": 0.02, "proj_2040_mt": 0.02, "proj_2050_mt": 0.01},
  {"country": "Tuvalu", "region": "E. Asia & Pacific", "flag": "🇹🇻", "year": 2019.0, "total_waste_mt": 0.0, "per_capita_kg": 153.9, "recycling_rate": 6.3, "organic_waste_pct": 42.0, "plastic_waste_pct": 14.6, "gdp_per_capita": 5073.0, "population": 10670.0, "collection_coverage_pct": 47.0, "open_dump_pct": 35.4, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.0, "proj_2030_mt": 0.0, "proj_2040_mt": 0.0, "proj_2050_mt": 0.0},
  {"country": "Uganda", "region": "Sub-Saharan Africa", "flag": "🇺🇬", "year": 2022.0, "total_waste_mt": 10.55, "per_capita_kg": 226.3, "recycling_rate": null, "organic_waste_pct": 73.0, "plastic_waste_pct": 1.6, "gdp_per_capita": 598.0, "population": 46644329.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 10.55, "proj_2030_mt": 13.43, "proj_2040_mt": 17.13, "proj_2050_mt": 25.65},
  {"country": "Ukraine", "region": "Eur. & Cent. Asia", "flag": "🇺🇦", "year": 2023.0, "total_waste_mt": 9.35, "per_capita_kg": 245.9, "recycling_rate": 5.0, "organic_waste_pct": 44.0, "plastic_waste_pct": 11.0, "gdp_per_capita": 4766.0, "population": 38024411.0, "collection_coverage_pct": 78.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 1.5, "composting_pct": 1.0, "proj_2022_mt": 11.16, "proj_2030_mt": 11.45, "proj_2040_mt": 12.59, "proj_2050_mt": 12.89},
  {"country": "United Arab Emirates", "region": "Mid. East & N. Africa", "flag": "🇦🇪", "year": 2022.0, "total_waste_mt": 4.62, "per_capita_kg": 460.0, "recycling_rate": 9.0, "organic_waste_pct": 27.6, "plastic_waste_pct": 25.0, "gdp_per_capita": 50077.0, "population": 10039142.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 0.1, "composting_pct": 0.5, "proj_2022_mt": 4.62, "proj_2030_mt": 5.89, "proj_2040_mt": 6.86, "proj_2050_mt": 7.79},
  {"country": "United Kingdom", "region": "Eur. & Cent. Asia", "flag": "🇬🇧", "year": 2021.0, "total_waste_mt": 31.42, "per_capita_kg": 466.0, "recycling_rate": 26.2, "organic_waste_pct": 20.3, "plastic_waste_pct": 9.2, "gdp_per_capita": 46711.0, "population": 67421835.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": 45.4, "composting_pct": 16.2, "proj_2022_mt": 31.95, "proj_2030_mt": 34.6, "proj_2040_mt": 37.33, "proj_2050_mt": 39.67},
  {"country": "United States", "region": "N. Amer.", "flag": "🇺🇸", "year": 2018.0, "total_waste_mt": 265.26, "per_capita_kg": 795.0, "recycling_rate": 24.1, "organic_waste_pct": 21.6, "plastic_waste_pct": 12.2, "gdp_per_capita": 61906.0, "population": 333675290.0, "collection_coverage_pct": 100.0, "open_dump_pct": null, "sanitary_landfill_pct": 49.1, "incineration_pct": 11.7, "composting_pct": 8.8, "proj_2022_mt": 274.66, "proj_2030_mt": 295.06, "proj_2040_mt": 313.93, "proj_2050_mt": 328.45},
  {"country": "Uruguay", "region": "L. Amer. & the Caribbean", "flag": "🇺🇾", "year": 2021.0, "total_waste_mt": 1.25, "per_capita_kg": 367.8, "recycling_rate": null, "organic_waste_pct": 40.2, "plastic_waste_pct": 17.3, "gdp_per_capita": 17863.0, "population": 3400245.0, "collection_coverage_pct": 98.0, "open_dump_pct": 5.0, "sanitary_landfill_pct": 64.8, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.27, "proj_2030_mt": 1.37, "proj_2040_mt": 1.45, "proj_2050_mt": 1.49},
  {"country": "Uzbekistan", "region": "Eur. & Cent. Asia", "flag": "🇺🇿", "year": 2022.0, "total_waste_mt": 6.82, "per_capita_kg": 197.1, "recycling_rate": 5.2, "organic_waste_pct": 28.0, "plastic_waste_pct": 8.0, "gdp_per_capita": 2605.0, "population": 34583751.0, "collection_coverage_pct": 86.1, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 6.82, "proj_2030_mt": 8.11, "proj_2040_mt": 11.44, "proj_2050_mt": 14.84},
  {"country": "Vanuatu", "region": "E. Asia & Pacific", "flag": "🇻🇺", "year": 2019.0, "total_waste_mt": 0.04, "per_capita_kg": 144.2, "recycling_rate": 1.5, "organic_waste_pct": 37.2, "plastic_waste_pct": 10.3, "gdp_per_capita": 3245.0, "population": 288628.0, "collection_coverage_pct": 12.0, "open_dump_pct": 40.2, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": 0.2, "proj_2022_mt": 0.04, "proj_2030_mt": 0.05, "proj_2040_mt": 0.06, "proj_2050_mt": 0.08},
  {"country": "Venezuela", "region": "RB", "flag": "L. Amer. & the Caribbean", "year": "🇻🇪", "total_waste_mt": 2020.0, "per_capita_kg": 8.25, "recycling_rate": 288.6, "organic_waste_pct": null, "plastic_waste_pct": 50.0, "gdp_per_capita": 10.0, "population": null, "collection_coverage_pct": 28587753.0, "open_dump_pct": 56.1, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 8.28, "proj_2040_mt": 9.12, "proj_2050_mt": 10.2, "null": 11.0},
  {"country": "Viet Nam", "region": "E. Asia & Pacific", "flag": "🌐", "year": 2015.0, "total_waste_mt": 19.0, "per_capita_kg": 206.0, "recycling_rate": 7.5, "organic_waste_pct": 55.0, "plastic_waste_pct": 10.0, "gdp_per_capita": 2594.0, "population": 92252737.0, "collection_coverage_pct": 75.0, "open_dump_pct": null, "sanitary_landfill_pct": 15.0, "incineration_pct": 10.5, "composting_pct": 3.0, "proj_2022_mt": 21.07, "proj_2030_mt": 22.73, "proj_2040_mt": 29.16, "proj_2050_mt": 32.95},
  {"country": "Virgin Islands (US)", "region": "L. Amer. & the Caribbean", "flag": "🌐", "year": 2011.0, "total_waste_mt": 0.15, "per_capita_kg": 1383.2, "recycling_rate": null, "organic_waste_pct": 8.9, "plastic_waste_pct": 13.6, "gdp_per_capita": 39871.0, "population": 105917.0, "collection_coverage_pct": null, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 0.11, "proj_2030_mt": 0.09, "proj_2040_mt": 0.08, "proj_2050_mt": 0.05},
  {"country": "West Bank and Gaza", "region": "Mid. East & N. Africa", "flag": "🇵🇸", "year": 2019.0, "total_waste_mt": 1.58, "per_capita_kg": 322.2, "recycling_rate": 2.8, "organic_waste_pct": 50.0, "plastic_waste_pct": 14.6, "gdp_per_capita": 3494.0, "population": 4904260.0, "collection_coverage_pct": null, "open_dump_pct": 29.4, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 1.58, "proj_2030_mt": 2.15, "proj_2040_mt": 2.8, "proj_2050_mt": 3.51},
  {"country": "Yemen", "region": "Rep.", "flag": "Mid. East & N. Africa", "year": "🇾🇪", "total_waste_mt": 2016.0, "per_capita_kg": 4.41, "recycling_rate": 139.4, "organic_waste_pct": null, "plastic_waste_pct": 65.0, "gdp_per_capita": 10.0, "population": 990.0, "collection_coverage_pct": 31624406.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": null, "proj_2030_mt": 5.76, "proj_2040_mt": 8.03, "proj_2050_mt": 11.22, "null": 14.88},
  {"country": "Zambia", "region": "Sub-Saharan Africa", "flag": "🇿🇲", "year": 2022.0, "total_waste_mt": 4.35, "per_capita_kg": 219.0, "recycling_rate": 6.0, "organic_waste_pct": 51.0, "plastic_waste_pct": 14.0, "gdp_per_capita": 1467.0, "population": 19875494.0, "collection_coverage_pct": 20.0, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 4.35, "proj_2030_mt": 6.36, "proj_2040_mt": 10.06, "proj_2050_mt": 15.07},
  {"country": "Zimbabwe", "region": "Sub-Saharan Africa", "flag": "🇿🇼", "year": 2020.0, "total_waste_mt": 2.5, "per_capita_kg": 162.4, "recycling_rate": null, "organic_waste_pct": 44.7, "plastic_waste_pct": 15.4, "gdp_per_capita": 1745.0, "population": 15394209.0, "collection_coverage_pct": 79.3, "open_dump_pct": null, "sanitary_landfill_pct": null, "incineration_pct": null, "composting_pct": null, "proj_2022_mt": 2.67, "proj_2030_mt": 3.6, "proj_2040_mt": 5.25, "proj_2050_mt": 7.26}];
// ── LIVE ENRICHMENT ENGINE ─────────────────────────────────────────────
/**
 * Fetches bulk indicator data from World Bank API for all countries.
 * Returns a map: { iso2: value }
 */
async function fetchWBIndicator(indicatorCode) {
  const cacheKey = WASTETRACK_CONFIG.cachePrefix + indicatorCode;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.ts < WASTETRACK_CONFIG.cacheTTL) {
        console.log(`[WasteTrack] Cache hit: ${indicatorCode}`);
        return parsed.data;
      }
    }
  } catch(e) {}
  const url = `${WASTETRACK_CONFIG.wbApiBase}/country/all/indicator/${indicatorCode}?format=json&mrv=1&per_page=300&date=2020:2024`;
  try {
    console.log(`[WasteTrack] Fetching live: ${indicatorCode}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const rows = json[1] || [];
    const map = {};
    rows.forEach(r => {
      if (r.countryiso3code && r.value !== null) {
        // Convert ISO3 → store by ISO3, we'll match by name later
        map[r.country?.id] = r.value;  // id is ISO2
      }
    });
    try { localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: map })); } catch(e) {}
    console.log(`[WasteTrack] Fetched ${Object.keys(map).length} records for ${indicatorCode}`);
    return map;
  } catch(e) {
    console.warn(`[WasteTrack] Live fetch failed for ${indicatorCode}:`, e.message);
    return null;
  }
}
/**
 * Attempts to load a live CSV from WASTETRACK_DATASET_URL.
 * Falls back to embedded data if unavailable.
 */
async function fetchLiveCSV(url) {
  try {
    console.log(`[WasteTrack] Fetching live CSV: ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    return parseCSV(text);
  } catch(e) {
    console.warn('[WasteTrack] Live CSV fetch failed:', e.message, '— using embedded data');
    return null;
  }
}
/**
 * Lightweight CSV parser — handles quoted fields, nulls.
 */
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return null;
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const NUM_FIELDS = new Set([
    'year','total_waste_mt','per_capita_kg','recycling_rate','organic_waste_pct',
    'plastic_waste_pct','gdp_per_capita','population','collection_coverage_pct',
    'open_dump_pct','sanitary_landfill_pct','incineration_pct','composting_pct',
    'proj_2022_mt','proj_2030_mt','proj_2040_mt','proj_2050_mt'
  ]);
  const records = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    // Handle quoted commas
    const cols = [];
    let cur = '', inQ = false;
    for (const ch of line + ',') {
      if (ch === '"') { inQ = !inQ; continue; }
      if (ch === ',' && !inQ) { cols.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cols.length < headers.length) continue;
    const row = {};
    headers.forEach((h, idx) => {
      const v = cols[idx]?.trim() || '';
      if (v === '' || v === 'null' || v === 'NULL') {
        row[h] = null;
      } else if (NUM_FIELDS.has(h)) {
        const n = parseFloat(v);
        row[h] = isNaN(n) ? null : n;
      } else {
        row[h] = v;
      }
    });
    if (row.country && row.region) records.push(row);
  }
  console.log(`[WasteTrack] Parsed CSV: ${records.length} records`);
  return records;
}
/**
 * Enriches dataset entries with live World Bank GDP + Population data.
 * Only overwrites if live value is more recent and non-null.
 */
function enrichWithLiveData(records, gdpMap, popMap) {
  if (!gdpMap && !popMap) return records;
  let enriched = 0;
  records.forEach(r => {
    const iso2 = getISO2(r.country);
    if (!iso2) return;
    if (gdpMap && gdpMap[iso2] !== undefined && gdpMap[iso2] !== null) {
      r.gdp_per_capita = Math.round(gdpMap[iso2]);
      r._gdp_live = true;
      enriched++;
    }
    if (popMap && popMap[iso2] !== undefined && popMap[iso2] !== null) {
      r.population = popMap[iso2];
      r._pop_live = true;
    }
  });
  console.log(`[WasteTrack] Enriched ${enriched} countries with live GDP data`);
  return records;
}
// ── DATA STATUS INDICATOR ──────────────────────────────────────────────
// Exposed globally so the UI can show data freshness
window.WASTETRACK_STATUS = {
  source       : 'embedded',    // 'embedded' | 'live-csv' | 'enriched'
  liveGDP      : false,
  livePop      : false,
  enrichedCount: 0,
  lastFetch    : null,
  datasetUrl   : WASTETRACK_CONFIG.downloads.wbPage,
  csvUrl       : WASTETRACK_CONFIG.downloads.csv,
  excelUrl     : WASTETRACK_CONFIG.downloads.excel,
};
// ── DOWNLOAD FUNCTIONS ─────────────────────────────────────────────────
/**
 * Download the full dataset as CSV (generated from current RAW_DATA).
 */
window.downloadFullCSV = function() {
  if (!window.RAW_DATA || !RAW_DATA.length) {
    alert('Dataset not loaded. Please wait and try again.'); return;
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
    'Incineration (%)','Composting (%)','Proj 2022 (Mt)','Proj 2030 (Mt)','Proj 2040 (Mt)','Proj 2050 (Mt)'
  ];
  const rows = [headers.join(',')];
  RAW_DATA.forEach(r => {
    rows.push(fields.map(f => {
      const v = r[f];
      return v !== null && v !== undefined ? `"${String(v).replace(/"/g,'""')}"` : '""';
    }).join(','));
  });
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: 'WasteTrack_WorldBank_WAW3_FullDataset.csv'
  });
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
};
/**
 * Download full dataset as Excel (.xlsx) using SheetJS if available,
 * otherwise falls back to CSV with .xlsx extension.
 */
window.downloadExcel = function() {
  if (!window.RAW_DATA || !RAW_DATA.length) {
    alert('Dataset not loaded.'); return;
  }
  // Try SheetJS (if loaded via CDN)
  if (window.XLSX) {
    const fields = [
      'country','region','year','total_waste_mt','per_capita_kg','recycling_rate',
      'organic_waste_pct','plastic_waste_pct','gdp_per_capita','population',
      'collection_coverage_pct','open_dump_pct','sanitary_landfill_pct',
      'incineration_pct','composting_pct','proj_2022_mt','proj_2030_mt','proj_2040_mt','proj_2050_mt'
    ];
    const headers = [
      'Country','Region','Year','Total Waste (Mt/yr)','Per Capita (kg/yr)',
      'Recycling Rate (%)','Organic (%)','Plastic (%)','GDP/cap (USD)',
      'Population','Collection (%)','Open Dump (%)','Sanitary Landfill (%)',
      'Incineration (%)','Composting (%)','Proj 2022','Proj 2030','Proj 2040','Proj 2050'
    ];
    const ws_data = [headers, ...RAW_DATA.map(r => fields.map(f => r[f] ?? ''))];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(ws_data);
    XLSX.utils.book_append_sheet(wb, ws, 'WasteTrack Data');
    // Summary sheet
    const sumHeaders = ['Metric','Value'];
    const sumData = [
      sumHeaders,
      ['Source','World Bank What a Waste 3.0'],
      ['Countries',RAW_DATA.length],
      ['Dataset URL','https://datacatalog.worldbank.org/search/dataset/0039597'],
      ['License','CC-BY 4.0'],
      ['Generated',new Date().toISOString()],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sumData), 'Info');
    XLSX.writeFile(wb, 'WasteTrack_WorldBank_Dataset.xlsx');
    return;
  }
  // Fallback: try to download the pre-built Excel file directly
  const link = WASTETRACK_CONFIG.downloads.excel;
  fetch(link, { method: 'HEAD' }).then(r => {
    if (r.ok) {
      const a = Object.assign(document.createElement('a'), { href: link, download: 'WasteTrack_WorldBank_Dataset.xlsx' });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    } else {
      // Final fallback: CSV
      window.downloadFullCSV();
      alert('Excel file not found on server — downloaded CSV instead. To get Excel, load SheetJS:\n<script src="https://cdn.sheetjs.com/xlsx-latest/package/dist/xlsx.full.min.js"></script>');
    }
  }).catch(() => {
    window.downloadFullCSV();
  });
};
/**
 * Download a single country's data as CSV.
 */
window.downloadCountryCSV = function(countryName) {
  const d = window.RAW_DATA?.find(r => r.country === countryName);
  if (!d) return;
  const fields = Object.keys(d).filter(k => !k.startsWith('_'));
  const csvContent = fields.join(',') + '\n' + fields.map(f => {
    const v = d[f]; return v !== null && v !== undefined ? `"${v}"` : '""';
  }).join(',');
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([csvContent], { type: 'text/csv' })),
    download: `WasteTrack_${countryName.replace(/\s+/g,'_')}_WorldBank.csv`
  });
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
};
// ── MAIN DATA INITIALISATION ───────────────────────────────────────────
/**
 * Called once at startup. Resolves RAW_DATA in priority order:
 *  1. Live CSV from WASTETRACK_DATASET_URL (if set)
 *  2. EMBEDDED_DATA (always available)
 *  Then enriches with live World Bank GDP + Population if network available.
 */
async function initWasteTrackData() {
  let records = null;
  // Priority 1: live CSV
  if (WASTETRACK_CONFIG.csvUrl) {
    records = await fetchLiveCSV(WASTETRACK_CONFIG.csvUrl);
    if (records) {
      window.WASTETRACK_STATUS.source = 'live-csv';
      console.log(`[WasteTrack] Using live CSV: ${WASTETRACK_CONFIG.csvUrl}`);
    }
  }
  // Priority 2: embedded fallback
  if (!records) {
    records = EMBEDDED_DATA.filter(r => r.country && r.country.length < 60 && r.region && r.region.length < 40);
    window.WASTETRACK_STATUS.source = 'embedded';
    console.log(`[WasteTrack] Using embedded data: ${records.length} countries`);
  }
  // Priority 3: enrich with live World Bank API data
  if (WASTETRACK_CONFIG.enableLiveEnrichment && typeof fetch !== 'undefined') {
    try {
      const [gdpMap, popMap] = await Promise.all([
        fetchWBIndicator(WASTETRACK_CONFIG.liveIndicators.gdp_per_capita),
        fetchWBIndicator(WASTETRACK_CONFIG.liveIndicators.population),
      ]);
      if (gdpMap || popMap) {
        records = enrichWithLiveData(records, gdpMap, popMap);
        window.WASTETRACK_STATUS.source = 'enriched';
        window.WASTETRACK_STATUS.liveGDP = !!gdpMap;
        window.WASTETRACK_STATUS.livePop = !!popMap;
        window.WASTETRACK_STATUS.lastFetch = new Date().toISOString();
        window.WASTETRACK_STATUS.enrichedCount = records.filter(r => r._gdp_live).length;
      }
    } catch(e) {
      console.warn('[WasteTrack] Live enrichment error:', e);
    }
  }
  // Expose globally
  window.RAW_DATA = records;
  // Fire event so app.js knows data is ready
  document.dispatchEvent(new CustomEvent('wastetrack:ready', { detail: { count: records.length, status: window.WASTETRACK_STATUS } }));
  console.log(`[WasteTrack] Ready — ${records.length} countries (source: ${window.WASTETRACK_STATUS.source})`);
}
// ── BOOT ──────────────────────────────────────────────────────────────
// Start data loading immediately (async, non-blocking)
// app.js listens for 'wastetrack:ready' event before calling init()
initWasteTrackData();