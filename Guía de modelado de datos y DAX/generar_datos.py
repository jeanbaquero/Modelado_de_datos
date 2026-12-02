"""
Generador de datos ILUSTRATIVOS para el modelo de prueba de la guía FCE.

IMPORTANTE: los datos NO provienen del DANE ni de ninguna entidad oficial.
Son sintéticos y deterministas (sin azar): al ejecutar el script siempre se
obtienen exactamente los mismos archivos y los mismos valores de control.

Uso:  python3 generar_datos.py [carpeta_salida]
Salida: 6 CSV (UTF-8, separador coma, punto decimal) + valores_control.txt
"""
import sys
from pathlib import Path
import pandas as pd

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent
OUT.mkdir(parents=True, exist_ok=True)

MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
         "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]

# ---------------------------------------------------------------- calendario
fechas = pd.date_range("2023-01-01", "2025-12-31", freq="D")
cal = pd.DataFrame({"fecha": fechas})
cal["anio"] = cal.fecha.dt.year
cal["mes_num"] = cal.fecha.dt.month
cal["mes_nombre"] = cal.mes_num.map(lambda m: MESES[m - 1])
cal["anio_mes"] = cal.fecha.dt.strftime("%Y-%m")
cal["trimestre_num"] = cal.fecha.dt.quarter
cal["trimestre"] = "T" + cal.trimestre_num.astype(str)
cal["dia_semana_num"] = cal.fecha.dt.dayofweek + 1  # 1 = lunes
cal["dia_semana"] = cal.dia_semana_num.map(lambda d: DIAS[d - 1])
cal["fecha"] = cal.fecha.dt.strftime("%Y-%m-%d")
cal.to_csv(OUT / "dim_calendario.csv", index=False, encoding="utf-8")

# ------------------------------------------------------------- departamentos
dep = pd.DataFrame({
    "cod_departamento": ["05", "11", "76"],          # texto: conserva el cero
    "departamento": ["Antioquia", "Bogotá D.C.", "Valle del Cauca"],
    "region": ["Andina", "Andina", "Pacífica"],
})
dep.to_csv(OUT / "dim_departamento.csv", index=False, encoding="utf-8")

# -------------------------------------------------------------------- rubros
rub = pd.DataFrame({
    "cod_rubro": ["R01", "R02", "R03", "R04"],
    "rubro": ["Impuestos propios", "Transferencias recibidas",
              "Funcionamiento", "Inversión"],
    "tipo_rubro": ["Ingreso", "Ingreso", "Gasto", "Gasto"],
})
rub.to_csv(OUT / "dim_rubro.csv", index=False, encoding="utf-8")

# ----------------------------------------------- hecho: finanzas públicas
# Valores en millones de pesos (COP) ficticios. Grano: mes x departamento x rubro.
BASE_DEP = {"05": 1.0, "11": 1.6, "76": 0.8}
BASE_RUB = {"R01": 4000, "R02": 3000, "R03": 3000, "R04": 3300}
rows = []
for t, f in enumerate(pd.date_range("2023-01-01", "2025-12-01", freq="MS")):
    m = f.month
    for c in dep.cod_departamento:
        for r in rub.cod_rubro:
            crec = 1 + 0.008 * t
            estac = 1.0
            if r == "R04":
                estac = 1.5 if m in (11, 12) else (0.7 if m in (1, 2) else 1.0)
            if r == "R01" and m in (4, 5):
                estac = 1.3
            # en 2025 el gasto de inversión crece más rápido -> meses con déficit
            if r == "R04" and f.year == 2025:
                crec *= 1.12
            val = round(BASE_RUB[r] * BASE_DEP[c] * crec * estac)
            rows.append((f.strftime("%Y-%m-%d"), c, r, val))
ff = pd.DataFrame(rows, columns=["fecha", "cod_departamento", "cod_rubro",
                                 "valor_millones_cop"])
ff.to_csv(OUT / "fact_finanzas_publicas.csv", index=False, encoding="utf-8")

# ------------------------------------------------- hecho: mercado laboral
# Grano: mes x departamento. Personas (unidades), ficticias.
BASE_PEA = {"05": 3_300_000, "11": 4_600_000, "76": 2_300_000}
TASA_BASE = {"05": 0.100, "11": 0.105, "76": 0.115}
lab = []
for t, f in enumerate(pd.date_range("2023-01-01", "2025-12-01", freq="MS")):
    for c in dep.cod_departamento:
        pea = round(BASE_PEA[c] * (1 + 0.002 * t))
        tasa = TASA_BASE[c] - 0.0008 * t + (0.006 if f.month in (1, 2) else 0)
        desoc = round(pea * tasa)
        lab.append((f.strftime("%Y-%m-%d"), c, pea - desoc, desoc))
fl = pd.DataFrame(lab, columns=["fecha", "cod_departamento",
                                "poblacion_ocupada", "poblacion_desocupada"])
