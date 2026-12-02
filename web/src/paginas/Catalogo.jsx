// Catálogo: productos (precio vigente y vida útil) y puntos de venta.
import { useState } from "react";
import { useDatos } from "../datos";
import { pb } from "../pb";
import { Aviso, Campo, Modal, useAccion } from "../componentes/Comunes";
import { dinero, kg } from "../util";

export default function Catalogo() {
  const { productos, puntos, despachos } = useDatos();
  const [form, setForm] = useState(null); // { tipo: "productos" | "puntos_venta", reg }
  const borrar = useAccion();

  const eliminar = (coleccion, r) => {
    if (!window.confirm(`¿Borrar "${r.nombre}"?`)) return;
    borrar.ejecutar(() => pb.collection(coleccion).delete(r.id));
  };

  return (
    <>
      <h1>Catálogo</h1>
      <Aviso>{borrar.error}</Aviso>

      <section className="panel sin-relleno">
        <header className="cab-panel"><h2>Productos</h2><button className="primario chico" onClick={() => setForm({ tipo: "productos", reg: {} })}>+ Producto</button></header>
        <table>
          <thead><tr><th>Producto</th><th className="num">Precio vigente / kg</th><th className="num">Vida útil</th><th className="num">Calidad B (70 %)</th><th className="num">Calidad C (40 %)</th><th /></tr></thead>
          <tbody>{productos.map((p) => (
            <tr key={p.id}>
              <td>{p.nombre}</td><td className="num"><b>{dinero(p.precio_kg)}</b></td><td className="num">{p.vida_util_dias} días</td>
              <td className="num">{dinero(p.precio_kg * 0.7)}</td><td className="num">{dinero(p.precio_kg * 0.4)}</td>
              <td className="num"><button className="chico" onClick={() => setForm({ tipo: "productos", reg: p })}>Editar</button> <button className="chico peligro" onClick={() => eliminar("productos", p)}>Borrar</button></td>
            </tr>))}
          </tbody>
        </table>
      </section>
      <p className="tenue">Cambiar el precio solo afecta a los lotes que se acepten a partir de ahora: cada lote aceptado guarda su propio precio.</p>

      <section className="panel sin-relleno">
        <header className="cab-panel"><h2>Puntos de venta</h2><button className="primario chico" onClick={() => setForm({ tipo: "puntos_venta", reg: {} })}>+ Punto de venta</button></header>
        <table>
          <thead><tr><th>Nombre</th><th>Dirección</th><th className="num">Despachos</th><th className="num">Total recibido</th><th /></tr></thead>
          <tbody>{puntos.map((p) => {
            const suyos = despachos.filter((d) => d.punto_venta === p.id);
            return (
              <tr key={p.id}>
                <td>{p.nombre}</td><td>{p.direccion || "—"}</td><td className="num">{suyos.length}</td><td className="num">{kg(suyos.reduce((s, d) => s + d.cantidad_kg, 0))}</td>
                <td className="num"><button className="chico" onClick={() => setForm({ tipo: "puntos_venta", reg: p })}>Editar</button> <button className="chico peligro" onClick={() => eliminar("puntos_venta", p)}>Borrar</button></td>
              </tr>);
          })}
          </tbody>
        </table>
      </section>
      <p className="tenue">El historial de cada punto de venta está en <b>Despachos</b>, filtrando por punto.</p>

      {form && <FormCatalogo {...form} onCerrar={() => setForm(null)} />}
    </>
  );
}

function FormCatalogo({ tipo, reg, onCerrar }) {
  const esProducto = tipo === "productos";
  const [f, setF] = useState(esProducto
    ? { nombre: reg.nombre || "", precio_kg: reg.precio_kg || "", vida_util_dias: reg.vida_util_dias || "" }
    : { nombre: reg.nombre || "", direccion: reg.direccion || "" });
  const acc = useAccion();
  const guardar = async (e) => {
    e.preventDefault();
    const datos = esProducto ? { ...f, precio_kg: Number(f.precio_kg), vida_util_dias: Number(f.vida_util_dias) } : f;
    const ok = await acc.ejecutar(() => (reg.id ? pb.collection(tipo).update(reg.id, datos) : pb.collection(tipo).create(datos)));
    if (ok) onCerrar();
  };
  const cambia = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal titulo={`${reg.id ? "Editar" : "Nuevo"} ${esProducto ? "producto" : "punto de venta"}`} onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Campo etiqueta="Nombre"><input required autoFocus value={f.nombre} onChange={cambia("nombre")} /></Campo>
        {esProducto ? (
          <div className="fila">
            <Campo etiqueta="Precio por kg"><input type="number" step="0.01" min="0.01" required value={f.precio_kg} onChange={cambia("precio_kg")} /></Campo>
            <Campo etiqueta="Vida útil (días)"><input type="number" step="1" min="1" required value={f.vida_util_dias} onChange={cambia("vida_util_dias")} /></Campo>
          </div>
        ) : <Campo etiqueta="Dirección"><input value={f.direccion} onChange={cambia("direccion")} /></Campo>}
        <Aviso>{acc.error}</Aviso>
        <div className="acciones"><button type="button" onClick={onCerrar}>Cancelar</button><button className="primario" disabled={acc.ocupado}>Guardar</button></div>
      </form>
    </Modal>
  );
}
