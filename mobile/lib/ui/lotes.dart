import 'package:flutter/material.dart';

import '../core/estado.dart';
import '../core/formato.dart';
import '../core/modelos.dart';
import 'comunes.dart';
import 'detalle.dart';
import 'tema.dart';

/// Lista densa de lotes. El filtro por etapa se elige en una hoja inferior.
class SeccionLotes extends StatefulWidget {
  const SeccionLotes({super.key});

  @override
  State<SeccionLotes> createState() => _SeccionLotesState();
}

class _SeccionLotesState extends State<SeccionLotes> {
  String? _etapa; // null = todas

  Future<void> _elegirFiltro() async {
    final estado = Alcance.de(context);
    final elegido = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: panel,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
      builder: (c) => SafeArea(
        child: ListView(shrinkWrap: true, children: [
          _opcion(c, 'todas', 'TODAS LAS ETAPAS', estado.lotes.length, gris),
          for (final e in etapas) _opcion(c, e, nombreEtapa(e).toUpperCase(), estado.cuantosEn(e), colorEtapa(e)),
        ]),
      ),
    );
    if (elegido != null) setState(() => _etapa = elegido == 'todas' ? null : elegido);
  }

  Widget _opcion(BuildContext c, String valor, String texto, int cuantos, Color color) {
    final activo = (_etapa ?? 'todas') == valor;
    return ListTile(
      leading: Icon(activo ? Icons.radio_button_checked : Icons.radio_button_unchecked, color: color),
      title: Text(texto, style: const TextStyle(fontWeight: FontWeight.w700, letterSpacing: 1)),
      trailing: Text('$cuantos', style: mono.copyWith(color: gris)),
      onTap: () => Navigator.pop(c, valor),
    );
  }

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    final lista = estado.lotesEn(_etapa);
    final etapa = _etapa;
    return Column(children: [
      InkWell(
        onTap: _elegirFiltro,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: linea))),
          child: Row(children: [
            const Icon(Icons.filter_list, color: gris, size: 20),
            const SizedBox(width: 10),
            const Text('ETAPA: ', style: TextStyle(color: gris, letterSpacing: 1, fontSize: 12.5)),
            if (etapa == null) const Text('TODAS', style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 1)) else TextoEtapa(etapa, tamano: 14),
            const Spacer(),
            Text('${lista.length} lote(s)', style: mono.copyWith(color: gris, fontSize: 12)),
            const Icon(Icons.arrow_drop_down, color: gris),
          ]),
        ),
      ),
      Expanded(
        child: RefreshIndicator(
          color: ambar,
          onRefresh: estado.sincronizar,
          child: lista.isEmpty
              ? ListView(physics: const AlwaysScrollableScrollPhysics(), children: const [SinDatos('Sin lotes en esta etapa')])
              : ListView.builder(physics: const AlwaysScrollableScrollPhysics(), itemCount: lista.length, itemBuilder: (_, i) => _FilaLote(lista[i])),
        ),
      ),
    ]);
  }
}

class _FilaLote extends StatelessWidget {
  final Lote lote;
  const _FilaLote(this.lote);

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    return InkWell(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => PantallaDetalle(loteId: lote.id))),
      child: Container(
        decoration: BoxDecoration(
          border: Border(left: BorderSide(color: colorEtapa(lote.estado), width: 5), bottom: const BorderSide(color: linea)),
        ),
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(lote.codigo, style: mono.copyWith(fontWeight: FontWeight.w800, fontSize: 15, color: claro)),
              const SizedBox(height: 3),
              Text(
                '${estado.nombreProducto(lote.productoId)} · ${lote.pesado ? '${kilos(lote.pesoNeto)} netos' : '${kilos(lote.cantidadEstimada)} est.'}',
                style: const TextStyle(color: gris, fontSize: 13.5),
              ),
            ]),
          ),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            TextoEtapa(lote.estado),
            const SizedBox(height: 4),
            Text(lote.aceptado ? dinero(lote.valor) : fechaCorta(lote.pesado ? lote.fechaRecepcion : lote.fechaPrevista),
                style: mono.copyWith(color: lote.aceptado ? ambar : gris, fontSize: 12.5, fontWeight: FontWeight.w700)),
          ]),
        ]),
      ),
    );
  }
}
