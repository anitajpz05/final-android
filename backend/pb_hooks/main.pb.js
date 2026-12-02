/// <reference path="../pb_data/types.d.ts" />
// Reglas del centro AgroAcopio. Todo lo que está aquí se cumple aunque la
// petición llegue directo a la API, sin pasar por el panel web ni por la app.

// =====================================================================
// PRODUCTORES
// =====================================================================
// Garantía 7: el código lo genera el servidor; lo que mande el cliente se ignora.
onRecordCreateRequest((e) => {
  const R = require(`${__hooks}/reglas.js`);
  R.enTransaccion(e, (tx) => {
    e.record.set("codigo", R.siguienteCodigo(tx, "productores", "PRD-", 4));
  });
}, "productores");

onRecordUpdateRequest((e) => {
  e.record.set("codigo", e.record.original().getString("codigo")); // inmutable
  e.next();
}, "productores");

// =====================================================================
// LOTES: nacimiento
// =====================================================================
onRecordCreateRequest((e) => {
  const R = require(`${__hooks}/reglas.js`);
  const r = e.record;

  if (r.getFloat("cantidad_estimada") <= 0) {
    throw new BadRequestError("La cantidad estimada debe ser mayor que cero.");
  }
  const prevista = r.getString("fecha_prevista").substring(0, 10);
  if (!prevista || prevista < R.hoy()) {
    throw new BadRequestError("La fecha prevista de llegada no puede ser anterior a hoy.");
  }

  // Un lote SIEMPRE nace en "anunciado" y sin datos de pesaje ni de calidad.
  r.set("estado", "anunciado");
  r.set("peso_bruto", 0);
  r.set("peso_recipiente", 0);
  r.set("fecha_recepcion", "");
  r.set("calidad", "");
  r.set("precio_kg", 0);
  r.set("motivo_rechazo", "");

  R.enTransaccion(e,
    (tx) => r.set("codigo", R.siguienteCodigo(tx, "lotes", "LT-", 6)),
    (tx) => R.registrarEvento(tx, r.id, "", "anunciado", "Entrega anunciada"));
}, "lotes");

// =====================================================================
// LOTES: cambios de etapa (garantías 1, 2, 6 y 7)
// =====================================================================
onRecordUpdateRequest((e) => {
  const R = require(`${__hooks}/reglas.js`);
  const r = e.record;
  const original = r.original();
  const de = original.getString("estado");
  const a = r.getString("estado");

  if (de === a) {
    throw new BadRequestError("Un lote solo se modifica mediante un cambio de etapa.");
  }
  if ((R.TRANSICIONES[de] || []).indexOf(a) === -1) {
    throw new BadRequestError("Cambio de etapa no permitido: de '" + de + "' a '" + a + "'.");
  }

  // Lo único que se lee de la petición:
  const bruto = r.getFloat("peso_bruto");
  const recipiente = r.getFloat("peso_recipiente");
  const calidad = r.getString("calidad");
  const motivo = r.getString("motivo_rechazo").trim();

  // Todo lo demás vuelve a su valor guardado: así quedan congelados código,
  // productor, producto, pesos, calidad y precio (garantías 6 y 7).
  const congelados = ["codigo", "productor", "producto", "cantidad_estimada", "fecha_prevista",
    "peso_bruto", "peso_recipiente", "fecha_recepcion", "calidad", "precio_kg", "motivo_rechazo"];
  for (const c of congelados) r.set(c, original.get(c));

  let nota = "";
  if (a === "recibido") {
    if (bruto <= 0) throw new BadRequestError("El peso bruto debe ser mayor que cero.");
    if (recipiente < 0) throw new BadRequestError("El peso del recipiente no puede ser negativo.");
    if (recipiente > bruto) throw new BadRequestError("El peso del recipiente no puede ser mayor que el peso bruto.");
    if (bruto - recipiente <= 0) throw new BadRequestError("El peso neto debe ser mayor que cero.");
    r.set("peso_bruto", bruto);
    r.set("peso_recipiente", recipiente);
    r.set("fecha_recepcion", R.ahora());
    nota = "Bruto " + bruto + " kg, recipiente " + recipiente + " kg";
  } else if (a === "aceptado") {
    if (!R.FACTORES[calidad]) throw new BadRequestError("Para aceptar un lote hay que asignar la calidad A, B o C.");
    // El precio se COPIA del producto en este instante: si luego cambia, este lote no.
    const producto = e.app.findRecordById("productos", original.getString("producto"));
    r.set("calidad", calidad);
    r.set("precio_kg", producto.getFloat("precio_kg"));
    nota = "Calidad " + calidad;
  } else if (a === "rechazado") {
    if (!motivo) throw new BadRequestError("Para rechazar un lote hay que indicar el motivo.");
    r.set("motivo_rechazo", motivo);
    nota = motivo;
  } else if (a === "cancelado") {
    nota = "Anuncio cancelado";
  } else if (a === "en_control") {
    nota = "Inicia la revisión de calidad";
  }

  // El cambio y su evento se guardan en la misma transacción: o los dos o ninguno.
  R.enTransaccion(e, (tx) => {
    // se relee el estado dentro de la transacción por si otra petición se adelantó
    const actual = tx.findRecordById("lotes", r.id).getString("estado");
    if (actual !== de) throw new BadRequestError("El lote ya cambió de etapa (ahora está en '" + actual + "').");
  }, (tx) => R.registrarEvento(tx, r.id, de, a, nota));
}, "lotes");

