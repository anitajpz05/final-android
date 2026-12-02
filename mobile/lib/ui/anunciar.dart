import 'dart:io';

import 'package:flutter/material.dart';

import '../core/api.dart';
import '../core/estado.dart';
import '../core/formato.dart';
import '../core/fotos.dart';
import 'comunes.dart';
import 'tema.dart';

/// Anuncio de entrega como asistente de 3 pasos (widget Stepper).
class PantallaAnunciar extends StatefulWidget {
  const PantallaAnunciar({super.key});

  @override
  State<PantallaAnunciar> createState() => _PantallaAnunciarState();
}

class _PantallaAnunciarState extends State<PantallaAnunciar> {
  final _kilos = TextEditingController();
  int _paso = 0;
  String? _productoId;
  DateTime _fecha = hoy();
  final List<String> _fotos = [];
  bool _enviando = false;
  String? _error;
  String? _codigoCreado; // cuando no es null se muestra la pantalla de éxito

  @override
  void dispose() {
    _kilos.dispose();
    super.dispose();
  }

  Future<void> _elegirFecha() async {
    final d = await showDatePicker(
      context: context,
      initialDate: _fecha,
      firstDate: hoy(), // el servidor tampoco acepta fechas anteriores a hoy
      lastDate: hoy().add(const Duration(days: 90)),
    );
    if (d != null) setState(() => _fecha = d);
  }

  Future<void> _foto(bool conCamara) async {
    final ruta = await elegirFoto(conCamara: conCamara);
    if (ruta != null && mounted && _fotos.length < maximoFotos) setState(() => _fotos.add(ruta));
  }

  /// Valida el paso actual; en el último envía el anuncio.
  void _continuar() {
    if (_paso == 0) {
      if (_productoId == null) {
        setState(() => _error = 'Seleccione un producto.');
        return;
      }
    } else if (_paso == 1) {
      final e = validarKilos(_kilos.text);
      if (e != null) {
        setState(() => _error = e);
        return;
      }
    } else {
      _enviar();
      return;
    }
    setState(() {
      _error = null;
      _paso++;
    });
  }

