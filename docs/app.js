
"use strict";
const I18N = {
  es: {
    banner: "Proyecto demo de Ayokunle Ademola-John – no es un contrato con un cliente",
    title: "Turismo hotelero en municipios turísticos de España",
    sub: "Viajeros, pernoctaciones, ocupación hotelera y población · datos abiertos del INE",
    point: "Municipio o punto turístico", compare: "Comparar con", none: "— ninguno —", year: "Año",
    period: (y, m1, m2) => "Periodo: " + m1 + "–" + m2 + " de " + y + ", comparado con los mismos meses de " + (y - 1) + ".",
    months: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    k_viajeros: "Viajeros en hoteles", k_pernoct: "Pernoctaciones", k_stay: "Estancia media (noches)",
    k_occ: "Ocupación media por plazas", k_ext: "Pernoctaciones de residentes en el extranjero", k_pop: "Población (padrón)",
    k_pressure: "Pernoctaciones por habitante",
    vs: "vs", cmp: "Comparación",
    monthly: "Pernoctaciones hoteleras por mes", origin: "Pernoctaciones por procedencia", occ: "Grado de ocupación por plazas (%)",
    annual: "Pernoctaciones anuales (años completos)", rank: "Municipios ordenados por pernoctaciones en el periodo",
    ranknote: "Pulsa una barra para abrir ese municipio. Se muestran los 25 primeros.",
    table: "Tabla de datos del periodo seleccionado", download: "Descargar la tabla en CSV",
    findings: "Nota de resultados", findingsText: "Resumen de dos páginas con los principales resultados:", findingsLink: "nota-resultados.pdf (español e inglés)",
    residents: "Residentes en España", foreigners: "Residentes en el extranjero", total: "Total",
    th: ["Mes", "Viajeros", "Pernoctaciones", "Pernoct. residentes en España", "Pernoct. residentes en el extranjero", "Ocupación por plazas (%)", "Plazas estimadas"],
    sources: "Fuentes: INE, Encuesta de Ocupación Hotelera (tablas 2078 y 2076, puntos turísticos) y Cifras oficiales de población del padrón municipal (tabla 29005). www.ine.es. Elaboración propia.",
    notes: "Los puntos turísticos del INE son municipios con una oferta hotelera relevante. Algunos meses no tienen dato publicado por secreto estadístico o falta de muestra; esos meses se omiten. La ocupación media es la media simple de los meses disponibles.",
    loading: "Cargando datos…", error: "No se han podido cargar los datos.",
    locale: "es-ES"
  },
  en: {
    banner: "Demo project by Ayokunle Ademola-John – not a client contract",
    title: "Hotel tourism in Spain's tourist municipalities",
    sub: "Guests, overnight stays, hotel occupancy and population · INE open data",
    point: "Municipality or tourist point", compare: "Compare with", none: "— none —", year: "Year",
    period: (y, m1, m2) => "Period: " + m1 + "–" + m2 + " " + y + ", compared with the same months of " + (y - 1) + ".",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    k_viajeros: "Hotel guests", k_pernoct: "Overnight stays", k_stay: "Average stay (nights)",
    k_occ: "Average bed occupancy", k_ext: "Overnight stays by non-residents", k_pop: "Population (register)",
    k_pressure: "Overnight stays per resident",
    vs: "vs", cmp: "Comparison",
    monthly: "Hotel overnight stays per month", origin: "Overnight stays by origin", occ: "Bed occupancy rate (%)",
    annual: "Annual overnight stays (full years)", rank: "Municipalities ranked by overnight stays in the period",
    ranknote: "Click a bar to open that municipality. Top 25 shown.",
    table: "Data table for the selected period", download: "Download the table as CSV",
    findings: "Findings note", findingsText: "Two-page summary of the main findings:", findingsLink: "nota-resultados.pdf (Spanish and English)",
    residents: "Residents in Spain", foreigners: "Residents abroad", total: "Total",
    th: ["Month", "Guests", "Overnight stays", "Overnight stays, residents in Spain", "Overnight stays, residents abroad", "Bed occupancy (%)", "Estimated bed places"],
    sources: "Sources: INE, Hotel Occupancy Survey (tables 2078 and 2076, tourist points) and Official population figures from the municipal register (table 29005). www.ine.es. Own calculations.",
    notes: "INE tourist points are municipalities with a significant hotel supply. Some months have no published figure because of statistical secrecy or sample size; those months are omitted. Average occupancy is the simple mean of the available months.",
    loading: "Loading data…", error: "The data could not be loaded.",
    locale: "en-GB"
  }
};

let DATA = null, lang = "es", charts = {};
const $ = id => document.getElementById(id);
const TEAL = "#0F766E", NAVY = "#1B3A5B", AMBER = "#C2410C", GREY = "#94A3B8", LIGHT = "#99D5CF";

