// Prueba las garantías del servidor hablando DIRECTO con la API (sin panel ni app).
// Uso:  node pruebas/garantias.mjs [http://127.0.0.1:8090]
// OJO: registra despachos, pagos y cambios de etapa reales. Después de ejecutarla,
// regenere los datos de prueba (ver README, "Regenerar los datos").
const URL = (process.argv[2] || "http://127.0.0.1:8090") + "/api/collections/";
let fallos = 0;

async function api(metodo, ruta, cuerpo) {
  const r = await fetch(URL + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  let datos = {};
  try { datos = await r.json(); } catch (_) {}
  return { ok: r.ok, estado: r.status, datos };
}
const uno = async (col, filtro) => (await api("GET", `${col}/records?filter=${encodeURIComponent(filtro)}`)).datos.items[0];
function espera(nombre, condicion, r) {
  if (!condicion) fallos++;
  console.log(`${condicion ? "  OK " : "FALLO"}  ${nombre}${r && !r.ok ? `  ->  "${r.datos.message}"` : ""}`);
}
const rechazada = (nombre, r) => espera(nombre, !r.ok, r);
const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10) + " 12:00:00.000Z";

const l1 = await uno("lotes", "codigo='LT-000001'");   // tomate, vence primero, 70 kg
const l2 = await uno("lotes", "codigo='LT-000002'");   // tomate, vence después
const l3 = await uno("lotes", "codigo='LT-000003'");   // mango vencido
const l7 = await uno("lotes", "codigo='LT-000007'");   // en_control
const l9 = await uno("lotes", "codigo='LT-000009'");   // anunciado
const pv = await uno("puntos_venta", "id!=''");
const ramon = await uno("productores", "codigo='PRD-0001'"); // saldo 9000
const caridad = await uno("productores", "codigo='PRD-0006'"); // sin lotes
const tomate = await uno("productos", "nombre='Tomate'");

console.log("\n1. Orden del proceso");
rechazada("saltar de anunciado a aceptado", await api("PATCH", `lotes/records/${l9.id}`, { estado: "aceptado", calidad: "A" }));
rechazada("sacar un lote de aceptado", await api("PATCH", `lotes/records/${l1.id}`, { estado: "recibido", peso_bruto: 5 }));
rechazada("recipiente mayor que el bruto", await api("PATCH", `lotes/records/${l9.id}`, { estado: "recibido", peso_bruto: 10, peso_recipiente: 12 }));
rechazada("rechazar sin motivo", await api("PATCH", `lotes/records/${l7.id}`, { estado: "rechazado" }));

console.log("\n2. Historial");
rechazada("crear un evento por la API", await api("POST", "eventos/records", { lote: l1.id, estado_nuevo: "aceptado", fecha: dia(0) }));
const ev = await uno("eventos", `lote='${l1.id}'`);
rechazada("editar un evento", await api("PATCH", `eventos/records/${ev.id}`, { nota: "x" }));
rechazada("borrar un evento", await api("DELETE", `eventos/records/${ev.id}`));
let r = await api("PATCH", `lotes/records/${l9.id}`, { estado: "recibido", peso_bruto: 260, peso_recipiente: 12, precio_kg: 777, codigo: "ZZ" });
espera("recibir un lote anunciado (cambio válido)", r.ok, r);
const evs = (await api("GET", `eventos/records?filter=${encodeURIComponent(`lote='${l9.id}'`)}&sort=fecha`)).datos.items;
espera("el servidor escribió el evento anunciado -> recibido", evs.length === 2 && evs[1].estado_nuevo === "recibido");

console.log("\n3. Existencias");
rechazada("despachar 71 kg de un lote con 70", await api("POST", "despachos/records", { lote: l1.id, punto_venta: pv.id, cantidad_kg: 71 }));
const dos = await Promise.all([1, 2].map(() => api("POST", "despachos/records", { lote: l1.id, punto_venta: pv.id, cantidad_kg: 50 })));
espera("dos despachos simultáneos de 50 kg sobre 70: solo uno se acepta", dos.filter((x) => x.ok).length === 1, dos.find((x) => !x.ok));

