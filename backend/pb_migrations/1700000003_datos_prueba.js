/// <reference path="../pb_data/types.d.ts" />
// Migración 3: datos de prueba.
// Todas las fechas se calculan a partir del momento en que corre la migración,
// así que al regenerar la base (borrar pb_data y arrancar) nada queda vencido de más.
migrate((app) => {
  const DIA = 24 * 60 * 60 * 1000;
  const ahora = Date.now();
  // fecha "hace n días" (n negativo = futuro), desplazada además h horas
  const hace = (n, h) => new Date(ahora - n * DIA + (h || 0) * 3600000).toISOString().replace("T", " ");

  const crear = (coleccion, datos) => {
    const r = new Record(app.findCollectionByNameOrId(coleccion));
    for (const k in datos) r.set(k, datos[k]);
    app.save(r);
    return r;
  };

  // superusuario para entrar al panel propio de PocketBase (/_/)
  const su = new Record(app.findCollectionByNameOrId("_superusers"));
  su.set("email", "admin@agroacopio.cu");
  su.set("password", "agroacopio2026");
  app.save(su);

  // ---- 5 productos con vidas útiles distintas ----
  const P = {
    mango: crear("productos", { nombre: "Mango", precio_kg: 60, vida_util_dias: 3 }),
    tomate: crear("productos", { nombre: "Tomate", precio_kg: 45, vida_util_dias: 5 }),
    platano: crear("productos", { nombre: "Plátano", precio_kg: 25, vida_util_dias: 10 }),
    yuca: crear("productos", { nombre: "Yuca", precio_kg: 20, vida_util_dias: 15 }),
    calabaza: crear("productos", { nombre: "Calabaza", precio_kg: 18, vida_util_dias: 30 }),
  };

  // ---- 6 productores (el último sin ningún lote) ----
  const nombres = [
    ["Ramón Pérez Hernández", "52810344", "El Corojo"],
    ["Marisol Díaz Cabrera", "53427719", "Herradura"],
    ["Osvaldo Martínez León", "54196820", "Pilotos"],
    ["Yanelis Rodríguez Sosa", "55073461", "Alonso de Rojas"],
    ["Ernesto Valdés Crespo", "56328905", "Puerta de Golpe"],
    ["Caridad Gómez Fuentes", "58641273", "Entronque de Herradura"],
  ];
  const PR = nombres.map((n, i) => crear("productores", {
    codigo: "PRD-" + String(i + 1).padStart(4, "0"), nombre: n[0], telefono: n[1], zona: n[2],
  }));

  // ---- 3 puntos de venta ----
  const PV = [
    crear("puntos_venta", { nombre: "Mercado La Colosal", direccion: "Calle Martí 112, Pinar del Río" }),
    crear("puntos_venta", { nombre: "Placita Hermanos Cruz", direccion: "Rpto. Hermanos Cruz, edif. 14" }),
    crear("puntos_venta", { nombre: "Punto Consolación", direccion: "Ave. 51, Consolación del Sur" }),
  ];

  let n = 0;
  // Crea un lote y sus eventos. `pasos` es la lista de [estado, haceDias, nota].
  const lote = (productor, producto, estimado, datos, pasos) => {
    n++;
    const final = pasos[pasos.length - 1][0];
    const base = {
      codigo: "LT-" + String(n).padStart(6, "0"),
      productor: productor.id, producto: producto.id,
      cantidad_estimada: estimado, estado: final,
      fecha_prevista: datos.prevista,
    };
    const r = crear("lotes", Object.assign(base, datos.campos || {}));
    let anterior = "";
    for (const p of pasos) {
      crear("eventos", { lote: r.id, estado_anterior: anterior, estado_nuevo: p[0], fecha: p[1], nota: p[2] || "" });
      anterior = p[0];
    }
    return r;
  };
  const despacho = (l, pv, kg, dias) => crear("despachos", { lote: l.id, punto_venta: pv.id, cantidad_kg: kg, fecha: hace(dias) });
  const pago = (pr, monto, dias, nota) => crear("pagos", { productor: pr.id, monto: monto, fecha: hace(dias), nota: nota });

  // 1) Tomate A, vence en 2 días, con despachos parciales (quedan 70 kg)
  const l1 = lote(PR[0], P.tomate, 200, { prevista: hace(3), campos: {
    peso_bruto: 215, peso_recipiente: 15, fecha_recepcion: hace(3), calidad: "A", precio_kg: 45 } },
    [["anunciado", hace(5)], ["recibido", hace(3)], ["en_control", hace(3, 1)], ["aceptado", hace(3, 2), "Calidad A"]]);
  despacho(l1, PV[0], 80, 2); despacho(l1, PV[1], 50, 1);

  // 2) Tomate B, vence en 4 días: NO se puede despachar mientras el lote 1 tenga existencias
  lote(PR[1], P.tomate, 150, { prevista: hace(1), campos: {
    peso_bruto: 162, peso_recipiente: 12, fecha_recepcion: hace(1), calidad: "B", precio_kg: 45 } },
    [["anunciado", hace(2)], ["recibido", hace(1)], ["en_control", hace(1, 1)], ["aceptado", hace(1, 2), "Calidad B"]]);

  // 3) Mango A ya VENCIDO (recibido hace 6 días, vida útil 3) con 40 kg sin despachar
  const l3 = lote(PR[0], P.mango, 100, { prevista: hace(6), campos: {
    peso_bruto: 108, peso_recipiente: 8, fecha_recepcion: hace(6), calidad: "A", precio_kg: 60 } },
    [["anunciado", hace(7)], ["recibido", hace(6)], ["en_control", hace(6, 1)], ["aceptado", hace(6, 2), "Calidad A"]]);
  despacho(l3, PV[0], 60, 5);

  // 4) Plátano C
  const l4 = lote(PR[2], P.platano, 300, { prevista: hace(2), campos: {
    peso_bruto: 320, peso_recipiente: 20, fecha_recepcion: hace(2), calidad: "C", precio_kg: 25 } },
    [["anunciado", hace(3)], ["recibido", hace(2)], ["en_control", hace(2, 1)], ["aceptado", hace(2, 3), "Calidad C"]]);

  // 5) Calabaza B, parcialmente despachada
  const l5 = lote(PR[3], P.calabaza, 500, { prevista: hace(10), campos: {
    peso_bruto: 530, peso_recipiente: 30, fecha_recepcion: hace(10), calidad: "B", precio_kg: 18 } },
    [["anunciado", hace(11)], ["recibido", hace(10)], ["en_control", hace(10, 1)], ["aceptado", hace(10, 2), "Calidad B"]]);
  despacho(l5, PV[0], 200, 8); despacho(l5, PV[2], 120, 4);

  // 6) Plátano A, vence antes que el lote 4 (otro par para probar "primero vence, primero sale")
  const l6 = lote(PR[1], P.platano, 180, { prevista: hace(4), campos: {
    peso_bruto: 195, peso_recipiente: 15, fecha_recepcion: hace(4), calidad: "A", precio_kg: 25 } },
    [["anunciado", hace(5)], ["recibido", hace(4)], ["en_control", hace(4, 1)], ["aceptado", hace(4, 2), "Calidad A"]]);
  despacho(l6, PV[2], 100, 3);

  // 7) Tomate en control de calidad
  lote(PR[2], P.tomate, 90, { prevista: hace(0, -3), campos: {
    peso_bruto: 96, peso_recipiente: 6, fecha_recepcion: hace(0, -3) } },
    [["anunciado", hace(1)], ["recibido", hace(0, -3)], ["en_control", hace(0, -2)]]);

  // 8) Mango recibido (pesado, esperando control)
  lote(PR[3], P.mango, 60, { prevista: hace(0, -1), campos: {
    peso_bruto: 66, peso_recipiente: 5, fecha_recepcion: hace(0, -1) } },
    [["anunciado", hace(1)], ["recibido", hace(0, -1)]]);

  // 9 y 10) Anunciados, todavía no llegan
  lote(PR[4], P.platano, 250, { prevista: hace(-1) }, [["anunciado", hace(0, -4)]]);
  lote(PR[0], P.calabaza, 400, { prevista: hace(-2) }, [["anunciado", hace(0, -2)]]);

  // 11) Tomate rechazado
  lote(PR[4], P.tomate, 120, { prevista: hace(2), campos: {
    peso_bruto: 128, peso_recipiente: 8, fecha_recepcion: hace(2), motivo_rechazo: "Frutos golpeados y con exceso de humedad" } },
    [["anunciado", hace(3)], ["recibido", hace(2)], ["en_control", hace(2, 1)], ["rechazado", hace(2, 2), "Frutos golpeados y con exceso de humedad"]]);

  // 12) Mango cancelado por el productor
  lote(PR[2], P.mango, 70, { prevista: hace(1) }, [["anunciado", hace(3)], ["cancelado", hace(2), "Cancelado por el productor"]]);

  // ---- pagos ----
  // Marisol (PR[1]): lote 2 = 150*45*0.7 = 4725 ; lote 6 = 180*25*1 = 4500 ; total 9225 -> saldo CERO
  pago(PR[1], 4500, 2, "Pago lote LT-000006"); pago(PR[1], 4725, 0, "Liquidación total");
  // Ramón (PR[0]): 200*45 + 100*60 = 15000 ; pagado 6000 -> saldo pendiente 9000
  pago(PR[0], 6000, 4, "Pago parcial");
  // Yanelis (PR[3]): 500*18*0.7 = 6300 ; pagado 3000
  pago(PR[3], 3000, 6, "Adelanto");
  // Osvaldo (PR[2]): 300*25*0.4 = 3000, sin pagos todavía
}, (app) => {
  // no se revierte: para regenerar los datos se borra pb_data
});