fl.to_csv(OUT / "fact_mercado_laboral.csv", index=False, encoding="utf-8")

# ------------------------------------------------------------- hecho: IPC
# Índice nacional ficticio, base 2023-01 = 100. Grano: mes. Variaciones
# mensuales (%) deterministas, decrecientes en el tiempo.
var_pct = ([1.0, 1.1, 0.9, 0.9, 0.8, 0.7, 0.7, 0.6, 0.6, 0.5, 0.5, 0.6] +
           [0.9, 0.8, 0.6, 0.6, 0.5, 0.5, 0.4, 0.4, 0.4, 0.3, 0.3, 0.4] +
           [0.5, 0.4, 0.4, 0.3, 0.3, 0.3, 0.3, 0.3, 0.2, 0.2, 0.2, 0.3])
idx, ipc = 100.0, []
for t, f in enumerate(pd.date_range("2023-01-01", "2025-12-01", freq="MS")):
    if t > 0:
        idx = idx * (1 + var_pct[t] / 100)
    ipc.append((f.strftime("%Y-%m-%d"), round(idx, 4)))
fi = pd.DataFrame(ipc, columns=["fecha", "indice_ipc"])
fi.to_csv(OUT / "fact_ipc.csv", index=False, encoding="utf-8")

# =================================================== VALORES DE CONTROL
L = []
def p(s=""):
    L.append(s)
    print(s)

x = ff.merge(rub, on="cod_rubro").merge(dep, on="cod_departamento")
x["fecha"] = pd.to_datetime(x.fecha)
x["anio"] = x.fecha.dt.year
x["mes"] = x.fecha.dt.month

p("# VALORES DE CONTROL (calculados con pandas, NO con Power BI)")
p(f"Filas: calendario={len(cal)}, departamentos={len(dep)}, rubros={len(rub)}, "
  f"finanzas={len(ff)}, laboral={len(fl)}, ipc={len(fi)}")
p(f"Suma total valor_millones_cop (todas las filas) = {ff.valor_millones_cop.sum():,}")

p("\n## Ingresos, gastos y balance por año (millones COP, todos los departamentos)")
tp = x.pivot_table(index="anio", columns="tipo_rubro", values="valor_millones_cop",
                   aggfunc="sum")
tp["Balance"] = tp["Ingreso"] - tp["Gasto"]
for a, r in tp.iterrows():
    p(f"{a}: Ingreso={int(r.Ingreso):,}  Gasto={int(r.Gasto):,}  Balance={int(r.Balance):,}")

p("\n## Ingresos 2025 por departamento")
for k, v in x[(x.anio == 2025) & (x.tipo_rubro == "Ingreso")].groupby("departamento").valor_millones_cop.sum().items():
    p(f"{k}: {int(v):,}")

p("\n## Ingresos por rubro 2025")
for k, v in x[(x.anio == 2025) & (x.tipo_rubro == "Ingreso")].groupby("rubro").valor_millones_cop.sum().items():
    p(f"{k}: {int(v):,}")

p("\n## Peso del gasto de inversión en el gasto total, 2025")
g25 = x[(x.anio == 2025) & (x.tipo_rubro == "Gasto")]
inv = g25[g25.cod_rubro == "R04"].valor_millones_cop.sum()
p(f"Inversión={int(inv):,} / Gasto={int(g25.valor_millones_cop.sum()):,} = {inv / g25.valor_millones_cop.sum():.6f}")

# balance mensual (todos los departamentos)
bm = x.assign(s=x.valor_millones_cop.where(x.tipo_rubro == "Ingreso", -x.valor_millones_cop)) \
      .groupby(["anio", "mes"]).s.sum()
p("\n## Balance mensual 2025 (Ingreso - Gasto), todos los departamentos")
for (a, m), v in bm[2025].items() if False else [((2025, m), bm[(2025, m)]) for m in range(1, 13)]:
    p(f"2025-{m:02d}: {int(v):,}")
p(f"Meses 2025 con balance > 0: {int((bm[2025] > 0).sum())}")
p(f"Meses 2025 con balance < 0: {int((bm[2025] < 0).sum())}")

# ingresos acumulados año a la fecha (YTD) a marzo 2025 y a diciembre 2025
ing = x[x.tipo_rubro == "Ingreso"].groupby("fecha").valor_millones_cop.sum()
p("\n## Ingresos totales mensuales (millones COP)")
for f in pd.to_datetime(["2025-01-01", "2025-02-01", "2025-03-01", "2025-04-01", "2024-03-01", "2024-04-01"]):
    p(f"{f:%Y-%m}: {int(ing[f]):,}")
ytd_mar25 = ing[(ing.index >= "2025-01-01") & (ing.index <= "2025-03-01")].sum()
ytd_dec25 = ing[(ing.index >= "2025-01-01") & (ing.index <= "2025-12-01")].sum()
p(f"Ingresos YTD a 2025-03: {int(ytd_mar25):,}")
p(f"Ingresos YTD a 2025-12: {int(ytd_dec25):,}")

