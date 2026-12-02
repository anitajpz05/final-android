import 'package:flutter/material.dart';

import '../core/estado.dart';
import '../core/formato.dart';
import '../core/modelos.dart';
import 'comunes.dart';
import 'tema.dart';

/// Precios vigentes como tabla comparativa: una fila por producto, una columna por calidad.
class SeccionPrecios extends StatelessWidget {
  const SeccionPrecios({super.key});

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    return RefreshIndicator(
      color: ambar,
      onRefresh: estado.sincronizar,
      child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.fromLTRB(18, 8, 18, 30), children: [
        const Titulo('Precio por kilo según la calidad'),
        Table(
          columnWidths: const {0: FlexColumnWidth(1.6), 1: FlexColumnWidth(1), 2: FlexColumnWidth(1), 3: FlexColumnWidth(1)},
          border: const TableBorder(horizontalInside: BorderSide(color: linea)),
          children: [
            TableRow(children: [
              _celda('PRODUCTO', encabezado: true, izquierda: true),
              for (final c in factores.keys) _celda('$c · ${porciento(factores[c] ?? 0)}', encabezado: true),
            ]),
            for (final p in estado.productos)
              TableRow(children: [
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(p.nombre, style: const TextStyle(color: claro, fontWeight: FontWeight.w800, fontSize: 15)),
                    Text('${p.vidaUtilDias} días de vida útil', style: const TextStyle(color: gris, fontSize: 11.5)),
                  ]),
                ),
                for (final c in factores.keys) _precio(p, c),
              ]),
          ],
        ),
        const Titulo('Cómo se calcula'),
        const Text(
          'Valor del lote = peso neto × precio por kilo × factor de la calidad.\n'
          'El precio se congela el día en que el centro acepta el lote: los cambios posteriores no lo afectan.',
          style: TextStyle(color: gris, height: 1.5),
        ),
      ]),
    );
  }

  Widget _celda(String texto, {bool encabezado = false, bool izquierda = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Text(texto,
          textAlign: izquierda ? TextAlign.left : TextAlign.right,
          style: TextStyle(color: encabezado ? gris : claro, fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.8)),
    );
  }

  Widget _precio(Producto p, String calidad) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Text(dinero(p.precioSegun(calidad)),
          textAlign: TextAlign.right, style: mono.copyWith(color: calidad == 'A' ? ambar : claro, fontWeight: FontWeight.w700, fontSize: 13.5)),
    );
  }
}
