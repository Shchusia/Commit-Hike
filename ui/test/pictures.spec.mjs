import { data, expect, openPanel, status, test } from "./panel.mjs";

// The pictures a route's author puts along the line come in the route's
// assets/ and are painted with the scene, however many there are.
const svg = (color, w = 40, h = 80) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${color}"/></svg>`);
const PNGS = { "assets/red.png": svg("#f00"), "assets/lime.png": svg("#0f0"), "assets/blue.png": svg("#00f"), "assets/moves.gif": svg("#f0f") };

const WIDE = { width: 800 };

/** A night-free meadow with pictures at the given distances from the hiker, in px of the scene (190 px a km). */
function route(pics, hour = 12) {
  const st = status("en"), g = st.global, r = g.route, at = 12000;
  Object.assign(r, { biomes: [{ at_m: 0, type: "meadow" }], facts: [], dangers: [], story_time: [{ at_m: 0, hour, season: "summer", weather: "clear" }] });
  r.waypoints = [{ ...r.waypoints[0], id: "stop", name: "Stop", kind: "castle", at_m: at + 1000, elevation_m: 500 }];
  r.profile = [{ at_m: 0, elevation_m: 500 }, { at_m: r.length_m, elevation_m: 500 }];
  r.objects = pics.map(([asset, px, more], i) => ({ id: `p${i}`, at_m: at + px / 0.19, asset: `assets/${asset}`, height_px: 80, fade_m: 1, layer: "trail", ...more }));
  g.distance_m = at;
  st.settings = { ...st.settings, reduce_motion: "on" };
  return data(st, { assets: { [r.id]: { images: PNGS, html: {} } } });
}

/** How many pixels of the scene have the colour of each picture, and the columns they are in. */
const seen = page => page.locator(".scene canvas").first().evaluate(cv => {
  const { width: w, height: h } = cv, k = w / cv.getBoundingClientRect().width, px = cv.getContext("2d").getImageData(0, 0, w, h).data, out = {};
  for (const [name, c] of [["red", 0], ["lime", 1], ["blue", 2]]) {
    const xs = [];
    for (let i = 0; i < px.length; i += 4) if (px[i + c] > 150 && px[i + (c + 1) % 3] < 90 && px[i + (c + 2) % 3] < 90) xs.push((i / 4 % w) / k);
    out[name] = xs.length > 400 * k * k ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  }
  return out;
});

test("every picture of the route stands at its point", async ({ page }) => {
  const p = await openPanel(page, route([["red.png", -150], ["lime.png", 100], ["blue.png", 190]]), WIDE);
  await expect.poll(async () => Object.values(await seen(page)).filter(x => x != null).length).toBe(3);
  const x = await seen(page);
  expect(Math.abs(x.lime - x.red - 250)).toBeLessThan(6);
  expect(Math.abs(x.blue - x.lime - 90)).toBeLessThan(6);
  await expect(page.locator(".scene .obj img")).toHaveCount(0);
  expect(p.errors).toEqual([]);
});

test("a picture darkens with the night, and one that moves stays an element of its own", async ({ page }) => {
  const p = await openPanel(page, route([["red.png", 100], ["moves.gif", -100, { fade_m: 5000 }]], 0), WIDE);
  await expect(page.locator(".scene .obj img")).toHaveCount(1);
  await page.waitForTimeout(300);
  expect((await seen(page)).red).toBeNull(); // as red as before, it would shine in the dark
  await p.update(route([["red.png", 100], ["moves.gif", -100]], 12));
  await expect.poll(async () => (await seen(page)).red).not.toBeNull();
});

