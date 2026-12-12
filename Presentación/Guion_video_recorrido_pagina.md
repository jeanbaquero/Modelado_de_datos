# Guion de video: recorrido por la página del Banco de Datos Abiertos FCE

**Duración objetivo:** 9:30 a 10:00 minutos
**Formato:** grabación de pantalla con voz en off (y, si se desea, cámara del presentador en la apertura y el cierre)
**Ritmo de lectura:** unas 140 palabras por minuto. Los tiempos son aproximados.

> Convención: **[EN PANTALLA]** indica lo que se muestra o la acción que se hace; **NARRADOR** es el texto que se lee.

---

## 0:00 – 0:40 · Apertura: la UIFCE

**[EN PANTALLA]** Logotipo de la UIFCE. Luego, fotos de los espacios de la unidad: el salón, la plaza, los estudiantes y los monitores (carpeta `UIFCE/Lugares`). Al final, transición a la portada de la página.

**NARRADOR:**
Hola. Bienvenidos a la Unidad de Informática de la Facultad de Ciencias Económicas, la UIFCE, de la Universidad Nacional de Colombia.
La UIFCE es un espacio que busca innovar en las nuevas tendencias tecnológicas y en el uso de software que apoye a las carreras de la facultad: Economía, Administración de Empresas y Contaduría Pública.
Aquí acompañamos a profesores y estudiantes para que herramientas como Power BI, Excel, Power Query, DAX y Python lleguen al aula con datos reales.
Uno de los resultados de ese trabajo es esta página: el **Banco de Datos Abiertos de Colombia para la docencia de la FCE**. En los próximos minutos les mostraré cómo funciona y qué pueden encontrar en cada sección.

---

## 0:40 – 2:00 · Inicio

**[EN PANTALLA]** Portada (`#/inicio`). Señalar el menú superior, el botón de búsqueda y el botón de modo claro u oscuro.

**NARRADOR:**
Esta es la página de **Inicio**. Arriba está el menú con las secciones: Inicio, Fuentes, Banco de datos, DAX Lab, Guía, Laboratorios y Sugerencias. A la derecha hay un buscador, que también se abre con **Ctrl + K**, para encontrar una medida DAX, una fuente, un dataset o una función. Este otro botón cambia entre el modo claro y el oscuro.

**[EN PANTALLA]** Pasar el cursor por el carrusel de dashboards de la derecha. Usar las flechas y los puntos.

**NARRADOR:**
En la portada se resume el proyecto: construir una metodología ordenada y reproducible para consultar, limpiar, modelar y analizar datos abiertos de Colombia. A la derecha hay un carrusel de dashboards con datos reales: PIB del DANE, recaudo de la DIAN, exportaciones del Banco Mundial, remesas del Banco de la República y deuda del Ministerio de Hacienda. Cambia solo cada siete segundos; si ponen el cursor encima, se pausa para que puedan leer los valores, y con las flechas o los puntos pasan de uno a otro. El enlace "Ver dashboard" lleva al análisis completo de ese dataset.

**[EN PANTALLA]** Bajar a "¿Para quién es este banco de datos?" y "Qué buscamos lograr".

**NARRADOR:**
Más abajo vemos para quién es: **profesores**, que encuentran datasets listos para clase; **estudiantes**, que practican con datos reales y resultados que pueden verificar; y **monitores**, que tienen guías y laboratorios con solución. Después aparecen el objetivo general y los cuatro objetivos específicos (mapear, sustentar, construir y socializar). Cada tarjeta es un enlace a la sección correspondiente.

**[EN PANTALLA]** Sección "De la fuente oficial al aula, en cinco pasos". Hacer clic en cada paso y dejar que se vea el video.

**NARRADOR:**
Por último, la metodología en cinco pasos: **Consultar, Limpiar, Modelar, Medir y Validar y enseñar**. Al hacer clic en cada paso se ve qué se hace, con qué herramientas, qué produce y un video corto del proyecto que lo muestra en la práctica.

---

## 2:00 – 3:15 · Fuentes (Mapeo de fuentes)

**[EN PANTALLA]** Entrar a `#/fuentes`. Usar los filtros Todas, Nacionales, Internacionales y Con API.

**NARRADOR:**
En **Fuentes** está el mapeo de las once fuentes de datos abiertos que evaluamos, nacionales como el DANE, el Banco de la República, la DIAN, datos.gov.co, MinHacienda o la Superintendencia Financiera, e internacionales como el Banco Mundial, el FMI, la CEPAL y la OCDE.
Arriba pueden filtrar por fuentes nacionales, internacionales o con API.

**[EN PANTALLA]** Elegir hasta tres fuentes en el radar. Hacer clic en un nombre de la leyenda para resaltarlo.

