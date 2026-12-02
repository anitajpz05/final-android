// Modelos de datos. Cada uno envuelve el mapa JSON tal como lo devuelve el
// servidor, así el mismo mapa sirve para pintar y para guardar la caché.

double _numero(dynamic v) {
  if (v is num) return v.toDouble();
  return double.tryParse('$v') ?? 0;
}

String _texto(dynamic v) => v == null ? '' : '$v';

class Productor {
  final Map<String, dynamic> m;
  const Productor(this.m);
  String get id => _texto(m['id']);
  String get codigo => _texto(m['codigo']);
  String get nombre => _texto(m['nombre']);
  String get telefono => _texto(m['telefono']);
  String get zona => _texto(m['zona']);
}

class Producto {
  final Map<String, dynamic> m;
  const Producto(this.m);
  String get id => _texto(m['id']);
  String get nombre => _texto(m['nombre']);
  double get precioKg => _numero(m['precio_kg']);
  int get vidaUtilDias => _numero(m['vida_util_dias']).round();

  /// Precio que se paga por kilo según la calidad (A 100 %, B 70 %, C 40 %).
  double precioSegun(String calidad) => precioKg * (factores[calidad] ?? 0);
}

/// Factor de pago de cada calidad. Solo se usa para MOSTRAR los precios;
/// el valor real de cada lote lo calcula el servidor.
const Map<String, double> factores = {'A': 1.0, 'B': 0.7, 'C': 0.4};

/// Un lote tal como lo entrega la vista `vista_lotes`: trae ya calculados
/// el peso neto, el valor y el vencimiento.
class Lote {
  final Map<String, dynamic> m;
  const Lote(this.m);
  String get id => _texto(m['id']);
  String get codigo => _texto(m['codigo']);
  String get estado => _texto(m['estado']);
  String get productoId => _texto(m['producto']);
  String get calidad => _texto(m['calidad']);
  double get precioKg => _numero(m['precio_kg']);
  double get cantidadEstimada => _numero(m['cantidad_estimada']);
  String get fechaPrevista => _texto(m['fecha_prevista']);
  String get fechaRecepcion => _texto(m['fecha_recepcion']);
  String get motivoRechazo => _texto(m['motivo_rechazo']);
  double get pesoNeto => _numero(m['peso_neto']);
  double get factor => _numero(m['factor']);
  double get valor => _numero(m['valor']);
  String get vencimiento => _texto(m['vencimiento']);

  bool get pesado => fechaRecepcion.isNotEmpty;
  bool get aceptado => estado == 'aceptado';
  bool get rechazado => estado == 'rechazado';

  /// Solo se puede cancelar mientras siga anunciado.
  bool get cancelable => estado == 'anunciado';
}

class Evento {
  final Map<String, dynamic> m;
  const Evento(this.m);
  String get id => _texto(m['id']);
  String get loteId => _texto(m['lote']);
  String get estadoNuevo => _texto(m['estado_nuevo']);
  String get fecha => _texto(m['fecha']);
  String get nota => _texto(m['nota']);
}

class Pago {
  final Map<String, dynamic> m;
  const Pago(this.m);
  String get id => _texto(m['id']);
  double get monto => _numero(m['monto']);
  String get fecha => _texto(m['fecha']);
  String get nota => _texto(m['nota']);
}

/// Cuenta del productor según la vista `vista_cuentas`.
class Cuenta {
  final Map<String, dynamic> m;
  const Cuenta(this.m);
  double get acreditado => _numero(m['acreditado']);
  double get pagado => _numero(m['pagado']);
  double get saldo => _numero(m['saldo']);
}

/// Todo lo que la app sabe de un productor en un momento dado.
/// Es lo que se guarda en el teléfono para poder abrir sin conexión.
class Instantanea {
  final Productor productor;
  final List<Producto> productos;
  final List<Lote> lotes;
  final List<Evento> eventos;
  final List<Pago> pagos;
  final Cuenta cuenta;
  final DateTime fecha;

  const Instantanea({
    required this.productor,
    required this.productos,
    required this.lotes,
    required this.eventos,
    required this.pagos,
    required this.cuenta,
    required this.fecha,
  });

  Map<String, dynamic> aJson() => {
        'productor': productor.m,
        'productos': productos.map((x) => x.m).toList(),
        'lotes': lotes.map((x) => x.m).toList(),
        'eventos': eventos.map((x) => x.m).toList(),
        'pagos': pagos.map((x) => x.m).toList(),
        'cuenta': cuenta.m,
        'fecha': fecha.toIso8601String(),
      };

  static List<Map<String, dynamic>> _lista(dynamic v) {
    if (v is! List) return [];
    return v.map((x) => Map<String, dynamic>.from(x as Map)).toList();
  }

  factory Instantanea.deJson(Map<String, dynamic> j) {
    return Instantanea(
      productor: Productor(Map<String, dynamic>.from(j['productor'] as Map)),
      productos: _lista(j['productos']).map((x) => Producto(x)).toList(),
      lotes: _lista(j['lotes']).map((x) => Lote(x)).toList(),
      eventos: _lista(j['eventos']).map((x) => Evento(x)).toList(),
      pagos: _lista(j['pagos']).map((x) => Pago(x)).toList(),
      cuenta: Cuenta(Map<String, dynamic>.from((j['cuenta'] ?? {}) as Map)),
      fecha: DateTime.tryParse('${j['fecha']}') ?? DateTime.now(),
    );
  }
}