test("what a picture's author painted at 99 % opacity shines at night", async ({ page }) => {
  const house = o => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="40" height="80" fill="#f00"/><rect x="40" width="40" height="80" fill="#0d0" fill-opacity="${o}"/></svg>`);
  const night = window => { const d = route([["red.png", 100]], 0); d.assets[d.status.global.route.id] = { images: { "assets/red.png": house(window) }, html: {} }; return d; };
  const p = await openPanel(page, night(0.99), WIDE);
  await expect.poll(async () => (await seen(page)).lime).not.toBeNull();
  expect((await seen(page)).red).toBeNull();
  await p.update(night(1));
  await expect.poll(async () => (await seen(page)).lime).toBeNull();
  expect(p.errors).toEqual([]);
});

test("names of neighbouring stops don't cover each other, under pictures and without them", async ({ page }) => {
  await page.evaluate(() => { // a name's plate is the only round box 22 px high
    const box = CanvasRenderingContext2D.prototype.roundRect; window.plates = [];
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { if (h === 22 && r === 11) window.plates.push([x, y, w]); return box.call(this, x, y, w, h, r); };
  });
  const d = route([["red.png", 110], ["lime.png", 260], ["blue.png", 395]]), r = d.status.global.route, stop = r.waypoints[0];
  r.waypoints = [[-300, "Bucklebury Ferry on the river"], [-200, "Inn"], [-130, "A long name of a small house"], [110, "Crickhollow behind its hedge"], [260, "The gate of the Old Forest"], [395, "Bree"]].map(([px, name], i) => ({ ...stop, id: `s${i}`, name, at_m: 12000 + px / 0.19 }));
  await openPanel(page, d, WIDE);
  await expect.poll(() => page.evaluate(() => window.plates.length)).toBeGreaterThan(5);
  const plates = await page.evaluate(() => [...new Map(window.plates.slice(-6).map(p => [p.join(), p])).values()]);
  expect(plates).toHaveLength(6);
  for (const [i, [x, y, w]] of plates.entries()) for (const [x2, y2, w2] of plates.slice(i + 1)) expect(x + w <= x2 || x2 + w2 <= x || Math.abs(y - y2) >= 22, `${x},${y} and ${x2},${y2}`).toBe(true);
});

test("a picture's caption stays readable deep in a tunnel", async ({ page }) => {
  const d = route([["red.png", 40, { caption: "The Balrog", lift_px: -12, fade_m: 5000 }]]), r = d.status.global.route;
  r.underground = [{ from_m: 0, to_m: r.length_m }];
  const p = await openPanel(page, d, WIDE);
  const dark = () => page.locator(".scene .obj .cap").evaluate(cap => { // how much of the darkness lies over the caption's four sides
    const cv = document.querySelectorAll(".scene canvas")[1], s = cv.getBoundingClientRect(), k = cv.width / s.width, c = cap.getBoundingClientRect();
    const at = (x, y) => cv.getContext("2d").getImageData(Math.round((x - s.x) * k), Math.round((y - s.y) * k), 1, 1).data[3], x = c.x + c.width / 2, y = c.y + c.height / 2;
    return { caption: Math.max(at(x, c.y + 3), at(x, c.bottom - 3), at(c.x + 9, y), at(c.right - 9, y)), rock: at(x + 250, y) };
  });
  await expect.poll(async () => (await dark()).rock).toBeGreaterThan(100);
  await expect.poll(async () => (await dark()).caption).toBeLessThan(20);
  expect(p.errors).toEqual([]);
});

test("a picture at a stop replaces the stop's own drawing", async ({ page }) => {
  const at = 190; // the castle is 1 km ahead
  const strip = () => page.locator(".scene canvas").first().evaluate(cv => { // the ground is the same; only what stands at the stop differs
    const k = cv.width / cv.getBoundingClientRect().width, W = cv.width / k, x = W * 0.42 + 190;
    return [...cv.getContext("2d").getImageData((x - 40) * k, cv.height * 0.45, 80 * k, cv.height * 0.25).data].reduce((a, b) => (a * 31 + b) | 0, 7);
  });
  const p = await openPanel(page, route([]), WIDE);
  const castle = await strip();
  const clear = route([["none.png", at]]);
  clear.assets[clear.status.global.route.id].images["assets/none.png"] = svg("none");
  await p.update(clear);
  await expect.poll(strip).not.toBe(castle);
  await p.update(route([["red.png", at + 100]])); // one beside it leaves the castle alone
  await expect.poll(async () => (await seen(page)).red).not.toBeNull();
  expect(await strip()).toBe(castle);
  expect(p.errors).toEqual([]);
});

test("a picture taller than the scene fits it, and in a tunnel it isn't dimmed", async ({ page }) => {
  const p = await openPanel(page, route([["red.png", 100, { height_px: 400 }]]), WIDE);
  const height = () => page.locator(".scene canvas").evaluateAll(cvs => Math.max(...cvs.slice(0, 2).map(cv => { // the tallest column of the picture, on either layer
    const { width: w, height: h } = cv, k = w / cv.getBoundingClientRect().width, x = Math.round((w / k * 0.42 + 100) * k), px = cv.getContext("2d").getImageData(x, 0, 1, h).data;
    let n = 0; for (let i = 0; i < px.length; i += 4) n += px[i] > 190 && px[i + 1] < 90 && px[i + 3] > 200;
    return n / k;
  })));
  await expect.poll(height).toBeGreaterThan(150);
  expect(await height()).toBeLessThan(200);
  const cave = route([["red.png", 100]]);
  cave.status.global.route.underground = [{ from_m: 6000, to_m: 20000 }];
  await p.update(cave);
  await expect.poll(height).toBeGreaterThan(60);
  expect(p.errors).toEqual([]);
});
