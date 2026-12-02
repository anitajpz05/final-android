/// <reference path="../pb_data/types.d.ts" />
// Migración 1: estructura de datos de AgroAcopio.
// Reglas de API: "" = público (no hay autenticación); null = solo el propio servidor.
migrate((app) => {
  // ---------- productores ----------
  const productores = new Collection({
    type: "base",
    name: "productores",
    listRule: "", viewRule: "", createRule: "", updateRule: "", deleteRule: "",
    fields: [
      { name: "codigo", type: "text", required: true, max: 20 },
      { name: "nombre", type: "text", required: true, min: 3, max: 120 },
      { name: "telefono", type: "text", required: true, pattern: "^[0-9]{8}$" },
      { name: "zona", type: "text", max: 120 },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_productores_codigo ON productores (codigo)",
      "CREATE UNIQUE INDEX idx_productores_telefono ON productores (telefono)",
    ],
  });
  app.save(productores);

  // ---------- productos ----------
  const productos = new Collection({
    type: "base",
    name: "productos",
    listRule: "", viewRule: "", createRule: "", updateRule: "", deleteRule: "",
    fields: [
      { name: "nombre", type: "text", required: true, min: 2, max: 80 },
      { name: "precio_kg", type: "number", required: true, min: 0.01 },
      { name: "vida_util_dias", type: "number", required: true, min: 1, onlyInt: true },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_productos_nombre ON productos (nombre)"],
  });
  app.save(productos);

  // ---------- puntos de venta ----------
  const puntos = new Collection({
    type: "base",
    name: "puntos_venta",
    listRule: "", viewRule: "", createRule: "", updateRule: "", deleteRule: "",
    fields: [
      { name: "nombre", type: "text", required: true, min: 2, max: 120 },
      { name: "direccion", type: "text", max: 200 },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_puntos_nombre ON puntos_venta (nombre)"],
  });
  app.save(puntos);

  // ---------- lotes ----------
  // deleteRule null: los lotes no se borran. La actualización es pública pero
  // el hook de pb_hooks/main.pb.js solo deja pasar los cambios de etapa válidos.
  const lotes = new Collection({
    type: "base",
    name: "lotes",
    listRule: "", viewRule: "", createRule: "", updateRule: "", deleteRule: null,
    fields: [
      { name: "codigo", type: "text", required: true, max: 20 },
      { name: "productor", type: "relation", required: true, collectionId: productores.id, maxSelect: 1, cascadeDelete: false },
      { name: "producto", type: "relation", required: true, collectionId: productos.id, maxSelect: 1, cascadeDelete: false },
      { name: "cantidad_estimada", type: "number", required: true, min: 0.01 },
      { name: "fecha_prevista", type: "date", required: true },
      { name: "fotos", type: "file", maxSelect: 3, maxSize: 5242880, mimeTypes: ["image/jpeg", "image/png", "image/webp"] },
      { name: "estado", type: "select", required: true, maxSelect: 1,
        values: ["anunciado", "recibido", "en_control", "aceptado", "rechazado", "cancelado"] },
      { name: "peso_bruto", type: "number", min: 0 },
      { name: "peso_recipiente", type: "number", min: 0 },
      { name: "fecha_recepcion", type: "date" },
      { name: "calidad", type: "select", maxSelect: 1, values: ["A", "B", "C"] },
      { name: "precio_kg", type: "number", min: 0 },
      { name: "motivo_rechazo", type: "text", max: 300 },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_lotes_codigo ON lotes (codigo)",
      "CREATE INDEX idx_lotes_productor ON lotes (productor)",
      "CREATE INDEX idx_lotes_producto_estado ON lotes (producto, estado)",
    ],
  });
  app.save(lotes);

  // ---------- eventos (historial) ----------
  // create/update/delete en null: nadie puede escribir eventos por la API.
  // Solo los escribe el servidor desde los hooks.
  const eventos = new Collection({
    type: "base",
    name: "eventos",
    listRule: "", viewRule: "", createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { name: "lote", type: "relation", required: true, collectionId: lotes.id, maxSelect: 1, cascadeDelete: false },
      { name: "estado_anterior", type: "text", max: 20 },
      { name: "estado_nuevo", type: "text", required: true, max: 20 },
      { name: "fecha", type: "date", required: true },
      { name: "nota", type: "text", max: 300 },
    ],
    indexes: ["CREATE INDEX idx_eventos_lote ON eventos (lote, fecha)"],
  });
  app.save(eventos);

  // ---------- puntos de venta: despachos ----------
  const despachos = new Collection({
    type: "base",
    name: "despachos",
    listRule: "", viewRule: "", createRule: "", updateRule: null, deleteRule: null,
    fields: [
      { name: "lote", type: "relation", required: true, collectionId: lotes.id, maxSelect: 1, cascadeDelete: false },
      { name: "punto_venta", type: "relation", required: true, collectionId: puntos.id, maxSelect: 1, cascadeDelete: false },
      { name: "cantidad_kg", type: "number", required: true, min: 0.01 },
      { name: "fecha", type: "date", required: true },
    ],
    indexes: [
      "CREATE INDEX idx_despachos_lote ON despachos (lote)",
      "CREATE INDEX idx_despachos_punto ON despachos (punto_venta)",
    ],
  });
  app.save(despachos);

  // ---------- pagos ----------
  const pagos = new Collection({
    type: "base",
    name: "pagos",
    listRule: "", viewRule: "", createRule: "", updateRule: null, deleteRule: null,
    fields: [
      { name: "productor", type: "relation", required: true, collectionId: productores.id, maxSelect: 1, cascadeDelete: false },
      { name: "monto", type: "number", required: true, min: 0.01 },
      { name: "fecha", type: "date", required: true },
      { name: "nota", type: "text", max: 200 },
    ],
    indexes: ["CREATE INDEX idx_pagos_productor ON pagos (productor)"],
  });
  app.save(pagos);
}, (app) => {
  for (const n of ["pagos", "despachos", "eventos", "lotes", "puntos_venta", "productos", "productores"]) {
    try { app.delete(app.findCollectionByNameOrId(n)); } catch (_) {}
  }
});
