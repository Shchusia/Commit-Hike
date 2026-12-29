// The screenshots of the READMEs and the marketplace pages, made from the real
// panel with data from the real core (the same fixtures as the tests):
//
//   task screenshots          → docs/screenshots/<lang>-<shot>.png, 1280×800
//
// Every picture is a frame: a headline on the left, the panel on the right; or,
// for "scenes", a headline over four scenes of routes from commit-hike.dev.
// Change the words in i18n/<lang>.json, run the task, commit the pictures.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { browserPath } from "./test/browser.mjs";
import setupFixtures, { FIXTURES, LANGUAGES } from "./test/fixtures.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, "..", "docs", "screenshots");
const PANEL = fs.readFileSync(path.join(here, "panel", "panel.html"), "utf8")
  .replace("{{CSP}}", "default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-shot'; img-src data:")
  .replace(/\{\{NONCE\}\}/g, "shot");

// The words of each language come from the screenshots section of
// i18n/<lang>.json; *word* is drawn in the trail colour.
const words = l => JSON.parse(fs.readFileSync(path.join(here, "..", "i18n", `${l}.json`), "utf8")).screenshots;
const COPY = Object.fromEntries(LANGUAGES.map(l => [l, Object.fromEntries(Object.entries(words(l)).map(([k, v]) => [k, [v.title, v.text]]))]));
const SHOTS = { hike: 0, map: 1, places: 2, stats: 4, share: 0 }; // tab index

// Where the scenes are: a route from the site, metres along it, the hour on the
// walker's clock (the stories have their own).
const SCENES = [["around-the-world-in-80-days", 0, 12], ["wizard-of-oz", 176400, 12], ["journey-to-the-centre-of-the-earth", 3581000, 12], ["inca-trail", 41150, 17]];

/** The routes of SCENES as the core shows them to a plugin, in every language: {lang: [{status, assets}]}. */
function siteRoutes() {
  const bin = process.env.COMMIT_HIKE_BIN || path.join(here, "..", ".sandbox", "bin", "commit-hike");
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "ch-shots-"));
  const core = (...args) => {
    const r = JSON.parse(execFileSync(bin, args, { env: { ...process.env, COMMIT_HIKE_HOME: home, HOME: home }, encoding: "utf8", maxBuffer: 1 << 28 }));
    if (!r.ok) throw new Error(`commit-hike ${args.join(" ")}: ${r.error.message}`);
    return r.data;
  };
  try {
    core("init", "--email", "me@x.io");
    const out = Object.fromEntries(LANGUAGES.map(l => [l, []]));
    for (const [id] of SCENES) {
      core("site", "install", "--id", id);
      core("journey", "--scope", "global", "--route", id);
      const assets = { [id]: core("route", "assets", "--id", id) };
      for (const l of LANGUAGES) out[l].push({ status: core("status", "--lang", l), assets });
    }
    return out;
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}

const PW = 404, PH = 700; // the panel, in CSS pixels

async function panelPicture(page, lang, shot) {
  const status = JSON.parse(fs.readFileSync(path.join(FIXTURES, `status-${lang}.json`), "utf8"));
  await page.setViewportSize({ width: PW, height: PH });
  await page.clock.setFixedTime(new Date("2026-09-27T13:00:00Z")); // the date decides the weather: this day is clear, with the sun over the ridge
  await page.setContent(PANEL);
  await page.evaluate(() => { window.commitHikeHost = { send: () => {} }; });
  await page.evaluate(d => window.commitHike.update(d), {
    type: "update", state: "ok", repo: "/work/repo", locale: lang, status, build: { version: "0.7.0", flavor: "prod" },
  });
  if (SHOTS[shot]) await page.getByRole("tab").nth(SHOTS[shot]).click();
  if (!SHOTS[shot]) await page.locator(".scene[data-view='3d']").waitFor({ timeout: 20000 });
  await page.waitForTimeout(1500); // the scene, the map tiles and the pictures settle
  if (shot === "share") {
    const btn = page.locator(".hike-actions .share");
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await page.locator(".share-wrap .menu").evaluate(m => m.scrollIntoView({ block: "end" }));
    await page.waitForTimeout(200);
  }
  return (await page.screenshot({ type: "png" })).toString("base64");
}

