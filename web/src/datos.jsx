// Almacén de datos del panel.
// Carga todas las colecciones y se suscribe al tiempo real de PocketBase:
// ante CUALQUIER cambio (otro navegador, la app del productor, la API)
// vuelve a pedir los datos al servidor. Nunca se calcula un total "de memoria":
// lo que se pinta es siempre lo que devolvió el servidor (garantía 8).
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { pb } from "./pb";

const Ctx = createContext(null);
export const useDatos = () => useContext(Ctx);

// Colecciones reales (emiten tiempo real) y vistas calculadas (solo lectura).
const BASE = ["productores", "productos", "puntos_venta", "lotes", "eventos", "despachos", "pagos"];

export function DatosProvider({ children }) {
  const [datos, setDatos] = useState({
    productores: [], productos: [], puntos: [], lotes: [], cuentas: [], eventos: [], despachos: [], pagos: [],
    cargando: true, error: null, enVivo: false,
  });
  const temporizador = useRef(null);

  const cargar = useCallback(async () => {
    try {
      const [productores, productos, puntos, lotes, cuentas, eventos, despachos, pagos] = await Promise.all([
        pb.collection("productores").getFullList({ sort: "codigo" }),
        pb.collection("productos").getFullList({ sort: "nombre" }),
        pb.collection("puntos_venta").getFullList({ sort: "nombre" }),
        pb.collection("vista_lotes").getFullList({ sort: "-created" }),
        pb.collection("vista_cuentas").getFullList({ sort: "codigo" }),
        pb.collection("eventos").getFullList({ sort: "fecha" }),
        pb.collection("despachos").getFullList({ sort: "-fecha" }),
        pb.collection("pagos").getFullList({ sort: "-fecha" }),
      ]);
      setDatos((d) => ({ ...d, productores, productos, puntos, lotes, cuentas, eventos, despachos, pagos, cargando: false, error: null }));
    } catch (e) {
      setDatos((d) => ({ ...d, cargando: false, error: "No se pudo conectar con el servidor PocketBase." }));
    }
  }, []);

  useEffect(() => {
    cargar();
    // Varios eventos seguidos (p. ej. lote + evento) provocan una sola recarga.
    const programar = () => {
      clearTimeout(temporizador.current);
      temporizador.current = setTimeout(cargar, 150);
    };
    let activo = true;
    Promise.all(BASE.map((c) => pb.collection(c).subscribe("*", programar)))
      .then(() => activo && setDatos((d) => ({ ...d, enVivo: true })))
      .catch(() => {});
    // Si se cae la conexión, al volver se recarga todo y se marca el estado.
    pb.realtime.onDisconnect = () => setDatos((d) => ({ ...d, enVivo: false }));
    const alVolver = () => cargar();
    window.addEventListener("online", alVolver);
    const latido = setInterval(() => setDatos((d) => (d.enVivo === pb.realtime.isConnected ? d : { ...d, enVivo: pb.realtime.isConnected })), 3000);
    return () => {
      activo = false;
      clearTimeout(temporizador.current);
      clearInterval(latido);
      window.removeEventListener("online", alVolver);
      BASE.forEach((c) => pb.collection(c).unsubscribe("*"));
    };
  }, [cargar]);

  // Búsquedas rápidas por id
  const por = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]));
  const valor = {
    ...datos, recargar: cargar,
    productorDe: por(datos.productores), productoDe: por(datos.productos),
    puntoDe: por(datos.puntos), loteDe: por(datos.lotes), cuentaDe: por(datos.cuentas),
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
