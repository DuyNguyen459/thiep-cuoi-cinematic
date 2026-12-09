/* =========================================================
   Thiệp Cưới Điện Ảnh — "Cinematic Scroll" · script.js
   ========================================================= */

const CONFIG = {
  weddingDate: "2026-12-16T11:00:00+07:00",
  ceremonyStart: "20261216T023000Z",
  partyEnd: "20261216T070000Z",
  eventTitle: "Đám cưới Thanh Thuý & Minh Vít",
  eventPlace: "Tư gia nhà gái - Thôn 9, xã Chư Krey, Gia Lai",
  sheetEndpoint: "", // Dán link Google Apps Script nếu muốn lưu RSVP & lời chúc về Google Sheets
};

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, "0");

/* ---------- Thông báo nhanh (Toast) ---------- */
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}

function sendToSheet(type, data) {
  if (!CONFIG.sheetEndpoint) return;
  fetch(CONFIG.sheetEndpoint, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ type, time: new Date().toISOString(), ...data }),
  }).catch(() => {});
}

/* ---------- Tự động nhận diện ảnh hoặc hiển thị khung chờ ---------- */
function loadPhoto(el) {
  const src = el.dataset.src;
  el.classList.add("is-empty");
  if (!src) return;
  const img = new Image();
  img.onload = () => {
    el.style.backgroundImage = `url("${src}")`;
    el.classList.remove("is-empty");
    el.classList.add("is-loaded");
  };
  img.src = src;
}
$$(".photo[data-src]").forEach(loadPhoto);

/* =========================================================
   0. Màn mở đầu Cinema Curtain
   ========================================================= */
(function initGate() {
  const params = new URLSearchParams(location.search);
  const guest = params.get("khach") || params.get("to");
  if (guest) {
    const clean = guest.replace(/[-_+]/g, " ").trim();
    $("#guestGate").textContent = clean;
    if ($("#rsvpName")) $("#rsvpName").value = clean;
    if ($("#wishName")) $("#wishName").value = clean;
  }

  const gate = $("#gate");
  $("#openBtn").addEventListener("click", () => {
    gate.classList.add("is-open");
    document.body.classList.remove("locked");
    setTimeout(() => {
      document.body.classList.add("opened");
      const hashTarget = location.hash && $(location.hash);
      if (hashTarget) hashTarget.scrollIntoView({ behavior: "instant" });
      else window.scrollTo(0, 0);
      startBokeh();
      onScrollTick();
    }, 550);
    setTimeout(() => gate.remove(), 1800);
    playMusic();
  });

  if (params.has("mo")) $("#openBtn").click();
})();

/* =========================================================
   Nhạc nền đĩa than
   ========================================================= */
const bgm = $("#bgm");
const musicBtn = $("#musicBtn");
function playMusic() {
  musicBtn.hidden = false;
  bgm.volume = 0.65;
  bgm.play()
    .then(() => musicBtn.classList.add("playing"))
    .catch(() => musicBtn.classList.remove("playing"));
}
musicBtn.addEventListener("click", () => {
  if (bgm.paused) playMusic();
  else { bgm.pause(); musicBtn.classList.remove("playing"); }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !bgm.paused) { bgm.pause(); bgm.dataset.resume = "1"; }
  else if (!document.hidden && bgm.dataset.resume) { delete bgm.dataset.resume; playMusic(); }
});

/* =========================================================
   Hiệu ứng Cinematic Scroll:
   1. Thanh tiến độ phim trên đỉnh
   2. Parallax đa tầng mượt cho ảnh nền & khung chân dung
   3. Cuộn dọc biến thành trượt ngang dải phim 35mm (Scene 04)
   4. Chấm chương phim (Chapters) tự sáng theo cảnh hiện tại
   ========================================================= */
const parallaxItems = $$("[data-parallax]");
const reelSection = $("#scene-reel");
const filmstrip = $("#filmstrip");
const frameNow = $("#frameNow");
const reelFill = $("#reelFill");
const progressFill = $("#progressFill");
const chapterLinks = $$("#chapters a");
const sceneTargets = chapterLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);

