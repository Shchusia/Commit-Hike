import fs from "node:fs";
import { data, expect, openPanel, status, test } from "./panel.mjs";

// The hike view's 3D backdrop, the story's own time of day, and the hiker
// walking back along the trail.
test.describe.configure({ mode: "default" }); // one after another: they all draw on the processor

const view = page => page.locator(".scene").getAttribute("data-view");
const ready = page => expect(page.locator('.scene[data-view="3d"]')).toBeVisible({ timeout: 15000 });

/** A route of one biome, or several: [[share of the way, type], ...]. */
function route(biomes, distance = 0.42) {
  const st = status("en"), g = st.global;
  g.route.biomes = biomes.map(([k, type]) => ({ at_m: g.route.length_m * k, type }));
  g.route.waypoints = g.route.waypoints.slice(0, 1); // no stop labels over the picture
  g.distance_m = g.route.length_m * distance;
  st.settings.ambient = "off";
  return st;
}

/** Numbers of the picture inside a box given in shares of the scene: the mean light and a hash. */
const look = (page, n, [x, y, w, h]) => page.evaluate(([n2, x2, y2, w2, h2]) => {
  const c = document.querySelectorAll(".scene canvas")[n2], px = c.getContext("2d").getImageData(c.width * x2, c.height * y2, c.width * w2, c.height * h2).data;
  let light = 0, hash = 0;
  for (let i = 0; i < px.length; i += 4) { light += px[i] + px[i + 1] + px[i + 2]; hash = (hash * 31 + px[i] + px[i + 1] * 3 + px[i + 2] * 7) >>> 0; }
  return { light: light / (px.length / 4) / 3, hash };
}, [n, x, y, w, h]);

/** How far the hiker's silhouette leans to the right of its middle: the cap and the pole point ahead. */
const facing = page => page.evaluate(() => {
  const c = document.querySelectorAll(".scene canvas")[1], px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  const cols = [];
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (px[i + 3] > 200 && px[i] + px[i + 1] + px[i + 2] < 70) cols.push(x); }
  const mean = cols.reduce((a, b) => a + b, 0) / cols.length;
  return cols.reduce((a, x) => a + (x - mean) ** 3, 0) / cols.length;
});

test("the land is drawn in 3D when the panel can, and flat when it can't", async ({ page }) => {
  const p = await openPanel(page, data(route([[0, "rock"]])), { webgl: true });
  await ready(page);
  const deep = await look(page, 0, [0, 0.25, 0.7, 0.4]);
  // the graphics card resets: the flat layers take over
  await page.evaluate(() => window.__gl.getExtension("WEBGL_lose_context").loseContext());
  await expect(page.locator('.scene[data-view="flat"]')).toBeVisible();
  expect((await look(page, 0, [0, 0.25, 0.7, 0.4])).hash).not.toBe(deep.hash);
  await p.update(data(route([[0, "sea"]])));
  expect(await view(page)).toBe("flat");
  expect(p.errors).toEqual([]);
});

const BIOMES = Object.keys(JSON.parse(fs.readFileSync(new URL("../../i18n/en.json", import.meta.url), "utf8")).panel.biome);
for (const [when, hour] of [["by day", 11], ["at night", 23]]) {
  test(`every biome has its own land in 3D, ${when}`, async ({ page }) => {
    test.setTimeout(90000);
    const st = route([[0, "meadow"]]), p = await openPanel(page, data(st), { webgl: true }), seen = new Set();
    await ready(page);
    for (const type of BIOMES) {
      st.global.route.biomes = [{ at_m: 0, type }]; st.global.route.story_time = [{ at_m: 0, hour }];
      await p.update(data(st));
      seen.add((await look(page, 0, [0, 0.3, 0.7, 0.7])).hash);
      expect(p.errors, type).toEqual([]);
    }
    expect(seen.size).toBe(BIOMES.length);
  });
}

test("without WebGL the panel says nothing and draws flat layers", async ({ page }) => {
  const p = await openPanel(page, data(route([[0, "meadow"]])));
  const seen = new Set();
  for (const type of ["basalt", "redsand", "cavern", "geothermal", "mediterranean"]) {
    await p.update(data(route([[0, type]])));
    expect(await view(page)).toBe("flat");
    seen.add((await look(page, 0, [0, 0, 1, 1])).hash);
  }
  expect(seen.size).toBe(5);
  expect((await p.sent()).filter(m => m.command === "panelError")).toEqual([]);
  expect(p.errors).toEqual([]);
});

test("the sea rolls: waves move while nothing else does", async ({ page }) => {
  const st = route([[0, "sea"]]);
  st.settings.ambient = "on"; // living scenes
  const p = await openPanel(page, { type: "update", state: "loading", locale: "en" }, { webgl: true });
  // waves stand still on computers that draw on the processor, like this one: say it has a graphics card
  await page.evaluate(() => {
    const proto = WebGL2RenderingContext.prototype, real = proto.getParameter;
    proto.getParameter = function (k) { return k === 0x9246 ? "A graphics card" : real.call(this, k); };
  });
  await p.update(data(st));
  await ready(page);
  const before = await look(page, 0, [0, 0.55, 0.3, 0.15]);
  await expect.poll(async () => (await look(page, 0, [0, 0.55, 0.3, 0.15])).hash).not.toBe(before.hash);
  expect(p.errors).toEqual([]);
});

