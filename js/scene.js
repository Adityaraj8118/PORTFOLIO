// Draws the seven hills, the sky, the birds and the boda boda.
window.Scene = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, alpha = 1) => `rgba(${c.map(Math.round).join(",")},${alpha})`;
  const light = c => {
    const [r, g, b] = c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  // Colours through the day. Hours in between are blended.
  const key = (hour, sky, glow, disc, far, near, ground, cloud, night) =>
    ({ hour, sky: hex(sky), glow: hex(glow), disc: hex(disc), far: hex(far), near: hex(near), ground: hex(ground), cloud: hex(cloud), night });
  const day = h => key(h, "#9fd8f5", "#e4f6ff", "#ffb21a", "#62bd87", "#0f5b46", "#0b3b35", "#ffffff", 0);
  const dark = h => key(h, "#101a4a", "#31429c", "#f6e7bd", "#3a4fb0", "#131c52", "#0a1030", "#26347e", 1);
  const KEYS = [
    dark(0), dark(5),
    key(6.5, "#ffb59e", "#ffe7a6", "#ff8a3d", "#5aa79a", "#17505a", "#0d3340", "#fff1e6", 0),
    day(8.5), day(16),
    key(18.5, "#b3123f", "#ff8f3a", "#ffcb45", "#a32a6c", "#3a1457", "#220b3a", "#d8434f", 0.25),
    dark(20), dark(24)
  ];
  function palette(hour) {
    const i = Math.max(1, KEYS.findIndex(k => k.hour >= hour));
    const a = KEYS[i - 1], b = KEYS[i], t = (hour - a.hour) / (b.hour - a.hour || 1), out = {};
    for (const k in a) out[k] = Array.isArray(a[k]) ? mix(a[k], b[k], t) : a[k] + (b[k] - a[k]) * t;
    return out;
  }

  // Peak positions from left to right; "depth" 0 is the furthest hill.
  const HILLS = [
    { x: 0.06, depth: 5, seed: 11 }, { x: 0.20, depth: 2, seed: 23 }, { x: 0.345, depth: 4, seed: 37 },
    { x: 0.49, depth: 0, seed: 41 }, { x: 0.635, depth: 3, seed: 59 }, { x: 0.79, depth: 1, seed: 67 },
    { x: 0.94, depth: 6, seed: 73 }
  ];
  const POINTS = 220;

  function drawBoda(ctx, s, spin) {
    const line = (c, w, ...p) => {
      ctx.strokeStyle = c; ctx.lineWidth = w * s; ctx.beginPath();
      p.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x * s, y * s)); ctx.stroke();
    };
    const blob = (c, x, y, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, 7); ctx.fill(); };
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    for (const x of [-17, 17]) {
      blob("#10131f", x, -8, 8); blob("#aeb9cc", x, -8, 5);
      ctx.save(); ctx.translate(x * s, -8 * s); ctx.rotate(spin);
      line("#10131f", 1.1, [-5, 0], [5, 0]); line("#10131f", 1.1, [0, -5], [0, 5]);
      ctx.restore();
    }
    line("#ffb21a", 4, [-17, -9], [-5, -12], [6, -10], [12, -21]);
    line("#ffb21a", 6, [-2, -18], [8, -19]);
    line("#10131f", 4, [-20, -19], [-3, -19]);
    line("#dfe6f2", 2.4, [17, -8], [11, -25], [7, -27]);
    blob("#fff3c4", 15, -21, 2.6);
    line("#22306b", 4.4, [-7, -21], [3, -18], [3, -9]);
    line("#b3123f", 8, [-7, -23], [-3, -34]);
    line("#b3123f", 3.4, [-3, -33], [3, -27], [8, -27]);
    line("#8b4a2b", 3.6, [-2, -38], [-1.6, -42]);
    blob("#ffffff", -1.5, -43, 5.6); line("#22306b", 2.6, [0, -42], [4, -42]);
    line("#0f5b46", 9, [-17, -25], [-17, -32]);
    ctx.restore();
  }

  function create(root, options) {
    const sky = root.querySelector(".sky"), land = root.querySelector(".land"), sun = root.querySelector(".sun");
    const a = sky.getContext("2d"), front = land.getContext("2d");
    const hillsCanvas = document.createElement("canvas"), b = hillsCanvas.getContext("2d");  // hills are drawn once, then reused
    let W = 0, H = 0, hour = options.hour, colours = palette(hour), ridges = [], extras = [], centre = null;
    let visible = false, frame = 0, last = 0, time = 0, pointer = null, hillsReady = false;

    const clouds = [[0.08, 0.17, 1.1], [0.42, 0.09, 0.8], [0.72, 0.24, 1.25], [0.95, 0.12, 0.9]];
    const random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const stars = Array.from({ length: 130 }, () => [random(), random() * 0.72, random() * 1.3 + 0.5, random() * 6]);

    function resize() {
      const box = root.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2);
      const oldW = W;
      W = box.width; H = box.height;
      for (const [canvas, ctx] of [[sky, a], [land, front], [hillsCanvas, b]]) {
        canvas.width = W * ratio; canvas.height = H * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      const S = options.landHeight ? options.landHeight(W, H) : W < 900 ? 450 : Math.min(H, 900);
      const narrow = W < 700;
      ridges = HILLS.map((hill, i) => {
        const base = H - S * (0.02 + (6 - hill.depth) * 0.018);
        const height = S * (0.10 + 0.20 * (options.heights[i] - 40) / 59) + S * (6 - hill.depth) * 0.008;
        const points = window.Engine.ridge(POINTS, hill.x, narrow ? 0.17 : 0.125, hill.seed);
        return { ...hill, i, y: Array.from(points, p => base - S * 0.06 - p * height) };
      }).sort((p, q) => p.depth - q.depth);

      // Houses, trees and masts, fixed to each hill.
      extras = ridges.map(r => Array.from({ length: narrow ? 9 : 20 }, () => {
        const x = Math.min(0.995, Math.max(0.005, r.x + (random() - 0.5) * (narrow ? 0.5 : 0.36)));
        return { x, drop: 8 + random() * S * 0.075, kind: random(), size: 0.75 + random() * 0.6, lit: random() > 0.3 };
      }).sort((p, q) => p.drop - q.drop));

      if (sun) {
        const s = sun.getBoundingClientRect();
        centre = { x: s.left - box.left + s.width / 2, y: s.top - box.top + s.height / 2, r: s.width / 2 };
      } else centre = W < 900 ? { x: W - 46, y: 46, r: 26 } : { x: W * 0.53, y: 120, r: 46 };
      if (Math.abs(oldW - W) > 40) window.Engine.initBirds(options.birds && !reduced.matches ? (narrow ? 34 : 84) : 0, W, H * 0.5);
      options.onLayout?.(HILLS.map((hill, i) => {
        const r = ridges.find(r => r.i === i);
        return { x: hill.x * W, y: r.y[Math.round(hill.x * (POINTS - 1))] };
      }), W);
      hillsReady = false;
      draw(0);
    }

    const heightAt = (r, x) => {
      const p = Math.min(POINTS - 1.001, Math.max(0, x * (POINTS - 1))), i = Math.floor(p);
      return r.y[i] + (r.y[i + 1] - r.y[i]) * (p - i);
    };

    function drawSky(dt) {
      const c = colours;
      a.fillStyle = css(c.sky); a.fillRect(0, 0, W, H);
      const breathe = reduced.matches ? 0 : Math.sin(time * 0.7) * 0.03;
      for (let k = 5; k >= 1; k--) {
        a.fillStyle = css(mix(c.glow, c.sky, (k - 1) / 5));
        a.beginPath(); a.arc(centre.x, centre.y, centre.r * (1 + k * (0.24 + breathe)), 0, 7); a.fill();
      }
      if (c.night > 0.3) for (const [x, y, r, o] of stars) {
        a.fillStyle = `rgba(255,255,255,${(c.night - 0.3) * (0.75 + Math.sin(time * 1.6 + o) * 0.45)})`;
        a.beginPath(); a.arc(x * W, y * H, r, 0, 7); a.fill();
      }
      a.fillStyle = css(c.disc);
      a.beginPath(); a.arc(centre.x, centre.y, centre.r, 0, 7); a.fill();
      a.fillStyle = css(c.cloud, 0.9);
      for (const [x, y, s] of clouds) {
        const u = s * Math.min(1, W / 900), cx = ((x * W + time * 7 * s) % (W + 300)) - 150, cy = y * Math.min(H, 900);
        a.beginPath(); a.roundRect(cx - 80 * u, cy, 160 * u, 20 * u, 10 * u); a.roundRect(cx - 38 * u, cy - 17 * u, 92 * u, 24 * u, 12 * u); a.fill();
      }
      if (!options.birds || reduced.matches) return;
      const birds = window.Engine.stepBirds(dt, W, H * 0.62, pointer);
      a.strokeStyle = css(c.night > 0.5 ? [205, 214, 255] : [22, 32, 74]); a.lineWidth = 1.8; a.lineCap = "round";
      a.beginPath();
      for (let i = 0; i < birds.length; i += 4) {
        const x = birds[i], y = birds[i + 1], tilt = birds[i + 3] / 260, flap = Math.sin(time * 9 + i) * 4.5;
        a.moveTo(x - 7, y - flap - tilt * 7); a.quadraticCurveTo(x - 3, y - 2, x, y);
        a.quadraticCurveTo(x + 3, y - 2, x + 7, y - flap + tilt * 7);
      }
      a.stroke();
    }

    function drawExtra(e, r, colour) {
      const x = e.x * W, y = heightAt(r, e.x) + e.drop, s = e.size * (0.65 + r.depth * 0.09), c = colours;
      if (e.kind < 0.5) {                                                    // house
        b.fillStyle = css(mix(mix([255, 246, 226], colour, 0.25), [24, 30, 80], c.night * 0.72));
        b.fillRect(x - 9 * s, y - 11 * s, 18 * s, 11 * s);
        b.fillStyle = css(mix([196, 52, 48], [30, 20, 70], c.night * 0.7));
        b.beginPath(); b.moveTo(x - 12 * s, y - 11 * s); b.lineTo(x, y - 19 * s); b.lineTo(x + 12 * s, y - 11 * s); b.fill();
        if (c.night > 0.15 && e.lit) {
          b.fillStyle = `rgba(255,203,69,${Math.min(1, c.night * 1.6)})`;
          b.fillRect(x - 6 * s, y - 8 * s, 4 * s, 4.5 * s); b.fillRect(x + 2 * s, y - 8 * s, 4 * s, 4.5 * s);
        }
      } else if (e.kind < 0.95) {                                            // tree
        const leaf = mix(colour, c.night > 0.5 ? [8, 14, 46] : [10, 52, 46], 0.5);
        b.strokeStyle = css(leaf); b.lineWidth = 2 * s;
        b.beginPath(); b.moveTo(x, y); b.lineTo(x, y - 16 * s); b.stroke();
        b.fillStyle = css(leaf); b.beginPath();
        if (e.kind < 0.72) b.ellipse(x, y - 19 * s, 15 * s, 5.5 * s, 0, 0, 7); else b.arc(x, y - 19 * s, 9 * s, 0, 7);
        b.fill();
      } else {                                                               // phone mast
        b.strokeStyle = css(mix(colour, [255, 255, 255], 0.55)); b.lineWidth = 1.4;
        b.beginPath(); b.moveTo(x - 5 * s, y); b.lineTo(x, y - 52 * s); b.lineTo(x + 5 * s, y);
        b.moveTo(x - 4 * s, y - 14 * s); b.lineTo(x + 2.4 * s, y - 28 * s); b.moveTo(x + 4 * s, y - 14 * s); b.lineTo(x - 2.4 * s, y - 28 * s); b.stroke();
        lamps.push([x, y - 53 * s]);
      }
    }

    let lamps = [];
    function drawHills() {
      lamps = [];
      const c = colours, step = W / (POINTS - 1);
      b.clearRect(0, 0, W, H);
      for (let n = 0; n < ridges.length; n++) {
        const r = ridges[n], colour = mix(c.far, c.near, n / 6);
        b.fillStyle = css(colour);
        b.beginPath(); b.moveTo(-40, H); b.lineTo(-40, r.y[0]);
        r.y.forEach((y, i) => b.lineTo(i * step, y));
        b.lineTo(W + 40, r.y[POINTS - 1]); b.lineTo(W + 40, H); b.closePath(); b.fill();
        b.save(); b.clip();                                                  // terraces, like a printed poster
        b.strokeStyle = css(mix(colour, [255, 255, 255], 0.16 - c.night * 0.06)); b.lineWidth = 1.5;
        for (let k = 1; k <= 5; k++) {
          b.beginPath();
          r.y.forEach((y, i) => b[i ? "lineTo" : "moveTo"](i * step, y + k * (11 + k * 3.2)));
          b.stroke();
        }
        b.restore();
        extras[n].forEach(e => drawExtra(e, r, colour));
      }
      hillsReady = true;
    }

    function drawLand() {
      if (!hillsReady) drawHills();
      const c = colours, b = front;
      b.clearRect(0, 0, W, H);
      b.drawImage(hillsCanvas, 0, 0, W, H);
      if (Math.sin(time * 3) > -0.2) for (const [x, y] of lamps) {
        b.fillStyle = "#ff3b4e"; b.beginPath(); b.arc(x, y, 2.6, 0, 7); b.fill();
      }
      const road = Math.max(40, Math.min(58, H * 0.065));
      b.fillStyle = css(c.ground); b.fillRect(0, H - road, W, road);
      b.fillStyle = css(mix(c.ground, [255, 255, 255], 0.75));
      for (let x = 10; x < W; x += 64) b.fillRect(x, H - road * 0.34, 30, 3);
      const travel = reduced.matches ? W * 0.3 : (time * 74 + W * 0.16) % (W + 160) - 80;
      if (c.night > 0.3) {
        b.fillStyle = `rgba(255,226,140,${0.34 * c.night})`;
        b.beginPath(); b.moveTo(travel + 20, H - road * 0.34 - 28); b.lineTo(travel + 190, H - road * 0.34 - 40); b.lineTo(travel + 190, H - road * 0.34 + 6); b.fill();
      }
      b.save(); b.translate(travel, H - road * 0.34); drawBoda(b, 1.3, time * 7); b.restore();
    }

    function draw(dt) { drawSky(dt); drawLand(); }

    function tick(now) {
      if (!visible) { frame = 0; return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now; time += dt;
      draw(dt);
      frame = requestAnimationFrame(tick);
    }
    const start = () => { if (visible && !frame && !reduced.matches) { last = performance.now(); frame = requestAnimationFrame(tick); } };

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(root);
    new ResizeObserver(resize).observe(root);
    reduced.addEventListener("change", () => { resize(); start(); });
    root.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const box = root.getBoundingClientRect();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
    });
    root.addEventListener("pointerleave", () => { pointer = null; });

    return {
      setHour(value) {
        hour = value; colours = palette(hour); hillsReady = false;
        const dim = light(colours.sky) < 0.3;
        root.classList.toggle("dim", dim);
        root.style.setProperty("--ground", css(colours.ground));
        root.style.setProperty("--sky", css(colours.sky));
        if (W) draw(0);
        return css(colours.sky);
      },
      relayout: resize
    };
  }

  return { create, drawBoda, reduced };
})();