let ticking = false;
function onScrollTick() {
  ticking = false;
  const vh = window.innerHeight;
  const sy = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

  // 1. Thanh tiến độ phim
  progressFill.style.width = `${Math.min(100, (sy / maxScroll) * 100).toFixed(2)}%`;

  // 2. Parallax nhẹ theo vị trí khung hình (giới hạn biên để không hở mép trên/dưới trên màn hình dọc)
  for (const el of parallaxItems) {
    const speed = parseFloat(el.dataset.parallax) || 0.2;
    const parent = el.closest(".scene__sticky, .scene, .star-card") || el;
    const rect = parent.getBoundingClientRect();
    if (rect.bottom < -200 || rect.top > vh + 200) continue;
    const centerOffset = (rect.top + rect.height / 2 - vh / 2);
    const maxShift = rect.height * 0.18;
    const y = Math.max(-maxShift, Math.min(maxShift, -centerOffset * speed));
    el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  }

  // 3. Dải phim 35mm trượt ngang khi cuộn qua Scene 04
  if (reelSection && filmstrip) {
    const r = reelSection.getBoundingClientRect();
    const scrollable = reelSection.offsetHeight - vh;
    if (scrollable > 0) {
      const p = Math.min(1, Math.max(0, -r.top / scrollable));
      const maxX = Math.max(0, filmstrip.scrollWidth - window.innerWidth);
      filmstrip.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px, 0, 0)`;
      const idx = Math.min(7, Math.max(1, Math.round(p * 6) + 1));
      if (frameNow) frameNow.textContent = pad(idx);
      if (reelFill) reelFill.style.width = `${Math.max(14, p * 100).toFixed(1)}%`;
    }
  }

  // 4. Đánh dấu chương hiện tại bên phải
  let activeIdx = 0;
  sceneTargets.forEach((sec, i) => {
    const top = sec.getBoundingClientRect().top;
    if (top <= vh * 0.45) activeIdx = i;
  });
  chapterLinks.forEach((a, i) => a.classList.toggle("is-active", i === activeIdx));
}

window.addEventListener("scroll", () => {
  if (!ticking) {
    requestAnimationFrame(onScrollTick);
    ticking = true;
  }
}, { passive: true });
window.addEventListener("resize", onScrollTick);

/* ---------- Chữ & Thẻ hiện dần khi vào khung hình ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add("in");
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.14, rootMargin: "0px 0px -40px 0px" });
$$(".reveal").forEach((el) => io.observe(el));

/* =========================================================
   Đốm sáng Bokeh & Lá bay điện ảnh
   ========================================================= */
function startBokeh() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = $("#bokeh");
  const ctx = cv.getContext("2d");
  let W, H, dpr, dots;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * dpr;
    H = cv.height = innerHeight * dpr;
  }
  function spawn(randomY) {
    return {
      x: Math.random() * W,
      y: randomY ? Math.random() * H : H + 20 * dpr,
      r: (2 + Math.random() * 9) * dpr,
      vy: (-0.18 - Math.random() * 0.35) * dpr,
      vx: (Math.random() - 0.5) * 0.25 * dpr,
      a: 0.08 + Math.random() * 0.24,
      gold: Math.random() < 0.65,
    };
  }
  resize();
  addEventListener("resize", resize);
  const total = innerWidth < 640 ? 18 : 30;
  dots = Array.from({ length: total }, () => spawn(true));

  (function loop() {
    if (!document.hidden) {
      ctx.clearRect(0, 0, W, H);
      for (const p of dots) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -30 * dpr) Object.assign(p, spawn(false));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2);
        const col = p.gold ? "230,210,166" : "250,246,238";
        g.addColorStop(0, `rgba(${col},${p.a})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(loop);
  })();
}

/* =========================================================
   Lightbox xem ảnh toàn màn hình (Scene 04)
   ========================================================= */
(function initLightbox() {
  const frames = $$("#filmstrip .frame");
  const lb = $("#lightbox");
  const stage = $("#lbStage");
  const cap = $("#lbCap");
  let idx = 0;

  function show(i) {
    idx = (i + frames.length) % frames.length;
    const f = frames[idx];
    const srcEl = $(".photo", f);
    const caption = $("figcaption", f)?.textContent || "";
    stage.innerHTML = "";
    const p = document.createElement("div");
    p.className = "photo";
    p.dataset.src = srcEl.dataset.src;
    p.dataset.label = srcEl.dataset.label;
    stage.appendChild(p);
    loadPhoto(p);
    cap.textContent = `${idx + 1} / ${frames.length}  ·  ${caption}`;
  }
  function open(i) { show(i); lb.hidden = false; document.body.style.overflow = "hidden"; }
  function close() { lb.hidden = true; document.body.style.overflow = ""; }

  frames.forEach((f, i) => f.addEventListener("click", () => open(i)));
  $("#lbPrev").addEventListener("click", () => show(idx - 1));
  $("#lbNext").addEventListener("click", () => show(idx + 1));
  lb.addEventListener("click", (e) => {
    if (e.target === lb || e.target === stage || e.target.hasAttribute("data-close")) close();
  });

  let sx = 0;
  stage.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 45) show(idx + (dx < 0 ? 1 : -1));
  });
  addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "ArrowRight") show(idx + 1);
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "Escape") close();
  });
})();

/* =========================================================
   Đếm ngược & Lịch tháng 12/2026
   ========================================================= */
