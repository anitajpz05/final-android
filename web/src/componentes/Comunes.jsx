import { useEffect, useState } from "react";
import { NOMBRE_ETAPA } from "../util";
import { mensajeError } from "../pb";

export function Etapa({ estado }) {
  return <span className={`etapa etapa-${estado}`}>{NOMBRE_ETAPA[estado] || estado}</span>;
}

export function Modal({ titulo, onCerrar, children, ancho }) {
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" style={{ maxWidth: ancho || 560 }} role="dialog" aria-modal="true">
        <header>
          <h2>{titulo}</h2>
          <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        </header>
        <div className="cuerpo-modal">{children}</div>
      </div>
    </div>
  );
}

// Envuelve una acción contra el servidor: bloquea el botón mientras corre
// y muestra el mensaje de error que devuelve PocketBase si falla.
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const ejecutar = async (fn) => {
    setOcupado(true); setError("");
    try { await fn(); return true; }
    catch (e) { setError(mensajeError(e)); return false; }
    finally { setOcupado(false); }
  };
  return { ocupado, error, setError, ejecutar };
}

export const Aviso = ({ children, tipo = "error" }) => (children ? <p className={`aviso aviso-${tipo}`}>{children}</p> : null);

export function Campo({ etiqueta, children, ayuda }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {children}
      {ayuda && <small>{ayuda}</small>}
    </label>
  );
}

export const Vacio = ({ children }) => <p className="vacio">{children}</p>;
