// Edits claude.ai's own snow code as it loads. The site registers every module with
// `(self.$lk$ ??= []).push(name, imports, run, names)`; this wraps that push, rewrites the three
// snow modules' source, and passes everything else through untouched.
(() => {
  "use strict";
  const FAST = 8;
  const GROWTH = 0.25;
  const FILL_START = 1800;
  const FILL_END = 12600;
  const KEY = "avalanche-fast";
  const G = "__avalanche";

  let fast = false;
  try { fast = localStorage.getItem(KEY) === "1"; } catch {}

  const state = (self[G] = {
    speed: () => (fast ? FAST : 1),
    // Radius the ball's shading is painted at. Large balls repaint every 4% of growth, not every pixel.
    shadeRadius: (r) =>
      r <= 40 ? Math.max(1, Math.ceil(r)) : Math.min(900, Math.ceil(40 * 1.04 ** Math.ceil(Math.log(r / 40) / Math.log(1.04)))),
    // Seconds of snowfall so far, sped up or not. From FILL_START to FILL_END the ground snow rises
    // from claude.ai's own 23% of the page to all of it, and its valleys fill in.
    clock: 0,
    tick: (seconds) => {
      seconds *= state.speed();
      state.clock += seconds;
      return seconds;
    },
    filled: () => Math.min(1, Math.max(0, (state.clock - FILL_START) / (FILL_END - FILL_START))),
    groundDepth: () => 0.23 + 0.85 * state.filled(),
    groundLevel: (level) => level + (1 - level) * state.filled(),
    // Snow settling on a resting ball: its radius gains GROWTH px a second (a ball's mass is 1.6 * pi * r^2).
    settle: (balls, seconds) => {
      for (const ball of balls) {
        if (ball.mass < 20 || ball.on || !ball.grounded || ball.mergingInto) continue;
        const radius = Math.sqrt(ball.mass / 1.6 / Math.PI) + GROWTH * seconds * state.speed();
        ball.mass = 1.6 * Math.PI * radius ** 2;
      }
    },
    made: [],
    applied: [],
    missed: [],
  });

  // Matched on the constants, because the minified names change with every release.
  const MODULES = [
    {
      marker: "flakeScale??",
      edits: [
        ["never stop when idle", /\(\w+\.hasFocus\(\)\?72e5:18e4\)/, "(1/0)"],
        ["flake speed", /([\w$]+)=>\{(?=var\{width:[\w$]+,height:[\w$]+\}=[\w$]+,\{size:)/, `$1=>{$1*=self.${G}.speed();`],
        ["pile-up speed", /\(([\w$]+),([\w$]+)\)=>\{(?=([\w$]+)\+=\1,\3>600)/, `($1,$2)=>{$1=self.${G}.tick($1);`],
        ["snow after the season", /=([\w$]+)\("__gb__2352787189"\)/, '=($1("__gb__2352787189"),!0)'],
      ],
    },
    {
      marker: "ploppedInHand",
      edits: [
        ["no maximum ball", /=5300;/, "=1/0;"],
        ["snow settles on balls", /step\(([\w$]+),[\w$]+,[\w$]+\)\{(?=var [\w$]+=this\.all\.map)/, `$&self.${G}.settle(this.all,$1);`],
        ["full growth when pushed", /\*Math\.max\(0,1-[\w$]+\.mass\/2500\)/, ""],
        ["full growth when rolled", /\*Math\.max\(0,1-[\w$]+\.mass\/6e3\)/, ""],
        ["big balls can be lifted", /1700\/\(1\+([\w$]+)\.mass\/600\)/, "1700/(1+Math.min($1.mass,5300)/600)"],
        ["big balls can be pushed", /1500\/\(1\+([\w$]+)\.mass\/1500\)/, "1500/(1+Math.min($1.mass,5300)/1500)"],
        ["ball shading", /Math\.max\(1,Math\.ceil\(([\w$]+\([\w$]+\))\)\)(?=,[\w$]+=[\w$]+\?Math\.round)/, `self.${G}.shadeRadius($1)`],
      ],
    },
    {
      marker: "unthrownArea",
      edits: [
        ["ground snow rises", /=Math\.round\(([\w$]+)\*\.23\)/, `=Math.round($1*self.${G}.groundDepth())`],
        ["valleys fill in", /\*([\w$]+\[[\w$]+\])\*([\w$]+),this\.ground\)/, `*self.${G}.groundLevel($1)*$2,this.ground)`],
        ["ground snow passes the chat box", /=([\w$]+)<24\?0:(Math\.min\(1,\(\1-12\)\/[\w$]+\.peak\(\)\))/, `=self.${G}.filled()?1:$1<24?0:$2`],
      ],
    },
  ];

  // The page forbids eval; a script tag carrying the page's own nonce is allowed and runs at once.
  function compile(source) {
    const nonce = document.querySelector("script[nonce]")?.nonce;
    const script = document.createElement("script");
    if (nonce) script.nonce = nonce;
    const at = state.made.length;
    script.textContent = `self.${G}.made[${at}]=(()=>{"use strict";return(${source})})();`;
    (document.head ?? document.documentElement).append(script);
    script.remove();
    return state.made[at];
  }

  function patch(run) {
    const source = Function.prototype.toString.call(run);
    if (source.length > 200000) return run;
    const module = MODULES.find((m) => source.includes(m.marker));
    if (!module) return run;
    let next = source;
    const applied = [];
    for (const [name, find, replace] of module.edits) {
      const before = next;
      next = next.replace(find, replace);
      (next === before ? state.missed : applied).push(name);
    }
    if (state.missed.length) console.warn("[claudeai-avalanche] claude.ai changed; not applied:", state.missed.join(", "));
    const made = compile(next);
    if (typeof made !== "function") {
      console.warn("[claudeai-avalanche] The page refused the edited snow; the original is running.");
      return run;
    }
    state.applied.push(...applied);
    return made;
  }

  const queue = (self.$lk$ ??= []);
  let push = queue.push;
  const wrapped = function (...args) {
    try {
      args = args.map((a) => (typeof a === "function" ? patch(a) : a));
    } catch (error) {
      console.warn("[claudeai-avalanche]", error);
    }
    return push.apply(this, args);
  };
  Object.defineProperty(queue, "push", {
    configurable: true,
    get: () => wrapped,
    set: (value) => { push = value; },
  });

  // The speed button: a copy of the site's snow button, beside it, while the snow is on.
  const ICON =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5l5 5 5-5M5 10.5l5 5 5-5"/></svg>';

  function show(button) {
    const label = fast ? "Slow the snow down" : "Speed the snow up";
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(fast));
    button.title = label;
    button.style.color = fast ? "#d97757" : "";
  }

  function placeButton() {
    const old = document.querySelector("[data-avalanche]");
    const slot = [...document.querySelectorAll("div.draggable-none.order-first")].find((e) => e.getClientRects().length);
    const site = slot?.querySelector("button:not([data-avalanche])");
    const snowing = document.querySelector("main canvas[data-ef-decoration]");
    if (!site || !snowing) return old?.remove();
    if (old?.parentElement === slot) return;
    old?.remove();
    const button = site.cloneNode(true);
    button.removeAttribute("id");
    button.dataset.avalanche = "";
    (button.querySelector("[data-cds-part=button-content]") ?? button).innerHTML = ICON;
    button.addEventListener("click", () => {
      fast = !fast;
      try { localStorage.setItem(KEY, fast ? "1" : "0"); } catch {}
      show(button);
    });
    show(button);
    slot.prepend(button);
  }
  setInterval(placeButton, 400);
})();
