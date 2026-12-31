# Panel de turismo hotelero municipal · Municipal hotel tourism dashboard

> **Proyecto demo de Ayokunle Ademola-John – no es un contrato con un cliente**
> **Demo project by Ayokunle Ademola-John – not a client contract**

**Panel interactivo / Interactive dashboard:** pensado para GitHub Pages (carpeta `docs/`). / designed for GitHub Pages (folder `docs/`).

## Español

Panel web estático sobre el turismo hotelero en 138 municipios o puntos turísticos de España: viajeros, pernoctaciones (residentes en España y en el extranjero), ocupación por plazas, plazas estimadas y población. Permite elegir municipio, compararlo con otro, cambiar de año y descargar la tabla en CSV. Interfaz en español con botón para cambiar a inglés.

- Panel: [docs/index.html](docs/index.html)
- Nota de resultados (PDF, español e inglés): [docs/nota-resultados.pdf](docs/nota-resultados.pdf)
- Preparación de datos: [scripts/prepare_data.py](scripts/prepare_data.py)
- Datos procesados: [data/processed](data/processed)

### Fuentes
- INE, Encuesta de Ocupación Hotelera, tabla 2078 (viajeros y pernoctaciones por puntos turísticos): https://www.ine.es/jaxiT3/Tabla.htm?t=2078
- INE, Encuesta de Ocupación Hotelera, tabla 2076 (establecimientos, plazas, ocupación y personal por puntos turísticos): https://www.ine.es/jaxiT3/Tabla.htm?t=2076
- INE, padrón municipal, tabla 29005 (cifras oficiales de población por municipio): https://www.ine.es/jaxiT3/Tabla.htm?t=29005

Datos obtenidos con la API JSON del INE (servicios.ine.es). Hay que citar al INE como fuente.

### Reproducir
```
pip install matplotlib
python3 scripts/prepare_data.py   # descarga las tablas y genera docs/data/dashboard.json
python3 -m http.server -d docs 8000
```

El panel usa Chart.js 4.4.7 (licencia MIT), incluido en `docs/vendor/`.

## English

A static web dashboard of hotel tourism in 138 Spanish municipalities or tourist points: guests, overnight stays (residents in Spain and abroad), bed occupancy, estimated bed places and population. You can choose a municipality, compare it with another, change the year and download the table as CSV. The interface is in Spanish with a button to switch to English. This is demonstration work, not a client deliverable.
