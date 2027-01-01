import 'dart:convert';

int hillHeight(String name) {
  final h = utf8.encode(name).fold<int>(
        0,
        (h, byte) => (h * 31 + byte) % 997,
      );
  return 40 + h % 60;
}

void main(List<String> names) {
  for (final name in names) {
    print('$name ${hillHeight(name)}');
  }
}