// =====================================================================
// DESPACHOS (garantías 3 y 4)
// =====================================================================
onRecordCreateRequest((e) => {
  const R = require(`${__hooks}/reglas.js`);
  const r = e.record;
  const cantidad = r.getFloat("cantidad_kg");
  if (cantidad <= 0) throw new BadRequestError("La cantidad a despachar debe ser mayor que cero.");
  r.set("fecha", R.ahora());

  R.enTransaccion(e, (tx) => {
    // vista_lotes calcula existencia y vencimiento; leída dentro de la
    // transacción ya incluye cualquier despacho confirmado antes que este.
    let v;
    try { v = tx.findRecordById("vista_lotes", r.getString("lote")); }
    catch (_) { throw new BadRequestError("El lote indicado no existe."); }

    if (v.getString("estado") !== "aceptado") {
      throw new BadRequestError("Solo se despachan lotes aceptados.");
    }
    if (v.getInt("dias_para_vencer") < 0) {
      throw new BadRequestError("El lote " + v.getString("codigo") + " está vencido y no se puede despachar.");
    }
    const existencia = v.getFloat("existencia");
    if (cantidad > existencia + 0.0001) {
      throw new BadRequestError("Existencia insuficiente: el lote " + v.getString("codigo") +
        " tiene " + existencia + " kg y se pidieron " + cantidad + " kg.");
    }
    // Primero vence, primero sale: no puede existir otro lote del mismo producto,
    // con existencias, sin vencer y que venza antes que este.
    // (Los vencidos se excluyen: no se pueden despachar y bloquearían el producto para siempre.)
    const vence = v.getString("vencimiento");
    const otros = tx.findRecordsByFilter("vista_lotes",
      "producto = {:p} && estado = 'aceptado' && id != {:id}", "", 0, 0,
      { p: v.getString("producto"), id: v.id });
    let primero = null;
    for (const o of otros) {
      if (o.getFloat("existencia") <= 0 || o.getInt("dias_para_vencer") < 0) continue;
      const vo = o.getString("vencimiento");
      if (vo < vence && (primero === null || vo < primero.getString("vencimiento"))) primero = o;
    }
    if (primero !== null) {
      throw new BadRequestError("Primero vence, primero sale: antes hay que despachar el lote " +
        primero.getString("codigo") + ", que vence el " + primero.getString("vencimiento") + ".");
    }
  });
}, "despachos");

// =====================================================================
// PAGOS (garantía 5)
// =====================================================================
onRecordCreateRequest((e) => {
  const R = require(`${__hooks}/reglas.js`);
  const r = e.record;
  const monto = Math.round(r.getFloat("monto") * 100) / 100;
  if (monto <= 0) throw new BadRequestError("El monto del pago debe ser mayor que cero.");
  r.set("monto", monto);
  r.set("fecha", R.ahora());

  R.enTransaccion(e, (tx) => {
    let cuenta;
    try { cuenta = tx.findRecordById("vista_cuentas", r.getString("productor")); }
    catch (_) { throw new BadRequestError("El productor indicado no existe."); }
    const saldo = cuenta.getFloat("saldo");
    if (monto > saldo + 0.0001) {
      throw new BadRequestError("El pago (" + monto.toFixed(2) + ") supera el saldo pendiente del productor (" + saldo.toFixed(2) + ").");
    }
  });
}, "pagos");

// =====================================================================
// NO SE BORRA NI SE EDITA EL HISTORIAL
// =====================================================================
// Hooks de modelo: se disparan con CUALQUIER escritura, incluso la de un
// superusuario desde el panel /_/ de PocketBase, no solo con peticiones de la API.
onRecordUpdate((e) => {
  throw new BadRequestError("Los registros de '" + e.record.collection().name + "' no se pueden modificar.");
}, "eventos", "pagos", "despachos");

onRecordDelete((e) => {
  throw new BadRequestError("Los registros de '" + e.record.collection().name + "' no se pueden borrar.");
}, "eventos", "pagos", "despachos", "lotes");

// Productor, producto y punto de venta solo se borran si no tienen registros asociados.
onRecordDeleteRequest((e) => {
  const id = e.record.id;
  const n = e.app.countRecords("lotes", $dbx.hashExp({ productor: id })) +
            e.app.countRecords("pagos", $dbx.hashExp({ productor: id }));
  if (n > 0) throw new BadRequestError("No se puede borrar: el productor tiene lotes o pagos registrados.");
  e.next();
}, "productores");

onRecordDeleteRequest((e) => {
  if (e.app.countRecords("lotes", $dbx.hashExp({ producto: e.record.id })) > 0) {
    throw new BadRequestError("No se puede borrar: el producto tiene lotes registrados.");
  }
  e.next();
}, "productos");

onRecordDeleteRequest((e) => {
  if (e.app.countRecords("despachos", $dbx.hashExp({ punto_venta: e.record.id })) > 0) {
    throw new BadRequestError("No se puede borrar: el punto de venta tiene despachos registrados.");
  }
  e.next();
}, "puntos_venta");
