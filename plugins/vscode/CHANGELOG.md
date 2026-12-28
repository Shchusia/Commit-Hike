# Changelog

All notable changes to Commit Hike are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

Write new entries under **[Unreleased]** as you go. `task version:set V=x.y.z`
turns them into the section of the new version; the JetBrains Marketplace
"What's New" and the VS Code Marketplace changelog tab are built from it.

## [Unreleased]

## [2.0.1] - 2026-12-28

### Added
- Windows, fires and runes on a route's pictures shine at night: the author paints them at 99 % opacity, and the panel keeps them bright and spreads a glow around them (see `docs/routes.md`).

### Fixed
- Names of neighbouring stops no longer cover each other.
- A route's picture in a tunnel is no longer tinted by the night outside, and mist, storms and the night hide pictures less.
- Captions of pictures stay readable in tunnels.
- Animals passing by no longer walk in front of a route's pictures.
- The hiker's ship takes in its sails near a picture at sea instead of covering it.

## [2.0.0] - 2026-12-28

### Added
- The land behind the trail is 3D: mountains, dunes, mesas, karst towers and volcanoes generated from noise for each biome, painted with triplanar textures so cliffs don't smear, with trees and far castles standing on them. Open water rolls with Gerstner waves, and boats ride them. The sky and the haze are computed from the way air scatters light, so distances turn blue at noon and red at sunset. It needs WebGL 2; without it the panel draws the flat layers it had before.
- What stands near the trail is painted by the same light as the land behind it: crowns of leaves, needles, bark, faceted stones and crystals, tiled roofs. The ground shows turf over earth with stones in it, grass grows along the trail, and in winter snow lies on branches, roofs and the ground while other trees stand bare.
- The holidays are painted anew in the same style: trees wear garlands with glowing lamps, baubles, painted eggs, lanterns or ribbons; decorated firs, snowmen, carved pumpkins, bonfires, lamps and lanterns stand by the trail and light it at night; Santa's team gallops across the sky, a witch passes the moon, fireworks burst and fall. Castles, towers, windmills, pagodas and lighthouses on the horizon have walls, roofs and lit windows instead of grey outlines.
- Three more holidays: 8 March with tulips, mimosa and an 8 made of flowers; Mother's Day with carnations and a child's drawing (the second Sunday of May, 26 May in Polish, the first Sunday of May in Spanish); Programmers' Day on 7 January and 24 October with keycaps in the trees, a laptop on a stump, a rubber duck and headphones for the hiker. A holiday of up to three days goes before a longer one on the same date.
- Nine kinds of terrain: `basalt`, `redsand`, `cloudforest`, `cavern`, `poppies`, `geothermal`, `prairie`, `mediterranean` and `darkwood`, each with its own land, plants, animals and places. Cores before 2.0.0 reject routes with them.
- A route can bring its own time of day (`story_time`): where its hero walked at night, the scene is dark at noon too, and a chip shows the hour of the story. Routes without it are lit by your clock, as before.
- The same marks can name the story's season and weather: autumn leaves where the hero set out in September, a blizzard on the pass, fog on the marshes. On real routes the season is the one the place has today, by its latitude, height and month, and the weather is random but fits it: no winter and no snow at sea level on the equator, July is winter in Patagonia.
- New weather: fog that drifts along the trail and hides the distance, overcast days and blizzards. Storms are darker and have lightning.

### Changed
- Pictures that a route brings along are painted with the scene instead of over it: they darken at night, fade in fog, carry snow in winter and stay in sight as long as their place does. A tall one is made to fit the scene. A picture at a stop replaces the panel's own small landmark, and the stop's name moves under it.
- Going back along the trail, the hiker walks back too, facing the other way, instead of staying behind. The distance you've walked doesn't change; *Back to today's spot* returns to it.
- The panel watches how smoothly a walk goes, with the graphics card's own time counted in. Where it stutters, the scene takes fewer pixels, then a coarser 3D land, then flat layers; words stay sharp, and after a few minutes the better picture gets another try. Without a graphics card, on two slow cores, a frame takes about 30 ms instead of 110.
- `molfar-path`, `alchemist-road` and `seven-lighthouses` follow their stories' own time of day, season and weather: the shepherd dreams at night, the lighthouses are lit after dusk, the last of them in snow, and the storm the molfar calls breaks over the peak. `alchemist-road` starts on a Mediterranean shore, `tongariro-crossing` passes hot springs.