test("going back along the trail the hiker walks back, and the walk itself stays", async ({ page }) => {
  const st = route([[0, "meadow"]], 0.6);
  const p = await openPanel(page, data(st), { webgl: true });
  await ready(page);
  const scene = page.locator(".scene"), recenter = page.locator(".scene .recenter"), done = await page.locator(".hike-info .big").innerText();
  const ahead = await facing(page), altitude = await page.locator(".scene .hud").innerText();
  await scene.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowLeft");
  await expect(recenter).toBeVisible();
  await expect.poll(async () => Math.sign(await facing(page))).toBe(-Math.sign(ahead)); // turned round
  await expect.poll(() => page.locator(".scene .hud").innerText()).not.toBe(altitude); // stands elsewhere on the trail
  expect(await page.locator(".hike-info .big").innerText()).toBe(done);
  // the start of the trail is as far as one can go
  await page.keyboard.press("Home");
  await expect.poll(async () => (await look(page, 1, [0, 0, 1, 1])).light).toBeGreaterThan(0);
  await recenter.click();
  await expect(recenter).toBeHidden();
  await expect.poll(async () => Math.sign(await facing(page))).toBe(Math.sign(ahead)); // ready to walk on
  await expect.poll(() => page.locator(".scene .hud").innerText()).toBe(altitude);
  expect(p.errors).toEqual([]);
});

test("a route with its own time of day is dark where its hero walked at night", async ({ page }) => {
  const sky = async () => (await look(page, 0, [0.3, 0.02, 0.3, 0.2])).light;
  const st = route([[0, "meadow"]], 0.6), L = st.global.route.length_m;
  const p = await openPanel(page, data(st), { webgl: true }); // one in the afternoon on the device
  await ready(page);
  expect(await sky()).toBeGreaterThan(110);
  await expect(page.locator(".scene .clock")).toHaveCount(0);

  st.global.route.story_time = [{ at_m: 0, hour: 12 }, { at_m: L * 0.3, hour: 23 }];
  await p.update(data(st));
  await expect.poll(sky).toBeLessThan(60);
  await expect(page.locator(".scene .clock")).toHaveText(/☾ 11:00/);
  // back where the story was still at noon
  await page.locator(".scene").focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".scene .clock")).toHaveText(/☀ 12:00/);
  await expect.poll(sky).toBeGreaterThan(110);
  expect(p.errors).toEqual([]);
});

// The story's clock runs forward: dusk falls on the way to the night, dawn after it.
test("the story's time changes gradually on the way to the next mark", async ({ page }) => {
  const st = route([[0, "steppe"]], 0.5), L = st.global.route.length_m;
  st.global.route.story_time = [{ at_m: 0, hour: 22 }, { at_m: L * 0.5, hour: 7 }];
  const p = await openPanel(page, data(st));
  const hours = [];
  for (const k of [0.1, 0.485, 0.495, 0.5]) {
    st.global.distance_m = L * k;
    await p.update(data(st));
    hours.push(await page.locator(".scene .clock").innerText());
  }
  expect(hours[0]).toContain("10:00 PM");
  expect(hours[3]).toContain("7:00 AM");
  expect(new Set(hours).size).toBeGreaterThan(2); // passes through the small hours, not through noon
  for (const h of hours.slice(1, 3)) expect(h).toMatch(/PM|12:\d\d AM|[1-7]:\d\d AM/);
  expect(p.errors).toEqual([]);
});

test("a tunnel opens into a cavern: the underground world isn't hidden by the rock", async ({ page }) => {
  const st = route([[0, "rock"], [0.3, "cavern"]], 0.6), L = st.global.route.length_m;
  const p = await openPanel(page, data(st));
  const open = await look(page, 0, [0, 0, 0.7, 0.9]);
  st.global.route.underground = [{ from_m: L * 0.1, to_m: L * 0.9 }];
  await p.update(data(st));
  await expect(page.locator(".scene .hud")).toContainText("Underground");
  expect(Math.abs((await look(page, 0, [0, 0, 0.7, 0.9])).light - open.light)).toBeLessThan(3);
  st.global.distance_m = L * 0.2; // still in the tunnel
  await p.update(data(st));
  expect((await look(page, 0, [0, 0, 0.7, 0.5])).light).toBeLessThan(open.light);
  expect(p.errors).toEqual([]);
});