async function scenePicture(page, lang, { status, assets }, [, at, hour]) {
  await page.setViewportSize({ width: 568, height: 700 });
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 8, 27, hour)));
  await page.setContent(PANEL);
  await page.addStyleTag({ content: "body { max-width: none } .minimap { display: none !important }" });
  Object.assign(status, { today_m: 1 }); // on the way, not in the camp
  Object.assign(status.global, { distance_m: at, elevation_m: null }); // the panel knows the height there
  await page.evaluate(d => window.commitHike.update(d), { type: "update", state: "ok", locale: lang, status, assets, build: { version: "0.7.0", flavor: "prod" } });
  await page.locator(".scene[data-view='3d']").waitFor({ timeout: 20000 });
  await page.waitForTimeout(1500);
  return (await page.locator(".scene").screenshot({ type: "png" })).toString("base64");
}

function frameHtml(lang, shot, panelPng) {
  const [title, sub] = COPY[lang][shot];
  const pictures = [].concat(panelPng).map(p => `<img src="data:image/png;base64,${p}" alt="">`).join("");
  const t = title.replace(/\*([^*]+)\*/, '<em>$1</em>');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1280px; height: 800px; overflow: hidden; font-family: "DejaVu Sans", "Noto Sans", system-ui, sans-serif;
    background: radial-gradient(1200px 700px at 30% 40%, #262b2f, #16191b); color: #ece8de; position: relative; }
  svg.contours { position: absolute; inset: 0; }
  .brand { position: absolute; left: 92px; top: 76px; font-weight: 700; font-size: 21px; display: flex; gap: 12px; align-items: center; }
  .brand i { width: 8px; height: 26px; background: #e8b53d; border-radius: 2px; }
  .copy { position: absolute; left: 92px; top: 205px; width: 560px; display: flex; flex-direction: column; gap: 34px; }
  h1 { font-size: 52px; line-height: 1.1; font-weight: 800; letter-spacing: -0.5px; }
  h1 em { font-style: normal; color: #e8b53d; }
  p { width: 500px; font-size: 21px; line-height: 1.5; color: #aab1b3; }
  .win { position: absolute; right: 92px; top: 40px; width: ${PW + 18}px; height: 720px; border-radius: 12px; overflow: hidden;
    background: #1e2124; box-shadow: 0 24px 60px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.06); }
  .win .bar { height: 32px; padding: 9px 14px; font-size: 13px; color: #9aa1a4; border-bottom: 1px solid rgba(255,255,255,.06); }
  .win img { display: block; width: ${PW}px; height: ${PH}px; margin: 0 9px; }
  .wide .brand { left: 88px; top: 44px; }
  .wide .copy { left: 88px; top: 92px; width: 1104px; gap: 14px; } .wide h1 { font-size: 46px; } .wide p { width: auto; font-size: 20px; }
  .grid { position: absolute; left: 88px; right: 88px; bottom: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .grid img { width: 100%; height: 248px; object-fit: cover; object-position: top; border-radius: 12px; box-shadow: 0 14px 36px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.06); }
  </style></head><body class="${shot === "scenes" ? "wide" : ""}">
  <svg class="contours" viewBox="0 0 1280 800">${Array.from({ length: 14 }, (_, k) =>
    `<ellipse cx="${300 + k * 4}" cy="${420 - k * 3}" rx="${120 + k * 70}" ry="${80 + k * 48}" fill="none" stroke="rgba(255,255,255,.035)"/>`).join("")}</svg>
  <div class="brand"><i></i>Commit Hike</div>
  <div class="copy"><h1>${t}</h1><p>${sub}</p></div>
  ${shot === "scenes" ? `<div class="grid">${pictures}</div>` : `<div class="win"><div class="bar">Commit Hike</div>${pictures}</div>`}
  </body></html>`;
}

const only = process.argv[2]; // e.g. "uk", "map" or "uk-map"
setupFixtures();
fs.mkdirSync(OUT, { recursive: true });
const wanted = (lang, shot) => !only || [lang, shot, `${lang}-${shot}`].includes(only);
const routes = Object.keys(COPY).some(l => wanted(l, "scenes")) ? siteRoutes() : null;
const browser = await chromium.launch({ executablePath: browserPath() || undefined, args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const panel = await browser.newPage({ deviceScaleFactor: 2, timezoneId: "UTC", locale: "en-US" });
  const frame = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  for (const lang of Object.keys(COPY)) {
    for (const shot of ["scenes", ...Object.keys(SHOTS)]) {
      const name = `${lang}-${shot}`;
      if (!wanted(lang, shot)) continue;
      let png = [];
      if (shot === "scenes") for (const [i, s] of SCENES.entries()) png.push(await scenePicture(panel, lang, routes[lang][i], s));
      else png = await panelPicture(panel, lang, shot);
      await frame.setContent(frameHtml(lang, shot, png));
      await frame.waitForTimeout(100);
      await frame.screenshot({ path: path.join(OUT, `${name}.png`) });
      console.log("docs/screenshots/" + name + ".png");
    }
  }
} finally {
  await browser.close();
}
