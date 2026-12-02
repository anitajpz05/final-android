// Productores: alta (el servidor asigna el código), cuenta, pagos e historial.
import { useState } from "react";
import { useDatos } from "../datos";
import { pb } from "../pb";
import { Aviso, Campo, Etapa, Modal, Vacio, useAccion } from "../componentes/Comunes";
import { dinero, fecha, fechaHora, kg } from "../util";

export default function Productores() {
  const { productores, cuentaDe } = useDatos();
  const [texto, setTexto] = useState("");
  const [form, setForm] = useState(null);   // null | {} (nuevo) | productor (editar)
  const [abierto, setAbierto] = useState(null);
  const t = texto.trim().toLowerCase();
  const lista = productores.filter((p) => !t || p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t) || p.telefono.includes(t));

  return (
    <>
      <div className="cabecera">
        <h1>Productores</h1>
        <button className="primario" onClick={() => setForm({})}>+ Registrar productor</button>
      </div>
      <div className="filtros">
        <input placeholder="Buscar por código, nombre o teléfono…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      <section className="panel sin-relleno">
        <table className="clicable">
          <thead><tr><th>Código</th><th>Nombre</th><th>Teléfono</th><th>Zona</th><th className="num">Acreditado</th><th className="num">Pagado</th><th className="num">Se le debe</th></tr></thead>
          <tbody>
            {lista.map((p) => {
              const c = cuentaDe[p.id] || {};
              return (
                <tr key={p.id} onClick={() => setAbierto(p.id)}>
                  <td className="mono">{p.codigo}</td><td>{p.nombre}</td><td>{p.telefono}</td><td>{p.zona || "—"}</td>
                  <td className="num">{dinero(c.acreditado)}</td><td className="num">{dinero(c.pagado)}</td>
                  <td className="num"><b className={c.saldo > 0 ? "debe" : ""}>{dinero(c.saldo)}</b></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {form && <FormProductor inicial={form} onCerrar={() => setForm(null)} />}
      {abierto && <CuentaProductor id={abierto} onCerrar={() => setAbierto(null)} onEditar={(p) => { setAbierto(null); setForm(p); }} />}
    </>
  );
}

function FormProductor({ inicial, onCerrar }) {
  const [f, setF] = useState({ nombre: inicial.nombre || "", telefono: inicial.telefono || "", zona: inicial.zona || "" });
  const [creado, setCreado] = useState(null);
  const acc = useAccion();
  const guardar = (e) => {
    e.preventDefault();
    if (!/^[0-9]{8}$/.test(f.telefono)) return acc.setError("El teléfono debe tener exactamente 8 dígitos.");
    acc.ejecutar(async () => {
      if (inicial.id) { await pb.collection("productores").update(inicial.id, f); onCerrar(); }
      else setCreado(await pb.collection("productores").create(f)); // la respuesta trae el código asignado
    });
  };
  if (creado) {
    return (
      <Modal titulo="Productor registrado" onCerrar={onCerrar}>
        <p>El servidor asignó a <b>{creado.nombre}</b> el código:</p>
        <p className="codigo-grande">{creado.codigo}</p>
        <p className="tenue">Entréguele este código: es el que usará para entrar en la aplicación móvil.</p>
        <div className="acciones"><button className="primario" onClick={onCerrar}>Entendido</button></div>
      </Modal>
    );
  }
  return (
    <Modal titulo={inicial.id ? `Editar ${inicial.codigo}` : "Registrar productor"} onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Campo etiqueta="Nombre completo"><input required minLength={3} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Campo>
        <Campo etiqueta="Teléfono" ayuda="8 dígitos, único por productor"><input required inputMode="numeric" maxLength={8} value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value.replace(/\D/g, "") })} /></Campo>
        <Campo etiqueta="Zona o finca (opcional)"><input value={f.zona} onChange={(e) => setF({ ...f, zona: e.target.value })} /></Campo>
        {!inicial.id && <p className="tenue">El código de productor lo genera el servidor al guardar.</p>}
        <Aviso>{acc.error}</Aviso>
        <div className="acciones"><button type="button" onClick={onCerrar}>Cancelar</button><button className="primario" disabled={acc.ocupado}>Guardar</button></div>
      </form>
    </Modal>
  );
}

