import sys


def hill_height(name: str) -> int:
    h = 0
    for byte in name.encode("utf-8"):
        h = (h * 31 + byte) % 997
    return 40 + h % 60


for name in sys.argv[1:]:
    print(name, hill_height(name))
