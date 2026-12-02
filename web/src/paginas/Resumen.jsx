// Visión de conjunto: lotes por etapa, kilos por producto, lotes por vencer y deuda total.
import { Link } from "react-router-dom";
import { useDatos } from "../datos";
import { ETAPAS, NOMBRE_ETAPA, dinero, fecha, kg, vencimiento } from "../util";

export default function Resumen() {
  const { lotes, productos, cuentas, productorDe, productoDe } = useDatos();

  const porEtapa = Object.fromEntries(ETAPAS.map((e) => [e, lotes.filter((l) => l.estado === e).length]));
  const conExistencia = lotes.filter((l) => l.estado === "aceptado" && l.existencia > 0);
  const kilos = productos.map((p) => ({
    nombre: p.nombre,
    total: conExistencia.filter((l) => l.producto === p.id).reduce((s, l) => s + l.existencia, 0),
  }));
  const maximo = Math.max(1, ...kilos.map((k) => k.total));
  const porVencer = conExistencia.filter((l) => l.dias_para_vencer <= 2).sort((a, b) => a.dias_para_vencer - b.dias_para_vencer);
  const deuda = cuentas.reduce((s, c) => s + c.saldo, 0);
  const deudores = cuentas.filter((c) => c.saldo > 0).length;

  return (
    <>
      <h1>Resumen del centro</h1>
      <section className="tarjetas">
        {ETAPAS.map((e) => (
          <Link key={e} to={`/lotes?etapa=${e}`} className={`tarjeta borde-${e}`}>
            <span>{NOMBRE_ETAPA[e]}</span>
            <strong>{porEtapa[e]}</strong>
          </Link>
        ))}
      </section>

      <div className="dos-columnas">
        <section className="panel">
          <h2>Kilos en almacén por producto</h2>
          {kilos.map((k) => (
            <div className="barra" key={k.nombre}>
              <span>{k.nombre}</span>
              <div><i style={{ width: `${(k.total / maximo) * 100}%` }} /></div>
              <b>{kg(k.total)}</b>
            </div>
          ))}
        </section>

        <section className="panel destacado">
          <h2>Deuda total con los productores</h2>
          <p className="cifra">{dinero(deuda)}</p>
          <p className="tenue">{deudores} productor(es) con saldo pendiente</p>
          <Link to="/productores" className="enlace">Ver cuentas →</Link>
        </section>
      </div>

      <section className="panel">
        <h2>Lotes vencidos o por vencer (2 días o menos)</h2>
        {porVencer.length === 0 ? <p className="vacio">No hay lotes por vencer.</p> : (
          <table>
            <thead><tr><th>Lote</th><th>Producto</th><th>Productor</th><th className="num">Existencia</th><th>Vence</th><th>Estado</th></tr></thead>
            <tbody>
              {porVencer.map((l) => {
                const v = vencimiento(l);
                return (
                  <tr key={l.id}>
                    <td className="mono">{l.codigo}</td>
                    <td>{productoDe[l.producto]?.nombre}</td>
                    <td>{productorDe[l.productor]?.nombre}</td>
                    <td className="num">{kg(l.existencia)}</td>
                    <td>{fecha(l.vencimiento)}</td>
                    <td><span className={`venc venc-${v.clase}`}>{v.texto}</span></td>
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
