// Historial de despachos; filtrado por punto de venta es el historial de ese punto.
import { useState } from "react";
import { useDatos } from "../datos";
import { Vacio } from "../componentes/Comunes";
import { fechaHora, kg } from "../util";

export default function Despachos() {
  const { despachos, puntos, puntoDe, loteDe, productoDe } = useDatos();
  const [punto, setPunto] = useState("");
  const lista = despachos.filter((d) => !punto || d.punto_venta === punto);
  const total = lista.reduce((s, d) => s + d.cantidad_kg, 0);

  return (
    <>
      <h1>Despachos a puntos de venta</h1>
      <p className="tenue">Los despachos se registran desde <b>Inventario</b>, eligiendo el lote del que sale cada cantidad. No se editan ni se borran.</p>
      <div className="filtros">
        <select value={punto} onChange={(e) => setPunto(e.target.value)}>
          <option value="">Todos los puntos de venta</option>
          {puntos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
        <span className="tenue">{lista.length} despacho(s) · <b>{kg(total)}</b></span>
      </div>
      <section className="panel sin-relleno">
        {lista.length === 0 ? <Vacio>Sin despachos.</Vacio> : (
          <table>
            <thead><tr><th>Fecha</th><th>Punto de venta</th><th>Lote</th><th>Producto</th><th className="num">Cantidad</th></tr></thead>
            <tbody>
              {lista.map((d) => {
                const l = loteDe[d.lote];
                return (
                  <tr key={d.id}>
                    <td>{fechaHora(d.fecha)}</td>
                    <td>{puntoDe[d.punto_venta]?.nombre}</td>
                    <td className="mono">{l?.codigo}</td>
                    <td>{productoDe[l?.producto]?.nombre}</td>
                    <td className="num">{kg(d.cantidad_kg)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
