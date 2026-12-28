import { data, expect, openPanel, status, test } from "./panel.mjs";

// The season and the weather: the story's own where a route names them,
// otherwise the walker's calendar and a day's weather that fits the place.
const now = page => page.locator(".scene").evaluate(s => [s.dataset.season, s.dataset.weather]);

/** A meadow route; lat: where its track lies, elev: how high. */
function route({ lat = null, elev = 0, marks = null, at = 0.5 } = {}) {
  const st = status("en"), g = st.global, r = g.route, L = r.length_m;
  r.biomes = [{ at_m: 0, type: "meadow" }];
  r.waypoints = r.waypoints.slice(0, 1).map(w => ({ ...w, elevation_m: elev }));
  r.profile = [{ at_m: 0, elevation_m: elev }, { at_m: L, elevation_m: elev }];
  r.min_elevation_m = r.max_elevation_m = elev;
  if (lat == null) { delete r.track; r.path = [[0.1, 0.1], [0.9, 0.9]]; } else r.track = [[lat, 10], [lat + 0.1, 10.1]];
  if (marks) r.story_time = marks.map(([k, m]) => ({ at_m: L * k, hour: 12, ...m }));
  g.distance_m = L * at;
  st.settings = { ...st.settings, reduce_motion: "on" }; // the hiker is there at once
  return st;
}

/** The seasons and weathers of many days in a row at noon. */
async function days(page, p, st, from, n) {
  const seen = { seasons: new Set(), weathers: new Set() };
  for (let k = 0; k < n; k++) {
    await page.clock.setFixedTime(new Date(Date.parse(from) + k * 864e5));
    await p.update(data(st));
    const [s, w] = await now(page);
    seen.seasons.add(s); seen.weathers.add(w);
  }
  return seen;
}

test("the story's season and weather follow the walker along the route", async ({ page }) => {
  const marks = [[0, { season: "summer", weather: "clear" }], [0.2, { weather: "rain" }], [0.4, { season: "winter", weather: "blizzard" }], [0.6, { weather: "fog" }], [0.8, { season: "spring", weather: "clear" }]];
  const st = route({ lat: 0, marks }), L = st.global.route.length_m, p = await openPanel(page, data(st));
  await page.clock.setFixedTime(new Date("2026-01-20T12:00:00Z"));
  for (const [at, want] of [[0.03, ["summer", "clear"]], [0.22, ["summer", "rain"]], [0.42, ["winter", "blizzard"]], [0.62, ["winter", "fog"]], [0.9, ["spring", "clear"]]]) {
    st.global.distance_m = L * at;
    await p.update(data(st));
    expect(await now(page), `at ${at}`).toEqual(want);
  }
  expect(p.errors).toEqual([]);
});

test("until the story names a season, the scene has the walker's own", async ({ page }) => {
  const st = route({ lat: 50, marks: [[0, {}], [0.6, { season: "summer" }]] }), p = await openPanel(page, data(st));
  await page.clock.setFixedTime(new Date("2026-01-20T12:00:00Z")); await p.update(data(st));
  expect((await now(page))[0]).toBe("winter");
  st.global.distance_m = st.global.route.length_m * 0.7; await p.update(data(st));
  expect((await now(page))[0]).toBe("summer");
});

test("no winter and no snow on the equator, but snow high above it", async ({ page }) => {
  let st = route({ lat: 0 });
  const p = await openPanel(page, data(st));
  const low = await days(page, p, st, "2025-12-22T12:00:00Z", 25); // Christmas too: its snow needs a winter
  expect([...low.seasons]).toEqual(["summer"]);
  expect([...low.weathers].filter(w => /snow|blizzard/.test(w))).toEqual([]);
  expect([...low.weathers]).toContain("rain");
  st = route({ lat: 0, elev: 5600 });
  const high = await days(page, p, st, "2026-01-10T12:00:00Z", 20);
  expect([...high.weathers].filter(w => /rain|storm/.test(w))).toEqual([]);
  expect([...high.weathers].some(w => /snow|blizzard/.test(w))).toBe(true);
});

test("in the north it snows in January and rains in July, and the south is the other way round", async ({ page }) => {
  const p = await openPanel(page, data(route()));
  for (const [lat, from, season, wet, never] of [[50, "2026-01-05", "winter", /snow|blizzard/, /rain|storm/], [50, "2026-07-01", "summer", /rain|storm/, /snow|blizzard/],
    [-50, "2026-07-01", "winter", /snow|blizzard/, /rain|storm/], [-50, "2026-01-05", "summer", /rain|storm/, /snow|blizzard/]]) {
    const { seasons, weathers } = await days(page, p, route({ lat }), from + "T12:00:00Z", 16);
    expect([...seasons], `${lat} ${from}`).toEqual([season]);
    expect([...weathers].some(w => wet.test(w)), `${lat} ${from}: ${[...weathers]}`).toBe(true);
    expect([...weathers].filter(w => never.test(w)), `${lat} ${from}`).toEqual([]);
  }
  expect(p.errors).toEqual([]);
});

test("some autumn days are foggy, and the fog drifts over the scene", async ({ page }) => {
  const st = route({ lat: 50 }), p = await openPanel(page, data(st));
  expect([...(await days(page, p, st, "2026-10-01T12:00:00Z", 25)).weathers]).toContain("fog");
  const told = route({ marks: [[0, { weather: "fog" }]] });
  await p.update(data(told)); await page.waitForTimeout(150);
  const veil = await page.evaluate(() => { const c = document.querySelectorAll(".scene canvas")[1], px = c.getContext("2d").getImageData(0, c.height * 0.5, c.width, c.height * 0.3).data; let a = 0; for (let i = 3; i < px.length; i += 4) a += px[i]; return a / (px.length / 4); });
  expect(veil).toBeGreaterThan(40);
  expect(veil).toBeLessThan(215); // the hiker shows through
});

test("with weather and wildlife turned off the story keeps its season, not its storms", async ({ page }) => {
  const st = route({ marks: [[0, { season: "winter", weather: "storm" }]] });
  st.settings = { ...st.settings, ambient: "off" };
  await openPanel(page, data(st));
  const [season, weather] = await now(page);
  expect(season).toBe("winter");
  expect(["clear", "cloudy"]).toContain(weather);
});
