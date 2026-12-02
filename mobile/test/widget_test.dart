import 'package:agroacopio/core/formato.dart';
import 'package:agroacopio/core/modelos.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('formato de dinero y kilos', () {
    expect(dinero(9000), '\$9,000.00');
    expect(dinero(1234567.5), '\$1,234,567.50');
    expect(kilos(200), '200 kg');
    expect(kilos(12.5), '12.50 kg');
  });

  test('validación de la cantidad estimada', () {
    expect(validarKilos('abc'), isNotNull);
    expect(validarKilos('0'), isNotNull);
    expect(validarKilos('-4'), isNotNull);
    expect(validarKilos('120,5'), isNull);
  });

  test('precio por calidad', () {
    const p = Producto({'precio_kg': 50});
    expect(p.precioSegun('A'), closeTo(50, 0.001));
    expect(p.precioSegun('B'), closeTo(35, 0.001));
    expect(p.precioSegun('C'), closeTo(20, 0.001));
  });

  test('un lote solo es cancelable mientras está anunciado', () {
    expect(const Lote({'estado': 'anunciado'}).cancelable, isTrue);
    expect(const Lote({'estado': 'recibido'}).cancelable, isFalse);
  });
}
