# AgroAcopio

Plataforma de gestión de un centro de acopio agropecuario.
Prueba Final (1ra convocatoria) · Programación para Dispositivos Móviles y Programación Web · Ingeniería Informática, 3er año.

Tres piezas que comparten los mismos datos y **no se comunican entre sí**: todo pasa por el servidor.

| Pieza | Carpeta | Tecnología |
|---|---|---|
| Servidor central | `backend/` | PocketBase 0.39.0 (hooks y migraciones en JavaScript) |
| Panel de administración | `web/` | React 18 + Vite 5 + SDK oficial `pocketbase` (JS) |
| App de productores | `mobile/` | Flutter (Android) + SDK oficial `pocketbase` (Dart) |

## Estructura de carpetas

```
backend/
  pb_migrations/   estructura de datos, vistas calculadas y datos de prueba
  pb_hooks/        reglas del centro (main.pb.js) y funciones compartidas (reglas.js)
  pb_data/         base de datos SQLite con los datos de prueba ya cargados
  pruebas/         garantias.mjs: ataca la API directamente y comprueba las 8 garantías
web/
  src/pb.js        cliente PocketBase y traducción de errores
  src/datos.jsx    almacén de datos + suscripción en tiempo real
  src/paginas/     Resumen, Lotes, Inventario, Despachos, Productores, Catálogo
  src/componentes/ Modal, etiqueta de etapa, campos de formulario
mobile/
  lib/core/        lógica: modelos, API, caché sin conexión y estado
  lib/ui/          interfaz: tema, pantallas y componentes
  README.md        puesta en marcha de la app y generación del APK
```

## Puesta en marcha desde cero

Requisitos: Node.js 18 o superior, Flutter estable y el ejecutable de PocketBase **0.39.0**.

### 1. Servidor

1. Descargar PocketBase 0.39.0 para su sistema desde
   https://github.com/pocketbase/pocketbase/releases/tag/v0.39.0
   y copiar el ejecutable (`pocketbase` o `pocketbase.exe`) dentro de `backend/`.
2. Arrancar:

   ```
   cd backend
   ./pocketbase serve --http=0.0.0.0:8090        (Windows: pocketbase.exe serve --http=0.0.0.0:8090)
   ```

   `0.0.0.0` permite que el teléfono o el emulador lleguen al servidor por la red.
3. API en `http://127.0.0.1:8090/api/` · panel interno de PocketBase en `http://127.0.0.1:8090/_/`
   (usuario `admin@agroacopio.cu`, contraseña `agroacopio2026`).

El repositorio incluye `pb_data/` con los datos de prueba, así que arranca con datos.

**Regenerar los datos.** Las fechas de los datos de prueba se calculan respecto al día en que se
generan. Para volver a generarlos con fecha de hoy (por ejemplo, el día de la defensa o después de
ejecutar las pruebas): detener el servidor, borrar la carpeta `backend/pb_data/` y arrancar de
nuevo. Las migraciones recrean las colecciones, las vistas y los datos.

**Comprobar las garantías** (con el servidor en marcha): `node pruebas/garantias.mjs`

### 2. Panel web

```
cd web
npm install
npm run dev          → http://localhost:5173
```

Si el servidor no está en `http://127.0.0.1:8090`, copiar `.env.example` a `.env` y cambiar `VITE_PB_URL`.

### 3. App móvil

Flutter estable 3.24 o superior · application id `cu.upr.agroacopio`.

```
cd mobile
flutter create --org cu.upr --project-name agroacopio --platforms android .   (solo la primera vez)
flutter pub get
flutter run --dart-define=PB_URL=http://IP_DE_LA_PC:8090
```

APK release: `flutter build apk --release --dart-define=PB_URL=http://IP_DE_LA_PC:8090`
(queda en `mobile/build/app/outputs/flutter-apk/app-release.apk`). Detalles en `mobile/README.md`.

## Cómo cumple el servidor cada garantía

| # | Garantía | Dónde se resuelve |
|---|---|---|
| 1 | Orden del proceso | `onRecordUpdateRequest` de `lotes`: tabla `TRANSICIONES`; cualquier otro cambio devuelve 400 |
| 2 | Historial | Colección `eventos` con reglas create/update/delete en `null`; el evento lo escribe el hook en la misma transacción que el cambio |
| 3 | Existencias | El despacho se valida y se guarda dentro de una transacción de escritura; SQLite serializa las escrituras |
| 4 | Primero vence, primero sale | Mismo hook de `despachos`: rechaza lotes vencidos y lotes con otro anterior con existencias |
| 5 | Pagos | Hook de `pagos` en transacción contra `vista_cuentas`; update/delete en `null` |
| 6 | Valores congelados | El hook de `lotes` restaura todos los campos y solo aplica los propios de cada cambio de etapa |
| 7 | Códigos | Los genera el hook de creación (`PRD-0001`, `LT-000001`), con índice UNIQUE; en actualización se restauran |
| 8 | Coherencia | Neto, valor, vencimiento, existencia y saldo no se guardan: los calculan las vistas `vista_lotes` y `vista_cuentas` |

## Limitación de seguridad conocida

El sistema **no tiene autenticación** (así lo pide el enunciado). Por eso el servidor no puede saber
si una petición viene del panel o de la app:

- Quien conozca la dirección del servidor y el código de otro productor puede ver sus lotes y su cuenta.
- Una petición hecha a mano puede avanzar un lote (recibirlo, aceptarlo) como si fuera el personal del centro.

El código de productor es una comodidad y una barrera mínima, no una medida de seguridad. Lo que el
servidor sí garantiza es la **integridad**: aun con peticiones manuales no se pueden saltar etapas,
falsear el historial, despachar de más ni pagar de más.

Para cerrar la limitación haría falta: (1) autenticación, con una colección `auth` de PocketBase para
el personal y otra para los productores; (2) roles, con reglas de API del tipo
`@request.auth.rol = "personal"` para los cambios de etapa, despachos y pagos, y
`productor = @request.auth.id` para que cada productor lea solo lo suyo; y (3) HTTPS.
