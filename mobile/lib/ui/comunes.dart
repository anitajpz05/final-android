import 'package:flutter/material.dart';

import '../core/estado.dart';
import '../core/formato.dart';
import 'tema.dart';

/// Nombre de la etapa en mayúsculas y con su color (sin fondo).
class TextoEtapa extends StatelessWidget {
  final String etapa;
  final double tamano;
  const TextoEtapa(this.etapa, {super.key, this.tamano = 11.5});

  @override
  Widget build(BuildContext context) {
    return Text(nombreEtapa(etapa).toUpperCase(),
        style: TextStyle(color: colorEtapa(etapa), fontWeight: FontWeight.w800, fontSize: tamano, letterSpacing: 1));
  }
}

/// Franja fija bajo la barra superior cuando no hay conexión.
class FranjaSinConexion extends StatelessWidget {
  const FranjaSinConexion({super.key});

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    if (estado.enLinea) return const SizedBox.shrink();
    return InkWell(
      onTap: estado.sincronizando ? null : estado.sincronizar,
      child: Container(
        width: double.infinity,
        color: ambar,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        child: Text(
          'SIN CONEXIÓN · Datos del ${momento(estado.ultimaSync)}. Pueden estar desactualizados. Toque para reintentar.',
          style: const TextStyle(color: Colors.black, fontWeight: FontWeight.w700, fontSize: 12.5),
        ),
      ),
    );
  }
}

/// Título de bloque: texto pequeño en mayúsculas con una línea debajo.
class Titulo extends StatelessWidget {
  final String texto;
  const Titulo(this.texto, {super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(top: 22, bottom: 8),
      padding: const EdgeInsets.only(bottom: 6),
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: linea))),
      child: Text(texto.toUpperCase(), style: const TextStyle(color: gris, fontSize: 11.5, fontWeight: FontWeight.w700, letterSpacing: 1.4)),
    );
  }
}

/// Renglón clave/valor de las fichas.
class Renglon extends StatelessWidget {
  final String clave;
  final String valor;
  final Color? color;
  const Renglon(this.clave, this.valor, {super.key, this.color});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(children: [
        Expanded(child: Text(clave, style: const TextStyle(color: gris))),
        Text(valor, style: mono.copyWith(color: color ?? claro, fontWeight: FontWeight.w700)),
      ]),
    );
  }
}

class SinDatos extends StatelessWidget {
  final String texto;
  const SinDatos(this.texto, {super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(36),
      child: Text('— $texto —', textAlign: TextAlign.center, style: const TextStyle(color: gris)),
    );
  }
}
