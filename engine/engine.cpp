// Scene engine for the portfolio, compiled to WebAssembly.
// It shapes the hill ridges, flies the birds and runs the "type your name" hill.
// Freestanding C++: no standard library, so the .wasm file stays tiny.
// Build it with: python3 tools/build.py

#define EXPORT extern "C" __attribute__((visibility("default")))

namespace {

constexpr int MAX_POINTS = 1024;
constexpr int MAX_BIRDS = 160;
constexpr int MAX_NAME = 256;

struct Bird { float x, y, vx, vy; };

float ridge[MAX_POINTS];
Bird birds[MAX_BIRDS];
unsigned char nameBytes[MAX_NAME];
int birdCount = 0;
unsigned rngState = 2463534242u;

float absf(float v) { return v < 0 ? -v : v; }
float root(float v) { return __builtin_sqrtf(v); }

float random01() {
    rngState ^= rngState << 13;
    rngState ^= rngState >> 17;
    rngState ^= rngState << 5;
    return (rngState & 0xFFFFFF) / 16777216.0f;
}

// Repeatable pseudo-random value in -1..1 for a grid point.
float hashNoise(int n, int seed) {
    unsigned v = (unsigned)n * 374761393u + (unsigned)seed * 668265263u;
    v = (v ^ (v >> 13)) * 1274126177u;
    return ((v ^ (v >> 16)) & 0xFFFF) / 32767.5f - 1.0f;
}

float smoothNoise(float x, int seed) {
    int i = (int)x;
    float t = x - i;
    t = t * t * (3 - 2 * t);
    return hashNoise(i, seed) * (1 - t) + hashNoise(i + 1, seed) * t;
}

}  // namespace

EXPORT float* ridge_ptr() { return ridge; }
EXPORT float* birds_ptr() { return &birds[0].x; }
EXPORT unsigned char* name_ptr() { return nameBytes; }
EXPORT int name_capacity() { return MAX_NAME; }

// Fills ridge[] with heights from 0 to about 1: one peak plus rough ground.
EXPORT void make_ridge(int points, float centre, float width, int seed) {
    if (points > MAX_POINTS) points = MAX_POINTS;
    for (int i = 0; i < points; ++i) {
        float x = (float)i / (points - 1);
        float d = (x - centre) / width;
        float peak = 1.0f / (1.0f + d * d * (1.0f + 0.55f * d * d));
        float rough = smoothNoise(x * 7 + 3, seed) * 0.070f
                    + smoothNoise(x * 19 + 3, seed + 1) * 0.026f
                    + smoothNoise(x * 53 + 3, seed + 2) * 0.008f;
        ridge[i] = peak + rough;
    }
}

EXPORT void birds_init(int count, float w, float h) {
    birdCount = count > MAX_BIRDS ? MAX_BIRDS : count;
    for (int i = 0; i < birdCount; ++i) {
        birds[i] = { random01() * w, random01() * h,
                     40 + random01() * 40, random01() * 20 - 10 };
    }
}

// Flocking: keep apart, match speed, stay together, and avoid the pointer.
EXPORT void birds_step(float dt, float w, float h, float px, float py, int pointerOn) {
    for (int i = 0; i < birdCount; ++i) {
        Bird& b = birds[i];
        float cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0;
        int near = 0;
        for (int j = 0; j < birdCount; ++j) {
            if (j == i) continue;
            float dx = birds[j].x - b.x, dy = birds[j].y - b.y;
            float d2 = dx * dx + dy * dy;
            if (d2 > 8100) continue;
            ++near;
            cx += dx; cy += dy;
            ax += birds[j].vx; ay += birds[j].vy;
            if (d2 < 680) { sx -= dx; sy -= dy; }
        }
        if (near) {
            b.vx += (cx / near * 0.28f + (ax / near - b.vx) * 0.9f + sx * 2.6f) * dt;
            b.vy += (cy / near * 0.28f + (ay / near - b.vy) * 0.9f + sy * 2.6f) * dt;
        }
        if (pointerOn) {
            float dx = b.x - px, dy = b.y - py;
            float d2 = dx * dx + dy * dy;
            if (d2 < 22500) {
                float d = root(d2) + 1;
                b.vx += dx / d * 620 * dt;
                b.vy += dy / d * 620 * dt;
            }
        }
        if (b.y < h * 0.08f) b.vy += 70 * dt;
        if (b.y > h * 0.90f) b.vy -= 90 * dt;
        b.vx += 9 * dt;  // light wind, so the flock keeps crossing the sky

        float speed = root(b.vx * b.vx + b.vy * b.vy) + 0.001f;
        float limit = speed > 120 ? 120 / speed : (speed < 46 ? 46 / speed : 1);
        b.vx *= limit;
        b.vy *= limit;
        if (absf(b.vy) > absf(b.vx) * 1.2f) b.vy *= 0.97f;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x > w + 30) b.x = -30;
        if (b.x < -30) b.x = w + 30;
    }
}

// The same function as lab/hill.cpp, reading the bytes written to name_ptr().
EXPORT int hill_height(int length) {
    int h = 0;
    for (int i = 0; i < length && i < MAX_NAME; ++i) h = (h * 31 + nameBytes[i]) % 997;
    return 40 + h % 60;
}