(function initParty() {
  const target = new Date(CONFIG.weddingDate).getTime();
  const units = {};
  $$("#countdown [data-unit]").forEach((el) => (units[el.dataset.unit] = el));

  function tick() {
    let diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 864e5); diff %= 864e5;
    const h = Math.floor(diff / 36e5); diff %= 36e5;
    const m = Math.floor(diff / 6e4); diff %= 6e4;
    const s = Math.floor(diff / 1e3);
    units.d.textContent = pad(d);
    units.h.textContent = pad(h);
    units.m.textContent = pad(m);
    units.s.textContent = pad(s);
  }
  tick();
  setInterval(tick, 1000);

  // Lịch tháng 12/2026
  const grid = $("#calendar");
  ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].forEach((w) =>
    grid.insertAdjacentHTML("beforeend", `<span class="dow">${w}</span>`)
  );
  const first = (new Date(2026, 11, 1).getDay() + 6) % 7;
  for (let i = 0; i < first; i++) grid.insertAdjacentHTML("beforeend", `<span></span>`);
  for (let d = 1; d <= 31; d++) {
    const col = (first + d - 1) % 7;
    const cls = ["day", col === 6 ? "sun" : "", d === 16 ? "wed-day" : ""].join(" ");
    grid.insertAdjacentHTML("beforeend", `<span class="${cls}">${d}</span>`);
  }

  const gcal = new URL("https://calendar.google.com/calendar/render");
  gcal.searchParams.set("action", "TEMPLATE");
  gcal.searchParams.set("text", CONFIG.eventTitle);
  gcal.searchParams.set("dates", `${CONFIG.ceremonyStart}/${CONFIG.partyEnd}`);
  gcal.searchParams.set("location", CONFIG.eventPlace);
  gcal.searchParams.set("details", "Lễ Vu Quy 09:30 · Tiệc cưới 11:00. Rất mong được đón tiếp!");
  $("#gcalBtn").href = gcal.toString();

  $("#icsBtn").addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CinematicWedding//VN", "BEGIN:VEVENT",
      "UID:thanhthuy-minhvit-20261216@cinematic",
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
      `DTSTART:${CONFIG.ceremonyStart}`, `DTEND:${CONFIG.partyEnd}`,
      `SUMMARY:${CONFIG.eventTitle}`, `LOCATION:${CONFIG.eventPlace}`,
      "DESCRIPTION:Lễ Vu Quy 09:30 · Tiệc cưới 11:00",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "dam-cuoi-thanhthuy-minhvit.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
})();

/* =========================================================
   RSVP Dạng Vé Mời
   ========================================================= */
(function initRsvp() {
  const form = $("#rsvpForm");
  const more = $("#rsvpMore");
  const guests = $("#rsvpGuests");
  const done = $("#rsvpDone");

  form.addEventListener("change", (e) => {
    if (e.target.name === "attend") more.classList.toggle("show", e.target.value === "yes");
  });
  $$(".stepper button", form).forEach((b) =>
    b.addEventListener("click", () => {
      guests.value = Math.min(10, Math.max(1, Number(guests.value) + Number(b.dataset.step)));
    })
  );

  function showSaved(d) {
    form.classList.add("sent");
    done.hidden = false;
    done.textContent = d.attend === "yes"
      ? `Vé mời của ${d.name} đã được xác nhận! Hẹn gặp bạn ngày 16.12.2026 🥂`
      : `Cảm ơn ${d.name} đã phản hồi. Hẹn gặp bạn vào một dịp gần nhất nhé ♡`;
  }

  const saved = JSON.parse(localStorage.getItem("cine_rsvp") || "null");
  if (saved) showSaved(saved);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#rsvpName").value.trim();
    const attend = (form.querySelector("input[name=attend]:checked") || {}).value;
    if (!name) { toast("Vui lòng nhập tên của bạn"); $("#rsvpName").focus(); return; }
    if (!attend) { toast("Vui lòng chọn xác nhận tham dự"); return; }
    const data = {
      name, attend,
      guests: attend === "yes" ? Number(guests.value) : 0,
      events: attend === "yes" ? $$("input[name=events]:checked", form).map((i) => i.value).join(",") : "",
    };
    localStorage.setItem("cine_rsvp", JSON.stringify(data));
    sendToSheet("rsvp", data);
    showSaved(data);
    if (attend === "yes") fireConfetti(140);
  });
})();

/* =========================================================
   Sổ lưu bút + gợi ý lời chúc
   ========================================================= */
