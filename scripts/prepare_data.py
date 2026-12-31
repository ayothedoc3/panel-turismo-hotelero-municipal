#!/usr/bin/env python3
"""Descarga y prepara los datos del panel de turismo hotelero municipal.
Downloads and prepares the data for the municipal hotel-tourism dashboard.

Fuentes / sources (INE, www.ine.es):
  - Encuesta de Ocupación Hotelera, tabla 2078: viajeros y pernoctaciones por puntos turísticos
  - Encuesta de Ocupación Hotelera, tabla 2076: establecimientos, plazas, grados de ocupación y personal por puntos turísticos
  - Padrón municipal, tabla 29005: cifras oficiales de población por municipio

Uso / usage: python3 scripts/prepare_data.py
Salida / output: docs/data/dashboard.json, data/processed/*.csv
"""
import csv, json, os, re, unicodedata, urllib.request
from collections import defaultdict

ROOT = os.path.join(os.path.dirname(__file__), "..")
RAW = os.path.join(ROOT, "data", "raw")
PROC = os.path.join(ROOT, "data", "processed")
DOCS = os.path.join(ROOT, "docs", "data")
for d in (RAW, PROC, DOCS):
    os.makedirs(d, exist_ok=True)

TABLES = {
    "2078": "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/2078?nult=400",
    "2076": "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/2076?nult=400",
    "29005": "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/29005?nult=400",
}
START_YEAR = 2015

PROV = {"01": "Araba/Álava", "02": "Albacete", "03": "Alicante/Alacant", "04": "Almería", "05": "Ávila", "06": "Badajoz",
        "07": "Illes Balears", "08": "Barcelona", "09": "Burgos", "10": "Cáceres", "11": "Cádiz", "12": "Castellón/Castelló",
        "13": "Ciudad Real", "14": "Córdoba", "15": "A Coruña", "16": "Cuenca", "17": "Girona", "18": "Granada",
        "19": "Guadalajara", "20": "Gipuzkoa", "21": "Huelva", "22": "Huesca", "23": "Jaén", "24": "León", "25": "Lleida",
        "26": "La Rioja", "27": "Lugo", "28": "Madrid", "29": "Málaga", "30": "Murcia", "31": "Navarra", "32": "Ourense",
        "33": "Asturias", "34": "Palencia", "35": "Las Palmas", "36": "Pontevedra", "37": "Salamanca",
        "38": "Santa Cruz de Tenerife", "39": "Cantabria", "40": "Segovia", "41": "Sevilla", "42": "Soria",
        "43": "Tarragona", "44": "Teruel", "45": "Toledo", "46": "Valencia/València", "47": "Valladolid", "48": "Bizkaia",
        "49": "Zamora", "50": "Zaragoza", "51": "Ceuta", "52": "Melilla"}

def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower().strip()
    s = re.sub(r"\s+", " ", s)
    # "Ejido, El" -> "el ejido"
    m = re.match(r"^(.*), (el|la|los|las|l'|o|a|os|as)$", s)
    if m:
        s = (m.group(2) + " " + m.group(1)).replace("l' ", "l'")
    return s

def download():
    for t, url in TABLES.items():
        path = os.path.join(RAW, f"ine_tabla_{t}.json")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            continue
        print("GET", url)
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=300) as r, open(path, "wb") as fh:
            fh.write(r.read())

def load(t):
    with open(os.path.join(RAW, f"ine_tabla_{t}.json"), encoding="utf-8") as fh:
        return json.load(fh)

def series_values(s):
    out = {}
    for x in s["Data"]:
        if x.get("Valor") is None or x.get("Secreto"):
            continue
        out[(x["Anyo"], x["FK_Periodo"])] = x["Valor"]
    return out

MEASURES_2078 = [("viajeros", "residentes_es"), ("viajeros", "residentes_ext"),
                 ("pernoctaciones", "residentes_es"), ("pernoctaciones", "residentes_ext")]

ALIAS = {"Vitoria": "Vitoria-Gastéiz", "Donostia": "Donostia-San Sebastián"}
ROOMS = {}
CODE_BY_NAME = {}

