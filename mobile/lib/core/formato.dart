// Textos, formatos y validaciones comunes (sin nada visual).

const List<String> etapas = ['anunciado', 'recibido', 'en_control', 'aceptado', 'rechazado', 'cancelado'];

/// Camino normal de un lote; rechazado y cancelado son salidas.
const List<String> caminoNormal = ['anunciado', 'recibido', 'en_control', 'aceptado'];

String nombreEtapa(String e) {
  switch (e) {
    case 'anunciado':
      return 'Anunciado';
    case 'recibido':
      return 'Recibido';
    case 'en_control':
      return 'En control';
    case 'aceptado':
      return 'Aceptado';
    case 'rechazado':
      return 'Rechazado';
    case 'cancelado':
      return 'Cancelado';
    default:
      return e;
  }
}

String explicacionEtapa(String e) {
  switch (e) {
    case 'anunciado':
      return 'El centro espera su entrega.';
    case 'recibido':
      return 'El lote llegó al centro y fue pesado.';
    case 'en_control':
      return 'El centro está revisando la calidad.';
    case 'aceptado':
      return 'Pasó el control y se acreditó en su cuenta.';
    case 'rechazado':
      return 'No pasó el control de calidad. No se paga.';
    case 'cancelado':
      return 'Usted canceló este anuncio.';
    default:
      return '';
  }
}

String _dos(int n) => n.toString().padLeft(2, '0');

/// Convierte una fecha de PocketBase ("2026-11-25 03:41:00.000Z", en UTC)
/// o un día suelto ("2026-11-27") a hora local.
DateTime? leerFecha(String s) {
  if (s.isEmpty) return null;
  final d = DateTime.tryParse(s.replaceFirst(' ', 'T'));
  return d?.toLocal();
}

String fechaCorta(String s) {
  final d = leerFecha(s);
  if (d == null) return '—';
  return '${_dos(d.day)}/${_dos(d.month)}/${d.year}';
}

String fechaHora(String s) {
  final d = leerFecha(s);
  if (d == null) return '—';
  return '${_dos(d.day)}/${_dos(d.month)}/${d.year} ${_dos(d.hour)}:${_dos(d.minute)}';
}

String diaCorto(DateTime d) => '${_dos(d.day)}/${_dos(d.month)}/${d.year}';

String momento(DateTime? d) {
  if (d == null) return 'nunca';
  return '${_dos(d.day)}/${_dos(d.month)} a las ${_dos(d.hour)}:${_dos(d.minute)}';
}

String _miles(String entero) {
  final b = StringBuffer();
  for (var i = 0; i < entero.length; i++) {
    if (i > 0 && (entero.length - i) % 3 == 0) b.write(',');
    b.write(entero[i]);
  }
  return b.toString();
}

String dinero(double n) {
  final partes = n.abs().toStringAsFixed(2).split('.');
  return '${n < 0 ? '-' : ''}\$${_miles(partes[0])}.${partes[1]}';
}

String kilos(double n) {
  final texto = n == n.roundToDouble() ? n.toStringAsFixed(0) : n.toStringAsFixed(2);
  final partes = texto.split('.');
  return '${_miles(partes[0])}${partes.length > 1 ? '.${partes[1]}' : ''} kg';
}

String porciento(double factor) => '${(factor * 100).round()} %';

/// Valida la cantidad estimada. Devuelve el error o null si es válida.
String? validarKilos(String texto) {
  final n = double.tryParse(texto.trim().replaceAll(',', '.'));
  if (n == null) return 'Escriba la cantidad en kilos.';
  if (n <= 0) return 'La cantidad debe ser mayor que cero.';
  return null;
}

double leerKilos(String texto) => double.tryParse(texto.trim().replaceAll(',', '.')) ?? 0;

/// Hoy a las 00:00, primera fecha válida para anunciar una entrega.
DateTime hoy() {
  final a = DateTime.now();
  return DateTime(a.year, a.month, a.day);
}
