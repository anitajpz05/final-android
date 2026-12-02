// Almacenamiento local (SharedPreferences): servidor elegido y la última
// instantánea de datos. Guardar la instantánea es lo que permite abrir la
// app sin conexión; dentro de ella va el productor, es decir, su código.
import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'modelos.dart';

class Almacen {
  final SharedPreferences _p;
  Almacen(this._p);

  static Future<Almacen> abrir() async => Almacen(await SharedPreferences.getInstance());

  static const _kServidor = 'servidor';
  static const _kDatos = 'instantanea';

  String? get servidor => _p.getString(_kServidor);
  Future<void> guardarServidor(String url) => _p.setString(_kServidor, url);

  Instantanea? leerInstantanea() {
    final texto = _p.getString(_kDatos);
    if (texto == null) return null;
    try {
      return Instantanea.deJson(Map<String, dynamic>.from(jsonDecode(texto) as Map));
    } catch (_) {
      return null; // caché dañada: se ignora y se pedirá el código de nuevo
    }
  }

  Future<void> guardarInstantanea(Instantanea i) => _p.setString(_kDatos, jsonEncode(i.aJson()));

  /// Cierra la sesión: olvida el código y los datos guardados (no el servidor).
  Future<void> borrarInstantanea() => _p.remove(_kDatos);
}
