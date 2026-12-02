// Funciones y constantes compartidas por los hooks.
// Cada manejador de hook corre en un contexto aislado, por eso este módulo
// se carga con require() DENTRO de cada manejador.

// Tabla de cambios de etapa permitidos (garantía 1). Lo que no esté aquí, no pasa.
const TRANSICIONES = {
  anunciado: ["recibido", "cancelado"],
  recibido: ["en_control"],
  en_control: ["aceptado", "rechazado"],
  aceptado: [],
  rechazado: [],
  cancelado: [],
};

const FACTORES = { A: 1.0, B: 0.7, C: 0.4 };

// "YYYY-MM-DD" del día de hoy en la hora local del servidor
function hoy() {
  const d = new Date();
  const p = (x) => String(x).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

// Fecha y hora actuales en el formato que guarda PocketBase (UTC)
function ahora() {
  return new Date().toISOString().replace("T", " ");
}

// Siguiente código correlativo, p. ej. PRD-0007 o LT-000013 (garantía 7).
// Se llama siempre dentro de una transacción de escritura, así que dos
// peticiones simultáneas no pueden obtener el mismo número. El índice UNIQUE
// de la columna es la segunda barrera.
function siguienteCodigo(app, coleccion, prefijo, ancho) {
  const fila = new DynamicModel({ n: 0 });
  app.db()
    .newQuery("SELECT COALESCE(MAX(CAST(SUBSTR(codigo, " + (prefijo.length + 1) + ") AS INTEGER)), 0) AS n FROM " + coleccion)
    .one(fila);
  return prefijo + String(fila.n + 1).padStart(ancho, "0");
}

// Escribe una fila del historial (garantía 2). Solo el servidor llega aquí.
function registrarEvento(app, loteId, anterior, nuevo, nota) {
  const ev = new Record(app.findCollectionByNameOrId("eventos"));
  ev.set("lote", loteId);
  ev.set("estado_anterior", anterior);
  ev.set("estado_nuevo", nuevo);
  ev.set("fecha", ahora());
  ev.set("nota", nota || "");
  app.save(ev);
}

// Ejecuta el resto de la petición (validación + guardado) dentro de UNA
// transacción de escritura. SQLite admite un solo escritor a la vez, así que
// las transacciones se ejecutan en fila: la segunda petición simultánea ve
// lo que guardó la primera. `antes` valida/prepara, `despues` corre tras guardar.
function enTransaccion(e, antes, despues) {
  const appOriginal = e.app;
  appOriginal.runInTransaction((tx) => {
    e.app = tx;
    try {
      if (antes) antes(tx);
      e.next();
      if (despues) despues(tx);
    } finally {
      e.app = appOriginal;
    }
  });
}

module.exports = { TRANSICIONES, FACTORES, hoy, ahora, siguienteCodigo, registrarEvento, enTransaccion };