test("the ground under the trail: turf over earth in summer, snow over earth in winter", async ({ page }) => {
  const st = route([[0, "forest"]]), p = await openPanel(page, data(st), { webgl: true }), bands = {};
  await ready(page);
  for (const [season, day] of [["summer", "2026-07-15T12:00:00Z"], ["winter", "2026-01-20T12:00:00Z"]]) {
    await page.clock.setFixedTime(new Date(day));
    await p.update(data(st));
    // the light just under the trail and deeper, by the hiker's feet
    bands[season] = [(await look(page, 0, [0.3, 0.775, 0.1, 0.015])).light, (await look(page, 0, [0.3, 0.87, 0.1, 0.02])).light];
  }
  expect(bands.winter[0]).toBeGreaterThan(bands.summer[0] + 60);
  expect(bands.winter[0]).toBeGreaterThan(bands.winter[1] + 60);
  expect(Math.abs(bands.winter[1] - bands.summer[1])).toBeLessThan(25); // the same earth
  expect(p.errors).toEqual([]);
});

test("trees and grass are where they were when the hiker comes back to them", async ({ page }) => {
  const p = await openPanel(page, data(route([[0, "grove"]]))), scene = page.locator(".scene");
  const small = () => page.evaluate(() => { // the picture in 60 x 20 blocks, below the sky
    const from = document.querySelector(".scene canvas"), to = document.createElement("canvas"), c = to.getContext("2d"); to.width = 60; to.height = 20;
    c.imageSmoothingQuality = "high"; c.drawImage(from, 0, from.height * 0.45, from.width * 0.7, from.height * 0.5, 0, 0, 60, 20);
    return [...c.getImageData(0, 0, 60, 20).data];
  });
  const before = await small(), apart = async () => (await small()).reduce((n, v, i) => n + Math.abs(v - before[i]), 0) / before.length;
  await scene.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowLeft");
  await expect.poll(apart).toBeGreaterThan(7);
  await page.keyboard.press("Enter");
  await expect(page.locator(".scene .recenter")).toBeHidden();
  await expect.poll(apart).toBeLessThan(3);
  expect(p.errors).toEqual([]);
});

test("nobody leaves presents or snowmen on the water at Christmas", async ({ page }) => {
  const reds = () => page.evaluate(() => { // ribbons, scarves and candy canes
    const c = document.querySelector(".scene canvas"), px = c.getContext("2d").getImageData(0, c.height * 0.5, c.width, c.height * 0.4).data; let n = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i] > 130 && px[i + 1] < 80 && px[i + 2] < 90) n++;
    return n;
  });
  const p = await openPanel(page, data(route([[0, "meadow"]]))), found = {};
  for (const day of ["2026-12-25", "2026-01-20"]) {
    await page.clock.setFixedTime(new Date(day + "T12:00:00Z"));
    for (const type of ["meadow", "river", "lake"]) {
      let n = 0;
      for (const k of [0.2, 0.42, 0.64, 0.86]) { await p.update(data(route([[0, type]], k))); n += await reds(); }
      found[type] = n - (found[type] || 0);
    }
  }
  expect(found.meadow).toBeLessThan(-10); // more red at Christmas than in January
  expect([found.river, found.lake]).toEqual([0, 0]); // only the red boat by the jetty, all year round
  expect(p.errors).toEqual([]);
});

// A slow computer gets fewer pixels and, if that is not enough, flat layers
// instead of the 3D land. Frames are made slow by hand here.
test.describe("on a slow computer", () => {
  test.use({ deviceScaleFactor: 2 });
  const slowable = page => page.evaluate(() => {
    const frame = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance);
    window.__busy = 0; window.__later = 0; performance.now = () => now() + window.__later;
    window.requestAnimationFrame = f => frame(t => { const end = now() + window.__busy; while (now() < end); f(t); });
  });
  const pixels = (page, n) => page.locator(".scene > canvas").nth(n).evaluate(c => c.width / c.clientWidth); // per CSS pixel
  const walk = async page => { await page.locator(".scene").focus(); for (const key of ["Shift+ArrowLeft", "Shift+ArrowRight"]) { await page.keyboard.press(key); await page.waitForTimeout(700); } };

  test("the picture gets coarser, the words stay sharp, and later it tries again", async ({ page }) => {
    const p = await openPanel(page, { type: "update", state: "loading", locale: "en" });
    await slowable(page); await p.update(data(route([[0, "forest"]])));
    expect(await pixels(page, 0)).toBeCloseTo(2, 1);
    await page.evaluate(() => { window.__busy = 90; });
    await expect.poll(async () => { await walk(page); return pixels(page, 0); }, { timeout: 20000 }).toBeCloseTo(1, 1);
    expect(await pixels(page, 1)).toBeCloseTo(2, 1);
    await page.evaluate(() => { window.__busy = 0; window.__later = 6 * 60000; });
    await page.locator(".scene").focus(); await page.keyboard.press("ArrowLeft");
    await expect.poll(() => pixels(page, 0)).toBeGreaterThan(1.2);
    expect(p.errors).toEqual([]);
  });

  test("the 3D land gives way to flat layers", async ({ page }) => {
    const p = await openPanel(page, { type: "update", state: "loading", locale: "en" }, { webgl: true });
    await slowable(page); await p.update(data(route([[0, "forest"]])));
    await ready(page);
    await page.evaluate(() => { window.__busy = 150; });
    await expect.poll(async () => { await walk(page); return view(page); }, { timeout: 25000 }).toBe("flat");
    expect(p.errors).toEqual([]);
  });
});
