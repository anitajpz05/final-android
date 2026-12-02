/// <reference path="../pb_data/types.d.ts" />
// Migración 2: colecciones de tipo "view" (vistas SQL de solo lectura).
// Aquí viven todos los valores que el enunciado dice que "no se guardan, se calculan":
// peso neto, valor, vencimiento, existencia y saldo. Al calcularse en el servidor
// en cada consulta, la web y el móvil ven siempre exactamente el mismo número.
migrate((app) => {
  const NETO = "(l.peso_bruto - l.peso_recipiente)";
  const FACTOR = "(CASE l.calidad WHEN 'A' THEN 1.0 WHEN 'B' THEN 0.7 WHEN 'C' THEN 0.4 ELSE 0 END)";
  const DESPACHADO = "COALESCE((SELECT SUM(d.cantidad_kg) FROM despachos d WHERE d.lote = l.id), 0)";
  const VENCE = "date(l.fecha_recepcion, 'localtime', '+' || p.vida_util_dias || ' days')";

  const vistaLotes = new Collection({
    type: "view",
    name: "vista_lotes",
    listRule: "", viewRule: "",
    viewQuery: `
      SELECT
        l.id, l.codigo, l.estado, l.productor, l.producto, l.calidad, l.precio_kg,
        l.cantidad_estimada, l.fecha_prevista, l.fecha_recepcion, l.motivo_rechazo, l.created,
        CAST(ROUND(${NETO}, 2) AS REAL) AS peso_neto,
        CAST(${FACTOR} AS REAL) AS factor,
        CAST(CASE WHEN l.estado = 'aceptado'
             THEN ROUND(${NETO} * l.precio_kg * ${FACTOR}, 2) ELSE 0 END AS REAL) AS valor,
        CAST(${DESPACHADO} AS REAL) AS despachado,
        CAST(CASE WHEN l.estado = 'aceptado'
             THEN ROUND(${NETO} - ${DESPACHADO}, 2) ELSE 0 END AS REAL) AS existencia,
        CAST(CASE WHEN l.fecha_recepcion != '' THEN ${VENCE} ELSE '' END AS TEXT) AS vencimiento,
        CAST(CASE WHEN l.fecha_recepcion != ''
             THEN julianday(${VENCE}) - julianday(date('now', 'localtime')) ELSE 9999 END AS INT) AS dias_para_vencer
      FROM lotes l
      JOIN productos p ON p.id = l.producto`,
  });
  app.save(vistaLotes);

  const ACREDITADO = `COALESCE((SELECT SUM(ROUND(${NETO} * l.precio_kg * ${FACTOR}, 2))
      FROM lotes l WHERE l.productor = pr.id AND l.estado = 'aceptado'), 0)`;
  const PAGADO = "COALESCE((SELECT SUM(pg.monto) FROM pagos pg WHERE pg.productor = pr.id), 0)";

  const vistaCuentas = new Collection({
    type: "view",
    name: "vista_cuentas",
    listRule: "", viewRule: "",
    viewQuery: `
      SELECT
        pr.id, pr.codigo, pr.nombre, pr.telefono,
        CAST(ROUND(${ACREDITADO}, 2) AS REAL) AS acreditado,
        CAST(ROUND(${PAGADO}, 2) AS REAL) AS pagado,
        CAST(ROUND(${ACREDITADO} - ${PAGADO}, 2) AS REAL) AS saldo
      FROM productores pr`,
  });
  app.save(vistaCuentas);
}, (app) => {
  for (const n of ["vista_cuentas", "vista_lotes"]) {
    try { app.delete(app.findCollectionByNameOrId(n)); } catch (_) {}
  }
});