def parse_2078(data):
    pts = defaultdict(dict)
    for s in data:
        n = s["Nombre"].strip()
        parts = [p.strip() for p in n.split(".") if p.strip()]
        point = None; measure = None; res = None
        m = re.search(r"(\d{5})-([^.-]+)", n)
        if "Viajero" in n:
            measure = "viajeros"
        elif "Pernoctaciones" in n:
            measure = "pernoctaciones"
        if "extranjero" in n.lower():
            res = "residentes_ext"
        elif "españa" in n.lower():
            res = "residentes_es"
        if m:
            point = m.group(2).strip()
            CODE_BY_NAME[norm(point)] = m.group(1)
        elif parts[0] == "Nacional":
            point = parts[2]
        elif parts[0] in ("Viajero", "Viajeros", "Pernoctaciones") and len(parts) > 2:
            point = parts[2]
        else:
            point = parts[0]
        if not (point and measure and res):
            continue
        pts[point][(measure, res)] = series_values(s)
    return pts

def parse_2076(data):
    pts = defaultdict(dict)
    for s in data:
        n = s["Nombre"].strip()
        parts = [p.strip() for p in n.split(".") if p.strip()]
        low = n.lower()
        if "fin de semana" in low:
            measure = "ocupacion_finde"
        elif "grado de ocupación por plazas" in low:
            measure = "ocupacion_plazas"
        elif "grado de ocupación por habitaciones" in low:
            measure = "ocupacion_habitaciones"
        elif "plazas estimadas" in low:
            measure = "plazas"
        elif "establecimientos abiertos" in low:
            measure = "establecimientos"
        elif "personal empleado" in low:
            measure = "personal"
        elif "habitaciones estimadas" in low:
            measure = "habitaciones"
        else:
            continue
        m = re.search(r"(\d{5})-([^.-]+)", n)
        code = None
        if m:
            code, point = m.group(1), m.group(2).strip()
        elif parts[0] == "Nacional":
            point = parts[-1]
        elif "Total categorías" in parts and len(parts) >= 3:
            point = parts[2]
        else:
            point = parts[0]
        point = ALIAS.get(point, point)
        if measure == "habitaciones":
            # rooms series use short names; map them to the point name through the code table later
            ROOMS.setdefault(point, series_values(s))
            continue
        pts[point][measure] = series_values(s)
        if code:
            pts[point]["code"] = code
            CODE_BY_NAME[norm(point)] = code
    return pts

def parse_pop(data):
    """Return dict code -> {year: value} using the INE series code (DPOP...) is not possible,
    so match by normalised municipality name, with aliases for naming differences."""
    pop = defaultdict(dict)
    names = {}
    for s in data:
        parts = [p.strip() for p in s["Nombre"].split(".")]
        if len(parts) < 2 or parts[1] != "Total":
            continue
        name = parts[0]
        for x in s["Data"]:
            if x.get("Valor") is not None:
                pop[norm(name)].setdefault(x["Anyo"], []).append((name, x["Valor"]))
    return pop

POP_ALIAS = {
    "coruna": "coruna, a", "palma de mallorca": "palma", "grove (o)": "o grove",
    "donostia-san sebastian": "donostia/san sebastian", "vitoria-gasteiz": "vitoria-gasteiz",
}

def match_pop(pop, point, code):
    key = norm(point)
    if key in POP_ALIAS:
        key = POP_ALIAS[key]
    cands = pop.get(key)
    if not cands and code:
        # match names that start with the point name (e.g. "Naut Aran" vs "Naut Arant")
        for k, v in pop.items():
            if k.startswith(key[:6]) and len(key) >= 6:
                cands = v
                break
    if not cands:
        # try bilingual names "Valencia/València"
        for k, v in pop.items():
            if key in [p.strip() for p in k.split("/")]:
                cands = v
                break
    if not cands:
        return None, None
    # choose by province code if duplicates
    names = {c[0] for vals in cands.values() for c in vals}
    return cands, names