### Fixed
- A river that widens into a lake is crossed in one boat; the hiker no longer changes from a raft to a boat halfway.
- No snow lies in tunnels, and the sky no longer shows through a crack under their roof.
- Presents, snowmen and other holiday things no longer stand on open water, and garlands stay on the same trees while you walk.
- The core is built with Go 1.27.5, which closes four vulnerabilities in the standard library's HTTP and JSON code.

## [1.3.1] - 2026-11-23

### Fixed
- Importing a new version of the route you're walking, or removing a route, updates the trail panel at once. It used to keep showing the old version until the next commit or an IDE restart: a route updated for 1.3.0 still showed its rivers as reedy shores, without the raft.

## [1.3.0] - 2026-11-23

### Added
- Czech: the trail panel, both plugins (menus, dialogs, notifications, the status bar), the command titles in VS Code, Neovim, the texts of all ten built-in routes and both series, and the README. Pick it in Settings → Language, or follow the IDE. Distances read "8,4 km" and whole numbers "1 925 m".
- Three kinds of terrain on the water, for routes that cross it: `river`, where the hiker floats on a raft between reeds and lily pads; `lake`, a rowing boat among ducks and jetties on a surface that lies level; and `sea`, a two-masted sailing ship among whitecaps and buoys, with a lantern at the stern at night. The banks blend into the land around them, the map and the profile colour them blue, and the map legend names them in every language. Cores before 1.3.0 reject routes with them.
- Translating Commit Hike is one file now: `i18n/<lang>.json` holds every text of the panel, VS Code, JetBrains IDEs and Neovim. `task i18n:new CODE=xx` starts a language with its plural forms, `task i18n:check` says what's missing (texts, placeholders, plural forms), and `task i18n` writes the files each plugin reads. See `i18n/README.md`.

### Changed
- The language pickers list English first, then the other languages by their code: Čeština, Deutsch, Español, Polski, Українська.

### Fixed
- Birds no longer fly in a tunnel. Holiday skies, fireflies, fireworks, falling leaves and passing animals fade out at a tunnel's mouth too, as rain and snow already did.

### Security
- The core is built with Go 1.27.4, which fixes GO-2026-6859 in the standard library's `net/http`.

## [1.2.1] - 2026-10-23

### Added
- *Recount history by the new rules…* in the ⋯ menu of the trail view, under the difficulty, next to the other settings of how commits count. It asks first and shows the distance before and after, like the command in the IDE menu.

### Changed
- *Recount this project* is now *Re-read this project from git*, in the ⋯ menu, the IDE menus and the command palette. It reads the project's commits again and never changes how they count; the similar names made it easy to pick it instead of *Recount history by the new rules…*.
- Use 1.2 everywhere you run Commit Hike (every IDE, the terminal): an older version that saves the progress drops what it doesn't know, the changed lines of each commit and when the new rules started, and 1.2 then takes the moment it sees that as the update again, which turns a recount of the history back off.

## [1.2.0] - 2026-10-23