console.log("\n4. Primero vence, primero sale");
rechazada("despachar el lote 2 habiendo existencias del lote 1", await api("POST", "despachos/records", { lote: l2.id, punto_venta: pv.id, cantidad_kg: 10 }));
rechazada("despachar un lote vencido", await api("POST", "despachos/records", { lote: l3.id, punto_venta: pv.id, cantidad_kg: 10 }));
await api("POST", "despachos/records", { lote: l1.id, punto_venta: pv.id, cantidad_kg: 20 }); // agota el lote 1
r = await api("POST", "despachos/records", { lote: l2.id, punto_venta: pv.id, cantidad_kg: 10 });
espera("agotado el lote 1, el lote 2 ya puede salir", r.ok, r);

console.log("\n5. Pagos");
rechazada("pagar 9000.01 con saldo 9000", await api("POST", "pagos/records", { productor: ramon.id, monto: 9000.01 }));
const pg = await Promise.all([1, 2].map(() => api("POST", "pagos/records", { productor: ramon.id, monto: 6000 })));
espera("dos pagos simultáneos de 6000 sobre 9000: solo uno se acepta", pg.filter((x) => x.ok).length === 1, pg.find((x) => !x.ok));
const pago = await uno("pagos", `productor='${ramon.id}'`);
rechazada("editar un pago", await api("PATCH", `pagos/records/${pago.id}`, { monto: 1 }));
rechazada("borrar un pago", await api("DELETE", `pagos/records/${pago.id}`));

console.log("\n6. Valores congelados");
rechazada("cambiar el peso de un lote ya recibido", await api("PATCH", `lotes/records/${l1.id}`, { peso_bruto: 9999 }));
r = await api("PATCH", `lotes/records/${l7.id}`, { estado: "aceptado", calidad: "B", precio_kg: 1 });
espera("al aceptar, el precio es el del producto y no el enviado (1)", r.ok && r.datos.precio_kg === tomate.precio_kg, r);
const tras = await uno("lotes", "codigo='LT-000009'");
espera("al recibir se ignoraron precio_kg=777 y codigo=ZZ", tras.precio_kg === 0 && tras.codigo === "LT-000009");

console.log("\n7. Códigos");
const tel = String(50000000 + Math.floor(Math.random() * 9999999));
r = await api("POST", "productores/records", { codigo: "HACK", nombre: "Productor de prueba", telefono: tel });
espera(`productor nuevo recibe código del servidor (${r.datos.codigo})`, r.ok && /^PRD-\d{4}$/.test(r.datos.codigo), r);
r = await api("PATCH", `productores/records/${caridad.id}`, { codigo: "HACK2" });
espera("el código de productor no se puede cambiar", r.datos.codigo === "PRD-0006");
r = await api("POST", "lotes/records", { codigo: "X", estado: "aceptado", calidad: "A", precio_kg: 999, peso_bruto: 50,
  productor: caridad.id, producto: tomate.id, cantidad_estimada: 40, fecha_prevista: dia(2) });
espera(`lote nuevo nace anunciado y con código del servidor (${r.datos.codigo})`, r.ok && r.datos.estado === "anunciado" && /^LT-\d{6}$/.test(r.datos.codigo) && r.datos.precio_kg === 0, r);

console.log("\nReglas del centro");
rechazada("anunciar con fecha prevista de ayer", await api("POST", "lotes/records", { productor: caridad.id, producto: tomate.id, cantidad_estimada: 40, fecha_prevista: dia(-2) }));
rechazada("teléfono repetido", await api("POST", "productores/records", { nombre: "Otro productor", telefono: tel }));
rechazada("teléfono que no tiene 8 dígitos", await api("POST", "productores/records", { nombre: "Otro productor", telefono: "123" }));
rechazada("borrar un lote", await api("DELETE", `lotes/records/${l9.id}`));
rechazada("borrar un productor con lotes", await api("DELETE", `productores/records/${ramon.id}`));
rechazada("borrar un producto con lotes", await api("DELETE", `productos/records/${tomate.id}`));
rechazada("borrar un punto de venta con despachos", await api("DELETE", `puntos_venta/records/${pv.id}`));

console.log(fallos === 0 ? "\nTodas las garantías se cumplen.\n" : `\n${fallos} comprobación(es) fallaron.\n`);
process.exit(fallos ? 1 : 0);
