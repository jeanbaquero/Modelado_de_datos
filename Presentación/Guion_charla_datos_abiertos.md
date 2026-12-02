# Guion de charla · Modelado de datos con datos abiertos de Colombia

**Proyecto:** Banco de datos abiertos de Colombia para la docencia de la FCE · UIFCE, 2026-II
**Duración sugerida:** 50 minutos (+10 de preguntas)
**Material de apoyo:** la página del proyecto (SPA), Power BI Desktop con `Laboratorio2_DAX.pbix` abierto, y los archivos de la librería 01 (DANE, PIB departamental).

> **Cómo leer este guion**
> - Texto normal: lo que se dice (en tono conversacional, no hace falta leerlo literal).
> - **[ACCIÓN]**: lo que se hace en pantalla.
> - **[PREGUNTA AL PÚBLICO]**: momento de interacción; espera respuestas antes de seguir.
> - ⏱ tiempo aproximado acumulado.

---

## 0. Apertura (⏱ 0–3 min)

**[ACCIÓN]** Página del proyecto abierta en `#/inicio`, con el hero visible.

Buenas tardes a todos. Mi nombre es Jean Carlos Baquero, soy monitor de la Unidad de Informática de la Facultad, la UIFCE, y hoy vamos a hablar de algo que usamos todo el tiempo en economía pero que casi nunca nos enseñan a manejar desde el principio: **los datos**.

La idea de esta charla es recorrer el camino completo: desde *dónde* se consiguen los datos de Colombia, pasando por *cómo* se limpian y se organizan, hasta *cómo* se convierten en un tablero que cualquiera puede leer. Y todo lo vamos a hacer con datos reales: PIB departamental del DANE, remesas del Banco de la República, recaudo de la DIAN, contratos del SECOP, y fuentes internacionales como el Banco Mundial o el FMI.

La agenda es esta:

1. Dónde se consiguen datos abiertos y para qué sirven.
2. Del dato de origen al dato normalizado.
3. Qué es DAX y cómo se usa en Power BI.
4. Cómo se arma el dashboard.
5. Un recorrido por la página del proyecto.
6. Cierre y preguntas.

---

## 1. ¿Dónde consiguen datos? (⏱ 3–8 min)

**[PREGUNTA AL PÚBLICO]** Antes de mostrarles nada, quiero preguntarles: **¿alguien conoce algún lugar donde se puedan descargar datos abiertos?** Puede ser de Colombia o de afuera. ¿Dónde han sacado datos para un trabajo de clase?

*(Esperar respuestas. Lo normal es que salgan DANE, Banco de la República, Google, Kaggle o "el profesor nos los pasó". Anotar mentalmente cuáles salen para conectarlas después.)*

Muy bien. Fíjense que muchas de las respuestas son "lo busqué en Google" o "me lo pasaron en un Excel". Y eso tiene un problema: no sabemos de dónde viene el dato, cuándo se publicó, ni si alguien lo modificó en el camino. Ahí es donde entran los **datos abiertos**.

### ¿Qué es un dato abierto?

Un dato abierto es información que una entidad publica para que **cualquiera la pueda descargar, usar y redistribuir**, normalmente con una licencia que solo pide citar la fuente (en datos.gov.co, por ejemplo, la licencia CC BY-SA 4.0). No es un dato "filtrado" ni un dato privado: es información oficial pensada para ser reutilizada.

### ¿Para qué se usan?

- **Investigación y docencia:** hacer un trabajo de clase con cifras oficiales y reproducibles, no con números de un blog.
- **Toma de decisiones públicas:** las alcaldías y gobernaciones planean con estos datos (finanzas territoriales, mercado laboral).
- **Control ciudadano:** el SECOP II permite ver qué contrata el Estado, con quién y por cuánto.
- **Sector privado:** un banco mira tasas de interés y desembolsos de la Superfinanciera; un exportador mira las cifras de comercio exterior del DANE.
- **Periodismo de datos:** muchas noticias que leemos salen de estas mismas tablas.

En resumen: los datos abiertos son la materia prima para responder preguntas económicas con evidencia.

---

## 2. Páginas nacionales e internacionales (⏱ 8–15 min)

**[ACCIÓN]** Ir a `#/fuentes`. Mostrar las tarjetas de las 11 fuentes y el filtro Nacional / Internacional.

En el proyecto mapeamos **11 fuentes** y las evaluamos con **8 criterios**: exactitud, completitud, consistencia, actualidad, accesibilidad, documentación, facilidad de integración y relevancia para la Facultad. Cada uno de 1 a 5.