function CuentaProductor({ id, onCerrar, onEditar }) {
  const { productorDe, cuentaDe, lotes, pagos, productoDe } = useDatos();
  const p = productorDe[id];
  const c = cuentaDe[id] || { acreditado: 0, pagado: 0, saldo: 0 };
  const [monto, setMonto] = useState("");
  const [nota, setNota] = useState("");
  const acc = useAccion();
  const borrar = useAccion();
  if (!p) return null;
  const susLotes = lotes.filter((l) => l.productor === id);
  const susPagos = pagos.filter((x) => x.productor === id);

  const pagar = async (e) => {
    e.preventDefault();
    const ok = await acc.ejecutar(() => pb.collection("pagos").create({ productor: id, monto: Number(monto), nota }));
    if (ok) { setMonto(""); setNota(""); }
  };
  const eliminar = async () => {
    if (!window.confirm(`¿Borrar al productor ${p.codigo}?`)) return;
    if (await borrar.ejecutar(() => pb.collection("productores").delete(id))) onCerrar();
  };

  return (
    <Modal titulo={`${p.codigo} · ${p.nombre}`} onCerrar={onCerrar} ancho={760}>
      <p className="tenue">Teléfono {p.telefono}{p.zona ? ` · ${p.zona}` : ""} · <button className="enlace" onClick={() => onEditar(p)}>Editar datos</button> · <button className="enlace rojo" onClick={eliminar}>Borrar</button></p>
      <Aviso>{borrar.error}</Aviso>
      <div className="tarjetas tres">
        <div className="tarjeta"><span>Acreditado</span><strong>{dinero(c.acreditado)}</strong></div>
        <div className="tarjeta"><span>Pagado</span><strong>{dinero(c.pagado)}</strong></div>
        <div className="tarjeta borde-anunciado"><span>Se le debe</span><strong>{dinero(c.saldo)}</strong></div>
      </div>

      <form className="subform" onSubmit={pagar}>
        <div className="fila">
          <Campo etiqueta="Monto del pago"><input type="number" step="0.01" min="0.01" required value={monto} onChange={(e) => setMonto(e.target.value)} disabled={c.saldo <= 0} /></Campo>
          <Campo etiqueta="Nota (opcional)"><input value={nota} onChange={(e) => setNota(e.target.value)} disabled={c.saldo <= 0} /></Campo>
        </div>
        <Aviso>{acc.error}</Aviso>
        <div className="acciones">
          {c.saldo > 0 && <button type="button" onClick={() => setMonto(String(c.saldo))}>Pagar todo el saldo</button>}
          <button className="primario" disabled={acc.ocupado || c.saldo <= 0}>{c.saldo > 0 ? "Registrar pago" : "Sin saldo pendiente"}</button>
        </div>
      </form>

      <h3>Lotes ({susLotes.length})</h3>
      {susLotes.length === 0 ? <Vacio>Este productor no tiene lotes.</Vacio> : (
        <table>
          <thead><tr><th>Código</th><th>Producto</th><th>Etapa</th><th className="num">Neto</th><th>Calidad</th><th className="num">Valor</th><th>Fecha</th></tr></thead>
          <tbody>{susLotes.map((l) => (
            <tr key={l.id}>
              <td className="mono">{l.codigo}</td><td>{productoDe[l.producto]?.nombre}</td><td><Etapa estado={l.estado} /></td>
              <td className="num">{l.fecha_recepcion ? kg(l.peso_neto) : "—"}</td><td>{l.calidad || "—"}</td>
              <td className="num">{l.estado === "aceptado" ? dinero(l.valor) : "—"}</td><td>{fecha(l.fecha_recepcion || l.fecha_prevista)}</td>
            </tr>))}
          </tbody>
        </table>
      )}

      <h3>Pagos ({susPagos.length})</h3>
      {susPagos.length === 0 ? <Vacio>Sin pagos registrados.</Vacio> : (
        <table>
          <thead><tr><th>Fecha</th><th>Nota</th><th className="num">Monto</th></tr></thead>
          <tbody>{susPagos.map((x) => <tr key={x.id}><td>{fechaHora(x.fecha)}</td><td>{x.nota || "—"}</td><td className="num">{dinero(x.monto)}</td></tr>)}</tbody>
        </table>
      )}
    </Modal>
  );
}