function fmt(x, d = 0) { return x === null || x === undefined || isNaN(x) ? "–" : x.toLocaleString(I18N[lang].locale, { maximumFractionDigits: d, minimumFractionDigits: d }); }
function pct(x) { if (x === null || isNaN(x)) return "–"; const s = fmt(Math.abs(x), 1) + (lang === "es" ? " %" : "%"); return (x > 0 ? "+" : x < 0 ? "−" : "") + s; }

function ym(y, m) { return y + "-" + String(m).padStart(2, "0"); }
function getPoint(name) { return DATA.points.find(p => p.name === name); }

function monthsAvailable(p, y) {
  const ms = [];
  for (let m = 1; m <= 12; m++) { const v = p.data[ym(y, m)]; if (v && v.pernoctaciones !== undefined) ms.push(m); }
  return ms;
}

function aggregate(p, y, months) {
  const a = { viajeros: 0, pernoctaciones: 0, ext: 0, es: 0, occ: [], plazas: [], n: 0 };
  months.forEach(m => {
    const v = p.data[ym(y, m)];
    if (!v || v.pernoctaciones === undefined) return;
    a.n++;
    a.viajeros += v.viajeros || 0; a.pernoctaciones += v.pernoctaciones || 0;
    a.ext += v.pernoctaciones_residentes_ext || 0; a.es += v.pernoctaciones_residentes_es || 0;
    if (v.ocupacion_plazas !== undefined) a.occ.push(v.ocupacion_plazas);
    if (v.plazas !== undefined) a.plazas.push(v.plazas);
  });
  a.stay = a.viajeros ? a.pernoctaciones / a.viajeros : null;
  a.occMean = a.occ.length ? a.occ.reduce((s, x) => s + x, 0) / a.occ.length : null;
  a.extShare = a.pernoctaciones ? a.ext / a.pernoctaciones * 100 : null;
  const pop = p.population && (p.population[String(y)] || p.population[String(y - 1)]);
  a.pop = pop || null;
  a.pressure = pop ? a.pernoctaciones / pop : null;
  return a;
}

function commonMonths(p, y) {
  const a = monthsAvailable(p, y), b = new Set(monthsAvailable(p, y - 1));
  return a.filter(m => b.has(m));
}

function kpiCard(label, value, change, cmpText, changeSuffix) {
  const cls = change === null || isNaN(change) ? "" : change >= 0 ? "up" : "down";
  return '<div class="kpi"><div class="lbl">' + label + '</div><div class="val">' + value + '</div>' +
    (change !== undefined ? '<div class="chg ' + cls + '">' + (changeSuffix || pct(change)) + '</div>' : '') +
    (cmpText ? '<div class="cmp">' + cmpText + '</div>' : '') + '</div>';
}

function renderKpis(p, c, y) {
  const t = I18N[lang];
  const months = commonMonths(p, y);
  const cur = aggregate(p, y, months), prev = aggregate(p, y - 1, months);
  const ch = (a, b) => (b ? (a / b - 1) * 100 : null);
  const cmpTxt = q => c ? t.cmp + ": " + c.name : "";
  const ca = c ? aggregate(c, y, commonMonths(c, y)) : null;
  let html = "";
  html += kpiCard(t.k_viajeros, fmt(cur.viajeros), ch(cur.viajeros, prev.viajeros), ca ? cmpTxt() + " " + fmt(ca.viajeros) : "");
  html += kpiCard(t.k_pernoct, fmt(cur.pernoctaciones), ch(cur.pernoctaciones, prev.pernoctaciones), ca ? cmpTxt() + " " + fmt(ca.pernoctaciones) : "");
  html += kpiCard(t.k_stay, fmt(cur.stay, 2), null, ca ? cmpTxt() + " " + fmt(ca.stay, 2) : "", prev.stay ? (lang === "es" ? "año anterior: " : "previous year: ") + fmt(prev.stay, 2) : "");
  html += kpiCard(t.k_occ, cur.occMean === null ? "–" : fmt(cur.occMean, 1) + (lang === "es" ? " %" : "%"), null, ca && ca.occMean !== null ? cmpTxt() + " " + fmt(ca.occMean, 1) + (lang === "es" ? " %" : "%") : "",
    prev.occMean !== null && cur.occMean !== null ? (lang === "es" ? "año anterior: " : "previous year: ") + fmt(prev.occMean, 1) + (lang === "es" ? " %" : "%") : "");
  html += kpiCard(t.k_ext, cur.extShare === null ? "–" : fmt(cur.extShare, 1) + (lang === "es" ? " %" : "%"), null, ca && ca.extShare !== null ? cmpTxt() + " " + fmt(ca.extShare, 1) + (lang === "es" ? " %" : "%") : "");
  html += kpiCard(t.k_pop, cur.pop ? fmt(cur.pop) : "–", null, ca && ca.pop ? cmpTxt() + " " + fmt(ca.pop) : "");
  html += kpiCard(t.k_pressure, cur.pressure === null ? "–" : fmt(cur.pressure, 1), null, ca && ca.pressure !== null ? cmpTxt() + " " + fmt(ca.pressure, 1) : "");
  $("kpis").innerHTML = html;
  const m1 = months.length ? t.months[months[0] - 1] : "–", m2 = months.length ? t.months[months[months.length - 1] - 1] : "–";
  $("periodNote").textContent = t.period(y, m1, m2) + (months.length < 12 && months.length ? " (" + months.length + (lang === "es" ? " meses con datos)" : " months with data)") : "");
  return { months, cur };
}

