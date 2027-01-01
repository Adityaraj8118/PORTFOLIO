#include <iostream>
#include <string>

int hillHeight(const std::string& name) {
    int h = 0;
    for (unsigned char byte : name) {
        h = (h * 31 + byte) % 997;
    }
    return 40 + h % 60;
}

int main(int argc, char* argv[]) {
    for (int i = 1; i < argc; ++i) {
        std::cout << argv[i] << ' ' << hillHeight(argv[i]) << '\n';
    }
}