### Changed
- Distance follows the size of your work, at the pace of a walker. A commit is worth more the more it changes, from a few steps for a one-line fix to almost 4 km for a big change (45·log2(1 + lines/10) base points, at most 300 at about 1,000 lines, × 13 m × the difficulty). Instead of the daily cap, the hiker can't walk faster than about 5 km an hour: a reserve of up to 10 km refills at that speed (both scaled by the difficulty) and a commit gets at most what it holds. Commits made in a burst are cut to the reserve, while a long working day counts in full, the commits of the evening as much as those of the morning. All of a person's commits in all tracked projects share one walker. Examples on medium:
  - 1 changed line: 390 m before, 81 m now; 10 lines: 1,030 m → 585 m; 60 lines: 1,672 m → 1,642 m; 200 lines: 2,119 m → 2,570 m; 1,000 lines or more: 2,600 m → 3,895–3,900 m.
  - A typical day, 6 commits of 60 lines: 10.0 km → 9.9 km, so routes take as long as they did (12.3 km on easy, 7.9 km on hard).
  - A long day, 15 commits of 150 lines from 9:00 to 18:00: 20.3 km → 35.1 km. Its last commit added 649 m because of the daily cap; now it adds its full 2,340 m.
  - A big day, 30 commits of 300 lines from 9:00 to 19:00: 22.2 km → 60 km, the most a walker covers in those ten hours with a full reserve.
  - Farming: 200 one-line commits in half an hour gave 22.6 km, now 12.5 km (the reserve plus half an hour of walking); spread over 9 hours, 16.1 km. Splitting work into tiny commits gains little: 60 one-line commits are worth about 3 commits of 60 lines (before, 14).
