// Toda la comunicación con el servidor pasa por esta clase, que usa el SDK
// oficial de PocketBase para Dart. Las pantallas nunca hablan con el SDK.
import 'package:http/http.dart' as http;
import 'package:pocketbase/pocketbase.dart';

import 'modelos.dart';

/// Dirección del servidor por defecto. 10.0.2.2 es "la PC" vista desde el
/// emulador de Android. Se puede cambiar al compilar con
/// --dart-define=PB_URL=http://192.168.x.x:8090 o desde la pantalla de entrada.
const String urlPorDefecto =
    String.fromEnvironment('PB_URL', defaultValue: 'http://10.0.2.2:8090');

/// Error ya traducido a un mensaje que se le puede mostrar al productor.
class ErrorApi implements Exception {
  final String mensaje;
  final bool sinConexion;
  const ErrorApi(this.mensaje, {this.sinConexion = false});
  @override
  String toString() => mensaje;
}

class Api {
  final PocketBase pb;
  Api(String url) : pb = PocketBase(url);

  /// Convierte cualquier excepción en un [ErrorApi].
  /// statusCode 0 significa que la petición ni siquiera llegó al servidor.
  static ErrorApi traducir(Object e) {
    if (e is ErrorApi) return e;
    if (e is ClientException) {
      if (e.statusCode == 0) {
        return const ErrorApi('No hay conexión con el servidor.', sinConexion: true);
      }
      final mensaje = e.response['message'];
      if (mensaje is String && mensaje.isNotEmpty) return ErrorApi(mensaje);
      return ErrorApi('El servidor respondió con el error ${e.statusCode}.');
    }
    return const ErrorApi('No hay conexión con el servidor.', sinConexion: true);
  }

  /// Busca un productor por su código. Devuelve null si no existe.
  Future<Productor?> buscarProductor(String codigo) async {
    try {
      final r = await pb
          .collection('productores')
          .getFirstListItem(pb.filter('codigo = {:c}', {'c': codigo}));
      return Productor(r.toJson());
    } on ClientException catch (e) {
      if (e.statusCode == 404) return null;
      throw traducir(e);
    } catch (e) {
      throw traducir(e);
    }
  }

  /// Descarga todo lo del productor en paralelo.
  Future<Instantanea> cargar(Productor productor) async {
    try {
      final suyo = pb.filter('productor = {:p}', {'p': productor.id});
      final r = await Future.wait([
        pb.collection('productos').getFullList(sort: 'nombre'),
        pb.collection('vista_lotes').getFullList(filter: suyo, sort: '-created'),
        pb.collection('eventos').getFullList(
            filter: pb.filter('lote.productor = {:p}', {'p': productor.id}), sort: 'fecha'),
        pb.collection('pagos').getFullList(filter: suyo, sort: '-fecha'),
        pb.collection('vista_cuentas').getFullList(filter: pb.filter('id = {:p}', {'p': productor.id})),
      ]);
      return Instantanea(
        productor: productor,
        productos: r[0].map((x) => Producto(x.toJson())).toList(),
        lotes: r[1].map((x) => Lote(x.toJson())).toList(),
        eventos: r[2].map((x) => Evento(x.toJson())).toList(),
        pagos: r[3].map((x) => Pago(x.toJson())).toList(),
        cuenta: Cuenta(r[4].isEmpty ? <String, dynamic>{} : r[4].first.toJson()),
        fecha: DateTime.now(),
      );
    } catch (e) {
      throw traducir(e);
    }
  }

  /// Anuncia una entrega. El servidor fija estado y código; aquí solo se
  /// envían los datos del productor. Devuelve el código del lote creado.
  Future<String> anunciar({
    required String productorId,
    required String productoId,
    required double kilos,
    required DateTime fecha,
    List<String> fotos = const [],
  }) async {
    try {
      final archivos = <http.MultipartFile>[];
      for (final ruta in fotos.take(3)) {
        archivos.add(await http.MultipartFile.fromPath('fotos', ruta));
      }
      final r = await pb.collection('lotes').create(
        body: {
          'productor': productorId,
          'producto': productoId,
          'cantidad_estimada': kilos,
          'fecha_prevista': fechaParaServidor(fecha),
        },
        files: archivos,
      );
      return r.getStringValue('codigo');
    } catch (e) {
      throw traducir(e);
    }
  }

  /// Cancela un anuncio. Si el lote ya no está "anunciado" el servidor lo rechaza.
  Future<void> cancelar(String loteId) async {
    try {
      await pb.collection('lotes').update(loteId, body: {'estado': 'cancelado'});
    } catch (e) {
      throw traducir(e);
    }
  }

  /// Direcciones de las fotos de un lote (están en el registro real, no en la vista).
  Future<List<String>> fotosDe(String loteId) async {
    try {
      final r = await pb.collection('lotes').getOne(loteId);
      final nombres = r.data['fotos'];
      if (nombres is! List) return [];
      return nombres.map((n) => pb.files.getURL(r, '$n').toString()).toList();
    } catch (e) {
      throw traducir(e);
    }
  }

  static const _colecciones = ['lotes', 'eventos', 'pagos', 'productos'];

  /// Tiempo real: avisa cuando cambia algo que le interesa a este productor.
  /// Los filtros hacen que el servidor solo envíe SUS lotes, eventos y pagos.
  Future<void> suscribir(String productorId, void Function() alCambiar) async {
    final suyo = pb.filter('productor = {:p}', {'p': productorId});
    await pb.collection('lotes').subscribe('*', (e) => alCambiar(), filter: suyo);
    await pb.collection('eventos').subscribe('*', (e) => alCambiar(),
        filter: pb.filter('lote.productor = {:p}', {'p': productorId}));
    await pb.collection('pagos').subscribe('*', (e) => alCambiar(), filter: suyo);
    await pb.collection('productos').subscribe('*', (e) => alCambiar());
  }

  Future<void> desuscribir() async {
    for (final c in _colecciones) {
      try {
        await pb.collection(c).unsubscribe();
      } catch (_) {
        // sin conexión no hay nada que cancelar
      }
    }
  }
}

/// El día elegido, a mediodía UTC, en el formato de fecha de PocketBase.
/// Se usa mediodía para que el cambio de zona horaria no mueva el día.
String fechaParaServidor(DateTime d) {
  String dos(int n) => n.toString().padLeft(2, '0');
  return '${d.year}-${dos(d.month)}-${dos(d.day)} 12:00:00.000Z';
}
