export const guestStyle = `
* { box-sizing: border-box; }
:root { color-scheme: light; --desk: color-mix(in srgb, var(--paper) 95%, var(--accent)); --panel: var(--paper); --text: var(--ink); --line: color-mix(in srgb, var(--ink) 22%, var(--paper)); }
html { scrollbar-gutter: stable; }
body { margin: 0; min-height: 100svh; background: var(--desk); color: var(--text); font: 16px/1.65 system-ui, sans-serif; -webkit-text-size-adjust: 100%; }
main { max-width: 620px; margin: auto; padding: max(20px, env(safe-area-inset-top)) clamp(16px, 4vw, 32px) max(88px, env(safe-area-inset-bottom)); text-align: center; }
button, a, .label { font: inherit; color: inherit; }
button, a, summary { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
summary { cursor: pointer; list-style: none; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: calc(100svh - 130px); gap: 24px; padding-top: 32px; }
summary::-webkit-details-marker { display: none; }
summary:focus-visible, a:focus-visible, button:focus-visible { outline: 3px solid var(--ink); outline-offset: 6px; border-radius: 8px; }
.mail { position: relative; isolation: isolate; display: block; width: min(78vw, 360px); aspect-ratio: 1.5; perspective: 1000px; filter: drop-shadow(0 16px 16px #21192324); }
.mail::before, .mail::after, .lid { position: absolute; inset: 0; border-radius: 3px; }
.mail::before { content: ""; background: color-mix(in srgb, var(--envelope, var(--accent)) 88%, #181014); border: 1px solid #00000012; }
.paper-slot { position: absolute; inset: 0; overflow: hidden; z-index: 1; }
.note { position: absolute; inset: 7% 6%; display: grid; place-items: center; background: var(--paper); color: var(--ink); border: 1px solid color-mix(in srgb, var(--ink) 12%, var(--paper)); border-radius: 2px; padding: 12px; font: 22px/1.4 Georgia, serif; overflow: hidden; }
.note[data-art=true] { background-size: cover; background-position: center 38%; background-repeat: no-repeat; color: transparent; }
.mail::after { content: ""; z-index: 3; background: linear-gradient(33deg, transparent 49.7%, #00000017 50%, transparent 50.5%) left/50% 100% no-repeat, linear-gradient(-33deg, transparent 49.7%, #ffffff16 50%, transparent 50.5%) right/50% 100% no-repeat, linear-gradient(145deg, var(--envelope, var(--accent)), color-mix(in srgb, var(--envelope, var(--accent)) 86%, #1b1115)); clip-path: polygon(0 0, 50% 56%, 100% 0, 100% 100%, 0 100%); }
.lid { z-index: 4; clip-path: polygon(0 0, 100% 0, 50% 57%); background: linear-gradient(165deg, color-mix(in srgb, var(--envelope, var(--accent)) 94%, white), var(--envelope, var(--accent))); transform-origin: center top; backface-visibility: hidden; }
.seal { position: absolute; z-index: 5; width: 36px; aspect-ratio: 1; border-radius: 50%; top: 50%; left: 50%; transform: translate(-50%, -10%); background: color-mix(in srgb, var(--envelope, var(--accent)) 90%, white); border: 1px solid color-mix(in srgb, var(--envelope, var(--accent)) 72%, white); box-shadow: inset 0 0 0 4px color-mix(in srgb, var(--envelope, var(--accent)) 95%, white), 0 2px 5px #21101630; }
.names { font: clamp(26px, 6vw, 40px)/1.4 Georgia, serif; overflow-wrap: anywhere; max-width: 100%; }
.label, .actions a, button { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; border: 1px solid var(--line); background: var(--panel); border-radius: 30px; padding: 10px 22px; text-decoration: none; font-size: 14px; }
.close-label, .letter[open] .open-label { display: none; }
.letter[open] .close-label { display: inline-flex; }
.letter[open] summary { min-height: 46px; padding: 0; margin-bottom: 24px; }
.letter[open] .mail, .letter[open] summary .names { display: none; }
.spread { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
.spread:focus { outline: none; }
.poster-wrap { position: relative; width: 100%; max-width: 540px; margin: auto; }
.poster { display: block; width: 100%; height: auto; filter: drop-shadow(0 8px 16px #2119231a); }
.guest-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
.copy { border: 1px solid var(--line); border-radius: 20px; padding: clamp(20px, 5vw, 32px); }
h1 { font: clamp(28px, 6vw, 40px)/1.35 Georgia, serif; margin: 8px 0 16px; overflow-wrap: anywhere; }
p { margin: 8px 0; white-space: pre-line; overflow-wrap: anywhere; }
.event-date { margin-top: 20px; }
.countdown { font-size: 13px; font-variant-numeric: tabular-nums; margin: 24px 0; }
.actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin: 20px 0 0; }
.actions a { flex: 1 1 160px; }
.rsvp-trigger { background: var(--ink) !important; color: var(--paper); border-color: var(--ink); }
small { display: block; font-size: 12px; margin-top: 12px; }
.guest-music { margin: 24px 0 0; border-top: 1px solid var(--line); padding-top: 18px; }
.guest-music label { display: block; font-size: 12px; margin-bottom: 8px; }
.guest-music audio { width: 100%; max-width: 320px; height: 44px; }
body[data-opening=reveal] .mail, body[data-opening=build] .mail { width: min(64vw, 260px); aspect-ratio: 9/13; }
body[data-opening=reveal] .mail::before, body[data-opening=reveal] .mail::after, body[data-opening=reveal] .lid, body[data-opening=reveal] .seal, body[data-opening=build] .mail::before, body[data-opening=build] .mail::after, body[data-opening=build] .lid, body[data-opening=build] .seal { display: none; }
body[data-opening=reveal] .paper-slot, body[data-opening=build] .paper-slot { overflow: visible; }
body[data-opening=reveal] .note, body[data-opening=build] .note { inset: 0; background-position: center; }
body[data-opening=curtain] .lid { clip-path: none; background: linear-gradient(90deg, var(--envelope, var(--accent)), color-mix(in srgb, var(--envelope, var(--accent)) 85%, black) 49.7%, var(--envelope, var(--accent)) 50%); transform-origin: center; }
@media (prefers-reduced-motion: no-preference) {
  .lid { transition: transform 450ms cubic-bezier(.2,.7,.2,1); }
  .note { transition: transform 600ms cubic-bezier(.2,.7,.2,1) 170ms; }
  .seal { transition: opacity 150ms ease; }
  .letter.opening .lid { transform: rotateX(175deg); }
  .letter.opening .paper-slot { overflow: visible; }
  .letter.opening .note { transform: translateY(-55%); }
  .letter.opening .seal { opacity: 0; }
  .letter.opening summary { animation: envelope-depart 850ms ease both; }
  .letter.closing .spread { animation: invitation-close 180ms ease both; }
  .letter[open] .spread { animation: invitation-arrive 450ms cubic-bezier(.2,.7,.2,1) both; }
  body[data-opening=curtain] .letter.opening .lid { transform: scaleX(0); }
  body[data-opening=reveal] .letter.opening .note, body[data-opening=build] .letter.opening .note { transform: translateY(-18px); }
  body[data-opening=build] .letter[open] .poster-wrap { animation: invitation-build 950ms ease both; }
  .letter[open] .guest-art[data-motion=descend] { animation: art-descend 2.8s cubic-bezier(.2,.8,.2,1) both; }
  .letter[open] .guest-art[data-motion=float] { animation: art-float 6s ease-in-out; }
  .letter[open] .guest-art[data-motion=pulse] { animation: art-pulse 4.5s ease-in-out; }
  .letter[open] .guest-art[data-glow=true] { filter: drop-shadow(0 0 10px var(--accent)); }
}
@keyframes envelope-depart { 0%, 75% { opacity: 1; } 100% { opacity: 0; } }
@keyframes invitation-close { to { opacity: 0; transform: translateY(6px); } }
@keyframes invitation-arrive { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
@keyframes invitation-build { from { opacity: 0; clip-path: inset(100% 0 0); } to { opacity: 1; clip-path: inset(0); } }
@keyframes art-descend { from { transform: translateY(-30%); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes art-float { 50% { transform: translateY(-.6%); } }
@keyframes art-pulse { 50% { opacity: .75; } }
@media (max-height: 550px) and (orientation: landscape) { summary { min-height: 430px; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
`;
export const guestScript = `
const root = document.documentElement;
const letter = document.querySelector(".letter");
const summary = letter.querySelector("summary");
const note = document.querySelector(".note");
const poster = document.querySelector(".poster");
if (note && poster) {
  note.style.backgroundImage = 'url("' + poster.src + '")';
  note.dataset.art = "true";
}
const music = document.querySelector("#invitation-music");
let transitionTimer;
function settle(open) {
  clearTimeout(transitionTimer);
  letter.open = open;
  letter.classList.remove("opening", "closing");
  letter.removeAttribute("aria-busy");
  summary.removeAttribute("aria-disabled");
  window.scrollTo(0, 0);
}
summary.addEventListener("click", event => {
  event.preventDefault();
  if (letter.hasAttribute("aria-busy")) return;
  const opening = !letter.open;
  if (music) {
    if (opening) {
      music.currentTime = 0;
      music.play().catch(() => {});
    } else music.pause();
  }
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
    settle(opening);
    return;
  }
  letter.setAttribute("aria-busy", "true");
  summary.setAttribute("aria-disabled", "true");
  letter.classList.add(opening ? "opening" : "closing");
  transitionTimer = setTimeout(() => settle(opening), opening ? 850 : 180);
});
letter.addEventListener("toggle", () => {
  if (!letter.open && music) music.pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && music) music.pause();
});
window.addEventListener("pagehide", () => {
  clearTimeout(transitionTimer);
  if (music) music.pause();
});
window.addEventListener("pageshow", () => {
  if (letter.hasAttribute("aria-busy")) settle(letter.open);
});
document.querySelectorAll(".rsvp-trigger").forEach(link => {
  link.addEventListener("click", event => {
    if (window.parent !== window) {
      event.preventDefault();
      window.parent.postMessage({ type: "dawat-rsvp" }, "*");
    }
  });
});
const clock = document.querySelector(".countdown");
if (clock) {
  const target = Date.parse(clock.dataset.start);
  const number = new Intl.NumberFormat(
    root.lang === "ar" ? "ar-SA-u-nu-arab" : "en",
  );
  const units = clock.dataset.units.split("|");
  function tick() {
    const remaining = Math.ceil((target - Date.now()) / 1000);
    if (remaining <= 0) {
      clock.textContent = clock.dataset.started;
      return;
    }
    const values = [
      Math.floor(remaining / 86400),
      Math.floor(remaining / 3600) % 24,
      Math.floor(remaining / 60) % 60,
      remaining % 60,
    ];
    clock.textContent =
      clock.dataset.label +
      " · " +
      values.map((v, i) => number.format(v) + " " + units[i]).join(" · ");
  }
  tick();
  if (target > Date.now()) {
    const timer = setInterval(() => {
      tick();
      if (Date.now() >= target) clearInterval(timer);
    }, 1000);
  }
}
`;
