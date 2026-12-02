// Selección de fotos con image_picker. Devuelve la ruta del archivo o null
// si el productor canceló. Se reduce el tamaño para que suba rápido.
import 'package:image_picker/image_picker.dart';

const int maximoFotos = 3;

Future<String?> elegirFoto({required bool conCamara}) async {
  try {
    final foto = await ImagePicker().pickImage(
      source: conCamara ? ImageSource.camera : ImageSource.gallery,
      maxWidth: 1600,
      imageQuality: 75,
    );
    return foto?.path;
  } catch (_) {
    return null; // sin permiso o sin cámara: se trata como "no eligió nada"
  }
}
