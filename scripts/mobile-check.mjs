#!/usr/bin/env node
/**
 * Comprueba un juego o una página en móvil, tablet y escritorio con el Chrome instalado.
 * Lo usa el agente `mobile-porter`. No necesita dependencias, solo la web ya abierta.
 *
 *   node scripts/mobile-check.mjs tetris            un juego, por su id del catálogo
 *   node scripts/mobile-check.mjs /salon            una página
 *
 * Opciones: --base http://localhost:3000   --out <carpeta de capturas>
 * Termina con código 1 si algo falla. Los avisos no hacen fallar.
 *
 * Nunca escribe en Supabase: corta toda petición a ese dominio que no sea GET.
 */
import { spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    base: { type: "string", default: "http://localhost:3000" },
    out: { type: "string" },
  },
});
const target = positionals[0];
if (!target) {
  console.error(
    "Uso: node scripts/mobile-check.mjs <id del juego | /ruta> [--base URL] [--out carpeta]",
  );
  process.exit(2);
}
const isGame = !target.startsWith("/");
const path = isGame ? `/games/${target}/jugar` : target;
const name = target.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home";
const out = options.out ?? mkdtempSync(join(tmpdir(), "mobile-check-"));
mkdirSync(out, { recursive: true });

// Tamaños de la SPEC 10: área visible del navegador.
const PORTRAIT = [
  [320, 480],
  [360, 640],
  [390, 664],
  [430, 740],
  [768, 1024],
];
const LANDSCAPE = [
  [568, 256],
  [844, 340],
  [1024, 768],
];
const DESKTOP = [
  [1280, 800],
  [375, 800],
];

const CHROME =
  process.env.CHROME_PATH ??
  {
    darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    win32: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  }[process.platform] ??
  "google-chrome";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failures = 0;
const check = (ok, text) => {
  if (!ok) failures++;
  console.log(`${ok ? "  ok   " : "  FALLA"} ${text}`);
};
const warn = (text) => console.log(`  aviso ${text}`);

/* ---------- Chrome ---------- */

const profile = mkdtempSync(join(tmpdir(), "mobile-check-chrome-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);
chrome.on("error", () => {
  console.error("No se pudo abrir Chrome. Indica su ruta con CHROME_PATH.");
  process.exit(2);
});

// En macOS, un reposo a mitad de la prueba la corta por tiempo.
if (process.platform === "darwin")
  spawn("caffeinate", ["-i", "-w", String(process.pid)], {
    stdio: "ignore",
  }).unref();

async function close() {
  chrome.kill("SIGKILL");
  await sleep(200);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
const watchdog = setTimeout(async () => {
  console.error("Tiempo agotado (90 s).");
  await close();
  process.exit(2);
}, 90_000);

async function connect() {
  for (let i = 0; i < 75; i++) {
    try {
      const port = readFileSync(
        join(profile, "DevToolsActivePort"),
        "utf8",
      ).split("\n")[0];
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = tabs.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome no respondió.");
}

const consoleErrors = [];
const pending = new Map();
let socket;
let lastId = 0;

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++lastId, { resolve, reject });
    socket.send(JSON.stringify({ id: lastId, method, params }));
  });
}

function onMessage({ data }) {
  const message = JSON.parse(data);
  if (message.id) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  } else if (message.method === "Fetch.requestPaused") {
    const { requestId, request } = message.params;
    const reads = ["GET", "HEAD", "OPTIONS"].includes(request.method);
    send(
      reads ? "Fetch.continueRequest" : "Fetch.failRequest",
      reads ? { requestId } : { requestId, errorReason: "BlockedByClient" },
    ).catch(() => {});
  } else if (message.method === "Runtime.exceptionThrown") {
    const { exception, text } = message.params.exceptionDetails;
    consoleErrors.push(exception?.description ?? text);
  } else if (
    message.method === "Runtime.consoleAPICalled" &&
    message.params.type === "error"
  ) {
    consoleErrors.push(
      message.params.args.map((a) => a.value ?? a.description).join(" "),
    );
  }
}

async function evaluate(fn, ...args) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    expression: `(${fn})(...${JSON.stringify(args)})`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description);
  return result.value;
}

