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
