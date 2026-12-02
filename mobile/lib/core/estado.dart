// Estado de la aplicación (ChangeNotifier). Es la única fuente de verdad de
// las pantallas: ellas leen de aquí y llaman a sus métodos; nunca calculan
// saldos ni valores por su cuenta.
import 'dart:async';

import 'package:flutter/widgets.dart';

import 'almacen.dart';
import 'api.dart';
import 'modelos.dart';

class EstadoApp extends ChangeNotifier {
  final Almacen almacen;
  late Api api;
  late String servidor;

  EstadoApp(this.almacen) {
    servidor = almacen.servidor ?? urlPorDefecto;
    api = Api(servidor);
  }

  bool iniciando = true;
  bool enLinea = true;
  bool sincronizando = false;

  Productor? productor;
  List<Producto> productos = [];
  List<Lote> lotes = [];
  List<Evento> eventos = [];
  List<Pago> pagos = [];
  Cuenta cuenta = const Cuenta({});
  DateTime? ultimaSync;

  Timer? _reintento; // mientras no hay conexión, reintenta cada 8 s
  Timer? _rebote; // agrupa varios avisos de tiempo real en una sola recarga
  bool _suscrito = false;

  // ------------------------------------------------------------ consultas
  Producto? productoDe(String id) {
    for (final p in productos) {
      if (p.id == id) return p;
    }
    return null;
  }

  String nombreProducto(String id) => productoDe(id)?.nombre ?? 'Producto';

  /// Versión actual de un lote (cambia sola cuando llega un aviso en tiempo real).
  Lote? lotePorId(String id) {
    for (final l in lotes) {
      if (l.id == id) return l;
    }
    return null;
  }

  List<Evento> eventosDe(String loteId) => eventos.where((e) => e.loteId == loteId).toList();

  List<Lote> lotesEn(String? etapa) =>
      etapa == null ? lotes : lotes.where((l) => l.estado == etapa).toList();

  int cuantosEn(String etapa) => lotes.where((l) => l.estado == etapa).length;

  // ------------------------------------------------------------ arranque
  /// Al abrir: primero se pinta lo guardado en el teléfono (funciona sin
  /// conexión) y después se intenta traer lo último del servidor.
  Future<void> iniciar() async {
    final guardado = almacen.leerInstantanea();
    if (guardado != null) _aplicar(guardado);
    iniciando = false;
    notifyListeners();
    if (productor != null) await sincronizar();
  }

  void _aplicar(Instantanea i) {
    productor = i.productor;
    productos = i.productos;
    lotes = i.lotes;
    eventos = i.eventos;
    pagos = i.pagos;
    cuenta = i.cuenta;
    ultimaSync = i.fecha;
  }

  // ------------------------------------------------------------ sesión
  /// Entra con el código de productor. Devuelve null si todo fue bien o el
  /// mensaje de error a mostrar.
  Future<String?> entrar(String codigo, {String? servidorNuevo}) async {
    final url = (servidorNuevo ?? '').trim();
    if (url.isNotEmpty && url != servidor) {
      servidor = url;
      api = Api(servidor);
      await almacen.guardarServidor(servidor);
    }
    try {
      final encontrado = await api.buscarProductor(codigo.trim().toUpperCase());
      if (encontrado == null) return 'No existe ningún productor con ese código.';
      final datos = await api.cargar(encontrado);
      _aplicar(datos);
      await almacen.guardarInstantanea(datos);
      _ponerEnLinea(true);
      notifyListeners();
      return null;
    } on ErrorApi catch (e) {
      return e.mensaje;
    }
  }

  Future<void> salir() async {
    _reintento?.cancel();
    _rebote?.cancel();
    _suscrito = false;
    await api.desuscribir();
    await almacen.borrarInstantanea();
    productor = null;
    productos = [];
    lotes = [];
    eventos = [];
    pagos = [];
    cuenta = const Cuenta({});
    ultimaSync = null;
    enLinea = true;
    notifyListeners();
  }

  // ------------------------------------------------------------ sincronización
  /// Vuelve a pedir todo al servidor. Si falla por conexión, la app se queda
  /// con el último dato conocido y pasa a modo "sin conexión".
  Future<void> sincronizar() async {
    final quien = productor;
    if (quien == null || sincronizando) return;
    sincronizando = true;
    notifyListeners();
    try {
      final datos = await api.cargar(quien);
      if (productor?.id == quien.id) {
        _aplicar(datos);
        await almacen.guardarInstantanea(datos);
        _ponerEnLinea(true);
      }
    } on ErrorApi catch (e) {
      if (e.sinConexion) _ponerEnLinea(false);
    } finally {
      sincronizando = false;
      notifyListeners();
    }
  }

  void _ponerEnLinea(bool valor) {
    enLinea = valor;
    if (valor) {
      _reintento?.cancel();
      _reintento = null;
      if (!_suscrito) _suscribir();
    } else {
      _suscrito = false;
      _reintento ??= Timer.periodic(const Duration(seconds: 8), (_) => sincronizar());
    }
  }

  Future<void> _suscribir() async {
    final quien = productor;
    if (quien == null) return;
    _suscrito = true;
    try {
      await api.desuscribir();
      await api.suscribir(quien.id, _alCambiarAlgo);
      // Si se corta el canal de tiempo real se comprueba la conexión.
      api.pb.realtime.onDisconnect = (_) => _alCambiarAlgo();
    } catch (_) {
      _suscrito = false;
    }
  }

  /// Llega un aviso en tiempo real: se recarga desde el servidor. Un cambio de
  /// etapa produce dos avisos (lote y evento); el rebote los une en una recarga.
  void _alCambiarAlgo() {
    _rebote?.cancel();
    _rebote = Timer(const Duration(milliseconds: 200), sincronizar);
  }

  // ------------------------------------------------------------ acciones
  /// Anuncia una entrega y devuelve el código de lote que asignó el servidor.
  /// Lanza [ErrorApi] con el mensaje del servidor si la rechaza.
  Future<String> anunciar({
    required String productoId,
    required double kilos,
    required DateTime fecha,
    List<String> fotos = const [],
  }) async {
    final quien = productor;
    if (quien == null) throw const ErrorApi('No hay ningún productor identificado.');
    try {
      final codigo = await api.anunciar(
          productorId: quien.id, productoId: productoId, kilos: kilos, fecha: fecha, fotos: fotos);
      await sincronizar();
      return codigo;
    } on ErrorApi catch (e) {
      if (e.sinConexion) {
        _ponerEnLinea(false);
        notifyListeners();
      }
      rethrow;
    }
  }

  Future<void> cancelar(Lote lote) async {
    try {
      await api.cancelar(lote.id);
      await sincronizar();
    } on ErrorApi catch (e) {
      if (e.sinConexion) {
        _ponerEnLinea(false);
        notifyListeners();
      } else {
        await sincronizar(); // p. ej. el centro lo recibió justo antes: se refresca
      }
      rethrow;
    }
  }

  @override
  void dispose() {
    _reintento?.cancel();
    _rebote?.cancel();
    super.dispose();
  }
}

/// Pone el estado al alcance de todo el árbol de widgets. Cualquier widget que
/// llame a `Alcance.de(context)` se redibuja cuando el estado avisa de un cambio.
class Alcance extends InheritedNotifier<EstadoApp> {
  const Alcance({super.key, required EstadoApp estado, required super.child})
      : super(notifier: estado);

  static EstadoApp de(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<Alcance>()!.notifier!;
}
