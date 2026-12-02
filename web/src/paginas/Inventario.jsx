// Inventario: existencias por producto y por lote, ordenadas por el que vence primero.
import { useState } from "react";
import { useDatos } from "../datos";
import { pb } from "../pb";
import { Aviso, Campo, Modal, Vacio, useAccion } from "../componentes/Comunes";
import { fecha, kg, vencimiento } from "../util";

export default function Inventario() {
  const { lotes, productos, productorDe } = useDatos();
  const [despachar, setDespachar] = useState(null);

  const enAlmacen = lotes.filter((l) => l.estado === "aceptado" && l.existencia > 0);
  const grupos = productos.map((p) => {
    const suyos = enAlmacen.filter((l) => l.producto === p.id).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
    // El siguiente a despachar es el primero que no esté vencido.
    const siguiente = suyos.find((l) => l.dias_para_vencer >= 0);
    return { p, suyos, siguiente, total: suyos.reduce((s, l) => s + l.existencia, 0) };
  });

  return (
    <>
      <h1>Inventario</h1>
      <p className="tenue">Regla del centro: primero vence, primero sale. Solo se puede despachar el lote marcado como «Siguiente» de cada producto.</p>
      {grupos.map(({ p, suyos, siguiente, total }) => (
        <section className="panel sin-relleno" key={p.id}>
          <header className="cab-panel">
            <h2>{p.nombre}</h2>
            <span><b>{kg(total)}</b> en {suyos.length} lote(s) · vida útil {p.vida_util_dias} días</span>
          </header>
          {suyos.length === 0 ? <Vacio>Sin existencias.</Vacio> : (
            <table>
              <thead><tr><th>Lote</th><th>Productor</th><th>Calidad</th><th className="num">Existencia</th><th className="num">Peso neto</th><th>Vence</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {suyos.map((l) => {
                  const v = vencimiento(l);
                  return (
                    <tr key={l.id} className={v.clase === "vencido" ? "fila-vencida" : ""}>
                      <td className="mono">{l.codigo}</td>
                      <td>{productorDe[l.productor]?.nombre}</td>
                      <td>{l.calidad}</td>
                      <td className="num"><b>{kg(l.existencia)}</b></td>
                      <td className="num">{kg(l.peso_neto)}</td>
                      <td>{fecha(l.vencimiento)}</td>
                      <td><span className={`venc venc-${v.clase}`}>{v.texto}</span></td>
                      <td className="num">
                        {siguiente?.id === l.id
                          ? <button className="primario chico" onClick={() => setDespachar(l)}>Siguiente · Despachar</button>
                          : <button className="chico" onClick={() => setDespachar(l)}>Despachar</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      ))}
      {despachar && <FormDespacho lote={despachar} onCerrar={() => setDespachar(null)} />}
    </>
  );
}

// El panel NO decide si el despacho es válido: lo envía y muestra la respuesta
// del servidor (existencia insuficiente, lote vencido, hay otro que vence antes…).
export function FormDespacho({ lote, onCerrar }) {
  const { puntos, productoDe, loteDe } = useDatos();
  const [punto, setPunto] = useState("");
  const [cantidad, setCantidad] = useState("");
  const acc = useAccion();
  const actual = loteDe[lote.id] || lote; // la existencia se actualiza en vivo

  const enviar = async (e) => {
    e.preventDefault();
    const ok = await acc.ejecutar(() => pb.collection("despachos").create({ lote: lote.id, punto_venta: punto, cantidad_kg: Number(cantidad) }));
    if (ok) onCerrar();
  };

  return (
    <Modal titulo={`Despachar ${productoDe[lote.producto]?.nombre} · ${lote.codigo}`} onCerrar={onCerrar}>
      <form onSubmit={enviar}>
        <p>Existencia actual del lote: <b>{kg(actual.existencia)}</b> · vence el {fecha(actual.vencimiento)}</p>
        <Campo etiqueta="Punto de venta">
          <select required value={punto} onChange={(e) => setPunto(e.target.value)}>
            <option value="">Seleccione…</option>
            {puntos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Cantidad (kg)">
          <input type="number" step="0.01" min="0.01" required value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
        </Campo>
        <Aviso>{acc.error}</Aviso>
        <div className="acciones">
          <button type="button" onClick={onCerrar}>Cancelar</button>
          <button className="primario" disabled={acc.ocupado}>Registrar despacho</button>
        </div>
      </form>
    </Modal>
  );
}
