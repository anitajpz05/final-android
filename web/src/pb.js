// Cliente único de PocketBase (SDK oficial de JavaScript) para todo el panel.
import PocketBase from "pocketbase";

export const pb = new PocketBase(import.meta.env.VITE_PB_URL || "http://127.0.0.1:8090");
// Varias pantallas piden lo mismo a la vez; sin esto el SDK cancela las peticiones repetidas.
pb.autoCancellation(false);

// Convierte un error del SDK en un mensaje legible en español.
export function mensajeError(e) {
  if (!e) return "Error desconocido.";
  if (e.status === 0) return "No se pudo conectar con el servidor.";
  const datos = e.response?.data || {};
  const campos = Object.keys(datos);
  if (campos.length) {
    return campos.map((c) => {
      const cod = datos[c].code;
      if (cod === "validation_not_unique") return `Ya existe un registro con ese valor en "${c}".`;
      if (cod === "validation_invalid_format") return `El campo "${c}" no tiene el formato correcto.`;
      if (cod === "validation_required") return `El campo "${c}" es obligatorio.`;
      return `${c}: ${datos[c].message}`;
    }).join(" ");
  }
  return e.response?.message || e.message || "Error desconocido.";
}