function destroy(id) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } }

function renderCharts(p, c, y) {
  const t = I18N[lang];
  const labels = t.months.map(m => m.slice(0, 3));
  // monthly overnight stays: selected year, previous year, comparison
  const series = (pt, yr) => t.months.map((_, i) => { const v = pt.data[ym(yr, i + 1)]; return v && v.pernoctaciones !== undefined ? v.pernoctaciones : null; });
  destroy("m");
  const ds = [
    { label: p.name + " " + y, data: series(p, y), borderColor: TEAL, backgroundColor: TEAL, tension: 0.25, borderWidth: 3 },
    { label: p.name + " " + (y - 1), data: series(p, y - 1), borderColor: GREY, backgroundColor: GREY, borderDash: [6, 4], tension: 0.25 },
  ];
  if (c) ds.push({ label: c.name + " " + y, data: series(c, y), borderColor: AMBER, backgroundColor: AMBER, tension: 0.25 });
  charts.m = new Chart($("chartMonthly"), { type: "line", data: { labels, datasets: ds }, options: { responsive: true, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true } } } });

  // origin stacked bars by month for selected year
  destroy("o");
  const es = t.months.map((_, i) => { const v = p.data[ym(y, i + 1)]; return v && v.pernoctaciones_residentes_es !== undefined ? v.pernoctaciones_residentes_es : null; });
  const ex = t.months.map((_, i) => { const v = p.data[ym(y, i + 1)]; return v && v.pernoctaciones_residentes_ext !== undefined ? v.pernoctaciones_residentes_ext : null; });
  charts.o = new Chart($("chartOrigin"), { type: "bar", data: { labels, datasets: [
    { label: t.residents, data: es, backgroundColor: NAVY }, { label: t.foreigners, data: ex, backgroundColor: LIGHT }] },
    options: { responsive: true, plugins: { legend: { position: "bottom" } }, scales: { x: { stacked: true }, y: { stacked: true } } } });

  // occupancy
  destroy("c");
  const occ = (pt, yr) => t.months.map((_, i) => { const v = pt.data[ym(yr, i + 1)]; return v && v.ocupacion_plazas !== undefined ? v.ocupacion_plazas : null; });
  const od = [
    { label: p.name + " " + y, data: occ(p, y), borderColor: TEAL, tension: 0.25, borderWidth: 3 },
    { label: p.name + " " + (y - 1), data: occ(p, y - 1), borderColor: GREY, borderDash: [6, 4], tension: 0.25 }];
  if (c) od.push({ label: c.name + " " + y, data: occ(c, y), borderColor: AMBER, tension: 0.25 });
  charts.c = new Chart($("chartOcc"), { type: "line", data: { labels, datasets: od }, options: { responsive: true, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true, max: 100 } } } });

  // annual full years
  destroy("a");
  const years = [];
  for (let yy = 2015; yy <= 2025; yy++) years.push(yy);
  const annual = pt => years.map(yy => { let s = 0, n = 0; for (let m = 1; m <= 12; m++) { const v = pt.data[ym(yy, m)]; if (v && v.pernoctaciones !== undefined) { s += v.pernoctaciones; n++; } } return n === 12 ? s : null; });
  const ad = [{ label: p.name, data: annual(p), backgroundColor: TEAL }];
  if (c) ad.push({ label: c.name, data: annual(c), backgroundColor: AMBER });
  charts.a = new Chart($("chartAnnual"), { type: "bar", data: { labels: years.map(String), datasets: ad }, options: { responsive: true, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true } } } });

  // ranking
  destroy("r");
  const rows = DATA.points.map(pt => {
    const ms = commonMonths(pt, y);
    if (ms.length < 6) return null;
    const a = aggregate(pt, y, ms);
    return { name: pt.name, v: a.pernoctaciones, months: ms.length };
  }).filter(Boolean).sort((a, b) => b.v - a.v).slice(0, 25);
  charts.r = new Chart($("chartRank"), { type: "bar", data: { labels: rows.map(r => r.name), datasets: [{ label: t.k_pernoct + " " + y, data: rows.map(r => r.v),
      backgroundColor: rows.map(r => r.name === p.name ? AMBER : r.name === (c && c.name) ? "#FDBA74" : TEAL) }] },
    options: { indexAxis: "y", responsive: true, plugins: { legend: { display: false } },
      onClick: (e, els) => { if (els.length) { $("point").value = rows[els[0].index].name; update(); } } } });
}