mar25, mar24, feb25 = ing[pd.Timestamp("2025-03-01")], ing[pd.Timestamp("2024-03-01")], ing[pd.Timestamp("2025-02-01")]
p("\n## Variaciones de ingresos, marzo 2025")
p(f"Mes anterior (feb 2025): {int(feb25):,}  -> Var. absoluta MoM = {int(mar25 - feb25):,}  Var. % MoM = {(mar25 / feb25 - 1):.6f}")
p(f"Mismo mes año anterior (mar 2024): {int(mar24):,}  -> Var. absoluta YoY = {int(mar25 - mar24):,}  Var. % YoY = {(mar25 / mar24 - 1):.6f}")

p("\n## Contraste DATEADD vs PARALLELPERIOD (ingresos, selección = enero-febrero 2025)")
sel = ing[(ing.index >= "2025-01-01") & (ing.index <= "2025-02-01")].sum()
dateadd_q = ing[(ing.index >= "2024-10-01") & (ing.index <= "2024-11-01")].sum()
parallel_q = ing[(ing.index >= "2024-10-01") & (ing.index <= "2024-12-01")].sum()
p(f"Selección ene-feb 2025: {int(sel):,}")
p(f"DATEADD(-1, QUARTER)        -> oct-nov 2024: {int(dateadd_q):,}")
p(f"PARALLELPERIOD(-1, QUARTER) -> oct-dic 2024: {int(parallel_q):,}")

# mercado laboral
lb = fl.copy()
lb["fecha"] = pd.to_datetime(lb.fecha)
lb["anio"] = lb.fecha.dt.year
lb["pea"] = lb.poblacion_ocupada + lb.poblacion_desocupada
p("\n## Tasa de desempleo = desocupados / PEA (razón de sumas)")
for a in (2023, 2024, 2025):
    s = lb[lb.anio == a]
    p(f"{a} nacional (3 deptos): {s.poblacion_desocupada.sum() / s.pea.sum():.6f}")
s = lb[lb.anio == 2025]
for c, nm in zip(dep.cod_departamento, dep.departamento):
    q = s[s.cod_departamento == c]
    p(f"2025 {nm}: {q.poblacion_desocupada.sum() / q.pea.sum():.6f}")
p("Promedio simple de tasas mensuales 2025 (NO es la tasa del año, ejemplo de error):")
tm = lb.assign(t=lb.poblacion_desocupada / lb.pea)
p(f"  promedio de 36 tasas departamento-mes de 2025 (36 filas) = {tm[tm.anio == 2025].t.mean():.6f}")
dic25 = lb[lb.fecha == "2025-12-01"]
p(f"Dic 2025 desocupados (suma 3 deptos) = {int(dic25.poblacion_desocupada.sum()):,}; PEA = {int(dic25.pea.sum()):,}; tasa = {dic25.poblacion_desocupada.sum() / dic25.pea.sum():.6f}")
p(f"Departamentos con datos en 2025 (DISTINCTCOUNT) = {s.cod_departamento.nunique()}")

# IPC
fi2 = fi.copy()
fi2["fecha"] = pd.to_datetime(fi2.fecha)
ix = fi2.set_index("fecha").indice_ipc
p("\n## IPC (índice ficticio, base 2023-01 = 100)")
for f in ["2023-01-01", "2023-12-01", "2024-12-01", "2025-03-01", "2024-03-01", "2025-12-01"]:
    p(f"{f[:7]}: {ix[pd.Timestamp(f)]:.4f}")
p(f"Inflación anual dic 2024 / dic 2023 - 1 = {ix[pd.Timestamp('2024-12-01')] / ix[pd.Timestamp('2023-12-01')] - 1:.6f}")
p(f"Inflación anual dic 2025 / dic 2024 - 1 = {ix[pd.Timestamp('2025-12-01')] / ix[pd.Timestamp('2024-12-01')] - 1:.6f}")
p(f"Inflación anual mar 2025 / mar 2024 - 1 = {ix[pd.Timestamp('2025-03-01')] / ix[pd.Timestamp('2024-03-01')] - 1:.6f}")
p(f"Inflación mensual mar 2025 / feb 2025 - 1 = {ix[pd.Timestamp('2025-03-01')] / ix[pd.Timestamp('2025-02-01')] - 1:.6f}")
p("Inflación anual en cualquier mes de 2023: VACÍA (BLANK) porque no existe IPC de 2022 en el modelo.")
p("Trampa BLANK-1: si el IPC del año anterior es BLANK y se calcula IPC/IPC_anterior-1 con '/', el resultado es error/infinito; con DIVIDE es BLANK.")
p("Ingresos reales 2025 (ingreso nominal anual / (IPC dic 2025 / 100)): "
  f"{ytd_dec25 / (ix[pd.Timestamp('2025-12-01')] / 100):,.2f}")

(OUT / "valores_control.txt").write_text("\n".join(L) + "\n", encoding="utf-8")
