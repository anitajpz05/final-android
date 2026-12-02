import 'package:flutter/material.dart';

import '../core/estado.dart';
import '../core/formato.dart';
import 'anunciar.dart';
import 'comunes.dart';
import 'cuenta.dart';
import 'lotes.dart';
import 'precios.dart';
import 'tema.dart';

/// Estructura principal: menú lateral (Drawer) y acción "+" en la barra superior.
class PantallaPrincipal extends StatefulWidget {
  const PantallaPrincipal({super.key});

  @override
  State<PantallaPrincipal> createState() => _PantallaPrincipalState();
}

class _PantallaPrincipalState extends State<PantallaPrincipal> {
  int _seccion = 0;
  static const _titulos = ['LOTES', 'CUENTA', 'PRECIOS'];
  static const _iconos = [Icons.view_list, Icons.account_balance, Icons.price_change];

  Future<void> _salir() async {
    final estado = Alcance.de(context);
    Navigator.of(context).pop(); // cierra el menú
    final seguro = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        backgroundColor: panel,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
        title: const Text('Cerrar terminal'),
        content: const Text('Se borran de este teléfono el código y los datos guardados.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('VOLVER')),
          FilledButton(style: botonAmbar(), onPressed: () => Navigator.pop(c, true), child: const Text('SALIR')),
        ],
      ),
    );
    if (seguro == true) await estado.salir();
  }

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    final p = estado.productor;
    final paginas = <Widget>[const SeccionLotes(), const SeccionCuenta(), const SeccionPrecios()];
    return Scaffold(
      appBar: AppBar(
        backgroundColor: panel,
        foregroundColor: claro,
        title: Text(_titulos[_seccion], style: const TextStyle(fontWeight: FontWeight.w800, letterSpacing: 2, fontSize: 17)),
        actions: [
          // Punto de estado: verde en línea, ámbar sin conexión.
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Icon(Icons.circle, size: 11, color: estado.enLinea ? const Color(0xFF81C784) : ambar),
          ),
          IconButton(onPressed: estado.sincronizando ? null : estado.sincronizar, icon: const Icon(Icons.sync), tooltip: 'Actualizar'),
          IconButton(
            // Anunciar necesita el servidor: deshabilitado sin conexión.
            onPressed: estado.enLinea
                ? () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const PantallaAnunciar()))
                : null,
            icon: const Icon(Icons.add_box_outlined),
            color: ambar,
            tooltip: 'Anunciar entrega',
          ),
        ],
      ),
      drawer: Drawer(
        backgroundColor: panel,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
        child: SafeArea(
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Container(
              padding: const EdgeInsets.all(20),
              color: carbon,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(p?.codigo ?? '', style: mono.copyWith(color: ambar, fontSize: 24, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text(p?.nombre ?? '', style: const TextStyle(color: claro, fontSize: 16)),
                Text('Tel. ${p?.telefono ?? ''}', style: const TextStyle(color: gris, fontSize: 13)),
              ]),
            ),
            for (var i = 0; i < _titulos.length; i++)
              ListTile(
                leading: Icon(_iconos[i], color: i == _seccion ? ambar : gris),
                title: Text(_titulos[i], style: TextStyle(color: i == _seccion ? ambar : claro, fontWeight: FontWeight.w700, letterSpacing: 1.5)),
                onTap: () {
                  setState(() => _seccion = i);
                  Navigator.of(context).pop();
                },
              ),
            const Spacer(),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Text('Actualizado: ${momento(estado.ultimaSync)}\n${estado.servidor}', style: mono.copyWith(color: gris, fontSize: 11)),
            ),
            ListTile(leading: const Icon(Icons.power_settings_new, color: rojo), title: const Text('SALIR', style: TextStyle(color: rojo, fontWeight: FontWeight.w700, letterSpacing: 1.5)), onTap: _salir),
          ]),
        ),
      ),
      body: Column(children: [
        const FranjaSinConexion(),
        Expanded(child: paginas[_seccion]),
      ]),
    );
  }
}