function renderTable(p, y) {
  const t = I18N[lang];
  let html = "<thead><tr>" + t.th.map(h => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>";
  const csv = [t.th.join(";")];
  for (let m = 1; m <= 12; m++) {
    const v = p.data[ym(y, m)];
    if (!v) continue;
    const cells = [t.months[m - 1], fmt(v.viajeros), fmt(v.pernoctaciones), fmt(v.pernoctaciones_residentes_es), fmt(v.pernoctaciones_residentes_ext), fmt(v.ocupacion_plazas, 1), fmt(v.plazas)];
    html += "<tr>" + cells.map(c => "<td>" + c + "</td>").join("") + "</tr>";
    csv.push([t.months[m - 1], v.viajeros ?? "", v.pernoctaciones ?? "", v.pernoctaciones_residentes_es ?? "", v.pernoctaciones_residentes_ext ?? "", v.ocupacion_plazas ?? "", v.plazas ?? ""].join(";"));
  }
  $("table").innerHTML = html + "</tbody>";
  $("download").href = "data:text/csv;charset=utf-8," + encodeURIComponent("\ufeff" + csv.join("\n"));
  $("download").download = p.name.replace(/\W+/g, "_") + "_" + y + ".csv";
}

function applyLang() {
  const t = I18N[lang];
  document.documentElement.lang = lang;
  $("demoBanner").textContent = t.banner;
  $("t-title").textContent = t.title; $("t-sub").textContent = t.sub;
  $("t-point").textContent = t.point; $("t-compare").textContent = t.compare; $("t-year").textContent = t.year;
  $("t-monthly").textContent = t.monthly; $("t-origin").textContent = t.origin; $("t-occ").textContent = t.occ;
  $("t-annual").textContent = t.annual; $("t-rank").textContent = t.rank; $("t-ranknote").textContent = t.ranknote;
  $("t-table").textContent = t.table; $("t-download").textContent = t.download;
  $("t-findings").textContent = t.findings; $("t-findings-text").textContent = t.findingsText; $("t-findings-link").textContent = t.findingsLink;
  $("t-sources").textContent = t.sources; $("t-notes").textContent = t.notes;
  $("btn-es").classList.toggle("active", lang === "es"); $("btn-en").classList.toggle("active", lang === "en");
  const cmp = $("compare"); const noneOpt = cmp.querySelector('option[value=""]'); if (noneOpt) noneOpt.textContent = t.none;
}

function update() {
  const p = getPoint($("point").value);
  const cName = $("compare").value;
  const c = cName && cName !== p.name ? getPoint(cName) : null;
  const y = parseInt($("year").value, 10);
  renderKpis(p, c, y);
  renderCharts(p, c, y);
  renderTable(p, y);
  const q = new URLSearchParams({ punto: p.name, ano: y, lang }); if (c) q.set("comparar", c.name);
  history.replaceState(null, "", "?" + q.toString());
}

function init(data) {
  DATA = data;
  const params = new URLSearchParams(location.search);
  if (params.get("lang") === "en") lang = "en";
  const names = DATA.points.map(p => p.name).sort((a, b) => a.localeCompare(b, "es"));
  $("point").innerHTML = names.map(n => '<option>' + n + '</option>').join("");
  $("compare").innerHTML = '<option value="">' + I18N[lang].none + '</option>' + names.map(n => '<option>' + n + '</option>').join("");
  const lastYear = parseInt(DATA.meta.last_month.slice(0, 4), 10);
  let ys = ""; for (let y = lastYear; y >= 2016; y--) ys += '<option>' + y + '</option>';
  $("year").innerHTML = ys;
  $("point").value = names.includes(params.get("punto")) ? params.get("punto") : "Bilbao";
  if (params.get("comparar") && names.includes(params.get("comparar"))) $("compare").value = params.get("comparar");
  else $("compare").value = names.includes("Donostia-San Sebastián") && $("point").value !== "Donostia-San Sebastián" ? "Donostia-San Sebastián" : "";
  if (params.get("ano")) $("year").value = params.get("ano");
  ["point", "compare", "year"].forEach(id => $(id).addEventListener("change", update));
  $("btn-es").addEventListener("click", () => { lang = "es"; applyLang(); update(); });
  $("btn-en").addEventListener("click", () => { lang = "en"; applyLang(); update(); });
  applyLang();
  update();
}

fetch("data/dashboard.json").then(r => r.json()).then(init).catch(e => { $("kpis").textContent = I18N[lang].error; console.error(e); });