**NARRADOR:**
Cada fuente se calificó de 1 a 5 en ocho criterios: exactitud, completitud, consistencia, actualidad, accesibilidad, documentación, integración y relevancia para la FCE. En el **radar** pueden elegir hasta tres fuentes y comparar su perfil. Al lado, un gráfico cruza qué tan fácil es integrar la fuente con qué tan relevante es para la facultad.

**[EN PANTALLA]** Tabla comparativa (mapa de calor). Hacer clic en el encabezado de un criterio para ordenar. Abrir la ficha de una fuente.

**NARRADOR:**
La **tabla comparativa** funciona como un mapa de calor; al hacer clic en el encabezado de un criterio, se ordena por ese criterio. Más abajo están las **fichas de las fuentes**: al abrir una se ve su puntuación por criterio, sus temas y las librerías DAX que construimos con esa fuente.

---

## 3:15 – 5:00 · Banco de datos

**[EN PANTALLA]** Entrar a `#/banco`. Escribir "remesas" en el buscador y probar los filtros Fuente, Ámbito y Frecuencia.

**NARRADOR:**
El **Banco de datos** es el centro de la página. Aquí hay trece datasets reales descargados de fuentes oficiales, normalizados en esquema estrella y documentados. Pueden buscar por tema (PIB, remesas, deuda o exportaciones) y filtrar por fuente, ámbito nacional o internacional y frecuencia.

**[EN PANTALLA]** Abrir un dataset, por ejemplo Remesas del Banco de la República. Recorrer las pestañas.

**NARRADOR:**
Al abrir un dataset aparecen seis pestañas:

- **Ficha técnica:** de dónde vienen los datos, cómo se llamaba cada campo en la fuente y qué nombre tiene en el modelo, la hoja LEEME del archivo y las decisiones de diseño.
- **Modelo estrella:** el diagrama con la tabla de hechos en el centro y sus dimensiones alrededor, más el diccionario de datos.
- **Inspector de tabla:** permite elegir cualquier tabla del modelo y ver sus filas reales, ordenarlas y revisarlas.

**[EN PANTALLA]** Pestaña Dashboard. Cambiar Métrica, Desagregar por, Desde y Hasta, Granularidad y el tipo de gráfico (Líneas, Barras, Apiladas, 100 %).

**NARRADOR:**
- **Dashboard:** es la parte más interactiva. Pueden elegir la métrica, desagregarla (por ejemplo, por país o por departamento), definir el periodo con "Desde" y "Hasta", cambiar la granularidad y el tipo de gráfico: líneas, barras, apiladas o al cien por ciento. Los indicadores de arriba se recalculan con cada cambio.
- **Medidas DAX:** las medidas de la librería de ese dataset, enlazadas al DAX Lab.
- **Descargas:** los archivos originales del proyecto, tanto el crudo, en el formato de la fuente, como el normalizado, listo para el modelo. El botón del ojo permite previsualizar el archivo antes de descargarlo.

---

## 5:00 – 6:30 · DAX Lab

**[EN PANTALLA]** Entrar a `#/dax-lab`. Elegir una librería en el selector y escribir en "Filtrar medidas o funciones…", por ejemplo "CALCULATE".

**NARRADOR:**
El **DAX Lab** reúne las ciento veinticinco medidas DAX del proyecto. Con el selector de **Librería** escogen el dataset, y con el buscador filtran por nombre de medida o por función, por ejemplo CALCULATE o DIVIDE.

**[EN PANTALLA]** Abrir una medida. Pulsar "Copiar". Cambiar "Desde", "Hasta" y el miembro de la dimensión, y ver cómo cambia la simulación.

**NARRADOR:**
Cada medida muestra la pregunta de negocio que responde y su fórmula, que se puede **copiar** con un clic para pegarla en Power BI. En **Simulación del resultado**, al cambiar el periodo o filtrar por un miembro de la dimensión, se recalcula el valor con los datos reales. Así se entiende en la práctica qué es el **contexto de filtro**. Debajo está la **ficha de 16 campos**, que incluye el resultado esperado para comprobar que la medida funciona.

**[EN PANTALLA]** Pestaña "Modelo de prueba (guía)". Cambiar Año, Departamento y Mes. Mostrar la autoverificación.

**NARRADOR:**
En la pestaña **Modelo de prueba** se trabaja con un modelo sintético más pequeño, pensado para aprender. Se elige año, departamento y mes, y la página compara cada resultado con los **valores de control** calculados en Python. Si el resultado coincide, la medida está bien construida.

---

## 6:30 – 7:45 · Guía de modelado y DAX

**[EN PANTALLA]** Entrar a `#/guia`. Mostrar los botones de descarga y el ojo de vista previa. Alternar Estrella y Copo de nieve.

