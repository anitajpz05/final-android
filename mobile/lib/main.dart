import 'package:flutter/material.dart';

import 'core/almacen.dart';
import 'core/estado.dart';
import 'ui/app.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final estado = EstadoApp(await Almacen.abrir());
  estado.iniciar(); // pinta primero la caché y luego sincroniza
  runApp(Alcance(estado: estado, child: const AppAgroAcopio()));
}