async function resize(width, height, touch = true) {
  const landscape = width > height;
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: touch ? 2 : 1,
    mobile: touch,
    screenOrientation: {
      type: landscape ? "landscapePrimary" : "portraitPrimary",
      angle: landscape ? 90 : 0,
    },
  });
  await send("Emulation.setTouchEmulationEnabled", {
    enabled: touch,
    maxTouchPoints: touch ? 5 : 1,
  });
  await sleep(150);
  // Si el contenido se sale, Chrome conserva el zoom del tamaño anterior y la captura engaña.
  await send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
}

/** Abre la ruta y espera a que React la hidrate. Devuelve `false` si no lo hace. */
async function open() {
  const { errorText } = await send("Page.navigate", {
    url: options.base + path,
  });
  if (errorText)
    throw new Error(`No se pudo abrir ${options.base + path}: ${errorText}`);
  for (let i = 0; i < 120; i++) {
    await sleep(100);
    const ready = await evaluate(
      (selector) => {
        const el = document.querySelector(selector);
        return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
      },
      isGame ? ".touch-gamepad" : ".av-nav",
    ).catch(() => false);
    if (ready) {
      await sleep(500);
      return true;
    }
  }
  return false;
}

const touch = (type, points) =>
  send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });

async function press(points, ms = 80) {
  for (let i = 1; i <= points.length; i++)
    await touch("touchStart", points.slice(0, i));
  await sleep(ms);
  await touch("touchEnd", []);
  await sleep(60);
}

const box = (selector) =>
  evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r?.width
      ? {
          x: r.x,
          y: r.y,
          w: r.width,
          h: r.height,
          cx: r.x + r.width / 2,
          cy: r.y + r.height / 2,
        }
      : null;
  }, selector);

async function tap(selector) {
  const target = await box(selector);
  if (!target) throw new Error(`No se ve ${selector}`);
  await press([[target.cx, target.cy]]);
  await sleep(150);
}

/** Teclas que llegaron a los motores desde la última consulta: `+` pulsada, `r` repetida, `-` soltada. */
const keys = () => evaluate(() => window.__keys.splice(0));

async function shot(label) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(out, `${name}-${label}.png`), Buffer.from(data, "base64"));
}

/* ---------- Medidas ---------- */

/** Encaje del reproductor en pantalla táctil. Devuelve la lista de problemas. */
const measureGame = () => {
  const width = innerWidth;
  const height = innerHeight;
  const rect = (s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r?.width ? r : null;
  };
  const problems = [];
  const parts = {
    juego: rect(".crt"),
    barra: rect(".touch-bar"),
    pausa: rect(".touch-pause"),
    movimiento: rect(".touch-pad, .touch-stick"),
    acción: rect(".touch-action"),
  };
  for (const [part, r] of Object.entries(parts)) {
    if (!r) {
      if (part !== "acción") problems.push(`no se ve ${part}`);
    } else if (
      r.left < -0.5 ||
      r.top < -0.5 ||
      r.right > width + 0.5 ||
      r.bottom > height + 0.5
    )
      problems.push(`${part} se sale de la pantalla`);
  }
  const game = parts.juego;
  for (const part of ["barra", "movimiento", "acción"]) {
    const r = parts[part];
    if (
      game &&
      r &&
      r.left < game.right - 0.5 &&
      r.right > game.left + 0.5 &&
      r.top < game.bottom - 0.5 &&
      r.bottom > game.top + 0.5
    )
      problems.push(`${part} tapa el juego`);
  }
  if (parts.movimiento && parts.movimiento.right > width / 2 + 20)
    problems.push("el movimiento no está a la izquierda");
  if (parts.acción && parts.acción.left < width / 2)
    problems.push("la acción no está a la derecha");

  const screen = document.querySelector(".crt-screen").getBoundingClientRect();
  if (Math.abs(screen.width / screen.height - 4 / 3) > 0.02)
    problems.push("el juego no conserva 4:3");
  // Textos del juego en HTML (los dibujados en el canvas se revisan en las capturas).
  for (const el of document.querySelectorAll(".crt-screen *")) {
    if (
      el.closest(".crt-content") ||
      ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())
    )
      continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (r.width && (r.right > screen.right + 0.5 || r.left < screen.left - 0.5))
      problems.push(`se corta el texto «${el.textContent.trim()}»`);
  }
  const root = document.scrollingElement;
  scrollTo(0, 9999);
  if (scrollY > 0 || root.scrollWidth > width || root.scrollHeight > height)
    problems.push("hay scroll");
  scrollTo(0, 0);
  if (getComputedStyle(document.querySelector(".av-nav")).display !== "none")
    problems.push("se ve el nav");
  return {
    problems,
    size: `${Math.round(screen.width)}×${Math.round(screen.height)}`,
  };
};

