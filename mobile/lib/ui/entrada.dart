import 'package:flutter/material.dart';

import '../core/estado.dart';
import 'tema.dart';

/// Entrada con el código de productor. El servidor se cambia desde el engranaje.
class PantallaEntrada extends StatefulWidget {
  const PantallaEntrada({super.key});

  @override
  State<PantallaEntrada> createState() => _PantallaEntradaState();
}

class _PantallaEntradaState extends State<PantallaEntrada> {
  final _codigo = TextEditingController();
  String? _servidor; // null = el que ya tiene el estado
  bool _ocupado = false;
  String? _error;

  @override
  void dispose() {
    _codigo.dispose();
    super.dispose();
  }

  Future<void> _entrar() async {
    if (_codigo.text.trim().isEmpty) {
      setState(() => _error = 'Escriba su código de productor.');
      return;
    }
    setState(() {
      _ocupado = true;
      _error = null;
    });
    final error = await Alcance.de(context).entrar(_codigo.text, servidorNuevo: _servidor);
    if (!mounted) return;
    setState(() {
      _ocupado = false;
      _error = error;
    });
  }

  Future<void> _cambiarServidor() async {
    final actual = _servidor ?? Alcance.de(context).servidor;
    final control = TextEditingController(text: actual);
    final nuevo = await showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        backgroundColor: panel,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
        title: const Text('Servidor'),
        content: TextField(controller: control, keyboardType: TextInputType.url, decoration: campo('Dirección', ayuda: 'http://192.168.1.10:8090')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: const Text('CANCELAR')),
          FilledButton(style: botonAmbar(), onPressed: () => Navigator.pop(c, control.text.trim()), child: const Text('GUARDAR')),
        ],
      ),
    );
    if (nuevo != null && nuevo.isNotEmpty) setState(() => _servidor = nuevo);
  }

  @override
  Widget build(BuildContext context) {
    final servidor = _servidor ?? Alcance.de(context).servidor;
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(26, 10, 26, 26),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Align(
              alignment: Alignment.centerRight,
              child: IconButton(onPressed: _cambiarServidor, icon: const Icon(Icons.settings_outlined, color: gris), tooltip: 'Servidor'),
            ),
            const Spacer(),
            const Text('AGRO\nACOPIO', style: TextStyle(fontSize: 46, height: 0.95, fontWeight: FontWeight.w900, color: ambar, letterSpacing: 3)),
            const SizedBox(height: 8),
            const Text('TERMINAL DEL PRODUCTOR', style: TextStyle(color: gris, letterSpacing: 2.5, fontSize: 12)),
            const SizedBox(height: 40),
            TextField(
              controller: _codigo,
              textCapitalization: TextCapitalization.characters,
              style: mono.copyWith(fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: 3),
              onSubmitted: (_) => _entrar(),
              decoration: campo('Código de productor', ayuda: 'Formato PRD-0001'),
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text('! $_error', style: const TextStyle(color: rojo, fontWeight: FontWeight.w700)),
              ),
            const SizedBox(height: 20),
            FilledButton(
              style: botonAmbar(),
              onPressed: _ocupado ? null : _entrar,
              child: Text(_ocupado ? 'VERIFICANDO…' : 'ACCEDER'),
            ),
            const Spacer(flex: 2),
            Text(servidor, textAlign: TextAlign.center, style: mono.copyWith(color: gris, fontSize: 11)),
          ]),
        ),
      ),
    );
  }
}
