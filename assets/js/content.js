/* Contenido editorial del proyecto (fuente: Presentación final, Mapeo de fuentes y Guía de modelado).
   Para actualizar porcentajes de avance, edite FCE.content.cortes y FCE.content.actividades. */
window.FCE = window.FCE || {};
FCE.content = {
  proyecto: {
    titulo: 'Modelado de Datos – Banco de datos abiertos de Colombia para la docencia de la FCE',
    periodo: '2026-II',
    unidad: 'Unidad de Informática – UIFCE · Facultad de Ciencias Económicas · Universidad Nacional de Colombia',
    descripcion: 'Construir una metodología organizada y reproducible para consultar, limpiar, modelar y analizar datos abiertos de Colombia (con fuentes internacionales complementarias cuando aportan valor), fortaleciendo la enseñanza de Power BI, Excel, Power Query y Python.',
    herramientas: ['Power BI', 'Excel', 'Power Query', 'DAX', 'Python'],
    avance: 55,
    avanceNota: 'Grado de cumplimiento reportado en la presentación final del proyecto.',
    objetivoGeneral: 'Desarrollar un conjunto integrado de recursos para el modelado y reporte de datos públicos colombianos, que fortalezca la enseñanza de herramientas de análisis y aporte al aprendizaje.',
    objetivos: [
      { t: 'Mapear y evaluar', d: 'Mapear y evaluar las fuentes de datos abiertos relacionadas con los temarios de la facultad.', link: '#/fuentes', cta: 'Ver mapeo de fuentes' },
      { t: 'Sustentar', d: 'Sustentar conceptualmente el proyecto mediante una investigación de referencia sobre modelado de datos y DAX.', link: '#/guia', cta: 'Abrir la guía' },
      { t: 'Construir', d: 'Construir una librería funcional con las medidas DAX y los datos utilizados.', link: '#/dax-lab', cta: 'Explorar el DAX Lab' },
      { t: 'Socializar', d: 'Realizar las bases del microtaller donde se expliquen los resultados del proyecto.', link: '#/microtaller', cta: 'Ver microtaller' }
    ],
    publico: [
      { t: 'Profesores', d: 'Datasets curados y listos para clase, con fichas de uso y medidas probadas para ejemplos reproducibles.', icon: 'teach', img: 'assets/img/publico-profesores.jpg', alt: 'Salón de clase de la Facultad de Ciencias Económicas' },
      { t: 'Estudiantes', d: 'Datos reales de Colombia para practicar Power Query, modelado estrella y DAX con resultados esperados verificables.', icon: 'student', img: 'assets/img/publico-estudiantes.jpg', alt: 'Estudiantes entrando al edificio de la Facultad de Ciencias Económicas' },
      { t: 'Monitores y equipo UIFCE', d: 'Guía autocontenida, laboratorios con solución y lista de verificación para acompañar los cursos de la FCE.', icon: 'monitor', img: 'assets/img/publico-monitores.jpg', alt: 'Monitores y equipo de la UIFCE en un auditorio' }
    ],
    equipo: [
      { n: 'Cesar Steven Diaz Suarez', r: 'Monitor Máster', i: 'CD' },
      { n: 'Jean Carlos Baquero Garcia', r: 'Monitor Junior', i: 'JB' }
    ],
    contacto: { correo: 'uniic_bog@unal.edu.co', tel: '316 5000 ext. 12301' }
  },

  cortes: [
    { n: 1, meses: 'Agosto – Septiembre', estado: 'Cumplido', pct: 100,
      pedia: ['Mapeo de fuentes de datos abiertos de Colombia relevantes para la FCE (DANE, Banco de la República, datos.gov.co, entre otras), con evaluación de calidad y vigencia.',
        'Investigación de referencia sobre modelado de datos y DAX (documentación, buenas prácticas) que sustentará la guía.',
        'Estructura propuesta: esquema de modelado, categorías del banco de datasets, convención de nombres e índice de la guía a producir.'],
      criterios: ['11 fuentes con ficha técnica de 16 criterios', 'Escala de calidad y vigencia (1 a 5) en 8 criterios', 'Convención de nombres y esquema estrella definidos'],
      evidencia: [{ t: 'Mapeo de fuentes (.docx)', href: 'Mapeo de fuentes/Mapeo_de_fuentes.docx' }] },
    { n: 2, meses: 'Septiembre – Octubre', estado: 'Cumplido', pct: 100,
      pedia: ['Guía de modelado de datos y DAX terminada: medidas, columnas calculadas y funciones de time intelligence, con ejemplos reproducibles.',
        'Primeras 4–5 medidas de la librería DAX, documentadas y probadas sobre un modelo de prueba.',
        '3–4 datasets curados (versión cruda + limpia + diccionario de datos + ficha de uso), según las fuentes priorizadas en el Corte 1.'],
      criterios: ['Guía con secciones A–F y lista de verificación', '5 medidas base con valores de control (Python)', 'Datasets con versión cruda y normalizada'],
      evidencia: [{ t: 'Guía de modelado y DAX (.docx)', href: 'Guía de modelado de datos y DAX/Guía de modelado de datos y DAX.docx' }, { t: 'Script generar_datos.py', href: 'Guía de modelado de datos y DAX/generar_datos.py' }] },
    { n: 3, meses: 'Octubre – Noviembre', estado: 'En curso', pct: 60,
      pedia: ['3 laboratorios prácticos: modelo estrella, seguridad a nivel de fila (RLS) y optimización de performance, cada uno con enunciado, solución y notas.',
        'Librería de 10 medidas DAX reutilizables para reportes financieros/comerciales, documentada.',
        'Banco de datasets ampliado, en camino a los 8–12 definidos en el Corte 1.'],
      criterios: ['3 laboratorios con solución', '10 medidas DAX documentadas', '8–12 datasets en el banco'],
      evidencia: [{ t: 'Laboratorios DAX', href: '#/laboratorios', internal: true }, { t: 'Librerías DAX FCE', href: '#/dax-lab', internal: true }] },
    { n: 4, meses: 'Noviembre – Diciembre', estado: 'Pendiente', pct: 15,
      pedia: ['Caso de estudio: dashboard ejecutivo integrando datos de ventas y finanzas.',
        'Microtaller "Dónde están los datos de Colombia y cómo usarlos" y socialización con los monitores instructores (diapositivas + guion + dictarlo).'],
      criterios: ['Dashboard ejecutivo integrado', 'Microtaller dictado con diapositivas y guion'],
      evidencia: [{ t: 'Bases del microtaller', href: '#/microtaller', internal: true }] }
  ],

  actividades: [
    { t: 'Mapeo de fuentes de datos', pct: 100, estado: 'Finalizada' },
    { t: 'Guía de modelado de datos y DAX', pct: 100, estado: 'Finalizada' },
    { t: 'Medidas de la librería DAX', pct: 60, estado: 'En proceso' },
    { t: 'Banco de datasets', pct: 55, estado: 'En proceso' },
    { t: 'Caso de estudio', pct: 15, estado: 'No realizado' },
    { t: 'Microtaller', pct: 0, estado: 'No realizado' }
  ],

  pipeline: [
    { t: 'Consultar', d: 'Ubicar la fuente oficial, verificar licencia, fecha de consulta y canal (API SODA, SDMX, REST o descarga).', tools: ['datos.gov.co API', 'SDMX', 'Excel'], out: 'Ficha verificada de la fuente',
      videos: [{ id: '3_gDE1TEzp4', s: 15, e: 45, t: '¿Qué son los datos abiertos?', c: 'Datos Abiertos Colombia', d: '3:33' },
        { id: 'fpypbnwkDVs', s: 20, e: 50, t: 'Descargar un archivo de datos.gov.co', c: 'Elkin Sánchez Cuadro', d: '2:47' }] },
    { t: 'Limpiar', d: 'Renombrar a snake_case, despivotar tablas anchas, llevar fechas al último día del período y tipar columnas.', tools: ['Power Query', 'Python (pandas)'], out: 'Archivo _1_crudo y _2_normalizado',
      videos: [{ id: 'C47X8Vr74lo', s: 40, e: 70, t: 'Preparando datos en Power Query', c: 'El Tío Tech', d: '7:50' },
        { id: 'dlgvNOPumCA', s: 60, e: 90, t: 'Anular dinamización de columnas (Unpivot)', c: 'EXCELeINFO', d: '9:42' }] },
    { t: 'Modelar', d: 'Esquema estrella: una tabla de hechos con grano declarado, dimensiones planas y calendario continuo marcado como tabla de fechas.', tools: ['Power BI Desktop'], out: 'Modelo estrella + diccionario',
      videos: [{ id: 'RLIORzfMlOU', s: 60, e: 90, t: 'Estructura tus datos: modelo en estrella', c: 'datdata', d: '21:26' },
        { id: 'FcNCxP5tUao', s: 15, e: 45, t: '¿Qué es el esquema estrella en Power BI?', c: 'Sara Rodriguez', d: '3:35' }] },
    { t: 'Medir', d: '10 medidas DAX reutilizables por dataset (total, promedio, variación, YTD, participación, ranking, TCAC…), cada una con ficha de 16 campos.', tools: ['DAX'], out: 'Librería DAX con resultados esperados',
      videos: [{ id: 'rKNZORA8IPU', s: 40, e: 70, t: 'Qué son y cómo crear medidas DAX', c: 'EXCELeINFO', d: '8:00' },
        { id: 'kYF-Fhv6LRk', s: 40, e: 70, t: 'Cómo utilizar la función CALCULATE', c: 'Sandielly Ortega', d: '7:51' }] },
    { t: 'Validar y enseñar', d: 'Resultados recalculados de forma independiente (pandas y SQLite) y llevados a laboratorios, guía y microtaller.', tools: ['pandas', 'SQLite', 'Power BI'], out: 'Laboratorios y material de clase',
      videos: [{ id: 'SvGquY0-uxs', s: 40, e: 70, t: 'Evaluar medidas DAX desde la vista de consultas', c: 'datdata', d: '9:36' },
        { id: 'bGnD1Ki7j-g', s: 120, e: 150, t: 'Limpieza de datos con Python y pandas', c: 'Codificando Bits', d: '33:48' }] }
  ],

  /* ------------ Mapeo de fuentes (Entregable 1) ------------ */
  criterios: ['Exactitud', 'Completitud', 'Consistencia', 'Actualidad', 'Accesibilidad', 'Documentación', 'Integración', 'Relevancia FCE'],
  fuentes: [
    { id: 'dane', nombre: 'DANE', largo: 'Departamento Administrativo Nacional de Estadística', ambito: 'Nacional', url: 'https://www.dane.gov.co',
      tipo: 'Microdatos de encuestas y censos, cuentas nacionales, indicadores económicos, sociales y demográficos.',
      temas: ['PIB', 'Mercado laboral (GEIH)', 'IPC', 'Pobreza', 'Comercio exterior', 'Censo'],
      formatos: 'CSV, TXT, SAV', frecuencia: 'Mensual / trimestral / anual', api: 'Parcial (vía datos.gov.co)', integracion: 'Media-alta', relevancia: 'Muy alta',
      scores: [4, 4, 4, 4, 4, 5, 3.5, 5],
      limitaciones: 'Algunos microdatos requieren solicitud formal o salas de procesamiento especializado por confidencialidad estadística.',
      libs: ['dane-pib', 'dane-omc'] },
    { id: 'banrep', nombre: 'Banco de la República', largo: 'Banco central de Colombia', ambito: 'Nacional', url: 'https://www.banrep.gov.co/es/estadisticas-economicas',
      tipo: 'Series macroeconómicas y financieras: agregados monetarios, precios, PIB, reservas, TRM, sector externo y tasas de interés.',
      temas: ['TRM', 'Tasas de interés', 'Balanza de pagos', 'Inflación', 'Remesas'],
      formatos: 'XLS/XLSX, HTML', frecuencia: 'Diaria / mensual / trimestral', api: 'No identificada', integracion: 'Media (Power Query web)', relevancia: 'Muy alta',
      scores: [5, 4, 5, 4, 4, 5, 3, 5],
      limitaciones: 'Sin API formal: la actualización de modelos requiere descarga manual o consultas web frágiles ante cambios del sitio.',
      libs: ['banrep-remesas'] },
    { id: 'datosgov', nombre: 'datos.gov.co', largo: 'Portal de Datos Abiertos del Estado Colombiano (MinTIC)', ambito: 'Nacional', url: 'https://www.datos.gov.co',
      tipo: 'Catálogo federado de cientos de entidades: contratación pública (SECOP), SIGEP, estadísticas sectoriales.',
      temas: ['Contratación pública', 'Comercio', 'Empleo', 'Precios', 'Transversal'],
      formatos: 'CSV, JSON, XLSX, XML', frecuencia: 'Variable por dataset', api: 'Sí (API SODA)', integracion: 'Alta', relevancia: 'Muy alta',
      scores: [3.5, 3, 3, 3, 5, 3, 5, 5],
      limitaciones: 'Calidad heterogénea según la entidad publicadora; algunos conjuntos quedan desactualizados.',
      libs: ['secop', 'mincit', 'sfc'] },
    { id: 'dnp', nombre: 'DNP – TerriData', largo: 'Sistema de Estadísticas Territoriales', ambito: 'Nacional', url: 'https://terridata.dnp.gov.co',
      tipo: 'Indicadores territoriales estandarizados en 11–13 dimensiones del bienestar a nivel municipal, departamental y regional.',
      temas: ['Economía regional', 'Finanzas territoriales', 'Pobreza', 'Mercado laboral regional'],
      formatos: 'Excel, PDF, visor web', frecuencia: 'Anual (mayoría)', api: 'No identificada', integracion: 'Media', relevancia: 'Alta',
      scores: [3.5, 4, 3, 3, 4, 4, 3, 5],
      limitaciones: 'Agregador secundario: hereda rezagos y limitaciones de las fuentes primarias.',
      libs: ['terridata'] },
    { id: 'minhacienda', nombre: 'Min. Hacienda', largo: 'Ministerio de Hacienda y Crédito Público', ambito: 'Nacional', url: 'https://www.minhacienda.gov.co',
      tipo: 'Proyecciones macro y fiscales (MFMP), balance fiscal y deuda pública.',
      temas: ['Finanzas públicas', 'Regla fiscal', 'Deuda pública', 'Presupuesto'],
      formatos: 'PDF, Excel', frecuencia: 'Anual (MFMP) / trimestral', api: 'No aplica (documento)', integracion: 'Baja-media', relevancia: 'Muy alta',
      scores: [4, 3, 3, 5, 4, 3, 2, 5],
      limitaciones: 'Formato predominantemente narrativo/PDF; proyecciones sujetas a revisión.',
      libs: ['minhacienda'] },
    { id: 'sfc', nombre: 'Superfinanciera', largo: 'Superintendencia Financiera de Colombia', ambito: 'Nacional', url: 'https://www.superfinanciera.gov.co',
      tipo: 'Estadística consolidada de entidades vigiladas, estados financieros NIIF, tasas de interés y desembolsos.',
      temas: ['Sistema financiero', 'Tasas activas', 'Seguros', 'Pensiones'],
      formatos: 'Excel, PDF', frecuencia: 'Semestral / semanal', api: 'No identificada', integracion: 'Media', relevancia: 'Muy alta',
      scores: [4, 4, 3, 4, 4, 3, 3, 5],
      limitaciones: 'Formatos poco estandarizados entre períodos; ausencia de API propia.',
      libs: ['sfc'] },
    { id: 'dian', nombre: 'DIAN', largo: 'Dirección de Impuestos y Aduanas Nacionales', ambito: 'Nacional', url: 'https://www.dian.gov.co',
      tipo: 'Comercio exterior, recaudo tributario y tributos aduaneros, con cifras preliminares y provisionales.',
      temas: ['Recaudo', 'Comercio exterior', 'IVA', 'Aranceles'],
      formatos: 'Tablero BI, Excel/CSV', frecuencia: 'Mensual / semanal', api: 'No identificada', integracion: 'Media', relevancia: 'Alta',
      scores: [4, 4, 4, 4, 4, 4, 3, 5],
      limitaciones: 'Cifras preliminares sujetas a revisión; rezago de hasta dos meses.',
      libs: ['dian'] },
    { id: 'bm', nombre: 'Banco Mundial', largo: 'World Bank Open Data', ambito: 'Internacional', url: 'https://data.worldbank.org',
      tipo: 'Indicadores de desarrollo económico y social para casi todos los países (≈16.000 series).',
      temas: ['PIB', 'Población', 'Pobreza', 'Comercio', 'Energía'],
      formatos: 'CSV, XML, XLSX', frecuencia: 'Trimestral', api: 'Sí (API REST)', integracion: 'Muy alta', relevancia: 'Muy alta',
      scores: [5, 5, 4, 4, 5, 5, 5, 5],
      limitaciones: 'Datos de Colombia derivados de fuentes nacionales; pueden diferir metodológicamente.',
      libs: ['bm'] },
    { id: 'fmi', nombre: 'FMI', largo: 'Fondo Monetario Internacional – IMF Data / WEO', ambito: 'Internacional', url: 'https://data.imf.org',
      tipo: 'Balanza de pagos, finanzas públicas, estadísticas monetarias y proyecciones del World Economic Outlook.',
      temas: ['Cuenta corriente', 'Crecimiento', 'Inflación', 'Deuda'],
      formatos: 'XLSX, XLS, CSV', frecuencia: 'Semestral (WEO)', api: 'Sí (API SDMX)', integracion: 'Alta', relevancia: 'Alta',
      scores: [5, 4, 4, 4, 4, 5, 4, 4],
      limitaciones: 'SDMX con mayor curva de aprendizaje; códigos de clasificación específicos.',
      libs: ['fmi'] },
    { id: 'cepal', nombre: 'CEPALSTAT', largo: 'Comisión Económica para América Latina y el Caribe', ambito: 'Internacional', url: 'https://statistics.cepal.org',
      tipo: 'Estadísticas económicas, sociales y ambientales de 33 Estados miembros de América Latina y el Caribe.',
      temas: ['IED', 'Pobreza', 'Comercio intrarregional', 'ODS'],
      formatos: 'XML, JSON, XLSX', frecuencia: 'Variable', api: 'Sí (SDMX, parcial)', integracion: 'Media-alta', relevancia: 'Alta',
      scores: [4, 4, 4, 3.5, 4, 4, 3, 4],
      limitaciones: 'Documentación técnica menos homogénea; series históricas menos profundas.',
      libs: ['cepal'] },
    { id: 'ocde', nombre: 'OCDE', largo: 'OECD Data Explorer', ambito: 'Internacional', url: 'https://data-explorer.oecd.org',
      tipo: 'Indicadores económicos, de empleo, educación y finanzas de países miembros (Colombia desde 2020).',
      temas: ['Cuentas nacionales', 'Empleo', 'Salarios', 'Finanzas públicas'],
      formatos: 'CSV, Excel', frecuencia: 'Variable', api: 'Sí (API SDMX)', integracion: 'Alta', relevancia: 'Alta',
      scores: [5, 4, 5, 4, 4, 5, 4, 4],
      limitaciones: 'Cobertura histórica para Colombia menor por su ingreso reciente (2020).',
      libs: ['ocde'] }
  ],

  /* ------------ Guía de modelado ------------ */
  guia: [
    { l: 'A', t: 'Fundamentos de modelado', items: [
      ['Hechos y dimensiones', 'Si la columna se usa para agrupar o filtrar, va en una dimensión; si se usa para calcular, va en un hecho.'],
      ['Esquema estrella', 'Microsoft recomienda el esquema estrella como diseño objetivo en Power BI: un hecho rodeado de dimensiones planas.'],
      ['Granularidad', 'Escriba el grano en una frase antes de construir: "una fila = un rubro de un departamento en un mes". Mezclar granos duplica totales.'],
      ['Claves', 'Códigos con ceros a la izquierda (05) se importan como texto; si se vuelven número (5) la relación no cruza.'],
      ['Relaciones', 'Por defecto 1:* de la dimensión al hecho, filtro en una sola dirección; el bidireccional puede ser ambiguo y lento.'],
      ['Tabla calendario', 'Fechas únicas, continuas, años completos, marcada como tabla de fechas y con "Fecha y hora automáticas" desactivada.']
    ] },
    { l: 'B', t: 'Modelo de prueba', items: [
      ['Caso de uso', 'Finanzas públicas de 3 departamentos (sintético), mercado laboral e IPC ficticio, 2023–2025.'],
      ['Tablas', 'dim_calendario (1.096), dim_departamento (3), dim_rubro (4), fact_finanzas_publicas (432), fact_mercado_laboral (108), fact_ipc (36).'],
      ['Validación', 'Los valores esperados se calculan con Python (pandas) en generar_datos.py, no con Power BI.']
    ] },
    { l: 'C', t: 'Medidas DAX', items: [
      ['Medida vs. columna', 'Si el resultado debe cambiar al filtrar (un total, una tasa) es una medida; si es un atributo para agrupar, es una columna calculada.'],
      ['Contextos', 'Contexto de filtro: segmentaciones, ejes y argumentos de CALCULATE. Contexto de fila: "la fila actual" en columnas calculadas e iteradores.'],
      ['CALCULATE', 'Evalúa una expresión en un contexto de filtro modificado: añade o reemplaza filtros. Es la función más importante de DAX.'],
      ['Transición de contexto', 'Una medida evaluada en contexto de fila convierte la fila en filtros; por eso FILTER puede evaluar [Balance fiscal] mes por mes.'],
      ['VAR / RETURN', 'Guardan resultados reutilizables, hacen la fórmula legible y evitan recálculos.']
    ] },
    { l: 'D', t: 'Columnas calculadas', items: [
      ['Cuándo usarlas', 'Para atributos de la fila (categoría, etiqueta, texto extraído) que servirán para agrupar o segmentar.'],
      ['Error clásico', 'Promediar razones: el promedio de 36 tasas departamento-mes (8,41 %) no es la tasa del año (8,30 %).']
    ] },
    { l: 'E', t: 'Inteligencia de tiempo', items: [
      ['YTD', 'TOTALYTD acumula desde el 1 de enero hasta la última fecha visible: YTD a marzo 2025 = 85.680.'],
      ['Variaciones', 'SAMEPERIODLASTYEAR y DATEADD comparan contra el mismo período anterior; con DIVIDE se evita el error por cero.'],
      ['DATEADD vs PARALLELPERIOD', 'DATEADD desplaza exactamente las fechas; PARALLELPERIOD completa el período (trimestre entero).']
    ] },
    { l: 'F', t: 'Validación y solución de problemas', items: [
      ['Diagnóstico', 'Filas cargadas → tipos → relaciones → SUM simple (1.921.568) → contexto → simplificar la medida.'],
      ['Separadores', 'Desde mayo de 2020 Power BI Desktop usa separadores DAX estándar (coma y punto) aunque Windows esté en español.']
    ] }
  ],
  checklist: [
    'Las seis tablas cargaron con 1.096, 3, 4, 432, 108 y 36 filas.',
    'cod_departamento y cod_rubro son texto; fecha es Fecha en las cuatro tablas que la tienen.',
    'Existen las seis relaciones, todas 1:*, filtro único, activas.',
    'dim_calendario está marcada como tabla de fechas.',
    'Fecha y hora automáticas está desactivada.',
    'Total valor sin filtros = 1.921.568.',
    'No aparece "(En blanco)" al agrupar por departamento ni por rubro; Filas sin departamento = 0.',
    '2025: Ingresos 362.958, Gastos 344.688, Balance fiscal 18.270.',
    '2025: Tasa de desempleo 8,30 %; Meses con balance positivo = 10.',
    'Marzo de 2025: Ingresos YTD 85.680; variación mensual 190 (0,67 %); variación anual 2.284 (8,63 %).',
    'Inflación anual: diciembre de 2024 = 6,27 %; cualquier mes de 2023 = vacío.',
    'Selección enero-febrero de 2025: DATEADD = 55.786 y PARALLELPERIOD = 83.966.',
    'Las medidas están en la tabla Medidas, con formato numérico y nombres según A.7.'
  ],
  erroresComunes: [
    ['Todos los departamentos muestran el mismo total', 'No hay relación, o está inactiva', 'Vista de modelo: línea continua entre tablas'],
    ['Aparece "(En blanco)" como departamento', 'Clave del hecho sin pareja en la dimensión', 'Comparar valores de cod_departamento en ambos lados'],
    ['05 aparece como 5', 'Código importado como número', 'Cambiar el tipo a Texto en Power Query'],
    ['Una variación da −100 % en el último período', 'El período aún no tiene dato y DAX lo trata como 0', 'Limitar el visual a períodos publicados'],
    ['El total no es la suma de las filas', 'La medida no es aditiva (tasas, DISTINCTCOUNT, promedios)', 'Calcular razones de sumas, no promedios de razones'],
    ['TOTALYTD devuelve lo mismo que la medida base', 'Se usa la fecha del hecho o falta la relación', 'Usar dim_calendario[fecha]']
  ],

  /* ------------ Microtaller ------------ */
  taller: {
    titulo: '“Dónde están los datos de Colombia y cómo usarlos”',
    estado: 'Pendiente · bases en construcción',
    agenda: [
      { t: 'Panorama de datos abiertos', d: 'Qué son, licencias (CC BY-SA 4.0) y por qué importan en la docencia de economía.', min: 15 },
      { t: 'Mapa de fuentes', d: 'DANE, Banco de la República, datos.gov.co, MinHacienda, SFC, DIAN y fuentes internacionales (Banco Mundial, FMI, CEPAL, OCDE).', min: 20 },
      { t: 'De la fuente al modelo', d: 'Descarga o API, limpieza en Power Query, normalización y modelo estrella con calendario.', min: 25 },
      { t: 'Primeras medidas DAX', d: 'Total, variación anual, YTD, participación y TCAC en un dashboard; lectura de años incompletos.', min: 25 },
      { t: 'Cierre y comunidad', d: 'Cómo sugerir nuevas fuentes y reutilizar el banco en los cursos de la FCE.', min: 5 }
    ],
    dificultades: ['Encontrar datos en fuentes seguras y que tengan relación entre sí.', 'Mostrar al público la idea para su implementación en espacios académicos.', 'Lograr que la comunidad pueda sugerir fuentes y todo lo relacionado.'],
    recomendaciones: ['Priorizar fuentes con API documentada (datos.gov.co, Banco Mundial, SDMX) para ejercicios reproducibles.', 'Comparar siempre años completos: las variaciones con años parciales muestran caídas ficticias.', 'Documentar la fecha de consulta: las cifras oficiales se revisan y cada resultado es una fotografía.', 'Establecer un canal de sugerencias para que docentes y estudiantes propongan datasets.', 'Actualizar la librería, con el fin de tener nuevos datasets y datos actualizados o llevarla a nuevas versiones (realizarlo cada semestre).'],
    conclusion: 'El proyecto ya tiene una base metodológica verificable: fuentes mapeadas, una guía de modelado y DAX, y librerías de medidas probadas con datos reales de bancos abiertos. Falta ejecutar el caso de estudio, ampliar el banco con nuevas fuentes y consolidar una propuesta de valor visual para el microtaller.'
  }
};
