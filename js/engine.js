// Loads the C++ engine (WebAssembly). If a browser blocks it, small
// JavaScript versions keep the page working, just without the birds.
window.Engine = (() => {
  const fallback = {
    wasm: false,
    ridge(points, centre, width, seed) {
      return Float32Array.from({ length: points }, (_, i) => {
        const x = i / (points - 1), d = (x - centre) / width;
        return 1 / (1 + d * d) + Math.sin(x * 23 + seed) * 0.03 + Math.sin(x * 61 + seed * 2) * 0.012;
      });
    },
    initBirds() {},
    stepBirds() { return []; },
    hillHeight(name) {
      let h = 0;
      for (const byte of new TextEncoder().encode(name)) h = (h * 31 + byte) % 997;
      return 40 + (h % 60);
    }
  };

  try {
    const bytes = Uint8Array.from(atob(window.ENGINE_WASM), c => c.charCodeAt(0));
    const c = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports;
    const view = (Type, ptr, n) => new Type(c.memory.buffer, ptr, n);
    let count = 0;
    return {
      wasm: true,
      ridge(points, centre, width, seed) {
        c.make_ridge(points, centre, width, seed);
        return view(Float32Array, c.ridge_ptr(), points).slice();
      },
      initBirds(n, w, h) { count = n; c.birds_init(n, w, h); },
      // Returns x, y, speed x, speed y for every bird.
      stepBirds(dt, w, h, pointer) {
        c.birds_step(dt, w, h, pointer ? pointer.x : 0, pointer ? pointer.y : 0, pointer ? 1 : 0);
        return view(Float32Array, c.birds_ptr(), count * 4);
      },
      hillHeight(name) {
        const data = new TextEncoder().encode(name).slice(0, c.name_capacity());
        view(Uint8Array, c.name_ptr(), data.length).set(data);
        return c.hill_height(data.length);
      }
    };
  } catch (error) {
    console.warn("WebAssembly is not available, using JavaScript instead.", error);
    return fallback;
  }
})();