### Fuentes nacionales (7)

| Fuente | Qué encuentran | Ejemplo que trabajamos |
|---|---|---|
| **DANE** (dane.gov.co) | PIB, mercado laboral (GEIH), IPC, pobreza, comercio exterior, censo | PIB por departamento 2015–2025 y exportaciones por grupos OMC |
| **Banco de la República** (banrep.gov.co) | TRM, tasas de interés, inflación, balanza de pagos | Remesas de trabajadores desde el año 2000 |
| **datos.gov.co** (MinTIC) | Catálogo de cientos de entidades, con API | Contratos SECOP II y exportaciones de MinCIT |
| **DNP – TerriData** | Indicadores territoriales por municipio y departamento | Finanzas de las gobernaciones 2017–2024 |
| **Ministerio de Hacienda** | Balance fiscal, deuda pública, Marco Fiscal | Deuda bruta del Gobierno General |
| **Superintendencia Financiera** | Tasas de interés, desembolsos, estados financieros | Desembolsos y tasas por modalidad de crédito |
| **DIAN** | Recaudo tributario y comercio exterior | Recaudo mensual por tipo de impuesto |

### Fuentes internacionales (4)

| Fuente | Qué encuentran | Ejemplo que trabajamos |
|---|---|---|
| **Banco Mundial** (data.worldbank.org) | ~16.000 indicadores de casi todos los países, con API | Exportaciones de bienes y servicios, Colombia y pares |
| **FMI – WEO** (data.imf.org) | Balanza de pagos, proyecciones macro | Saldo de la cuenta corriente (con proyecciones hasta 2031) |
| **CEPALSTAT** | Estadísticas de América Latina y el Caribe | Inversión extranjera directa neta |
| **OCDE** (data-explorer.oecd.org) | Cuentas nacionales, empleo, salarios (Colombia es miembro desde 2020) | PIB trimestral por componentes del gasto |

**[ACCIÓN]** Mostrar el **radar comparativo** y el **mapa de calor** de criterios.

Miren algo interesante en el mapa de calor: el **Banco Mundial** saca casi 5 en todo, porque tiene API, documentación y formatos limpios. En cambio el **Banco de la República** tiene datos excelentes en exactitud, pero no tiene una API formal: hay que descargar el Excel a mano. Y **datos.gov.co** es el más fácil de integrar, pero la calidad depende de cada entidad que publica.

**Mensaje clave:** no existe la fuente perfecta. Antes de usar un dato hay que preguntarse: ¿quién lo publica?, ¿cuándo se actualizó?, ¿las cifras son definitivas, provisionales o preliminares?

---

## 3. Del dato de origen al dato normalizado (⏱ 15–25 min)

**[ACCIÓN]** Abrir `Librería DAX FCE/Libreria DAX - (PIB_departamental, DANE)/01_dane1_1_crudo_formato_origen.xlsx`.

Ahora viene la parte que nadie ve, pero que es el 80 % del trabajo: **preparar los datos**.

Este es el archivo del PIB por departamento tal como lo publica el DANE. Fíjense en tres cosas:

1. **Tiene títulos, notas y celdas combinadas arriba.** Eso es para que un humano lo lea, no para que un programa lo procese.
2. **Está en formato ancho:** cada año es una columna (2015, 2016, …, 2024p, 2025pr).
3. **Los años traen letras:** "p" de provisional y "pr" de preliminar. Eso significa que la cifra todavía puede cambiar.

Con este formato no se puede filtrar por año, ni calcular una variación anual, ni cruzarlo con otra tabla.

**[ACCIÓN]** Abrir ahora `01_dane1_2_normalizado_modelo.xlsx`.

Esta es la versión **normalizada**. El proceso, que en el proyecto siempre seguimos igual, tiene estos pasos (se hacen en Power Query o en Python):

1. **Importar** el archivo o consultar la API.
2. **Quitar encabezados y notas**, quedarnos solo con la tabla.
3. **Renombrar columnas a `snake_case`**: `Código Departamento` pasa a ser `cod_departamento`.
4. **Despivotar** (*unpivot*): las 11 columnas de años se convierten en dos columnas, `anio` y `pib_corriente`. Pasamos de 33 filas anchas a **363 filas** (33 departamentos × 11 años).
5. **Separar la marca de la cifra**: el "p" y el "pr" se guardan en una columna `estado_cifra`, para no perder esa información.
6. **Llevar la fecha al último día del período**: el año 2025 se guarda como 31-dic-2025. Esto es lo que después permite que funcionen las funciones de tiempo de DAX.
7. **Tipar bien las columnas**: la fecha como Fecha, el valor como Número decimal y el **código DIVIPOLA como texto**. Antioquia es "05"; si lo dejamos como número se vuelve 5 y la relación con otras tablas deja de funcionar.
8. **Validar**: comprobamos que la suma de los 33 departamentos dé exactamente el total nacional de cada año. Para 2025pr: 1.852.670 miles de millones de pesos.