/** Encaje de una página normal: nada se corta por los lados y los controles se pueden tocar. */
const measurePage = (width, isTouch) => {
  const describe = (el) => {
    const text = (el.getAttribute("aria-label") ?? el.innerText ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 30);
    return `${el.tagName.toLowerCase()}${el.classList.length ? "." + [...el.classList].join(".") : ""}${text ? ` «${text}»` : ""}`;
  };
  const clipped = (el) => {
    for (
      let p = el.parentElement;
      p && p !== document.body;
      p = p.parentElement
    ) {
      const r = p.getBoundingClientRect();
      if (
        getComputedStyle(p).overflowX !== "visible" &&
        r.right <= width + 1 &&
        r.left >= -1
      )
        return true;
    }
    return false;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.height > 0 &&
      getComputedStyle(el).visibility !== "hidden" &&
      getComputedStyle(el).opacity !== "0" &&
      !el.closest("[aria-hidden=true]")
    );
  };
  const all = [...document.querySelectorAll("#root *")].filter(visible);
  const outside = all.filter((el) => {
    const r = el.getBoundingClientRect();
    return (r.right > width + 1 || r.left < -1) && !clipped(el);
  });
  const small = isTouch
    ? all.filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          el.matches("button, input, select, textarea, a.btn") &&
          (r.height < 40 || r.width < 40)
        );
      })
    : [];
  const tiny = all.filter(
    (el) =>
      [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) &&
      parseFloat(getComputedStyle(el).fontSize) < 9,
  );
  return {
    outside: outside
      .filter((el) => !outside.includes(el.parentElement))
      .map(describe),
    small: small.map(describe),
    tiny: tiny.map(describe),
  };
};

const canvasHash = () => {
  const canvas = document.querySelector(".crt-screen canvas");
  const { data } = canvas
    .getContext("2d")
    .getImageData(0, 0, canvas.width, canvas.height);
  let hash = 0;
  for (const value of data) hash = (hash * 31 + value) | 0;
  return hash;
};

const summary = (items) => [...new Set(items)].slice(0, 6).join(", ");

/* ---------- Pruebas ---------- */