  Future<void> _enviar() async {
    final producto = _productoId;
    if (producto == null) return;
    setState(() {
      _enviando = true;
      _error = null;
    });
    try {
      final codigo = await Alcance.de(context).anunciar(productoId: producto, kilos: leerKilos(_kilos.text), fecha: _fecha, fotos: _fotos);
      if (mounted) setState(() => _codigoCreado = codigo);
    } on ErrorApi catch (e) {
      if (mounted) setState(() => _error = e.mensaje);
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    final codigo = _codigoCreado;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: panel,
        foregroundColor: claro,
        title: const Text('ANUNCIAR ENTREGA', style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 2, fontSize: 17)),
      ),
      body: Column(children: [
        const FranjaSinConexion(),
        Expanded(child: codigo != null ? _exito(codigo) : _asistente(estado)),
      ]),
    );
  }

  Widget _exito(String codigo) {
    return Padding(
      padding: const EdgeInsets.all(26),
      child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Icon(Icons.task_alt, color: Color(0xFF81C784), size: 64),
        const SizedBox(height: 16),
        const Text('ENTREGA ANUNCIADA', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 2, color: claro)),
        const SizedBox(height: 6),
        const Text('Código de lote asignado por el centro', textAlign: TextAlign.center, style: TextStyle(color: gris)),
        const SizedBox(height: 18),
        Container(
          padding: const EdgeInsets.symmetric(vertical: 18),
          decoration: BoxDecoration(border: Border.all(color: ambar, width: 2)),
          child: Text(codigo, textAlign: TextAlign.center, style: mono.copyWith(color: ambar, fontSize: 30, fontWeight: FontWeight.w800)),
        ),
        const SizedBox(height: 28),
        FilledButton(style: botonAmbar(), onPressed: () => Navigator.of(context).pop(), child: const Text('VOLVER A MIS LOTES')),
      ]),
    );
  }

  Widget _asistente(EstadoApp estado) {
    final producto = _productoId == null ? null : estado.productoDe(_productoId!);
    return Stepper(
      currentStep: _paso,
      onStepContinue: _continuar,
      onStepCancel: _paso == 0 ? null : () => setState(() {
            _error = null;
            _paso--;
          }),
      onStepTapped: (i) {
        if (i < _paso) setState(() => _paso = i);
      },
      controlsBuilder: (context, detalles) {
        final ultimo = _paso == 2;
        // El envío necesita el servidor: deshabilitado sin conexión.
        final bloqueado = _enviando || (ultimo && !estado.enLinea);
        return Padding(
          padding: const EdgeInsets.only(top: 16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Text('! $_error', style: const TextStyle(color: rojo, fontWeight: FontWeight.w700)),
              ),
            Row(children: [
              FilledButton(
                style: botonAmbar(),
                onPressed: bloqueado ? null : detalles.onStepContinue,
                child: Text(!ultimo ? 'SIGUIENTE' : (_enviando ? 'ENVIANDO…' : (estado.enLinea ? 'ENVIAR ANUNCIO' : 'SIN CONEXIÓN'))),
              ),
              if (_paso > 0) TextButton(onPressed: _enviando ? null : detalles.onStepCancel, child: const Text('ATRÁS')),
            ]),
          ]),
        );
      },
      steps: [
        Step(
          title: const Text('PRODUCTO'),
          subtitle: producto == null ? null : Text(producto.nombre),
          isActive: _paso >= 0,
          content: Column(children: [
            for (final p in estado.productos)
              ListTile(
                contentPadding: EdgeInsets.zero,
                dense: true,
                leading: Icon(_productoId == p.id ? Icons.radio_button_checked : Icons.radio_button_unchecked, color: _productoId == p.id ? ambar : gris),
                title: Text(p.nombre, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                trailing: Text('${dinero(p.precioKg)}/kg', style: mono.copyWith(color: gris)),
                onTap: () => setState(() {
                  _productoId = p.id;
                  _error = null;
                }),
              ),
          ]),
        ),
        Step(
          title: const Text('CANTIDAD Y FECHA'),
          subtitle: _paso > 1 ? Text('${_kilos.text} kg · ${diaCorto(_fecha)}') : null,
          isActive: _paso >= 1,
          content: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const SizedBox(height: 6),
            TextField(
              controller: _kilos,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              style: mono.copyWith(fontSize: 20, fontWeight: FontWeight.w700),
              decoration: campo('Cantidad estimada', sufijo: 'kg'),
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: _elegirFecha,
              style: OutlinedButton.styleFrom(
                foregroundColor: claro,
                side: const BorderSide(color: linea),
                shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                padding: const EdgeInsets.symmetric(vertical: 15),
              ),
              icon: const Icon(Icons.calendar_month),
              label: Text('LLEGADA PREVISTA: ${diaCorto(_fecha)}'),
            ),
          ]),
        ),
        Step(
          title: const Text('FOTOS Y ENVÍO'),
          isActive: _paso >= 2,
          content: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Fotos opcionales: ${_fotos.length} de $maximoFotos', style: const TextStyle(color: gris)),
            const SizedBox(height: 8),
            Row(children: [
              for (final ruta in _fotos)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: GestureDetector(
                    onTap: () => setState(() => _fotos.remove(ruta)), // tocar una foto la quita
                    child: Stack(alignment: Alignment.topRight, children: [
                      Image.file(File(ruta), width: 70, height: 70, fit: BoxFit.cover),
                      Container(color: Colors.black87, child: const Icon(Icons.close, size: 16, color: Colors.white)),
                    ]),
                  ),
                ),
            ]),
            if (_fotos.length < maximoFotos)
              Row(children: [
                TextButton.icon(onPressed: () => _foto(true), icon: const Icon(Icons.photo_camera), label: const Text('CÁMARA')),
                TextButton.icon(onPressed: () => _foto(false), icon: const Icon(Icons.photo_library), label: const Text('GALERÍA')),
              ]),
            const Titulo('Resumen'),
            Renglon('Producto', producto?.nombre ?? '—'),
            Renglon('Cantidad', '${_kilos.text} kg'),
            Renglon('Llegada', diaCorto(_fecha)),
          ]),
        ),
      ],
    );
  }
}