**[PREGUNTA AL PÚBLICO]** ¿Alguno ha tenido el problema de que un código como "05" se convierta en "5" en Excel? *(Casi siempre alguien levanta la mano.)* Ese pequeño detalle daña un modelo completo.

### El modelo estrella

**[ACCIÓN]** En la página: `#/banco` → librería 01 → pestaña **Modelo estrella**.

Ya con los datos limpios los organizamos en un **esquema estrella**:

- En el centro, una **tabla de hechos** (`fact_pib_departamental`): los números que vamos a sumar. Su grano es "una fila = un departamento en un año".
- Alrededor, las **dimensiones**: `dim_departamento` (33 filas) y `dim_calendario` (una fila por día).
- Las relaciones van de la dimensión al hecho, **uno a muchos**, con filtro en una sola dirección.

La regla fácil para recordar: **si una columna la uso para filtrar o agrupar, va en una dimensión; si la uso para calcular, va en el hecho.**

Y en el repositorio, cada una de las 13 librerías tiene siempre dos archivos: `_1_crudo_formato_origen` y `_2_normalizado_modelo`. Así cualquiera puede repetir el proceso y verificar que no inventamos nada.

---

## 4. ¿Qué es DAX? (⏱ 25–33 min)

**DAX** significa *Data Analysis Expressions*. Es el lenguaje de fórmulas de Power BI (también se usa en Power Pivot de Excel y en Analysis Services).

Se parece a las fórmulas de Excel, pero con una diferencia enorme: **en Excel la fórmula trabaja sobre celdas; en DAX trabaja sobre tablas y columnas, y su resultado cambia según lo que el usuario tenga filtrado.**

### Medida vs. columna calculada

- **Columna calculada:** se calcula fila por fila y se guarda en la tabla. Sirve para atributos: una categoría, una etiqueta.
- **Medida:** se calcula en el momento, según el filtro que haya. Sirve para totales, promedios, variaciones, tasas.

Regla práctica: **si el resultado debe cambiar cuando filtro, es una medida.**

### El concepto más importante: el contexto de filtro

**[ACCIÓN]** Ir a `#/guia`, sección **"Contexto de filtro en acción"**, y cambiar los filtros en vivo.

Cuando ponen un año en una segmentación o un departamento en el eje de un gráfico, están creando un **contexto de filtro**. La misma medida, `[PIB departamental]`, da un número distinto para Bogotá en 2025 y para todo el país en 2020, sin escribir dos fórmulas. Eso es lo poderoso de DAX.

Y la función que permite **modificar** ese contexto es `CALCULATE`. Es, sin exagerar, la función más importante del lenguaje.

---

## 5. Creación de medidas DAX y su uso en Power BI (⏱ 33–40 min)

**[ACCIÓN]** Ir a `#/dax-lab`, filtrar por la librería 01 (DANE PIB). Mostrar las fichas mientras se explican.

En el proyecto construimos una librería de **125 medidas DAX** sobre las 13 fuentes, siguiendo siempre el mismo patrón de 10 medidas por dataset: total, promedio, variación anual, variación %, acumulado, participación, ranking, móvil, crecimiento compuesto (TCAC) y último valor. Veamos cuatro con datos reales del DANE.

**1. La medida base**

```dax
PIB departamental =
    SUM ( fact_pib_departamental[pib_corriente] )
```

Todo empieza aquí. Las demás medidas reutilizan esta. Para 2025 da **1.852.670** miles de millones de pesos.

**2. Variación anual (%)**

```dax
PIB departamental variación anual (%) =
VAR valorActual = [PIB departamental]
VAR valorAnterior =
    CALCULATE ( [PIB departamental], SAMEPERIODLASTYEAR ( dim_calendario[fecha] ) )
RETURN
    IF ( NOT ISBLANK ( valorAnterior ),
         DIVIDE ( valorActual - valorAnterior, valorAnterior ) )
```