def main():
    download()
    a = parse_2078(load("2078"))
    b = parse_2076(load("2076"))
    pop = parse_pop(load("29005"))

    # attach municipality codes to points that only appear without a code
    for dct in (a, b):
        for p in list(dct):
            pass
    points = sorted(set(b) | set(a))
    points = [p for p in points if p not in ("Nacional", "Total Nacional")]
    out_points = []
    unmatched = []
    rows = []
    for p in points:
        code = b.get(p, {}).get("code") or CODE_BY_NAME.get(norm(p))
        series = {}
        for meas, res in MEASURES_2078:
            series[f"{meas}_{res}"] = a.get(p, {}).get((meas, res), {})
        for meas in ["plazas", "establecimientos", "ocupacion_plazas", "ocupacion_habitaciones", "ocupacion_finde", "personal"]:
            series[meas] = b.get(p, {}).get(meas, {})
        keys = sorted({k for v in series.values() for k in v if k[0] >= START_YEAR})
        if not keys or not any(series[m] for m in ["viajeros_residentes_es", "viajeros_residentes_ext"]):
            continue
        rec = {"name": p, "code": code, "province": PROV.get(code[:2]) if code else None, "data": {}}
        for k in keys:
            ym = f"{k[0]}-{k[1]:02d}"
            vals = {}
            for meas, v in series.items():
                if k in v:
                    vals[meas] = round(v[k], 2)
            ve, vx = vals.get("viajeros_residentes_es"), vals.get("viajeros_residentes_ext")
            pe, px = vals.get("pernoctaciones_residentes_es"), vals.get("pernoctaciones_residentes_ext")
            if ve is not None and vx is not None:
                vals["viajeros"] = ve + vx
            if pe is not None and px is not None:
                vals["pernoctaciones"] = pe + px
            rec["data"][ym] = vals
            rows.append({"punto": p, "codigo": code or "", "anyo": k[0], "mes": k[1], **{m: vals.get(m, "") for m in
                         ["viajeros", "viajeros_residentes_es", "viajeros_residentes_ext", "pernoctaciones",
                          "pernoctaciones_residentes_es", "pernoctaciones_residentes_ext", "plazas", "establecimientos",
                          "ocupacion_plazas", "ocupacion_habitaciones", "ocupacion_finde", "personal"]}})
        # population
        cands, names = match_pop(pop, p, code)
        if cands:
            yearly = {}
            for y, lst in cands.items():
                if len(lst) == 1:
                    yearly[str(y)] = lst[0][1]
                elif code:
                    yearly[str(y)] = None  # ambiguous name; resolved below if possible
            yearly = {y: v for y, v in yearly.items() if v is not None}
            if yearly:
                rec["population"] = yearly
                rec["population_name"] = sorted(names)[0]
            else:
                unmatched.append(p + " (ambiguo)")
        else:
            unmatched.append(p)
        out_points.append(rec)

    months = sorted({ym for r in out_points for ym in r["data"]})
    result = {
        "meta": {
            "sources": [
                {"name": "INE, Encuesta de Ocupación Hotelera, tabla 2078: Viajeros y pernoctaciones por puntos turísticos", "url": "https://www.ine.es/jaxiT3/Tabla.htm?t=2078"},
                {"name": "INE, Encuesta de Ocupación Hotelera, tabla 2076: Establecimientos, plazas, grados de ocupación y personal por puntos turísticos", "url": "https://www.ine.es/jaxiT3/Tabla.htm?t=2076"},
                {"name": "INE, Padrón municipal, tabla 29005: Cifras oficiales de población de los municipios españoles", "url": "https://www.ine.es/jaxiT3/Tabla.htm?t=29005"}
            ],
            "first_month": months[0], "last_month": months[-1], "n_points": len(out_points),
        },
        "points": out_points,
    }
    with open(os.path.join(DOCS, "dashboard.json"), "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(PROC, "turismo_hotelero_puntos_turisticos.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)
    with open(os.path.join(PROC, "poblacion_puntos_turisticos.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["punto", "municipio_padron", "anyo", "poblacion"])
        for r in out_points:
            for y, v in sorted(r.get("population", {}).items()):
                w.writerow([r["name"], r.get("population_name", ""), y, int(v)])
    print("points:", len(out_points), "months:", months[0], months[-1])
    print("population matched:", sum(1 for r in out_points if r.get("population")))
    print("unmatched:", unmatched)
    print("with code:", sum(1 for r in out_points if r["code"]))

if __name__ == "__main__":
    main()
