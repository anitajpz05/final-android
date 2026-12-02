export const ETAPAS = ["anunciado", "recibido", "en_control", "aceptado", "rechazado", "cancelado"];
export const NOMBRE_ETAPA = {
  anunciado: "Anunciado", recibido: "Recibido", en_control: "En control",
  aceptado: "Aceptado", rechazado: "Rechazado", cancelado: "Cancelado",
};
export const FACTORES = { A: 1.0, B: 0.7, C: 0.4 };

export const kg = (n) => `${Number(n || 0).toLocaleString("es-CU", { maximumFractionDigits: 2 })} kg`;
export const dinero = (n) => `$${Number(n || 0).toLocaleString("es-CU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// PocketBase guarda "2026-11-25 03:41:00.000Z" (UTC); se muestra en hora local.
export function fechaHora(s) {
  if (!s) return "—";
  const d = new Date(s.replace(" ", "T"));
  return d.toLocaleString("es-CU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
export function fecha(s) {
  if (!s) return "—";
  if (s.length === 10) { const [a, m, d] = s.split("-"); return `${d}/${m}/${a}`; } // "YYYY-MM-DD" de la vista
  return new Date(s.replace(" ", "T")).toLocaleDateString("es-CU", { day: "2-digit", month: "2-digit", year: "numeric" });
}
// Día local de hoy como fecha que entiende PocketBase (mediodía UTC para no cambiar de día)
export function hoyParaServidor() {
  const d = new Date();
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} 12:00:00.000Z`;
}
// Estado de vencimiento de un lote aceptado con existencias
export function vencimiento(l) {
  if (l.dias_para_vencer < 0) return { clase: "vencido", texto: "Vencido" };
  if (l.dias_para_vencer === 0) return { clase: "porvencer", texto: "Vence hoy" };
  if (l.dias_para_vencer <= 2) return { clase: "porvencer", texto: `Vence en ${l.dias_para_vencer} d` };
  return { clase: "ok", texto: `${l.dias_para_vencer} días` };
}