Aquí aparece `CALCULATE` cambiando el contexto al año anterior. Resultado: **8,13 %** en 2025 y **−5,81 %** en 2020, el año de la pandemia. Fíjense en dos buenas prácticas: `VAR` para que la fórmula sea legible y `DIVIDE` para no dividir por cero.

**3. Participación (%)**

```dax
PIB departamental participación (%) =
    DIVIDE (
        [PIB departamental],
        CALCULATE ( [PIB departamental], REMOVEFILTERS ( dim_departamento ) )
    )
```

`REMOVEFILTERS` quita el filtro de departamento para obtener el total del país. Resultado: **Bogotá aporta el 25,43 %** del PIB de 2025, Antioquia el 14,96 % y Valle el 9,76 %.

**4. Ranking**

```dax
PIB departamental ranking =
    IF (
        HASONEVALUE ( dim_departamento[departamento] ) && NOT ISBLANK ( [PIB departamental] ),
        RANKX ( ALL ( dim_departamento[departamento] ), [PIB departamental], , DESC, SKIP )
    )
```

Bogotá es 1, Antioquia 2, Valle 3… y Vaupés 33.

**[ACCIÓN]** En el DAX Lab, usar el **simulador de contexto de filtro**: cambiar año y departamento y mostrar cómo cambia el resultado de la medida.

### Un error clásico (para que no les pase)

En el modelo de prueba de la guía, si **promediamos las 36 tasas de desempleo mensuales** de 2025 nos da **8,41 %**. Pero la tasa real del año, calculada como desocupados sobre población económicamente activa, es **8,30 %**. Moraleja: **las tasas se calculan como razón de sumas, no como promedio de razones.**

### ¿Cómo sabemos que las medidas están bien?

Cada resultado esperado se recalculó por fuera de Power BI, con **Python (pandas) y SQLite**, y las dos implementaciones coinciden. En la página, `#/dax-lab/guia` hace esa autoverificación en vivo contra los valores de control.

---

## 6. Creación del dashboard (⏱ 40–45 min)

**[ACCIÓN]** Cambiar a Power BI Desktop con `Laboratorio2_DAX.pbix` (DANE PIB departamental).

Con el modelo y las medidas listas, el dashboard es la parte más rápida. Los pasos son:

1. **Revisar la vista de modelo:** relaciones uno a muchos, filtro en una dirección, líneas continuas (activas).
2. **Marcar `dim_calendario` como tabla de fechas** y desactivar "Fecha y hora automáticas".
3. **Crear una tabla de medidas** para tener todas las fórmulas en un solo lugar, con formato numérico.
4. **Construir los visuales**, siempre de lo general a lo particular:
   - **Tarjetas (KPI)** arriba: PIB del último año, variación anual, TCAC.
   - **Gráfico de columnas** por año: la evolución en el tiempo.
   - **Barras horizontales** con el ranking de departamentos.
   - **Treemap o barras 100 %** para la participación.
   - **Segmentadores** de año y departamento.
5. **Leer con cuidado los años incompletos:** si un año todavía no termina, la variación anual muestra una "caída" que no existe. Por eso las medidas devuelven vacío (BLANK) cuando no hay dato del período anterior.

**[ACCIÓN]** Hacer clic en un departamento del gráfico de barras y mostrar cómo **todo el tablero se filtra**. Ese es el contexto de filtro funcionando de verdad.

El dashboard no es para "verse bonito": es para que alguien que no sabe DAX responda una pregunta en diez segundos. ¿Qué departamento creció más? ¿Cuánto pesa Bogotá? ¿Qué pasó en 2020?

---

## 7. Presentación de la página (⏱ 45–50 min)

**[ACCIÓN]** Volver al navegador. Recorrer la página en este orden.

Todo lo que vimos hoy está reunido en una sola página web, pensada para profesores, estudiantes y monitores.

- **Inicio (`#/inicio`):** el proyecto, sus objetivos, el flujo de cinco pasos (*Consultar → Limpiar → Modelar → Medir → Validar y enseñar*), con videos cortos de apoyo en cada paso, y el avance por cortes.
- **Fuentes (`#/fuentes`):** las 11 fuentes con filtros, radar comparativo, mapa de calor y la ficha de cada una.
- **Banco de datos (`#/banco`):** las 13 librerías con datos reales. Cada una tiene siete pestañas: *Dashboard* interactivo, *Ficha técnica*, *Modelo estrella*, *Calidad y hallazgos*, *Inspector de tabla*, *Medidas DAX* y *Descargas*.
  - **[ACCIÓN]** Abrir una librería (por ejemplo, Remesas del Banco de la República) y mostrar el dashboard: cambiar la métrica, el rango de años, la granularidad (anual, trimestral, mensual) y el tipo de gráfico (líneas, barras, apiladas, 100 %). Señalar el aviso de **años incompletos**.