(function initWishes() {
  const SUGGEST = [
    "Chúc hai bạn trăm năm hạnh phúc, viết nên bộ phim tình yêu đẹp nhất đời mình! 🎬💕",
    "Chúc Thuý & Vít luôn nắm chặt tay nhau đi hết chặng đường dài phía trước!",
    "Chúc mừng hạnh phúc đôi trẻ! Gia đình nhỏ luôn ấm áp và rộn ràng tiếng cười.",
    "Chúc cô dâu chú rể sớm có thiên thần nhỏ, vạn sự viên mãn như ý!",
    "Trăm năm tình viên mãn, bạc đầu nghĩa phu thê. Chúc mừng hai bạn! ❤️",
  ];
  const form = $("#wishForm");
  const track = $("#wishTrack");
  const empty = $("#wishEmpty");
  let list = JSON.parse(localStorage.getItem("cine_wishes") || "[]");
  let liked = JSON.parse(localStorage.getItem("cine_likes") || "{}");
  let sIdx = 0;

  $("#magicBtn").addEventListener("click", () => {
    $("#wishText").value = SUGGEST[sIdx++ % SUGGEST.length];
  });

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function cardHTML(w) {
    const on = liked[w.id];
    return `<article class="wish-card">
      <p>“${esc(w.text)}”</p>
      <div class="wish-card__foot">
        <span class="wish-card__name">${esc(w.name)}</span>
        <button class="wish-like ${on ? "liked" : ""}" data-id="${w.id}">${on ? "❤" : "♡"} <span>${w.likes || 0}</span></button>
      </div>
    </article>`;
  }

  function render() {
    empty.hidden = list.length > 0;
    if (!list.length) { track.innerHTML = ""; return; }
    const html = list.map(cardHTML).join("");
    const loop = list.length >= 3;
    track.innerHTML = loop ? html + html : html;
    track.style.animation = loop ? "" : "none";
    track.style.setProperty("--dur", `${Math.max(28, list.length * 8)}s`);
  }

  track.addEventListener("click", (e) => {
    const b = e.target.closest(".wish-like");
    if (!b) return;
    const item = list.find((x) => x.id === b.dataset.id);
    if (!item || liked[item.id]) return;
    item.likes = (item.likes || 0) + 1;
    liked[item.id] = 1;
    localStorage.setItem("cine_wishes", JSON.stringify(list));
    localStorage.setItem("cine_likes", JSON.stringify(liked));
    render();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#wishName").value.trim();
    const text = $("#wishText").value.trim();
    if (!name || !text) { toast("Vui lòng nhập tên và lời chúc"); return; }
    list.unshift({ id: Date.now().toString(36), name, text, likes: 0 });
    localStorage.setItem("cine_wishes", JSON.stringify(list));
    sendToSheet("wish", { name, text });
    $("#wishText").value = "";
    render();
    toast("Cảm ơn lời chúc ngọt ngào của bạn ♡");
    fireConfetti(70);
  });

  render();
})();

/* =========================================================
   Modal Quà Mừng + Sao chép nhanh + Pháo giấy
   ========================================================= */
(function initGift() {
  const modal = $("#giftModal");
  $("#giftBtn").addEventListener("click", () => { modal.hidden = false; document.body.style.overflow = "hidden"; });
  const close = () => { modal.hidden = true; document.body.style.overflow = ""; };
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.hasAttribute("data-close")) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });

  $$(".tab", modal).forEach((t) =>
    t.addEventListener("click", () => {
      $$(".tab", modal).forEach((x) => x.classList.toggle("is-active", x === t));
      $$(".tabpane", modal).forEach((p) => p.classList.toggle("is-active", p.dataset.pane === t.dataset.tab));
    })
  );
})();

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy]");
  if (!btn) return;
  const val = btn.dataset.copy;
  if (!val) { toast("Thông tin đang được cập nhật"); return; }
  try { await navigator.clipboard.writeText(val); }
  catch {
    const t = document.createElement("textarea");
    t.value = val; document.body.appendChild(t); t.select();
    document.execCommand("copy"); t.remove();
  }
  toast(`Đã sao chép: ${val}`);
});

function fireConfetti(n = 120) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = $("#confetti");
  const ctx = cv.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const colors = ["#CFA95E", "#EDD59F", "#38986D", "#78C49C", "#FAF8F2"];
  const parts = Array.from({ length: n }, () => ({
    x: cv.width / 2 + (Math.random() - 0.5) * 100 * dpr,
    y: cv.height * 0.65,
    vx: (Math.random() - 0.5) * 14 * dpr,
    vy: (-9 - Math.random() * 10) * dpr,
    w: (5 + Math.random() * 6) * dpr,
    h: (8 + Math.random() * 8) * dpr,
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  let f = 0;
  (function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of parts) {
      p.vy += 0.34 * dpr; p.vx *= 0.99;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r)));
      ctx.restore();
    }
    if (++f < 170) requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}
