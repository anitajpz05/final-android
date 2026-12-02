import 'package:flutter/material.dart';

import '../core/estado.dart';
import '../core/formato.dart';
import 'comunes.dart';
import 'tema.dart';

/// Cuenta: saldo grande, barra de proporción pagada y pagos en forma de tabla.
class SeccionCuenta extends StatelessWidget {
  const SeccionCuenta({super.key});

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    final c = estado.cuenta;
    final proporcion = c.acreditado <= 0 ? 0.0 : (c.pagado / c.acreditado).clamp(0.0, 1.0).toDouble();
    return RefreshIndicator(
      color: ambar,
      onRefresh: estado.sincronizar,
      child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.fromLTRB(18, 22, 18, 30), children: [
        const Text('SALDO PENDIENTE', style: TextStyle(color: gris, letterSpacing: 2, fontSize: 12)),
        FittedBox(
          alignment: Alignment.centerLeft,
          fit: BoxFit.scaleDown,
          child: Text(dinero(c.saldo), style: mono.copyWith(color: ambar, fontSize: 44, fontWeight: FontWeight.w800)),
        ),
        const SizedBox(height: 14),
        LinearProgressIndicator(value: proporcion, minHeight: 10, backgroundColor: linea, color: const Color(0xFF81C784)),
        const SizedBox(height: 6),
        Text('${porciento(proporcion)} de lo acreditado ya fue pagado', style: const TextStyle(color: gris, fontSize: 12.5)),
        const Titulo('Totales'),
        Renglon('Total acreditado', dinero(c.acreditado)),
        Renglon('Total pagado', dinero(c.pagado), color: const Color(0xFF81C784)),
        Renglon('Saldo pendiente', dinero(c.saldo), color: ambar),
        Titulo('Pagos recibidos (${estado.pagos.length})'),
        if (estado.pagos.isEmpty)
          const SinDatos('Sin pagos registrados')
        else
          for (final p in estado.pagos)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 9),
              decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: linea))),
              child: Row(children: [
                SizedBox(width: 128, child: Text(fechaHora(p.fecha), style: mono.copyWith(color: gris, fontSize: 12.5))),
                Expanded(child: Text(p.nota.isEmpty ? 'Pago' : p.nota, style: const TextStyle(color: claro, fontSize: 13.5))),
                Text(dinero(p.monto), style: mono.copyWith(color: claro, fontWeight: FontWeight.w800)),
              ]),
            ),
      ]),
    );
  }
}
