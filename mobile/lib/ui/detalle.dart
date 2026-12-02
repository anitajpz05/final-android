import 'package:flutter/material.dart';

import '../core/api.dart';
import '../core/estado.dart';
import '../core/formato.dart';
import '../core/modelos.dart';
import 'comunes.dart';
import 'tema.dart';

/// Detalle de un lote: barra de avance, ficha de datos y registro de eventos.
/// El lote se lee del estado en cada redibujado: cambia solo en tiempo real.
class PantallaDetalle extends StatefulWidget {
  final String loteId;
  const PantallaDetalle({super.key, required this.loteId});

  @override
  State<PantallaDetalle> createState() => _PantallaDetalleState();
}

class _PantallaDetalleState extends State<PantallaDetalle> {
  Future<List<String>>? _fotos;
  bool _ocupado = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final estado = Alcance.de(context);
    if (_fotos == null && estado.enLinea) {
      _fotos = estado.api.fotosDe(widget.loteId).catchError((Object _) => <String>[]);
    }
  }

  /// Confirmación en una hoja inferior antes de cancelar.
  Future<void> _cancelar(Lote lote) async {
    final estado = Alcance.de(context);
    final mensajero = ScaffoldMessenger.of(context);
    final seguro = await showModalBottomSheet<bool>(
      context: context,
      backgroundColor: panel,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
      builder: (c) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('CANCELAR ${lote.codigo}', style: mono.copyWith(color: rojo, fontSize: 18, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            const Text('El centro dejará de esperar esta entrega. La cancelación es definitiva.', style: TextStyle(color: claro)),
            const SizedBox(height: 18),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: rojo,
                foregroundColor: Colors.white,
                shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
              onPressed: () => Navigator.pop(c, true),
              child: const Text('CONFIRMAR CANCELACIÓN'),
            ),
            TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('MANTENER EL ANUNCIO')),
          ]),
        ),
      ),
    );
    if (seguro != true) return;
    setState(() => _ocupado = true);
    try {
      await estado.cancelar(lote);
      mensajero.showSnackBar(const SnackBar(content: Text('Anuncio cancelado.')));
    } on ErrorApi catch (e) {
      mensajero.showSnackBar(SnackBar(content: Text(e.mensaje)));
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    final lote = estado.lotePorId(widget.loteId);
    if (lote == null) {
      return Scaffold(appBar: AppBar(backgroundColor: panel), body: const SinDatos('Lote no disponible'));
    }
    final historial = estado.eventosDe(lote.id);
    return Scaffold(
      appBar: AppBar(
        backgroundColor: panel,
        foregroundColor: claro,
        title: Text(lote.codigo, style: mono.copyWith(fontWeight: FontWeight.w800, fontSize: 18)),
      ),
      body: Column(children: [
        const FranjaSinConexion(),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(18, 18, 18, 30), children: [
            Text(estado.nombreProducto(lote.productoId).toUpperCase(),
                style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: claro, letterSpacing: 1)),
            const SizedBox(height: 14),
            _Avance(lote.estado),
            const SizedBox(height: 10),
            Text(explicacionEtapa(lote.estado), style: const TextStyle(color: gris)),
            if (lote.rechazado)
              Container(
                margin: const EdgeInsets.only(top: 14),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(border: Border.all(color: rojo)),
                child: Text('MOTIVO: ${lote.motivoRechazo.isEmpty ? 'no especificado' : lote.motivoRechazo}', style: const TextStyle(color: rojo, fontWeight: FontWeight.w600)),
              ),
            const Titulo('Datos del lote'),
            Renglon('Cantidad estimada', kilos(lote.cantidadEstimada)),
            Renglon('Llegada prevista', fechaCorta(lote.fechaPrevista)),
            if (lote.pesado) ...[
              Renglon('Recibido', fechaHora(lote.fechaRecepcion)),
              Renglon('Peso neto', kilos(lote.pesoNeto)),
            ],
            if (lote.aceptado) ...[
              Renglon('Calidad', '${lote.calidad} (${porciento(lote.factor)})'),
              Renglon('Precio por kg', dinero(lote.precioKg)),
              Renglon('VALOR', dinero(lote.valor), color: ambar),
            ],
            const Titulo('Registro de cambios'),
            for (final e in historial)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  SizedBox(width: 132, child: Text(fechaHora(e.fecha), style: mono.copyWith(color: gris, fontSize: 12.5))),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      TextoEtapa(e.estadoNuevo, tamano: 12.5),
                      if (e.nota.isNotEmpty) Text(e.nota, style: const TextStyle(color: gris, fontSize: 12.5)),
                    ]),
                  ),
                ]),
              ),
            if (_fotos != null)
              FutureBuilder<List<String>>(
                future: _fotos,
                builder: (_, s) {
                  final fotos = s.data ?? const <String>[];
                  if (fotos.isEmpty) return const SizedBox.shrink();
                  return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Titulo('Fotos'),
                    Row(children: [
                      for (final url in fotos)
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(right: 6),
                            child: AspectRatio(
                              aspectRatio: 1,
                              child: Image.network(url, fit: BoxFit.cover,
                                  errorBuilder: (_, __, ___) => Container(color: panel, child: const Icon(Icons.image_not_supported_outlined, color: gris))),
                            ),
                          ),
                        ),
                    ]),
                  ]);
                },
              ),
            if (lote.cancelable) ...[
              const SizedBox(height: 28),
              OutlinedButton(
                // Cancelar requiere el servidor: deshabilitado sin conexión.
                onPressed: estado.enLinea && !_ocupado ? () => _cancelar(lote) : null,
                style: OutlinedButton.styleFrom(
                  foregroundColor: rojo,
                  side: const BorderSide(color: rojo),
                  shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                  padding: const EdgeInsets.symmetric(vertical: 15),
                ),
                child: Text(estado.enLinea ? 'CANCELAR ANUNCIO' : 'CANCELAR (REQUIERE CONEXIÓN)', style: const TextStyle(fontWeight: FontWeight.w800, letterSpacing: 1)),
              ),
            ],
          ]),
        ),
      ]),
    );
  }
}

/// Barra de avance horizontal por las 4 etapas del camino normal.
/// Rechazado y cancelado se muestran como una barra completa de su color.
class _Avance extends StatelessWidget {
  final String estado;
  const _Avance(this.estado);

  @override
  Widget build(BuildContext context) {
    final posicion = caminoNormal.indexOf(estado);
    if (posicion < 0) {
      return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(height: 8, color: colorEtapa(estado)),
        const SizedBox(height: 6),
        TextoEtapa(estado, tamano: 13),
      ]);
    }
    return Row(children: [
      for (var i = 0; i < caminoNormal.length; i++)
        Expanded(
          child: Padding(
            padding: EdgeInsets.only(right: i == caminoNormal.length - 1 ? 0 : 4),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(height: 8, color: i <= posicion ? colorEtapa(caminoNormal[i]) : linea),
              const SizedBox(height: 6),
              Text(nombreEtapa(caminoNormal[i]).toUpperCase(),
                  style: TextStyle(fontSize: 9.5, letterSpacing: 0.5, fontWeight: FontWeight.w700, color: i <= posicion ? claro : gris)),
            ]),
          ),
        ),
    ]);
  }
}
