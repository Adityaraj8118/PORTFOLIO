(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const { languages, whatsapp, email, contactEndpoint } = window.CONFIG;
  const { heights, sources } = window.LAB;
  const { Engine, Scene } = window;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  /* ---------- Name: letters widen near the pointer ---------- */
  const h1 = $("h1"), letters = [];
  for (const line of h1.children) {
    line.replaceChildren(...[...line.textContent].map(ch => {
      if (ch === " ") return " ";
      const i = el("i", { textContent: ch });
      letters.push(i);
      return i;
    }));
  }
  if (matchMedia("(hover: hover) and (min-width: 900px)").matches && !Scene.reduced.matches) {
    let pending = 0;
    $(".hero").addEventListener("pointermove", e => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const spots = letters.map(i => i.getBoundingClientRect());
        letters.forEach((i, n) => {
          const b = spots[n], d = Math.hypot(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2);
          i.style.setProperty("--w", Math.round(100 + 46 * Math.max(0, 1 - d / 240)));
        });
      });
    });
  }

  /* ---------- Hero and time of day ---------- */
  const signs = $(".signs");
  languages.forEach((lang, i) => {
    const a = el("a", { href: "#languages" }, el("b", { textContent: lang.sign }));
    a.addEventListener("click", () => selectLanguage(i));
    signs.append(a);
  });
  const hillHeights = languages.map(l => heights[l.name]);
  const hour = $("#hour"), clock = $("#clock"), nowButton = $("#now");
  const kampala = () => {
    const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kampala", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format().split(":");
    return +h + m / 60;
  };
  const hero = Scene.create($(".hero"), {
    hour: 12, heights: hillHeights, birds: true,
    onLayout(peaks, width) {
      peaks.forEach((p, i) => {
        const a = signs.children[i], half = a.offsetWidth / 2 + 6;
        a.style.left = Math.min(width - half, Math.max(half, p.x)) + "px";
        a.style.top = p.y + 6 + "px";
        a.style.setProperty("--pole", (width < 900 ? [14, 34][i % 2] : 24) + "px");
      });
    }
  });
  function showHour(value, live) {
    const minutes = Math.round(value * 60);
    clock.textContent = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    hour.setAttribute("aria-valuetext", clock.textContent);
    hour.value = value;
    nowButton.hidden = live;
    $("meta[name=theme-color]").content = hero.setHour(value);
  }
  let live = true;
  showHour(kampala(), true);
  setInterval(() => live && showHour(kampala(), true), 30000);
  hour.addEventListener("input", () => { live = false; showHour(+hour.value, false); });
  nowButton.addEventListener("click", () => { live = true; showHour(kampala(), true); hour.focus(); });

  const night = Scene.create($(".contact"), { hour: 23, heights: hillHeights, landHeight: () => 620 });
  night.setHour(23);
  document.fonts?.ready.then(() => hero.relayout());

  /* ---------- Chart to spreadsheet drawing ---------- */
  const svg = (tag, attrs, style = "") => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    n.style.cssText = style;
    return n;
  };
  [150, 128, 142, 110, 92, 118, 84, 70, 96, 58, 44].forEach((top, i) => {
    const up = i % 3 !== 2, x = 40 + i * 23, colour = up ? "#45c486" : "#ff6b81", g = svg("g", { class: "candle" }, `animation-delay:${i * 0.31}s`);
    g.append(svg("rect", { x: x + 5, y: top + 20, width: 2, height: 96, fill: colour }), svg("rect", { x, y: top + 40, width: 12, height: 50, fill: colour }));
    $("#candles").append(g);
  });
  for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) {
    $("#cells").append(svg("rect", { class: "cell", x: 332 + c * 68, y: 42 + r * 30, width: 62, height: 24, fill: r === 0 ? "#ffb21a" : c === 2 ? (r % 3 ? "#45c486" : "#ff6b81") : "#dbe6ff" }, `animation-delay:${(r * 3 + c) * 0.135}s`));
  }

  /* ---------- Work: the page scroll drives the road ---------- */
  const work = $(".work"), drive = $(".drive"), track = $(".track"), road = $(".road"), ctx = road.getContext("2d");
  const wide = matchMedia("(min-width: 900px) and (min-height: 560px)");
  let pinned = false, distance = 0, W = 0, H = 0, far, near;
  function layoutWork() {
    pinned = wide.matches && !Scene.reduced.matches;
    work.classList.toggle("pinned", pinned);
    distance = Math.max(0, track.scrollWidth - innerWidth);
    work.style.height = pinned ? `${distance + innerHeight}px` : "";
    if (!pinned) track.style.transform = "";
    const ratio = Math.min(devicePixelRatio || 1, 2);
    W = road.clientWidth; H = road.clientHeight;
    road.width = W * ratio; road.height = H * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    far ??= Engine.ridge(600, 0.3, 0.22, 91);
    near ??= Engine.ridge(600, 0.7, 0.18, 17);
    drawWork();
  }
  function drawWork() {
    const x = pinned ? Math.min(distance, Math.max(0, -work.getBoundingClientRect().top)) : track.scrollLeft;
    if (pinned) track.style.transform = `translate3d(${-x}px,0,0)`;
    ctx.clearRect(0, 0, W, H);
    const ground = 50, hills = (ridge, speed, height, colour) => {
      const n = ridge.length;
      ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, H);
      for (let px = 0; px <= W + 8; px += 8) {
        const p = (px + x * speed) / 3.4 % (2 * n - 2), i = p < n ? p : 2 * n - 2 - p, k = Math.min(n - 2, Math.floor(i));
        ctx.lineTo(px, H - ground - 20 - (ridge[k] + (ridge[k + 1] - ridge[k]) * (i - k)) * height);
      }
      ctx.lineTo(W + 8, H); ctx.fill();
    };
    hills(far, 0.22, H * 0.55, "#7fcba0");
    hills(near, 0.48, H * 0.34, "#3b9a6e");
    ctx.fillStyle = "#16204a"; ctx.fillRect(0, H - ground, W, ground);
    ctx.fillStyle = "#fff";
    for (let px = -((x) % 64); px < W; px += 64) ctx.fillRect(px, H - 19, 30, 3);
    const s = W < 700 ? 1.3 : 1.7, at = pinned ? W * (0.1 + 0.8 * x / (distance || 1)) : W * 0.2;
    ctx.save(); ctx.translate(at, H - 14); Scene.drawBoda(ctx, s, x / (8 * s)); ctx.restore();
  }
  let workFrame = 0;
  const queueWork = () => { workFrame ||= requestAnimationFrame(() => { workFrame = 0; drawWork(); }); };
  addEventListener("scroll", queueWork, { passive: true });
  track.addEventListener("scroll", queueWork, { passive: true });
  addEventListener("resize", layoutWork);
  Scene.reduced.addEventListener("change", layoutWork);
  document.fonts?.ready.then(layoutWork);
  addEventListener("load", layoutWork);
  layoutWork();
  const goTo = (board, behavior) => {
    const left = board.offsetLeft - (innerWidth - board.offsetWidth) / 2;
    scrollTo({ top: work.offsetTop + Math.min(distance, Math.max(0, left)), behavior });
  };
  track.addEventListener("focusin", e => {
    const board = e.target.closest(".board");
    if (!pinned || !board) return;
    drive.scrollLeft = 0;
    if (e.target.matches(":focus-visible")) goTo(board, "instant");
  });
  track.addEventListener("keydown", e => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!pinned || !way) return;
    e.preventDefault();
    scrollBy({ top: way * innerWidth * 0.6, behavior: "smooth" });
  });

  /* ---------- Languages ---------- */
  const keywords = /\b(def|for|in|return|import|from|function|let|const|of|int|unsigned|char|fun|val|final|void|foreach|as|echo|string|std|to|and|String|Int|Array|List|int main)\b/;
  const token = new RegExp(`(?<c><!--.*?-->)|(?<s>"[^"\\n]*"|'[^'\\n]*')|(?<k>${keywords.source}|#include|&lt;\\?php|<\\?php)|(?<n>\\b\\d+\\b)`, "g");
  const tabs = $(".tabs");
  languages.forEach((lang, i) => {
    const b = el("button", { type: "button", id: "tab-" + i, textContent: lang.name });
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", "code-panel");
    b.addEventListener("click", () => selectLanguage(i));
    tabs.append(b);
  });
  tabs.addEventListener("keydown", e => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = ([...tabs.children].indexOf(document.activeElement) + step + languages.length) % languages.length;
    selectLanguage(next);
    tabs.children[next].focus();
  });
  function selectLanguage(index) {
    const lang = languages[index], code = sources[lang.file], out = $(".code code");
    [...tabs.children].forEach((b, i) => { b.setAttribute("aria-selected", i === index); b.tabIndex = i === index ? 0 : -1; });
    $("#code-panel").setAttribute("aria-labelledby", "tab-" + index);
    $(".file").textContent = "lab/" + lang.file;
    $(".used h3").textContent = "Where I use " + lang.name;
    $(".used p").textContent = lang.used;
    out.replaceChildren();
    let last = 0;
    for (const m of code.matchAll(token)) {
      const type = Object.keys(m.groups).find(k => m.groups[k]);
      out.append(code.slice(last, m.index), el("span", { className: type, textContent: m[0] }));
      last = m.index + m[0].length;
    }
    out.append(code.slice(last));
  }
  selectLanguage(0);

  const hills = $(".hills"), colours = ["#3b9a6e", "#ffb21a", "#62bd87", "#b3123f", "#9fd8f5", "#16204a", "#3b9a6e"];
  const hill = (name, height, colour) => {
    const li = el("li", {}, el("strong", { textContent: height }), el("span", { textContent: name }));
    li.style.cssText = `--h:${height};--c:${colour};--t:${["#ffb21a", "#62bd87", "#9fd8f5", "#ffffff", "#3b9a6e"].includes(colour) ? "#0a1030" : "#fff"}`;
    return li;
  };
  languages.forEach((l, i) => hills.append(hill(l.sign, heights[l.name], colours[i])));
  let mine = null;
  $(".try").addEventListener("submit", e => e.preventDefault());
  $("#your-name").addEventListener("input", e => {
    const name = e.target.value.trim(), status = $("#your-height");
    if (!name) {
      mine?.remove(); mine = null;
      status.textContent = "The C++ version will work it out, right here in your browser.";
      return;
    }
    const height = Engine.hillHeight(name);
    if (!mine) hills.append(mine = hill(name, height, "#ffffff"));
    else { mine.style.setProperty("--h", height); mine.replaceChildren(el("strong", { textContent: height }), el("span", { textContent: name })); }
    status.textContent = `${name}, your hill is ${height} high.`;
  });

  /* ---------- Portrait made of dots ---------- */
  const dots = $(".dots"), d = dots.getContext("2d"), P = window.PORTRAIT;
  let size = 0, box, dotFrame = 0, shown = Scene.reduced.matches ? 1 : 0, mouse = null, press = 0, begun = false;
  function layoutDots() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    box = { w: dots.clientWidth, h: dots.clientHeight };
    dots.width = box.w * ratio; dots.height = box.h * ratio;
    d.setTransform(ratio, 0, 0, ratio, 0, 0);
    size = Math.max(box.w / P.columns, box.h / P.rows);       // cover, held to the top right
    drawDots();
  }
  function drawDots() {
    d.clearRect(0, 0, box.w, box.h);
    const left = box.w - size * (P.columns - 0.6);
    for (const ink of [0, 1]) {
      d.fillStyle = ink ? "#b3123f" : "#16204a";
      d.beginPath();
      for (let y = 0; y < P.rows; y++) for (let x = 0; x < P.columns; x++) {
        const i = y * P.columns + x;
        if (+P.ink[i] !== ink || P.size[i] === "0") continue;
        const px = left + (x + 0.5 + (y % 2 ? 0.25 : -0.25)) * size, py = (y + 0.5) * size;
        const grow = Math.min(1, Math.max(0, shown * 2.2 - (1 - y / P.rows) * 1.2));
        const fade = innerWidth < 900 ? 1 : Math.min(1, Math.max(0, px / 150));
        let r = P.size[i] / 9 * size * 0.66 * grow * fade, ox = 0, oy = 0;
        if (press > 0.01 && mouse) {
          const dx = px - mouse.x, dy = py - mouse.y, q = Math.exp(-(dx * dx + dy * dy) / 9000) * press;
          ox = dx * q * 0.35; oy = dy * q * 0.35; r *= 1 - q * 0.35;
        }
        if (r < 0.25) continue;
        d.moveTo(px + ox + r, py + oy); d.arc(px + ox, py + oy, r, 0, 7);
      }
      d.fill();
    }
  }
  function animateDots() {
    dotFrame = 0;
    if (begun) shown = Math.min(1, shown + 0.016);
    const target = mouse?.on ? 1 : 0;
    press += (target - press) * 0.12;
    drawDots();
    if (shown < 1 || Math.abs(target - press) > 0.01) dotFrame = requestAnimationFrame(animateDots);
  }
  const wakeDots = () => { dotFrame ||= requestAnimationFrame(animateDots); };
  new ResizeObserver(layoutDots).observe(dots);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { begun = true; wakeDots(); o.disconnect(); } }, { threshold: 0.2 }).observe(dots);
  if (!Scene.reduced.matches) {
    dots.addEventListener("pointermove", e => { mouse = { x: e.offsetX, y: e.offsetY, on: true }; wakeDots(); });
    dots.addEventListener("pointerleave", () => { if (mouse) mouse.on = false; wakeDots(); });
  }

  /* ---------- Message form ---------- */
  const form = $("#message-form"), status = $(".status", form);
  if (contactEndpoint) { $(".reply-to").hidden = false; form.elements.email.required = true; }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const way = e.submitter?.value || "whatsapp", { name, email: from, message } = form.elements;
    const viaServer = way === "email" && contactEndpoint;
    const need = viaServer ? [name, from, message] : [name, message];
    for (const f of [name, from, message]) f.removeAttribute("aria-invalid");
    const wrong = need.find(f => !f.value.trim() || !f.checkValidity());
    if (wrong) {
      wrong.setAttribute("aria-invalid", "true"); wrong.focus();
      status.textContent = wrong === name ? "Add your name so I know who is writing." : wrong === from ? "Add an email address I can reply to." : "Write a line or two about what you need.";
      return;
    }
    const text = `Hi Aditya, I'm ${name.value.trim()}.\n\n${message.value.trim()}`;
    if (way === "whatsapp") {
      open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      status.textContent = "WhatsApp is opening with your message. Press send there.";
    } else if (!viaServer) {
      location.href = `mailto:${email}?subject=${encodeURIComponent("Message from " + name.value.trim())}&body=${encodeURIComponent(text)}`;
      status.textContent = "Your mail app is opening with the message. Press send there.";
    } else {
      status.textContent = "Sending your message.";
      try {
        const reply = await fetch(contactEndpoint, { method: "POST", body: new FormData(form) });
        const result = await reply.json();
        if (!reply.ok) throw new Error(result.error);
        form.reset();
        status.textContent = "Message sent.";
      } catch {
        status.textContent = "The message was not sent. Use the WhatsApp button instead.";
      }
    }
  });
})();
