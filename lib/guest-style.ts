export const guestStyle = `
* { box-sizing: border-box; }
:root { color-scheme: light; --desk: var(--scene-desk, color-mix(in srgb, var(--paper) 95%, var(--accent))); --panel: var(--scene-panel, var(--paper)); --text: var(--ink); --line: color-mix(in srgb, var(--ink) 22%, var(--panel)); }
body[data-desk-tone=dark] { color-scheme: dark; }
html { scrollbar-gutter: stable; }
body { margin: 0; min-height: 100svh; background: var(--desk); color: var(--text); font: 16px/1.65 system-ui, -apple-system, "Segoe UI", "SF Arabic", "Geeza Pro", "Noto Sans Arabic", Tahoma, sans-serif; -webkit-text-size-adjust: 100%; }
body[data-scene] { background: radial-gradient(120% 80% at 50% 0%, color-mix(in srgb, var(--desk) 82%, white) 0%, var(--desk) 60%); background-attachment: fixed; }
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
.addressee { display: block; font-size: 15px; letter-spacing: .02em; opacity: .8; margin-top: -4px; }
.addressee:has(.merge-field:empty) { display: none; }
.merge-layer { display: flex; align-items: center; }
.merge-text { display: block; width: 100%; white-space: pre-wrap; overflow-wrap: anywhere; }
.label, .actions a, button { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; border: 1px solid var(--line); background: var(--panel); border-radius: 30px; padding: 10px 22px; text-decoration: none; font-size: 14px; }
.close-label, .letter[open] .open-label { display: none; }
.letter[open] .close-label { display: inline-flex; }
.letter[open] summary { min-height: 46px; padding: 0; margin-bottom: 24px; }
.letter[open] .mail, .letter[open] summary .names { display: none; }
.spread { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
.spread:focus { outline: none; }
.poster-wrap { position: relative; width: 100%; max-width: 540px; margin: auto; container-type: inline-size; }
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
.motion-toggle { position: fixed; bottom: max(16px, env(safe-area-inset-bottom)); inset-inline-start: 16px; z-index: 8; font-size: 12px; box-shadow: 0 3px 15px #21192312; }
body.motion-paused .guest-art { animation-play-state: paused !important; }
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
  .letter[open] .guest-art[data-motion=descend] { animation: art-descend var(--art-duration, 2.8s) cubic-bezier(.2,.8,.2,1) var(--art-delay, 0s) both; }
  .letter[open] .guest-art[data-motion=float] { animation: art-float var(--art-duration, 6s) ease-in-out var(--art-delay, 0s) 3; }
  .letter[open] .guest-art[data-motion=pulse] { animation: art-pulse var(--art-duration, 4.5s) ease-in-out var(--art-delay, 0s) 3; }
  .letter[open] .guest-art[data-glow=true] { filter: drop-shadow(0 0 10px var(--accent)); }
}
@keyframes envelope-depart { 0%, 75% { opacity: 1; } 100% { opacity: 0; } }
@keyframes invitation-close { to { opacity: 0; transform: translateY(6px); } }
@keyframes invitation-arrive { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
@keyframes invitation-build { from { opacity: 0; clip-path: inset(100% 0 0); } to { opacity: 1; clip-path: inset(0); } }
@keyframes art-descend { from { transform: translateY(var(--art-lift, -30%)); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes art-float { 50% { transform: translateY(var(--art-drift, -.6%)); } }
@keyframes art-pulse { 50% { opacity: var(--art-opacity, .75); } }
@media (max-height: 550px) and (orientation: landscape) { summary { min-height: 430px; } }

/* Scene invitations: layered card, envelope variants and per-layer motion. */
.scene-bg, .scene-layer { position: absolute; pointer-events: none; }
.scene-bg { inset: 0; width: 100%; height: 100%; }
.scene-layer img { display: block; width: 100%; height: 100%; }
body[data-scene] .poster-wrap { max-width: min(540px, calc(86svh * .5625)); }
body[data-scene] .letter[open] .poster { visibility: hidden; }
body[data-scene] .poster-wrap { filter: drop-shadow(0 2px 2px #0000001a) drop-shadow(0 24px 40px #00000033); }
body[data-scene] .poster { filter: none; }
.mail::before { background: linear-gradient(var(--liner, transparent) 0 46%, transparent 46%), color-mix(in srgb, var(--envelope, var(--accent)) 88%, #181014); background-blend-mode: normal; }
body[data-envelope=pointed] .lid { clip-path: polygon(0 0, 100% 0, 50% 78%); }
body[data-envelope=pointed] .mail::after { clip-path: polygon(0 0, 50% 76%, 100% 0, 100% 100%, 0 100%); }
body[data-envelope=square] .lid { clip-path: polygon(0 0, 100% 0, 100% 44%, 0 44%); border-bottom: 1px solid #0000001a; }
body[data-envelope=square] .mail::after { clip-path: polygon(0 44%, 100% 44%, 100% 100%, 0 100%); }
body[data-envelope=wallet] .lid { clip-path: polygon(0 0, 100% 0, 100% 34%, 56% 50%, 44% 50%, 0 34%); }
body[data-envelope=pocket] .lid { display: none; }
body[data-envelope=pocket] .mail::after { clip-path: polygon(0 38%, 50% 50%, 100% 38%, 100% 100%, 0 100%); }
body[data-envelope=pocket] .paper-slot { overflow: visible; }
body[data-envelope=pocket] .note { transform: translateY(-16%); }
.door { display: none; }
.seal { background: var(--seal, color-mix(in srgb, var(--envelope, var(--accent)) 90%, white)); display: grid; place-items: center; color: #fff; font: 600 14px/1 Georgia, serif; }
.seal::after { content: attr(data-letters); }
body[data-seal=heart] .seal { border-radius: 0; border: 0; box-shadow: none; clip-path: path("M18 32 C2 22 0 12 6 6 C11 1 17 4 18 9 C19 4 25 1 30 6 C36 12 34 22 18 32Z"); }
body[data-seal=star] .seal { border-radius: 0; border: 0; box-shadow: none; clip-path: polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%); }
body[data-seal=flower] .seal { border-radius: 42% 58% 45% 55%; box-shadow: inset 0 0 0 5px color-mix(in srgb, var(--seal) 80%, white); }
body[data-seal=wax] .seal { border-radius: 47% 53% 50% 50% / 52% 48% 52% 48%; box-shadow: inset 0 0 0 4px color-mix(in srgb, var(--seal) 78%, black), inset 0 0 0 7px color-mix(in srgb, var(--seal) 90%, white), 0 2px 6px #00000040; }
body[data-opening=unfold] .mail, body[data-opening=gatefold] .mail { width: min(64vw, 260px); aspect-ratio: 9/13; perspective: 900px; }
body[data-opening=unfold] .mail::before, body[data-opening=unfold] .mail::after, body[data-opening=gatefold] .mail::before, body[data-opening=gatefold] .mail::after { display: none; }
body[data-opening=unfold] .note, body[data-opening=gatefold] .note { inset: 0; background-position: center; }
body[data-opening=unfold] .seal, body[data-opening=gatefold] .seal { top: 50%; transform: translate(-50%, -50%); z-index: 6; }
body[data-opening=unfold] .lid { clip-path: none; inset: 0 0 50% 0; border-radius: 3px 3px 0 0; transform-origin: center bottom; background: linear-gradient(180deg, color-mix(in srgb, var(--envelope) 92%, white), var(--envelope)); box-shadow: 0 1px 0 #00000026; }
body[data-opening=gatefold] .lid, body[data-opening=gatefold] .door { display: block; position: absolute; z-index: 4; top: 0; bottom: 0; clip-path: none; background: linear-gradient(90deg, var(--envelope), color-mix(in srgb, var(--envelope) 86%, black)); backface-visibility: hidden; }
body[data-opening=gatefold] .lid { left: 0; right: auto; width: 50%; transform-origin: left center; border-radius: 3px 0 0 3px; }
body[data-opening=gatefold] .door { left: 50%; width: 50%; transform-origin: right center; border-radius: 0 3px 3px 0; background: linear-gradient(270deg, var(--envelope), color-mix(in srgb, var(--envelope) 86%, black)); }
.copy { background: var(--panel); border: 1px solid var(--line); border-radius: 22px; box-shadow: 0 1px 0 #0000000a, 0 18px 40px -28px #00000059; }
.copy .eyebrow { text-transform: uppercase; letter-spacing: .14em; font-size: 12px; opacity: .75; margin: 0; }
html[lang=ar] .copy .eyebrow { text-transform: none; letter-spacing: 0; font-size: 14px; }
.copy .wording { max-width: 42ch; margin-inline: auto; }
.facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 22px 0 0; }
.facts div { border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; text-align: start; }
.facts dt { font-size: 12px; opacity: .7; }
.facts dd { margin: 2px 0 0; font-weight: 600; overflow-wrap: anywhere; }
.facts .event-date { margin-top: 2px; }
.countdown { display: inline-block; padding: 8px 16px; border-radius: 99px; background: color-mix(in srgb, var(--ink) 8%, transparent); }
@media (prefers-reduced-motion: no-preference) {
  .letter[open] .scene-layer [data-enter=fade] { animation: sc-fade var(--dur) ease var(--delay) both; }
  .letter[open] .scene-layer [data-enter=rise] { animation: sc-rise var(--dur) cubic-bezier(.2,.8,.2,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=drop] { animation: sc-drop var(--dur) cubic-bezier(.3,1.4,.5,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=zoom] { animation: sc-zoom var(--dur) cubic-bezier(.2,.8,.2,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=pop] { animation: sc-pop var(--dur) cubic-bezier(.3,1.6,.5,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=spin] { animation: sc-spin var(--dur) cubic-bezier(.2,.8,.2,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=slide-start] { animation: sc-slide-start var(--dur) cubic-bezier(.2,.8,.2,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=slide-end] { animation: sc-slide-end var(--dur) cubic-bezier(.2,.8,.2,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=unfold] { animation: sc-unfold var(--dur) cubic-bezier(.2,.8,.2,1) var(--delay) both; }
  .letter[open] .scene-layer [data-enter=flip] { animation: sc-flip var(--dur) ease var(--delay) both; }
  .letter[open] .scene-layer[data-loop=float] { animation: sc-float var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=pulse] { animation: sc-pulse var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=sway] { animation: sc-sway var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=spin] { animation: sc-turn var(--period) linear calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=twinkle] { animation: sc-twinkle var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=bounce] { animation: sc-bounce var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=shimmer] { animation: sc-shimmer var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  .letter[open] .scene-layer[data-loop=wiggle] { animation: sc-wiggle var(--period) ease-in-out calc(var(--delay) + var(--dur)) infinite; }
  body[data-opening=unfold] .lid { transition: transform 700ms cubic-bezier(.3,.7,.2,1); }
  body[data-opening=unfold] .letter.opening .lid { transform: rotateX(-178deg); }
  body[data-opening=unfold] .letter.opening .note { transform: none; }
  body[data-opening=gatefold] .lid, body[data-opening=gatefold] .door { transition: transform 700ms cubic-bezier(.3,.7,.2,1); }
  body[data-opening=gatefold] .letter.opening .lid { transform: rotateY(-170deg); }
  body[data-opening=gatefold] .letter.opening .door { transform: rotateY(170deg); }
  body[data-opening=gatefold] .letter.opening .note { transform: none; }
  body[data-envelope=pocket] .letter.opening .note { transform: translateY(-60%); }
}
.scene-layer [data-glow=true] { filter: drop-shadow(0 0 8px var(--glow)); }
body.motion-paused .scene-layer, body.motion-paused .scene-layer img { animation-play-state: paused !important; }
@keyframes sc-fade { from { opacity: 0; } }
@keyframes sc-rise { from { opacity: 0; transform: translateY(46px); } }
@keyframes sc-drop { from { opacity: 0; transform: translateY(-140px); } 30% { opacity: 1; } }
@keyframes sc-zoom { from { opacity: 0; transform: scale(.6); } }
@keyframes sc-pop { from { opacity: 0; transform: scale(0); } 40% { opacity: 1; } }
@keyframes sc-spin { from { opacity: 0; transform: rotate(-180deg) scale(.5); } }
@keyframes sc-slide-start { from { opacity: 0; transform: translateX(-160px); } }
@keyframes sc-slide-end { from { opacity: 0; transform: translateX(160px); } }
@keyframes sc-unfold { from { opacity: 0; transform: scaleY(0); } 30% { opacity: 1; } }
@keyframes sc-flip { from { opacity: 0; transform: perspective(600px) rotateY(90deg); } 30% { opacity: 1; } }
@keyframes sc-float { 50% { transform: translateY(-6px); } }
@keyframes sc-pulse { 50% { transform: scale(1.045); } }
@keyframes sc-sway { 25% { transform: rotate(5deg); } 75% { transform: rotate(-5deg); } }
@keyframes sc-turn { to { transform: rotate(360deg); } }
@keyframes sc-twinkle { 50% { opacity: .5; } }
@keyframes sc-bounce { 50% { transform: translateY(-12px); } }
@keyframes sc-shimmer { 50% { filter: drop-shadow(0 0 14px var(--glow)) brightness(1.12); } }
@keyframes sc-wiggle { 10%, 30% { transform: rotate(-3deg); } 20%, 40% { transform: rotate(3deg); } 50% { transform: none; } }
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
const motionToggle = document.querySelector(".motion-toggle");
if (motionToggle) motionToggle.addEventListener("click", () => {
  const paused = document.body.classList.toggle("motion-paused");
  motionToggle.setAttribute("aria-pressed", String(paused));
  motionToggle.textContent = paused ? motionToggle.dataset.play : motionToggle.dataset.pause;
});
const music = document.querySelector("#invitation-music");
let transitionTimer;
function fitNames() {
  document.querySelectorAll(".merge-text").forEach(text => {
    const box = text.parentElement;
    if (!("size" in text.dataset)) text.dataset.size = text.style.fontSize;
    text.style.fontSize = text.dataset.size;
    let size = parseFloat(getComputedStyle(text).fontSize);
    while (size > 8 && box.clientHeight && (text.scrollHeight > box.clientHeight + 2 || text.scrollWidth > box.clientWidth + 2)) {
      size *= .92;
      text.style.fontSize = size + "px";
    }
  });
}
window.addEventListener("resize", fitNames);
if (document.fonts) document.fonts.ready.then(fitNames);
function settle(open) {
  clearTimeout(transitionTimer);
  letter.open = open;
  if (open) requestAnimationFrame(fitNames);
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