- Updating changes nothing you already walked: commits made before the update keep the old rules and the daily cap, commits from the update on count by size. A new install counts its whole history by size.
- Teammates (the Team tab, the team's week and goal) are counted by size too, each with their own walker.
- A typical day on the difficulty picker reads 9.9 km on medium (was 10.0 km).

### Added
- Recount the history by the new rules: *Recount History by the New Rules…* in VS Code and JetBrains IDEs, `:CommitHike scoring [on|off]` in Neovim, `commit-hike scoring --history on|off [--repo PATH]` in the terminal. It counts the commits made before the update by size too, and tells you the distance before and after; you can go back to the old rules for them at any time. The open project is re-read from git on the way, so its older commits count their exact lines; in other projects lines are recovered from what was stored (exactly up to about 723 lines, 723 for bigger commits) until they are scanned again.
- The core stores the changed lines of each commit (`l` in `state.json`) and when the new rules started (`scoring_from`, `scoring_upgraded_at` in `config.json`). Older versions read these files and ignore the new fields.

## [1.1.2] - 2026-10-07

### Changed
- Rain looks like rain: on a rainy day the sky turns grey, the sun hides behind the clouds, there are more clouds, the drops are denser and longer and splash on the ground. A snowy day is grey too (holiday snow still falls from a fair sky), and on a wet night the stars and the northern lights hide.

### Fixed
- Snow fell on the tundra on any rainy day, in summer and autumn too (on Frodo's way, right after Tom Bombadil's house). Snow, glaciers and sea ice still get snow; the tundra only at the edges of winter (November and March) or above 1,800 m, and rain otherwise.
- Rain and snow fell inside tunnels: underground nothing falls now.
- At Christmas south of the equator, rain and the holiday snow fell together: it's snow now.
- Extras: the Barrow-downs on Frodo's journey are heath, not alpine tundra.

## [1.1.1] - 2026-10-07

- *Routes from the site* shows the best-rated routes first (then the most downloaded) and can sort by rating or downloads either way.

## [1.1.0] - 2026-10-07

### Added
- Twelve new kinds of terrain for routes, each with its own plants, things along the trail and distant land: `jungle` (giant trees with lianas, palms, ferns, flowers), `savanna` (tall grass, flat-topped acacias, termite mounds), `canyon` (red rock, hoodoos, junipers; flat-topped mesas on the horizon), `glacier` (blue seracs, crevasses, cairns), `heath` (heather, gorse, standing stones), `bamboo` (bamboo groves and stone lanterns; karst towers on the horizon), `sakura` (cherry trees that bloom in spring and redden in autumn), `tropical` (a palm beach with shells and the sea), `wasteland` (dead trees, cracked earth, rusty barrels, tumbleweed), `enchanted` (glowing mushrooms and crystals, fireflies at night), `city` (buildings whose windows light up at night, street lamps, a skyline) and `ruins` (broken columns and arches overgrown with ivy). Six more came with them: `birch`, `lavender` (rows of lavender, cypresses, olives), `vineyard`, `rice` (flooded paddies, terraced hills on the horizon), `mangrove` and `saltflat`. They blend with the others, change with the seasons and the time of day, and have names on the map legend in all five languages. The route editor on commit-hike.dev offers them too.
- A long stretch of one terrain no longer looks the same for kilometres: thickets alternate with clearings and the plants change character (birches in a spruce forest, flower meadows, rocky desert); every few screens a scene of its own stands by the trail (a hunter's cabin, deer, a roadside shrine, haystacks, beehives, horses, a windmill, a scarecrow, a kurgan with a stone figure, a yurt, an oasis, a caravan, camel bones, an ibex, a summit cross with prayer flags, reindeer, an inukshuk, a jetty, a heron, a stilt hut, will-o'-the-wisps, a boat, gulls, a fumarole, a lava crack, a chapel, a well, a cow, a jungle temple, a waterfall, giraffes, elephants, a baobab, a stone arch, a stone circle, a torii, a panda, a pagoda, a hammock, a turtle, a car wreck, a fairy ring, a glowing portal, a fountain, a statue, a fallen stone head, an obelisk, flamingos and more); castles, spires, windmills, lighthouses and pagodas stand on the far hills; the far north and the high ice get northern lights at night, and now and then a star falls.
- Holidays in the scene, on their dates every year with no update needed (the dates are computed: Easter both Western and Orthodox, the lunar new year, Diwali, Holi, Hanukkah, Ramadan and the Eids from astronomy and calendar arithmetic). From mid-December to the Orthodox Christmas every tree is dressed with lights, baubles and a star (palms and cacti too), presents and snowmen stand by the trail, snow falls and dusts the ground even on a beach, Santa's sleigh crosses the sky now and then and the hiker wears a Santa hat; fireworks on New Year's Eve. Easter week (both dates): painted eggs in the trees and the grass, bunnies, baskets, butterflies and bunny ears. Halloween: pumpkins that glow at night, gravestones, cobwebs, bats, a witch on a broom across a big orange moon and a witch's hat. Also Valentine's Day (hearts), St Patrick's Day (shamrocks, a pot of gold, a rainbow), Kupala Night and Midsummer (bonfires, flower wreaths, fireflies), Ukraine's Independence Day (blue-and-yellow flags, ribbons and fireworks, for Ukrainian routes or in Ukrainian), the lunar new year (red lanterns, firecrackers, fireworks), Diwali (lamps and rangoli), Holi (clouds of colour), Hanukkah (menorahs, blue lights) and Ramadan and the Eids (lanterns, a crescent, fireworks). When two fall on the same day, they take turns day by day.
- Weather and wildlife: some days it rains (with a storm and lightning in summer), snows (in winter, up high and in the cold), or the valleys lie in morning fog; birds fly over, deer, horses, camels, reindeer, cows, elephants, buffalo or penguins walk by, leaves fall in autumn and cherry petals in spring, fireflies glow on summer nights.
- Six more kinds of terrain: `reef`, `seaice`, `taiga`, `underwater` (blue-green light, kelp, fish and bubbles), `moon` (craters under a black sky with the Earth in it) and `mars` (a butterscotch sky with two small moons).
- Two new settings: *Holidays in the scene* and *Weather and wildlife*, both on by default (`commit-hike settings --festive on|off --ambient on|off`). *Less motion* keeps the decorations but stops everything that moves.
- Fourteen new kinds of stops, each with its own map symbol, passport stamp and landmark in the scene: `church`, `temple`, `monastery`, `windmill`, `waterfall`, `shrine`, `statue`, `gate`, `mine`, `lair` (a monster's den with eyes in the dark), `battlefield`, `wreck`, `oasis` and `inn`.
- New kinds of achievements for route authors: walk a distance through one terrain (`biome`), walk through several terrains (`biomes`), reach every stop of a kind or a number of them (`kind`), commit at night (`night`), early in the morning (`early`), at weekends (`weekend`), or many times in one day (`day_commits`). See docs/routes.md.
- The built-in routes got new achievements in all five languages (all summits, all lakes, every col of the Tour du Mont Blanc, the Meseta, the cathedrals of Burgos and León, a thousand kilometres of Sahara sand, the salt road of the Seven Lighthouses, a molfar's hour at night…), more varied terrain (vineyards of La Rioja and El Bierzo, an enchanted beech wood on the Molfar's Path, salt flats, heath and birch woods on the way to the Seven Lighthouses), new stops on the Camino Francés (Alto del Perdón, the wine fountain of Irache, San Juan de Ortega, the convent of San Antón, Monte do Gozo) and the Tour du Mont Blanc (Rifugio Bonatti), and the stops that are churches, monasteries, shrines, statues or oases now look like them. Routes without pictures along the way got some.

### Changed
- Routes that use the new terrain, kinds of stops or achievements need this version: older plugins can't load them. The site gives older plugins a copy with the nearest older terrain and stops instead (a jungle becomes a forest, a city a village, an inn a hut) and without the new kinds of achievements, so its routes still install everywhere.

## [1.0.0] - 2026-10-06

### Added
- Routes from the site: find routes other walkers made on [commit-hike.dev](https://commit-hike.dev) right in the IDE. The trail view's 🌐 *Routes from the site* (also in the ⋯ menu, in *Choose a trail* and as a command) searches the catalogue with filters and pages and shows covers, authors, lengths, stops, ascents, languages, ratings and tags. *Install* puts a route among yours after the same checks as an import; *Update to version N* appears when its author publishes a new one; *Walk it now* starts it, asking (as when choosing a trail) whether to count the commits you already made. The covers come through the core as pictures, so the trail view itself still never goes online. A route of your own with the same id is replaced only after you confirm; built-in routes never are. In Neovim: `:CommitHike find [text]` and `:CommitHike install {id}`; in the terminal: `commit-hike site routes|install` (docs/terminal.md).
- Shared postcards link to [commit-hike.dev](https://commit-hike.dev) instead of the GitHub repository.
- Links to [commit-hike.dev](https://commit-hike.dev) in the ⋯ menu and on the settings page; it's the home page on both marketplaces.

### Changed
- *Create a Route Template…* is now *Create a Route on the Site…*: it opens the route editor on commit-hike.dev, which draws routes on a map or a picture, loads GPX tracks and checks them before publishing. Hand-written packs still start from `commit-hike route template` and come in with *Import a Route or Map…*.
- Commit Hike goes online for the first time, and only for this: the routes site is contacted when you open *Routes from the site* or install a route, to read its public catalogue and download route packs. Nothing about you is sent, and everything else still stays on your computer. Offline, the view says the site can't be reached. The READMEs and the marketplace descriptions say so.

## [0.7.0] - 2026-10-04

### Added
- Share where you are: the ↗ Share menu under the hike and on the year postcard posts to X, Bluesky, Mastodon (your own server), Threads, LinkedIn, Facebook, Telegram or Reddit with a ready text in your language. The networks' sharing pages don't take pictures, so the postcard goes to your clipboard first, ready to paste into the post. The menu also saves the postcard, copies it or copies the text. The plugins open only these networks' sharing pages.
- Commit Hike in the terminal: the core installs with one command (`curl … /scripts/install.sh | sh`, or `install.ps1` on Windows) from GitHub Releases, checked against the release's checksums. `commit-hike prompt` prints one line such as "🥾 16,0 км · Озеро Несамовите" for starship, bash, zsh or fish, and counts new commits by itself, so the shell is enough without an IDE. See docs/terminal.md.
- A Neovim plugin (plugins/neovim): the same line in your status line (lualine or plain), updated within a second of any commit, and `:CommitHike` to see where you are, scan, choose a trail, the difficulty or the language. In five languages, with `:checkhealth commit-hike` and `:help commit-hike`. It's published with every release as its own repository, [commit-hike.nvim](https://github.com/Shchusia/commit-hike.nvim), so it installs like any plugin: `{ "Shchusia/commit-hike.nvim", version = "*", opts = {} }` in lazy.nvim. The READMEs in all five languages show how.
- Zed: its extension API can't show anything in the status bar or a panel yet, so there is no Zed extension; the starship line works in Zed's terminal and a task shows it on demand (docs/zed.md).
- The core's binaries for Linux, macOS and Windows (x64 and Arm) are published to GitHub Releases for every version tag.
- A team goal: pick a route in the Team tab and the whole team walks it together, everyone's commits since the start adding up, with each person's part, the next stop, the team's pace and the days left. Only the route and the start are saved; the distance is counted from git history, so teammates who pick the same goal see the same numbers. `commit-hike project goal --route ID` / `goal-off` from the command line.
- The team's week in the Team tab: the distance since Monday and how it compares with last week, commits, days with commits, the best day and everyone's part.
- The README in Polish, German and Spanish too, and new screenshots in all five languages, including the Share menu. `task screenshots` makes them from the real panel, so they can be remade after any change.
- The marketplace pages (VS Code / Open VSX and JetBrains) describe all ten routes, sharing, the terminal and the five languages, and link to the README in each language.

### Changed
- The ✉ Postcard buttons became the ↗ Share menu; saving the postcard is its first item.
- The GitHub badge writes the distance like the panel: in metres below 1 km ("640 m", not "0.6 km").

### Fixed
- The READMEs in Ukrainian, Polish, German and Spanish moved to `docs/`; their links, the marketplace pages' links to them and `task version:set` follow.
- `task release:check` refused a release with new screenshots until they were on origin/master, which they can't be before the release commit is pushed. It now lists them as still to push; the publish tasks (`ovsx:publish`, `vscode:publish`, `jetbrains:publish`) fetch master and refuse to publish while they're missing there. Images in the JetBrains description are checked too.
- The GitHub badge used a decimal point in Polish, German and Spanish ("34.8 km"); it uses the comma now, like the panel.
- `task` failed on computers without PyCharm (CI machines included): looking for PyCharm broke every task.
- Editor warnings in the panel (unresolved host colours, fonts without a generic family, unused code) and in the READMEs.

## [0.6.0] - 2026-10-04

### Added
- Polish, German and Spanish: the trail panel, both plugins (menus, dialogs, notifications, the status bar), the command titles in VS Code, and the texts of all ten built-in routes and both series: stops, stories, facts and achievements. Pick a language in Settings → Language, or follow the IDE.
- Distances use a decimal comma in Ukrainian, Polish, German and Spanish, and whole numbers follow each language's rules: 1,925 m · 1 925 м · 1.925 m · 1925 m.

### Fixed
- The four routes added in 0.5.0 (Svydovets, Gorgany, Tour du Mont Blanc, Camino) had their achievement texts mixed up: English descriptions in Ukrainian and Ukrainian names in English. A new check keeps every text in its own script.
- Altitudes in German read like decimals ("1,925 m"): numbers used English grouping in every language but Ukrainian.

## [0.5.0] - 2026-10-04

### Added
- Seasons follow the calendar, flipped south of the equator: snow covers the ground and the grass in winter (not deserts or beaches), meadows and fields turn golden in autumn, blossom comes in spring.
- A camp on days without commits: a tent and a fire next to your hiker, warmer at night. On a day off it's a rest, not a stop.
- Four new routes on real geography: the Svydovets ridge (34 km) and the Popadia ring in the Gorgany (41 km) in the Ukrainian Carpathians, the Tour du Mont Blanc through France, Italy and Switzerland (170 km), and the Camino Francés to Santiago de Compostela (772 km). Each has its own stops, story, facts and achievements, in English and Ukrainian.
- Route series: finish a route and the plugin offers the next one, in the panel and in the notification. The Carpathians: Chornohora → Svydovets → Gorgany. The long ways: Tour du Mont Blanc → Camino Francés.
- The hiker's passport (Places → Passport): a dated stamp for every stop you reach, on every trail, including the ones you've left for another. Trails you switched away from before this version aren't in it.

### Changed
- JetBrains plugin: the logic behind the settings, backups, routes, the hiker, the language, the team and the notifications moved out of the IDE glue into tested code; the plugin's coverage counts that logic, not the Swing dialogs and menu actions.

### Fixed
- JetBrains: a message from the panel with a field of the wrong type was dropped silently instead of throwing in the browser callback.
- The ascent lines between stops on the Places tab picked up the settings page's button layout.

## [0.4.0] - 2026-10-02

### Added
- Browser tests for the trail panel (Playwright), run by `task check` and in CI: tabs, map and zoom, the charts, the year, settings, postcards, motion and contrast. `task check` ends with a coverage table for the core, the panel, the VS Code extension and the JetBrains plugin.
- "Copy a report for the developer" in the settings: versions, your IDE and recent errors (the panel's too), without your name, e-mail, projects or code, ready to paste into a GitHub issue.
- A badge for your GitHub profile: Stats → *Badge for your GitHub profile…* saves an SVG like "🥾 Commit Hike | 342 km · Chornohora Ridge" and copies the Markdown to show it.
- A year postcard: the year's totals and the whole activity calendar on one 1200×630 picture, from the year on the Stats tab.

### Changed
- The panel tests use a Chrome or Chromium already on the computer when there is one, and download Playwright's at most once, never waiting for it forever.
- The IntelliJ Platform Gradle plugin is 2.11.0 (from 2.5.0), the newest that runs on Gradle 8; 2.12 and later need Gradle 9.

### Fixed
- "No commits in the last two weeks yet" showed only when there was no history at all; it now shows after two quiet weeks.
- The map no longer logs an error when you switch tabs quickly.

## [0.3.2] - 2026-10-01

### Fixed
- Team: your own row shows the same distance and commits as your trail. It used to recount them from git, which could give much more: older commits at today's pace, `.mailmap` aliases and a daily limit per repository.

## [0.3.1] - 2026-10-01

### Fixed
- JetBrains: no more use of API the platform plans to remove (`BrowserUtil.browse(File)`) or keeps internal (`PluginManagerCore.getPlugin`).

## [0.3.0] - 2026-10-01

### Added
- Your year on the trail, in the Stats tab: an activity calendar for each year with the distance, commits, active days, best day and longest streak. Switch between years with ‹ ›; hover a day to see its distance and commits.
- Days off: pick weekdays off (Tools → Commit Hike → Days Off…, or the *Days Off…* command in VS Code). A day off without commits doesn't break the streak; one with commits still counts. The Stats tab shows them next to the streak.
- Export and import your progress (settings, counted commits, achievements, hiker icon and your routes) as one file, to move to another computer or keep a backup. Commits are never counted twice after a restore, and importing over existing progress asks first.
- The last-14-days chart also shows how many commits each day had.
- Postcards: the ✉ Postcard button under the hike scene saves a 1200×630 picture of where you are — the real scene with your hiker, the last stop, the route, the day, the distance and your altitude — ready to share.
- Less motion: when the system asks for reduced motion, every animation in the panel is off, including animated scenes in route packs.
- More contrast: with a high-contrast theme in VS Code, or when the system asks for more contrast, the panel uses solid text, visible outlines and stronger focus marks.
- A settings page in the panel, the same in every IDE: language, difficulty, days off, notifications, less motion, more contrast, your hiker and backups. Open it from ⋯ in the panel or with Tools → Commit Hike → Settings… (*Commit Hike: Settings…* in VS Code).
- Notifications: all, only milestones (stops, achievements, the finish) or off. Less motion and more contrast can follow the system or be on or off. These choices are shared by every IDE on the computer and travel with backups.

### Changed
- Tabs take less room, so all five fit in a narrower panel.
- Stats: hover, tap or focus a day in the last-14-days chart to see its date and exact distance. Works for days without commits too, and with the keyboard (Tab, ← →). Before, the values hid in a browser tooltip that JetBrains IDEs never show.

## [0.2.3] - 2026-10-01

### Fixed
- JetBrains IDEs 2026.2 (GoLand, IntelliJ IDEA, PhpStorm, WebStorm, Rider…): the trail window failed to open with `NoClassDefFoundError: JBCefApp`. Since 2026.2 the embedded browser is a separate bundled plugin, and Commit Hike now declares it; older IDEs are unaffected. If "Web Browser (JCEF)" is disabled, the window explains that instead of failing.

## [0.2.2] - 2026-09-29

### Fixed
- `task release:check` refused to release from any branch but `master`: it wanted the README screenshots to point to the current branch, which is deleted after the merge. Now they must point to the default branch (`BRANCH` in `release.env`, `master` by default), and if the checkout knows `origin/master`, each picture must already be there.
- Extras: Frodo's and Bilbo's journeys no longer walk a made-up winding trail on the map. Both carry a schematic map of Middle-earth drawn for this project and a path along the real road, with every stop pinned to its place. Bilbo comes home a different way than he went: round the north of Mirkwood to Beorn's, then over the High Pass. Re-import them with `task routes:install-extras`.

## [0.2.1] - 2026-09-29

### Fixed
- Screenshots on the Open VSX and Visual Studio Marketplace pages: they pointed to a branch that doesn't exist.
- `task release:check` now makes sure every picture on the marketplace page points to this repository and branch and exists.
- JetBrains: the map drew a made-up winding path instead of the real GPS track of Chornohora Ridge and Tongariro. The trail panel now gets the core's answer untouched, so new route data can't get lost on the way again.
- A JetBrains plugin test failed between 00:00 and 06:00 UTC because it expected the journey to start today.
- The Seven Lighthouses: every lighthouse stands on the coast of its map again, the pass sits between the peaks and the oasis among the dunes.

### Added
- Stops can be pinned to a drawn map with `x`/`y`, like `lat`/`lon` on real tracks.
- `"loop": true` for round-trip routes: the map draws them coming back to the start.

## [0.2.0] - 2026-09-28

### Added
- A request to rate Commit Hike, shown only to people who really use it: a week after install, after commits on at least 3 days, right after a commit that moved you along. It opens the right catalog for your editor: JetBrains Marketplace in JetBrains IDEs, Open VSX in VS Code, VSCodium, Cursor and Windsurf. "Rate it" or "Don't ask again" end it for good; "Later" asks again in a week, at most three times.
- `task routes:install-extras` imports the personal routes from `extras/routes` into your own Commit Hike data, so they work with the plugin installed from a marketplace too.

## [0.1.1] - 2026-09-28

### Fixed
- JetBrains: dialogs no longer use `SimpleListCellRenderer.create`, which the platform has scheduled for removal.

## [0.1.0] - 2026-09-28

### Added
- Commit Hike for JetBrains IDEs 2024.3+ and VS Code 1.85+: every commit moves you along a hiking trail.
- Hike view: a side-on scene with parallax mountains, a ground line that follows the route's elevation profile, weather and a sky that follows your clock. You can look back along the way you've walked; what lies ahead stays hidden.
- Map view: a topographic map of the whole trail with zoom and pan. Routes with a GPS track are drawn at real scale; the scale bar, symbols and labels behave like on a paper map at every zoom.
- Places and stats views: stops passed and ahead, daily distance for the last 14 days, streaks, climbing and achievements.
- Built-in routes: Chornohora Ridge and the Tongariro Alpine Crossing on their real tracks, Santiago's road from The Alchemist, The Molfar's Path, The Seven Lighthouses and a demo trail.
- Your own routes: create one from a template, then import it as a folder or a `.zip`. Route packs can bring pictures, small HTML scenes and their own map.
- Walk together: everyone who commits to a project on the same trail, with a leaderboard. Names come from git history and are never stored.
- Difficulty levels, tunnels, encounters, facts to discover and a custom hiker icon.
- English and Ukrainian, including route texts, notifications, dialogs and menus.
- Privacy by design: nothing is written to your repositories and nothing leaves your computer.