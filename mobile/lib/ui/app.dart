import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import '../core/estado.dart';
import 'entrada.dart';
import 'principal.dart';
import 'tema.dart';

class AppAgroAcopio extends StatelessWidget {
  const AppAgroAcopio({super.key});

  @override
  Widget build(BuildContext context) {
    final estado = Alcance.de(context);
    Widget inicio;
    if (estado.iniciando) {
      inicio = const Scaffold(body: Center(child: CircularProgressIndicator()));
    } else if (estado.productor == null) {
      inicio = const PantallaEntrada();
    } else {
      inicio = const PantallaPrincipal();
    }
    return MaterialApp(
      title: 'AgroAcopio',
      debugShowCheckedModeBanner: false,
      theme: temaApp(),
      locale: const Locale('es'),
      supportedLocales: const [Locale('es')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: inicio,
    );
  }
}
