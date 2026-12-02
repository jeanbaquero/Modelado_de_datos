# Modelado de Datos · Banco de datos abiertos de Colombia para la docencia de la FCE

Aplicación web (SPA) del proyecto de investigación y docencia de la **Unidad de Informática de la FCE (UIFCE)**, Universidad Nacional de Colombia — periodo 2026-II.

Reúne en una sola interfaz interactiva el mapeo de fuentes, el banco de datos normalizado, las 125 medidas DAX documentadas, la guía metodológica, los laboratorios y el microtaller.

## Secciones

| Ruta | Contenido |
|---|---|
| `#/inicio` | Proyecto, objetivos, flujo de trabajo, avance por cortes y equipo |
| `#/fuentes` | 11 fuentes evaluadas con 8 criterios: filtros, radar comparativo, mapa de calor y fichas |
| `#/banco` | 13 librerías con datos reales: dashboard, ficha técnica, modelo estrella, calidad, inspector de tabla, medidas y descargas |
| `#/dax-lab` | Las 125 medidas DAX con simulador del contexto de filtro sobre los datos normalizados y su ficha de 16 campos |
| `#/dax-lab/guia` | Modelo de prueba sintético con autoverificación contra los valores de control |
| `#/guia` | Guía de modelado: estrella vs. copo de nieve, medidas vs. columnas, contexto de filtro, inteligencia de tiempo y lista de verificación |
| `#/laboratorios` | Laboratorios 1–3 (SFC, DANE, Banco Mundial) |
| `#/microtaller` | Agenda, dificultades, recomendaciones y formulario de sugerencias |

## Ejecutar en local

Es un sitio estático, sin dependencias de compilación. Desde la carpeta del repositorio:

```powershell
python -m http.server 8765
```

y abre <http://localhost:8765>. También funciona abriendo `index.html` directamente en el navegador.

## Publicar con GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`, carpeta `/ (root)`.

## Estructura

```
index.html                 Punto de entrada
assets/css/styles.css      Sistema de diseño (modo claro/oscuro)
assets/js/content.js       Contenido del proyecto (cortes, fuentes, guía, taller)
assets/js/engine.js        Carga de datos, agregación y simulador DAX
assets/js/ui.js            Componentes (gráficos ECharts, tablas, esquema estrella)
assets/js/pages/*.js       Una vista por sección
assets/js/main.js          Enrutador por hash, tema, búsqueda (Ctrl+K)
data/*.js                  Datos normalizados generados por tools/build_data.py
tools/                     Scripts de extracción (Python estándar, sin librerías)
Guía de modelado…/, Laboratorios DAX/, Librería DAX FCE/, Mapeo de fuentes/, Presentación/
                           Documentos y archivos fuente del proyecto
```

## Regenerar los datos

```powershell
python tools/dump.py <carpeta_docs> <carpeta_txt>
python tools/build_data.py . <carpeta_txt> data
```

## Equipo

- Cesar Steven Díaz Suárez — Monitor Máster
- Jean Carlos Baquero García — Monitor Junior

Contacto UIFCE: uniic_bog@unal.edu.co
