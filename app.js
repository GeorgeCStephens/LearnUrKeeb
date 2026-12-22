(() => {
  "use strict";

  // The OS layout is assumed to be set already, so keys are matched by the character typed.
  const KEYS = [..."abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./"];
  const DURATION = 60000;   // ms
  const COUNT_IN = 3;
  const COUNT_STEP = 650;   // ms per count-in number
  const HOLD = 110;         // ms the green/red feedback stays before the next key

  const $ = (id) => document.getElementById(id);
  const el = {
    key: $("key"), result: $("result"),
    hudTime: $("hudTime"), hudHits: $("hudHits"), btn: $("btnRestart"),
  };

  let run = null;

  const fmt = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };

  function setKey(cls, text) {
    el.key.className = cls;
    el.key.textContent = text;
  }

  function start() {
    if (run) cancelAnimationFrame(run.raf);
    el.result.hidden = true;
    el.key.hidden = false;
    el.hudTime.textContent = fmt(DURATION);
    el.hudHits.textContent = "0";
    document.activeElement && document.activeElement.blur();
    run = { phase: "count", count: COUNT_IN, nextAt: performance.now() + COUNT_STEP,
            endAt: 0, holdUntil: 0, judged: true, target: "", attempts: 0, hits: 0, raf: 0 };
    setKey("count", String(run.count));
    run.raf = requestAnimationFrame(tick);
  }

  function nextTarget() {
    let k;
    do { k = KEYS[Math.floor(Math.random() * KEYS.length)]; } while (k === run.target);
    run.target = k;
    run.judged = false;
    setKey("", k);
  }

  function tick(now) {
    if (!run) return;
    if (run.phase === "count") {
      if (now >= run.nextAt) {
        run.count--;
        if (run.count > 0) { setKey("count", String(run.count)); run.nextAt = now + COUNT_STEP; }
        else { run.phase = "play"; run.endAt = now + DURATION; nextTarget(); }
      }
    } else {
      el.hudTime.textContent = fmt(run.endAt - now);
      if (now >= run.endAt) { finish(); return; }
      if (run.judged && now >= run.holdUntil) nextTarget();
    }
    run.raf = requestAnimationFrame(tick);
  }

  function finish() {
    const r = run;
    run = null;
    el.hudTime.textContent = "0:00";
    el.key.hidden = true;
    const acc = r.attempts ? Math.round((r.hits / r.attempts) * 100) : 0;
    el.result.innerHTML = `<b>${r.hits}</b>keys in a minute &middot; ${acc}% accuracy`;
    el.result.hidden = false;
  }

  function judge(ch) {
    run.judged = true;
    run.holdUntil = performance.now() + HOLD;
    run.attempts++;
    const ok = ch === run.target;
    if (ok) { run.hits++; el.hudHits.textContent = run.hits; }
    el.key.className = ok ? "ok" : "bad";
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || (!run && e.key === "Enter" && e.target !== el.btn)) { e.preventDefault(); start(); return; }
    if (!run || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1) return;
    e.preventDefault(); // stop browser quick-find on ' and /
    if (run.phase !== "play" || run.judged) return;
    judge(e.key.toLowerCase());
  });

  el.btn.addEventListener("click", start);
})();