- **DAX Lab (`#/dax-lab`):** las 125 medidas con su ficha de 16 campos y el simulador de contexto de filtro.
- **Guía (`#/guia`):** estrella vs. copo de nieve, medidas vs. columnas, inteligencia de tiempo, errores comunes y lista de verificación.
- **Laboratorios (`#/laboratorios`):** tres laboratorios prácticos con su archivo `.pbix` (Superfinanciera, DANE y Banco Mundial).
- **Microtaller (`#/microtaller`):** agenda, recomendaciones y un **formulario para sugerir nuevas fuentes**.

### Apartado visual

**[ACCIÓN]** Mostrar cada detalle mientras se nombra.

- **Modo claro y oscuro**, con el botón del encabezado.
- **Búsqueda rápida con `Ctrl + K`**: escriban "remesas" o "RANKX" y llegan directo.
- **Menú con selección en azul eléctrico** y un menú adaptado al celular: la página funciona en el móvil.
- **Identidad de la UIFCE**: los colores, el logo y nuestro asistente, **UIFCITO**, que acompaña la presentación.
- **Gráficos interactivos** (ECharts) en todos los dashboards, con tooltip y leyenda que se puede activar o desactivar.
- Es un **sitio estático**: no necesita instalar nada ni crear cuenta. Se abre en el navegador y los archivos se descargan directamente desde cada librería.

---

## 8. Cierre de sesión (⏱ 50–60 min)

Para cerrar, me quedo con tres ideas:

1. **Los datos de Colombia existen, son abiertos y son buenos**, pero hay que saber dónde buscarlos y leer su letra pequeña: fecha de consulta, unidad, si la cifra es provisional.
2. **El trabajo más importante pasa antes del gráfico:** normalizar, tipar bien y armar un modelo estrella. Un buen modelo hace que el DAX sea sencillo.
3. **DAX es contexto:** la misma medida responde muchas preguntas según el filtro. Y cada resultado se debe poder verificar.

Todo el material (datos crudos y normalizados, las 125 medidas, la guía y los laboratorios) queda disponible en la página para que lo usen en sus clases y trabajos.

**[PREGUNTA AL PÚBLICO]** ¿Qué datos les gustaría ver en el banco? ¿Hay alguna fuente o tema de sus materias que no hayamos incluido? Pueden sugerirlo en el formulario de la sección Microtaller.

Abrimos el espacio de preguntas.

*(Preguntas del público.)*

Muchas gracias por su tiempo. Cualquier inquietud pueden escribir a la UIFCE al correo **uniic_bog@unal.edu.co**. ¡Que tengan una buena tarde!

---

## Anexo · Preguntas que pueden salir y cómo responderlas

- **"¿Por qué Power BI y no solo Excel?"** Excel sirve para explorar, pero Power BI permite modelos con varias tablas relacionadas y medidas que se recalculan con cada filtro. Además, Power Query es el mismo en los dos: lo que aprendan de limpieza sirve en ambos.
- **"¿Las cifras de la página son definitivas?"** No. Son una fotografía a la fecha de consulta (por ejemplo, 20-nov-2026 para el DANE). Las entidades revisan sus cifras; por eso cada librería documenta su fecha de consulta y el estado de la cifra.
- **"¿Puedo usar esto en un trabajo?"** Sí, citando la fuente original (DANE, Banco de la República, etc.) y la fecha de consulta.
- **"¿Necesito saber programar?"** No para lo que vimos: Power Query y DAX se aprenden con práctica. Python es un plus para automatizar la descarga y validar resultados.
- **"¿Por qué la fecha va el 31 de diciembre?"** Para que las funciones de inteligencia de tiempo (`SAMEPERIODLASTYEAR`, `DATESINPERIOD`) encuentren el período anterior en la tabla calendario.

## Lista de preparación antes de la charla

- [ ] Página abierta en `#/inicio` (local con `python -m http.server 8765` o en GitHub Pages).
- [ ] Power BI Desktop con `Laboratorios DAX/Laboratorio_2_Libreria_DAX/Laboratorio2_DAX.pbix` abierto.
- [ ] Los dos Excel de la librería 01 (crudo y normalizado) abiertos en pestañas.
- [ ] Probar el modo oscuro y `Ctrl + K` antes de empezar.
- [ ] Cronómetro visible para respetar los tiempos.
