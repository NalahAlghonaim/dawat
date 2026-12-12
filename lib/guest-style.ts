export const guestStyle = `
* {
  box-sizing: border-box;
}
:root {
  color-scheme: light;
  --desk: #eee8de;
  --text: #342c29;
  --line: #b6a999;
  --panel: #fbf7f0;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --desk: #292527;
    --text: #f3e9db;
    --line: #786b68;
    --panel: #322d30;
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --desk: #292527;
  --text: #f3e9db;
  --line: #786b68;
  --panel: #322d30;
}
:root[data-theme="light"] {
  color-scheme: light;
}
body {
  margin: 0;
  background:
    radial-gradient(ellipse at 50% 35%, var(--panel), transparent 70%),
    var(--desk);
  color: var(--text);
  font:
    1rem/1.75 system-ui,
    sans-serif;
  min-height: 100svh;
}
main {
  max-width: 64rem;
  margin: auto;
  padding: 1rem clamp(1rem, 4vw, 3rem) 3rem;
  text-align: center;
}
.toolbar {
  display: flex;
  justify-content: flex-end;
  min-height: 3rem;
}
button,
a,
.label {
  font: inherit;
  color: inherit;
}
button,
a {
  touch-action: manipulation;
}
button,
.actions a,
.label {
  border: 1px solid var(--line);
  border-radius: 2rem;
  padding: 0.5em 1.15em;
  background: var(--panel);
  text-decoration: none;
}
:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 5px;
}
button,
summary {
  cursor: pointer;
}
summary {
  list-style: none;
  display: grid;
  justify-items: center;
  align-content: center;
  min-height: calc(100svh - 9rem);
  gap: 1.5rem;
  width: fit-content;
  max-width: 100%;
  margin: auto;
}
summary::-webkit-details-marker {
  display: none;
}
.mail {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: min(75vw, 25rem);
  aspect-ratio: 1.52;
  perspective: 800px;
  filter: drop-shadow(0 14px 12px #24191524);
  margin-top: 2rem;
}
.mail:before,
.mail:after,
.lid,
.note {
  position: absolute;
  inset: 0;
  border-radius: 3px;
}
.mail:before {
  content: "";
  background: color-mix(in srgb, var(--paper) 79%, var(--accent));
  border: 1px solid var(--accent);
}
.note {
  inset: 7% 6% 6%;
  background: var(--paper);
  color: var(--ink);
  border: 3px double var(--accent);
  padding: 5%;
  font:
    clamp(1rem, 4vw, 1.6rem) / 1.5 Georgia,
    serif;
  overflow: hidden;
}
.mail:after {
  content: "";
  background:
    linear-gradient(
        34deg,
        transparent 49.7%,
        color-mix(in srgb, var(--accent) 45%, transparent) 50%,
        transparent 50.4%
      )
      left/50% 100% no-repeat,
    linear-gradient(
        -34deg,
        transparent 49.7%,
        color-mix(in srgb, var(--accent) 45%, transparent) 50%,
        transparent 50.4%
      )
      right/50% 100% no-repeat,
    linear-gradient(
      0deg,
      var(--paper),
      color-mix(in srgb, var(--paper) 81%, var(--accent))
    );
  clip-path: polygon(0 0, 50% 58%, 100% 0, 100% 100%, 0 100%);
  border: 1px solid color-mix(in srgb, var(--accent) 50%, var(--paper));
}
.lid {
  z-index: 2;
  clip-path: polygon(0 0, 100% 0, 50% 60%);
  background: linear-gradient(
    165deg,
    color-mix(in srgb, var(--paper) 94%, white),
    color-mix(in srgb, var(--paper) 73%, var(--accent))
  );
  transform-origin: top;
  transition: transform 0.65s ease;
}
.seal {
  z-index: 3;
  position: relative;
  display: grid;
  place-items: center;
  inline-size: 3.4rem;
  aspect-ratio: 1;
  border-radius: 49% 52% 47% 50%;
  color: var(--paper);
  background: radial-gradient(
    circle at 33% 23%,
    color-mix(in srgb, var(--accent) 62%, white),
    var(--accent) 57%,
    color-mix(in srgb, var(--accent) 70%, black)
  );
  box-shadow: 0 2px 4px #291b254d;
  border: 4px double color-mix(in srgb, var(--accent) 65%, var(--paper));
  font:
    1.6rem Georgia,
    serif;
  transition: opacity 0.25s;
}
summary:hover .seal {
  filter: brightness(1.07);
}
.names {
  font:
    clamp(1.8rem, 5vw, 3rem) / 1.45 Georgia,
    serif;
  overflow-wrap: anywhere;
}
.label {
  font-size: 0.9rem;
}
.close-label,
details[open] .open-label {
  display: none;
}
details[open] .close-label {
  display: inline-block;
}
details[open] summary {
  min-height: auto;
  gap: 0;
  margin: 0 auto 1.3rem;
}
details[open] .mail, details[open] summary .names { display:none; }
.seal { transform:translateY(28%); }
.lid { backface-visibility:hidden; transition:transform .62s cubic-bezier(.38,.06,.18,1); }
.letter.opening .lid { transform:rotateX(162deg); }
.letter.opening .seal { opacity:0; }
.letter.opening .note { transform:translateY(-20%); }
.note { transition:transform .55s cubic-bezier(.22,.7,.18,1) .16s; }
.letter.opening summary { animation:depart .92s both; }
@keyframes depart { 0%,65% {opacity:1;} 100% {opacity:0;} }
.letter.closing .spread,.letter.closing .close-label { animation:fade-closed .22s ease-in both; }
@keyframes fade-closed {to {opacity:0; transform:translateY(4px);}}
.letter.returned summary { animation:arrive .4s ease both; }
.spread {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(1.5rem, 4vw, 3.5rem);
}
details[open] .spread {
  animation: arrive 0.8s ease both;
}
@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.poster {
  display: block;
  width: 100%;
  height: auto;
  box-shadow: 0 10px 28px #20191b25;
}
.event-date { white-space: pre-line; }
.poster-wrap { position: relative; overflow: hidden; }
.guest-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
details[open] .guest-art[data-motion="descend"] { animation: art-descend 2.8s cubic-bezier(.2,.8,.2,1) both; }
details[open] .guest-art[data-motion="float"] { animation: art-float 6s ease-in-out infinite; }
details[open] .guest-art[data-motion="pulse"] { animation: art-pulse 4.5s ease-in-out infinite; }
details[open] .guest-art[data-glow="true"] { animation: art-light 4.5s ease-in-out infinite; }
details[open] .guest-art[data-glow="true"][data-motion="descend"] { animation: art-descend 2.8s cubic-bezier(.2,.8,.2,1) both, art-light 4.5s ease-in-out infinite; }
details[open] .guest-art[data-glow="true"][data-motion="float"] { animation: art-float 6s ease-in-out infinite, art-light 4.5s ease-in-out infinite; }
details[open] .guest-art[data-glow="true"][data-motion="pulse"] { animation: art-pulse 4.5s ease-in-out infinite, art-light 4.5s ease-in-out infinite; }
@keyframes art-light { 0%,100% { filter: drop-shadow(0 0 6px var(--accent)); } 50% { filter: drop-shadow(0 0 20px var(--accent)); } }
@keyframes art-descend { from { transform: translateY(-30%); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes art-float { 50% { transform: translateY(-0.6%); } }
@keyframes art-pulse { 50% { opacity: .75; } }
h1 {
  font:
    clamp(2.25rem, 5vw, 3.6rem) / 1.35 Georgia,
    serif;
  margin: 0.5rem 0;
}
p {
  margin: 0.45rem 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.copy {
  border-block: 1px solid var(--line);
  padding: 1.5rem 0;
}
.countdown {
  font-variant-numeric: tabular-nums;
  font-size: 0.92rem;
  margin: 1.3rem auto;
}
.actions {
  display: flex;
  gap: 0.6rem;
  justify-content: center;
  flex-wrap: wrap;
  margin: 1rem 0;
}
.actions a:hover,
button:hover,
.label:hover {
  border-color: currentColor;
}
small {
  display: block;
  opacity: 0.8;
}
@media (max-width: 640px) {
  .spread {
    grid-template-columns: minmax(0, 1fr);
  }
 .event-date { white-space: pre-line; }
.poster-wrap {
    max-width: 24rem;
    margin: auto;
  }
  .mail {
    width: min(81vw, 23rem);
  }
}
@media (prefers-reduced-motion: reduce) {
  *,
  *:before,
  *:after {
    animation: none !important;
    transition: none !important;
  }
  details[open] .mail {
    display: none;
  }
}
body { --desk: color-mix(in srgb, var(--paper) 92%, var(--accent)); --panel: var(--paper); --text: var(--ink); --line: var(--accent); }
.spread { grid-template-columns: minmax(0, 1fr); max-width: 34rem; margin: auto; gap: 24px; }
.copy { border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent); border-radius: 20px; padding: 24px; }
.actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 12px; }
.actions a, button { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; }
.poster-wrap { width: 100%; }
.note[data-art=true] { background-size: cover; background-position: center; color: transparent; }
body[data-opening=reveal] .mail { aspect-ratio: 9/13; width: min(60vw, 19rem); }
body[data-opening=reveal] .mail:after, body[data-opening=reveal] .lid, body[data-opening=reveal] .seal { display: none; }
body[data-opening=curtain] .lid { clip-path: none; background: linear-gradient(90deg, var(--accent), var(--paper) 49.5%, var(--accent) 50%, var(--paper)); transform-origin: left; }
body[data-opening=build] .mail { aspect-ratio: 1; }
body[data-opening=build] .lid, body[data-opening=build] .mail:after { display: none; }
body[data-motif=weave] .mail:before { background-image: repeating-linear-gradient(45deg, transparent 0 15px, color-mix(in srgb, var(--accent) 18%, transparent) 15px 16px); }
body[data-motif=petals] .mail:before, body[data-motif=jasmine] .mail:before { border-radius: 18px; }
@media (prefers-reduced-motion: no-preference) {
  body[data-opening=curtain] .letter.opening .lid { transform: scaleX(0); transition: transform .8s ease; }
  body[data-opening=reveal] .letter.opening .note { transform: translateY(-12%); }
  body[data-opening=build] details[open] .poster-wrap { animation: build-card 1.4s ease both; }
  body[data-opening=build] details[open] .copy { animation: arrive .8s .6s ease both; }
  details[open] .guest-art { animation-iteration-count: 1 !important; }
}
@keyframes build-card { from { opacity: 0; clip-path: inset(100% 0 0); } to { opacity: 1; clip-path: inset(0); } }

.mail:before { background: var(--envelope, var(--accent)); }
.mail:after { background: color-mix(in srgb, var(--envelope, var(--accent)) 92%, #251016); }
.lid { background: var(--envelope, var(--accent)); }
.seal { background: var(--envelope, var(--accent)); color: var(--paper); }
@media (prefers-reduced-motion: no-preference) {
  body[data-opening=envelope] .letter.opening .note { transform: translateY(-65%); transition: transform .8s cubic-bezier(.22,.7,.18,1) .1s; }
  body[data-opening=envelope] details[open] .poster-wrap { animation: paper-emerge .9s cubic-bezier(.22,.7,.18,1) both; }
}
@keyframes paper-emerge { from { opacity: .25; transform: translateY(40px); } to { opacity: 1; transform: none; } }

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
summary.addEventListener("click", event => {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  event.preventDefault();
  if (letter.hasAttribute("aria-busy")) return;
  const closing = letter.open;
  letter.classList.remove("returned");
  letter.classList.add(closing ? "closing" : "opening");
  letter.setAttribute("aria-busy","true");
  setTimeout(() => {
    letter.open = !closing;
    letter.classList.remove("opening","closing");
    if (closing) letter.classList.add("returned");
    letter.removeAttribute("aria-busy");
  }, closing ? 220 : 920);
});
document.querySelectorAll(".rsvp-trigger").forEach(link => {
  link.addEventListener("click", event => {
    if (window.parent !== window) {
      event.preventDefault();
      window.parent.postMessage({ type: "dawat-rsvp" }, "*");
    }
  });
});
const theme = document.querySelector(".theme");
theme.hidden = false;
theme.onclick = () => {
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme:dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  theme.setAttribute("aria-pressed", String(!dark));
};
theme.setAttribute(
  "aria-pressed",
  String(matchMedia("(prefers-color-scheme:dark)").matches),
);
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
