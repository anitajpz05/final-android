# AgroAcopio · app de productores (Flutter, Android)

- **Flutter:** canal estable, 3.24 o superior (Dart 3.4+). Anote aquí la salida de `flutter --version` de la máquina donde se compiló.
- **Application id:** `cu.upr.agroacopio`
- **SDK de PocketBase para Dart:** `pocketbase ^0.25.0`

## Estructura

```
lib/
  main.dart        arranque: abre el almacén local, crea el estado y lanza la app
  core/            LÓGICA (sin nada visual)
    modelos.dart   Productor, Producto, Lote, Evento, Pago, Cuenta, Instantanea
    api.dart       todas las llamadas al servidor con el SDK de PocketBase
    almacen.dart   SharedPreferences: servidor y última instantánea (modo sin conexión)
    estado.dart    EstadoApp (ChangeNotifier) + Alcance (InheritedNotifier)
    formato.dart   textos, fechas, dinero, kilos y validaciones
    fotos.dart     cámara y galería (image_picker)
  ui/              INTERFAZ: tema, pantallas y componentes
test/widget_test.dart   pruebas unitarias de formato, validación y modelos
```

## Puesta en marcha

El repositorio no incluye los archivos que genera Flutter para Android (Gradle, iconos, etc.).
Se generan una sola vez, sin tocar el código existente:

```
cd mobile
flutter create --org cu.upr --project-name agroacopio --platforms android .
flutter pub get
```

Después compruebe que `android/app/src/main/AndroidManifest.xml` conserva estas dos cosas
(el archivo del repositorio ya las trae):

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<application ... android:usesCleartextTraffic="true">
```

La primera es obligatoria en el APK release; la segunda permite hablar con el servidor por `http://`.

## Ejecutar

El servidor debe estar arrancado con `--http=0.0.0.0:8090`.

```
flutter run                                              (emulador: usa http://10.0.2.2:8090)
flutter run --dart-define=PB_URL=http://192.168.1.10:8090   (teléfono real: IP de la PC en la red)
```

La dirección también se puede cambiar desde la pantalla de entrada de la app.
Códigos de prueba: `PRD-0001` a `PRD-0006` (el `PRD-0006` no tiene lotes).

## Generar el APK release

```
flutter build apk --release --dart-define=PB_URL=http://192.168.1.10:8090
```

El archivo queda en `build/app/outputs/flutter-apk/app-release.apk`.

## Pruebas

```
flutter test
```
