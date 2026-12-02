// Lista de lotes con filtros y búsqueda, alta de lotes sin aviso y detalle con acciones.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDatos } from "../datos";
import { pb } from "../pb";
import { Aviso, Campo, Etapa, Modal, Vacio, useAccion } from "../componentes/Comunes";
import { ETAPAS, FACTORES, NOMBRE_ETAPA, dinero, fecha, fechaHora, hoyParaServidor, kg } from "../util";

export default function Lotes() {
  const { lotes, productos, productores, productorDe, productoDe } = useDatos();
  const [params, setParams] = useSearchParams();
  const [etapa, setEtapa] = useState(params.get("etapa") || "");
  const [producto, setProducto] = useState("");
  const [productor, setProductor] = useState("");
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(null); // id del lote en detalle
  const [nuevo, setNuevo] = useState(false);

  useEffect(() => { setEtapa(params.get("etapa") || ""); }, [params]);

  const filtrados = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return lotes.filter((l) => {
      if (etapa && l.estado !== etapa) return false;
      if (producto && l.producto !== producto) return false;
      if (productor && l.productor !== productor) return false;
      if (!t) return true;
      const pr = productorDe[l.productor];
      return l.codigo.toLowerCase().includes(t) || pr?.nombre.toLowerCase().includes(t) || pr?.codigo.toLowerCase().includes(t);
    });
  }, [lotes, etapa, producto, productor, texto, productorDe]);

  return (
    <>
      <div className="cabecera">
        <h1>Lotes</h1>
        <button className="primario" onClick={() => setNuevo(true)}>+ Registrar lote sin aviso</button>
      </div>

      <div className="filtros">
        <input placeholder="Buscar por código o nombre…" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <select value={etapa} onChange={(e) => { setEtapa(e.target.value); setParams(e.target.value ? { etapa: e.target.value } : {}); }}>
          <option value="">Todas las etapas</option>
          {ETAPAS.map((e) => <option key={e} value={e}>{NOMBRE_ETAPA[e]}</option>)}
        </select>
        <select value={producto} onChange={(e) => setProducto(e.target.value)}>
          <option value="">Todos los productos</option>
          {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
        <select value={productor} onChange={(e) => setProductor(e.target.value)}>
          <option value="">Todos los productores</option>
          {productores.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
        </select>
      </div>

      <section className="panel sin-relleno">
        {filtrados.length === 0 ? <Vacio>Ningún lote coincide con los filtros.</Vacio> : (
          <table className="clicable">
            <thead><tr><th>Código</th><th>Productor</th><th>Producto</th><th>Etapa</th><th className="num">Estimado</th><th className="num">Neto</th><th>Calidad</th><th className="num">Valor</th><th>Llegada</th></tr></thead>
            <tbody>
              {filtrados.map((l) => (
                <tr key={l.id} onClick={() => setAbierto(l.id)}>
                  <td className="mono">{l.codigo}</td>
                  <td>{productorDe[l.productor]?.nombre}</td>
                  <td>{productoDe[l.producto]?.nombre}</td>
                  <td><Etapa estado={l.estado} /></td>
                  <td className="num">{kg(l.cantidad_estimada)}</td>
                  <td className="num">{l.fecha_recepcion ? kg(l.peso_neto) : "—"}</td>
                  <td>{l.calidad || "—"}</td>
                  <td className="num">{l.estado === "aceptado" ? dinero(l.valor) : "—"}</td>
                  <td>{fecha(l.fecha_recepcion || l.fecha_prevista)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="tenue">{filtrados.length} de {lotes.length} lotes</p>

      {abierto && <DetalleLote id={abierto} onCerrar={() => setAbierto(null)} />}
      {nuevo && <LoteSinAviso onCerrar={() => setNuevo(false)} onCreado={(id) => { setNuevo(false); setAbierto(id); }} />}
    </>
  );
}

// Lote que llega sin aviso: se crea (nace "anunciado", como exige el servidor)
// y acto seguido se recibe con su pesaje. Son dos peticiones y dos eventos.
function LoteSinAviso({ onCerrar, onCreado }) {
  const { productos, productores } = useDatos();
  const [f, setF] = useState({ productor: "", producto: "", bruto: "", recipiente: "" });
  const acc = useAccion();
  const neto = Number(f.bruto || 0) - Number(f.recipiente || 0);
  const cambia = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    if (!(neto > 0)) return acc.setError("El peso neto debe ser mayor que cero.");
    acc.ejecutar(async () => {
      const lote = await pb.collection("lotes").create({
        productor: f.productor, producto: f.producto, cantidad_estimada: neto, fecha_prevista: hoyParaServidor(),
      });
      await pb.collection("lotes").update(lote.id, {
        estado: "recibido", peso_bruto: Number(f.bruto), peso_recipiente: Number(f.recipiente || 0),
      });
      onCreado(lote.id);
    });
  };

  return (
    <Modal titulo="Registrar lote sin aviso previo" onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Campo etiqueta="Productor">
          <select required value={f.productor} onChange={cambia("productor")}>
            <option value="">Seleccione…</option>
            {productores.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Producto">
          <select required value={f.producto} onChange={cambia("producto")}>
            <option value="">Seleccione…</option>
            {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </Campo>
        <div className="fila">
          <Campo etiqueta="Peso bruto (kg)"><input type="number" step="0.01" min="0.01" required value={f.bruto} onChange={cambia("bruto")} /></Campo>
          <Campo etiqueta="Peso del recipiente (kg)"><input type="number" step="0.01" min="0" value={f.recipiente} onChange={cambia("recipiente")} /></Campo>
        </div>
        <p className="tenue">Peso neto: <b>{kg(Math.max(neto, 0))}</b></p>
        <Aviso>{acc.error}</Aviso>
        <div className="acciones">
          <button type="button" onClick={onCerrar}>Cancelar</button>
          <button className="primario" disabled={acc.ocupado}>Registrar y recibir</button>
        </div>
      </form>
    </Modal>
  );
}

export function DetalleLote({ id, onCerrar }) {
  const { loteDe, productorDe, productoDe, puntoDe, eventos, despachos } = useDatos();
  const l = loteDe[id];
  const [fotos, setFotos] = useState([]);
  const [modo, setModo] = useState(""); // "recibir" | "aceptar" | "rechazar" | "cancelar"
  const [f, setF] = useState({ bruto: "", recipiente: "", calidad: "A", motivo: "" });
  const acc = useAccion();

  // Las fotos están en el registro real del lote (la vista no las incluye).
  useEffect(() => {
    let vivo = true;
    pb.collection("lotes").getOne(id).then((r) => vivo && setFotos((r.fotos || []).map((n) => pb.files.getURL(r, n)))).catch(() => {});
    return () => { vivo = false; };
  }, [id]);

  if (!l) return null;
  const producto = productoDe[l.producto];
  const historial = eventos.filter((e) => e.lote === id);
  const salidas = despachos.filter((d) => d.lote === id);
  const cambiar = (datos) => acc.ejecutar(async () => { await pb.collection("lotes").update(id, datos); setModo(""); });
  const neto = Number(f.bruto || 0) - Number(f.recipiente || 0);

  return (
    <Modal titulo={`Lote ${l.codigo}`} onCerrar={onCerrar} ancho={720}>
      <div className="ficha">
        <div><span>Etapa</span><Etapa estado={l.estado} /></div>
        <div><span>Productor</span>{productorDe[l.productor]?.codigo} · {productorDe[l.productor]?.nombre}</div>
        <div><span>Producto</span>{producto?.nombre}</div>
        <div><span>Cantidad estimada</span>{kg(l.cantidad_estimada)}</div>
        <div><span>Llegada prevista</span>{fecha(l.fecha_prevista)}</div>
        {l.fecha_recepcion && <>
          <div><span>Recibido</span>{fechaHora(l.fecha_recepcion)}</div>
          <div><span>Peso neto</span>{kg(l.peso_neto)}</div>
          <div><span>Vence</span>{fecha(l.vencimiento)}</div>
        </>}
        {l.estado === "aceptado" && <>
          <div><span>Calidad</span>{l.calidad} (paga el {l.factor * 100} %)</div>
          <div><span>Precio por kg</span>{dinero(l.precio_kg)}</div>
          <div><span>Valor del lote</span><b>{dinero(l.valor)}</b></div>
          <div><span>Existencia</span>{kg(l.existencia)} de {kg(l.peso_neto)}</div>
        </>}
        {l.estado === "rechazado" && <div className="ancho"><span>Motivo del rechazo</span>{l.motivo_rechazo}</div>}
      </div>

      {fotos.length > 0 && <div className="fotos">{fotos.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Foto del lote" /></a>)}</div>}

      {/* Acciones según la etapa: solo se ofrecen los cambios que permite la tabla */}
      {modo === "" && (
        <div className="acciones izquierda">
          {l.estado === "anunciado" && <>
            <button className="primario" onClick={() => setModo("recibir")}>Recibir y pesar</button>
            <button className="peligro" onClick={() => setModo("cancelar")}>Cancelar anuncio</button>
          </>}
          {l.estado === "recibido" && <button className="primario" disabled={acc.ocupado} onClick={() => cambiar({ estado: "en_control" })}>Pasar a control de calidad</button>}
          {l.estado === "en_control" && <>
            <button className="primario" onClick={() => setModo("aceptar")}>Aceptar</button>
            <button className="peligro" onClick={() => setModo("rechazar")}>Rechazar</button>
          </>}
        </div>
      )}

      {modo === "recibir" && (
        <form className="subform" onSubmit={(e) => { e.preventDefault(); cambiar({ estado: "recibido", peso_bruto: Number(f.bruto), peso_recipiente: Number(f.recipiente || 0) }); }}>
          <div className="fila">
            <Campo etiqueta="Peso bruto (kg)"><input autoFocus type="number" step="0.01" min="0.01" required value={f.bruto} onChange={(e) => setF({ ...f, bruto: e.target.value })} /></Campo>
            <Campo etiqueta="Peso del recipiente (kg)"><input type="number" step="0.01" min="0" value={f.recipiente} onChange={(e) => setF({ ...f, recipiente: e.target.value })} /></Campo>
          </div>
          <p className="tenue">Peso neto: <b>{kg(Math.max(neto, 0))}</b>. Una vez guardados, los pesos no se pueden modificar.</p>
          <div className="acciones"><button type="button" onClick={() => setModo("")}>Volver</button><button className="primario" disabled={acc.ocupado}>Confirmar recepción</button></div>
        </form>
      )}
      {modo === "aceptar" && (
        <form className="subform" onSubmit={(e) => { e.preventDefault(); cambiar({ estado: "aceptado", calidad: f.calidad }); }}>
          <Campo etiqueta="Calidad">
            <select value={f.calidad} onChange={(e) => setF({ ...f, calidad: e.target.value })}>
              {Object.keys(FACTORES).map((c) => <option key={c} value={c}>{c} · paga el {FACTORES[c] * 100} %</option>)}
            </select>
          </Campo>
          <p className="tenue">
            Precio vigente: {dinero(producto?.precio_kg)}/kg. Valor estimado: <b>{dinero(l.peso_neto * (producto?.precio_kg || 0) * FACTORES[f.calidad])}</b>.
            El precio queda fijado en el lote al aceptar.
          </p>
          <div className="acciones"><button type="button" onClick={() => setModo("")}>Volver</button><button className="primario" disabled={acc.ocupado}>Aceptar lote</button></div>
        </form>
      )}
      {modo === "rechazar" && (
        <form className="subform" onSubmit={(e) => { e.preventDefault(); cambiar({ estado: "rechazado", motivo_rechazo: f.motivo }); }}>
          <Campo etiqueta="Motivo del rechazo"><textarea autoFocus required rows={2} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} /></Campo>
          <div className="acciones"><button type="button" onClick={() => setModo("")}>Volver</button><button className="peligro" disabled={acc.ocupado}>Rechazar lote</button></div>
        </form>
      )}
      {modo === "cancelar" && (
        <div className="subform">
          <p>¿Cancelar el anuncio <b>{l.codigo}</b>? Esta acción no se puede deshacer.</p>
          <div className="acciones"><button onClick={() => setModo("")}>No, volver</button><button className="peligro" disabled={acc.ocupado} onClick={() => cambiar({ estado: "cancelado" })}>Sí, cancelar</button></div>
        </div>
      )}
      <Aviso>{acc.error}</Aviso>

      <h3>Historial</h3>
      <ol className="linea-tiempo">
        {historial.map((e) => (
          <li key={e.id}>
            <Etapa estado={e.estado_nuevo} />
            <time>{fechaHora(e.fecha)}</time>
            {e.nota && <span className="tenue">{e.nota}</span>}
          </li>
        ))}
      </ol>

      {salidas.length > 0 && <>
        <h3>Despachos de este lote</h3>
        <table>
          <thead><tr><th>Fecha</th><th>Punto de venta</th><th className="num">Cantidad</th></tr></thead>
          <tbody>{salidas.map((d) => <tr key={d.id}><td>{fechaHora(d.fecha)}</td><td>{puntoDe[d.punto_venta]?.nombre}</td><td className="num">{kg(d.cantidad_kg)}</td></tr>)}</tbody>
        </table>
      </>}
    </Modal>
  );
}