**NARRADOR:**
La **Guía** es el sustento metodológico. Arriba se puede descargar la guía completa en Word, el script `generar_datos.py` y los valores de control, o previsualizarlos con el ícono del ojo.
El primer bloque compara el modelo **estrella** con el **copo de nieve**: con este botón cambia el diagrama y su explicación. Al lado, una tabla aclara cuándo usar una **medida** y cuándo una **columna calculada**.

**[EN PANTALLA]** Hacer clic en varias celdas de la matriz "Contexto de filtro en acción".

**NARRADOR:**
En **Contexto de filtro en acción**, cada celda es la misma medida de ingresos evaluada en un contexto distinto. Al hacer clic en una celda se ven los filtros activos y cuántas filas de la tabla de hechos sobreviven a ellos.
Después hay dos ejemplos clave: por qué no se deben **promediar razones**, con el caso de la tasa de desempleo, y la diferencia entre **DATEADD** y **PARALLELPERIOD**.

**[EN PANTALLA]** Abrir un acordeón de la guía (A–F). Marcar casillas de la lista de verificación y ver cómo avanza la barra.

**NARRADOR:**
Siguen el contenido de la guía en seis apartados, de la A a la F, la tabla de **errores comunes** y la **lista de verificación**. Pueden ir marcando cada control a medida que su modelo lo cumpla; el progreso queda guardado en el navegador, y al completarla aparece el mensaje de modelo aprobado. Al final están los archivos CSV del modelo de prueba.

---

## 7:45 – 8:45 · Laboratorios

**[EN PANTALLA]** Entrar a `#/laboratorios`. Hacer clic en las tarjetas del Laboratorio 1, 2 y 3.

**NARRADOR:**
En **Laboratorios** hay tres prácticas completas con datos reales: la Superintendencia Financiera, el PIB departamental del DANE y las exportaciones del Banco Mundial. Al seleccionar una tarjeta se carga su detalle.

**[EN PANTALLA]** Recorrer el detalle: pasos, indicadores, tabla de ejecución, hallazgos y archivos.

**NARRADOR:**
Cada laboratorio sigue seis pasos: normalizar el archivo crudo, cargar las tablas en Power BI, crear las relaciones, marcar la tabla de fechas, ejecutar diez medidas DAX y validar con pandas y SQLite. Se ven indicadores con las medidas ejecutadas, las que quedaron sin errores y los ajustes que fueron necesarios. La tabla de ejecución enlaza cada medida con el DAX Lab, y al final están los **hallazgos**, las **conclusiones** y los archivos del laboratorio para descargar. Los botones de abajo llevan al dashboard del dataset o a sus medidas.

---

## 8:45 – 9:25 · Sugerencias

**[EN PANTALLA]** Entrar a `#/microtaller` (Sugerencias). Señalar el botón "Aquí puedes realizar tu sugerencia" y abrir el formulario.

**NARRADOR:**
Por último, **Sugerencias**. Este banco crece con la comunidad: cualquier estudiante, profesor o persona interesada en los datasets puede **sugerir un nuevo dataset o una fuente de datos abiertos**. Solo tienen que pulsar el botón "Aquí puedes realizar tu sugerencia" y llenar el formulario. Sus propuestas nos ayudan a decidir qué datos agregar y actualizar cada semestre.
En esta sección también están las dificultades que identificamos durante el proyecto y nuestras recomendaciones para trabajar con datos abiertos.

---

## 9:25 – 10:00 · Cierre: la UIFCE

**[EN PANTALLA]** Volver a la portada. Transición al logotipo de la UIFCE con el correo de contacto: uniic_bog@unal.edu.co

**NARRADOR:**
Este proyecto es una muestra de lo que hacemos en la **UIFCE**: llevar las nuevas tendencias tecnológicas y el software de análisis a las carreras de la Facultad de Ciencias Económicas, con recursos abiertos, reproducibles y pensados para el aula.
Los invitamos a explorar la página, practicar con los datos y enviarnos sus sugerencias. Y si quieren saber más, acérquense a la Unidad de Informática o escríbannos.
Gracias por acompañarnos. **UIFCE: innovación y tecnología para las Ciencias Económicas.**

---

### Notas de producción

- **Tiempo:** la narración tiene unas 1.350 palabras (cerca de 9 minutos y medio a ritmo pausado). Si se pasa de 10 minutos, recorta primero los ejemplos de DATEADD y PARALLELPERIOD de la Guía y la lista de pestañas del Banco de datos.
- **Antes de grabar:** dejar la lista de verificación de la Guía sin marcar (botón "Reiniciar lista") para mostrar cómo avanza.
- **Modo de color:** grabar todo en un solo modo (claro u oscuro), salvo el momento en que se muestra el botón para cambiarlo.
- **Zoom:** usar zoom al navegador en la fórmula DAX y en los filtros del dashboard para que se lean bien.
