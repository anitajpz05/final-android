// VERSIÓN 2 · "Nocturno": tema oscuro, acento ámbar, menú lateral y listas densas.
import 'package:flutter/material.dart';

const Color ambar = Color(0xFFFFB300);
const Color carbon = Color(0xFF14171A);
const Color panel = Color(0xFF1E2327);
const Color linea = Color(0xFF30373D);
const Color claro = Color(0xFFE8EAED);
const Color gris = Color(0xFF9AA4AD);
const Color rojo = Color(0xFFEF5350);

ThemeData temaApp() {
  return ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: ambar, brightness: Brightness.dark),
    scaffoldBackgroundColor: carbon,
  );
}

const TextStyle mono = TextStyle(fontFamily: 'monospace', letterSpacing: 0.5);

Color colorEtapa(String e) {
  switch (e) {
    case 'anunciado':
      return const Color(0xFF64B5F6);
    case 'recibido':
      return const Color(0xFFBA68C8);
    case 'en_control':
      return ambar;
    case 'aceptado':
      return const Color(0xFF81C784);
    case 'rechazado':
      return rojo;
    default:
      return gris;
  }
}

InputDecoration campo(String etiqueta, {String? ayuda, String? sufijo}) {
  return InputDecoration(
    labelText: etiqueta,
    helperText: ayuda,
    suffixText: sufijo,
    filled: true,
    fillColor: panel,
    enabledBorder: const OutlineInputBorder(borderRadius: BorderRadius.zero, borderSide: BorderSide(color: linea)),
    focusedBorder: const OutlineInputBorder(borderRadius: BorderRadius.zero, borderSide: BorderSide(color: ambar, width: 2)),
  );
}

/// Botón principal de esta versión: rectangular, ámbar, texto en mayúsculas.
ButtonStyle botonAmbar() {
  return FilledButton.styleFrom(
    backgroundColor: ambar,
    foregroundColor: Colors.black,
    disabledBackgroundColor: linea,
    disabledForegroundColor: gris,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
    padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 20),
    textStyle: const TextStyle(fontWeight: FontWeight.w800, letterSpacing: 1.2),
  );
}