async function checkGame() {
  await resize(390, 664);
  for (const control of ["arrows", "joystick"]) {
    console.log(`\n${control === "arrows" ? "FLECHAS" : "JOYSTICK"}`);
    if (control === "arrows" && !(await open())) {
      check(
        false,
        "la página no se hidrata: el juego no arranca (en `next dev`, revisa `allowedDevOrigins`)",
      );
      return;
    }
    await evaluate((c) => localStorage.setItem("av_touch_control", c), control);
    await open();

    for (const [w, h] of [...PORTRAIT, ...LANDSCAPE]) {
      await resize(w, h);
      const { problems, size } = await evaluate(measureGame);
      check(
        problems.length === 0,
        `${w}×${h}, juego de ${size}${problems.length ? ": " + problems.join("; ") : ""}`,
      );
      await shot(`${control}-${w}x${h}`);
    }

    await resize(390, 664);
    await open(); // partida nueva: la anterior pudo terminar durante las medidas
    const pad = await box(".touch-pad, .touch-stick");
    const action = await box(".touch-action");
    const reach = pad.w * 0.35;
    const at = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const used = await evaluate(() =>
      ["up", "down", "left", "right"].filter((id) =>
        document.querySelector(
          `.touch-arrow.${id}:not(:disabled), .touch-stick-mark.${id}:not([data-off])`,
        ),
      ),
    );
    const before = await evaluate(canvasHash);
    await keys();
    for (const id of ["right", "down", "left", "up"]) {
      await press([[pad.cx + at[id][0] * reach, pad.cy + at[id][1] * reach]]);
      const got = (await keys()).filter((k) => k[0] !== "r");
      const expected = used.includes(id)
        ? got.length === 2 &&
          got[0][0] === "+" &&
          got[1] === "-" + got[0].slice(1)
        : got.length === 0;
      check(expected, `${id}: ${got.join(" ") || "sin uso"}`);
    }
    if (action) {
      const move = used.includes("right") ? "right" : used[0];
      await press([
        [pad.cx + at[move][0] * reach, pad.cy + at[move][1] * reach],
        [action.cx, action.cy],
      ]);
      const got = (await keys()).filter((k) => k[0] === "+");
      check(got.length === 2, `mover y actuar a la vez: ${got.join(" ")}`);
    }
    await sleep(400);
    check(before !== (await evaluate(canvasHash)), "el juego se mueve");
  }

  console.log("\nPAUSA Y GIRO");
  await open();
  const pad = await box(".touch-pad, .touch-stick");
  const side = await evaluate(() =>
    document.querySelector(
      ".touch-stick-mark.right[data-off], .touch-arrow.right:disabled",
    )
      ? -1
      : 1,
  );
  const held = [[pad.cx + side * pad.w * 0.35, pad.cy]];
  await evaluate(() => {
    window.__canvas = document.querySelector(".crt-screen canvas");
  });
  await keys();
  await touch("touchStart", held);
  await sleep(80);
  await resize(844, 340);
  await sleep(150);
  check((await keys()).at(-1)?.[0] === "-", "girar suelta la tecla pulsada");
  await touch("touchEnd", []);
  check(
    await evaluate(
      () => window.__canvas === document.querySelector(".crt-screen canvas"),
    ),
    "girar no reinicia la partida",
  );
  for (const [w, h] of [
    [320, 480],
    [568, 256],
  ]) {
    await resize(w, h);
    await tap(".touch-pause");
    const fits = await evaluate(() => {
      const panel = document.querySelector(".touch-pause-panel");
      return !!panel && panel.scrollHeight <= panel.clientHeight;
    });
    check(fits, `el panel de pausa cabe a ${w}×${h}`);
    await shot(`pausa-${w}x${h}`);
    await tap(".pause-resume");
    check(
      await evaluate(() => !document.querySelector(".touch-pause-panel")),
      "REANUDAR cierra el panel",
    );
  }

  console.log("\nESCRITORIO");
  for (const [w, h] of DESKTOP) {
    await resize(w, h, false);
    await open();
    const shown = await evaluate(() =>
      [".touch-bar", ".touch-gamepad", ".player-hud", ".av-nav"].map(
        (s) => getComputedStyle(document.querySelector(s)).display !== "none",
      ),
    );
    check(
      shown.join() === "false,false,true,true",
      `${w}×${h}: sin controles táctiles, con HUD y nav`,
    );
    await shot(`escritorio-${w}x${h}`);
  }
}

async function checkPage() {
  const groups = [
    ["MÓVIL Y TABLET", [...PORTRAIT, ...LANDSCAPE], true],
    [
      "ESCRITORIO",
      [
        [1280, 800],
        [1024, 768],
      ],
      false,
    ],
  ];
  for (const [title, sizes, isTouch] of groups) {
    console.log(`\n${title}`);
    await resize(...sizes[0], isTouch);
    if (!(await open())) {
      check(
        false,
        "la página no se hidrata (en `next dev`, revisa `allowedDevOrigins`)",
      );
      return;
    }
    for (const [w, h] of sizes) {
      await resize(w, h, isTouch);
      const { outside, small, tiny } = await evaluate(measurePage, w, isTouch);
      check(
        outside.length === 0,
        `${w}×${h}${outside.length ? `: se sale por los lados ${summary(outside)}` : ""}`,
      );
      if (small.length)
        warn(`${w}×${h}: cuesta tocar (menos de 40 px) ${summary(small)}`);
      if (tiny.length)
        warn(`${w}×${h}: letra de menos de 9 px ${summary(tiny)}`);
      await shot(`${isTouch ? "tactil" : "escritorio"}-${w}x${h}`);
    }
  }
}

try {
  socket = new WebSocket(await connect());
  await new Promise((resolve) => (socket.onopen = resolve));
  socket.onmessage = onMessage;
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*supabase*" }] });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__keys = [];
      for (const type of ["keydown", "keyup"])
        window.addEventListener(type, (e) => __keys.push((type === "keyup" ? "-" : e.repeat ? "r" : "+") + e.code), true);`,
  });

  console.log(`${options.base}${path}`);
  if (isGame) await checkGame();
  else await checkPage();

  for (const error of new Set(
    consoleErrors.map((e) => e.split("\n")[0].slice(0, 160)),
  ))
    warn(`consola: ${error}`);
  console.log(
    `\n${failures ? `${failures} fallos` : "Todo bien"}. Capturas en ${out}`,
  );
} catch (error) {
  failures++;
  console.error(`\nNo se pudo completar: ${error.message}`);
} finally {
  clearTimeout(watchdog);
  await close();
}
process.exit(failures ? 1 : 0);
