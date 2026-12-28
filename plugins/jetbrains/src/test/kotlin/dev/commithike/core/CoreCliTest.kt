package dev.commithike.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.File
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.Paths
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

class CoreCliTest {

    @Test
    fun binaryNamesMatchGoTargets() {
        assertEquals("commit-hike-windows-amd64.exe", CorePlatform.binaryName("Windows 11", "amd64"))
        assertEquals("commit-hike-darwin-arm64", CorePlatform.binaryName("Mac OS X", "aarch64"))
        assertEquals("commit-hike-darwin-amd64", CorePlatform.binaryName("Mac OS X", "x86_64"))
        assertEquals("commit-hike-linux-arm64", CorePlatform.binaryName("Linux", "arm64"))
        try {
            CorePlatform.binaryName("SunOS", "sparc")
            fail("expected an unsupported-platform error")
        } catch (e: CoreException) {
            assertTrue(e.message!!.contains("doesn't support"))
        }
    }

    @Test
    fun readsBuildInfo() {
        fun load(text: String?) = BuildInfo.load(text?.byteInputStream())
        assertEquals(BuildInfo("0.3.0", "prod"), load("version=0.3.0\nflavor=prod\n"))
        assertEquals(BuildInfo("0.3.0", "dev"), load("version=0.3.0\nflavor=dev\n"))
        assertEquals(BuildInfo("dev", "prod"), load(null)) // no resource, e.g. running from sources
        assertEquals(BuildInfo("dev", "prod"), load("flavor=weird\nversion=\n"))
        assertEquals("https://github.com/o/r", load("version=1\nrepo=https://github.com/o/r\n").repo)
    }

    @Test
    fun scrubsTheReport() {
        val raw = "open /home/denis/MyProjects/x failed for denis.s+git@mail.example.com and me@x.io; /home/denis again"
        assertEquals("open ~/MyProjects/x failed for <email> and <email>; ~ again", Report.scrub(raw, "/home/denis"))
        assertEquals("nothing personal", Report.scrub("nothing personal", null))
    }

    @Test
    fun formatsDistances() {
        assertEquals("42 m", formatDistance(42.4))
        assertEquals("8.4 km", formatDistance(8400.0))
        assertEquals("250 km", formatDistance(250_000.0))
    }

    @Test
    fun daysOffAndBackups() {
        val bin = coreBinary()
        val home = Files.createTempDirectory("ct-home-b")
        val cli = CoreCli(bin, extraEnv = mapOf("COMMIT_HIKE_HOME" to home.toString()))
        cli.init(listOf("me@x.io"), "all", fromHistory = true)
        assertEquals(listOf(0, 6), cli.restDays("sat,sun").days)
        assertEquals(listOf(0, 6), cli.status().raw!!.asJsonObject.getAsJsonArray("rest_days").map { it.asInt })
        assertEquals("milestones", cli.settings(notifications = "milestones").notifications)
        assertEquals("on", cli.settings(reduceMotion = "on").reduceMotion)
        assertEquals(Settings("on", "auto", "milestones"), cli.status().settings)
        assertEquals(Settings("on", "auto", "milestones", festive = "off", ambient = "off"), cli.settings(festive = "off", ambient = "off"))
        val badge = cli.badge()
        assertTrue(badge.svg.startsWith("<svg") && badge.fileName == "commit-hike-badge.svg")
        assertTrue(!cli.diagnosticsJson().contains("me@x.io"))

        val file = Files.createTempDirectory("ct-backup").resolve("backup.json").toString()
        assertEquals(file, cli.exportBackup(file).path)
        try {
            cli.importBackup(file, replace = false)
            fail("importing over existing progress needs replace")
        } catch (e: CoreException) {
            assertEquals("data_exists", e.code)
        }
        val fresh = CoreCli(bin, extraEnv = mapOf("COMMIT_HIKE_HOME" to Files.createTempDirectory("ct-home-c").toString()))
        fresh.importBackup(file, replace = false)
        assertEquals(listOf(0, 6), fresh.restDays().days)
    }

    @Test
    fun talksToTheRealCore() {
        val bin = coreBinary()
        val home = Files.createTempDirectory("ct-home")
        val repo = Files.createTempDirectory("ct-repo").toFile()
        git(repo, "init", "-q")
        File(repo, "a.kt").writeText("x\ny\nz\n")
        git(repo, "add", "-A")
        git(repo, "commit", "-qm", "c")

        val cli = CoreCli(bin, extraEnv = mapOf("COMMIT_HIKE_HOME" to home.toString()))

        try {
            cli.status()
            fail("expected not_initialized")
        } catch (e: CoreException) {
            assertTrue(e.notInitialized)
        }

        cli.init(listOf("me@x.io"), "all", fromHistory = true)
        val scan = cli.scan(repo.path)
        assertEquals(1, scan.newCommits)
        assertEquals(221.0, scan.addedM, 0.001) // 3 lines = 17 base points (45·log2(1 + 3/10)) × 13 (medium)
        assertEquals(221.0, scan.status().global!!.distanceM, 0.001)
        assertEquals("medium", scan.difficulty)
        assertEquals("Old Bridge", scan.global!!.nextWaypoint!!.name)
        // 221 m: past the 100 m "first steps" threshold and nothing else
        assertEquals(listOf("first-steps"), scan.events.orEmpty().mapNotNull { it.achievement?.id })
        assertEquals(8, scan.global!!.achievements!!.size) // the demo trail has 8, one of them hidden
        assertEquals(1, scan.global!!.achievements!!.count { it.unlockedAt != 0L })

        cli.lang = "uk"
        val st = cli.status(repo.path)
        assertEquals("uk", st.locale)
        assertEquals("Демо-стежка", st.global!!.route.name)

        val routes = cli.routes()
        val ridge = routes.first { it.id == "chornohora-ridge" }
        assertTrue(ridge.waypoints!!.isNotEmpty())
        val proj = cli.setJourney(Scope.PROJECT, ridge.id, fromHistory = true, repo = repo.path)
        assertEquals("Чорногірський хребет", proj.project!!.route.name)
        assertEquals(221.0, proj.project!!.distanceM, 0.001)

        try {
            cli.setJourney(Scope.GLOBAL, "atlantis", fromHistory = false)
            fail("expected unknown_route")
        } catch (e: CoreException) {
            assertEquals("unknown_route", e.code)
        }

        val notRepo = cli.scan(Files.createTempDirectory("ch-plain").toString())
        assertFalse(notRepo.tracked)

        // The panel gets the core's JSON untouched: the GPS track and stop coordinates
        // must reach it even though the widget doesn't need them.
        val raw = cli.status(repo.path).raw!!.asJsonObject
        val rawRoute = raw.getAsJsonObject("project").getAsJsonObject("route")
        assertTrue(rawRoute.getAsJsonArray("track").size() > 10)
        assertTrue(rawRoute.getAsJsonArray("waypoints").any { it.asJsonObject.has("lat") })

        // Map data and daily stats survive the round trip through the Kotlin models.
        val hoverla = proj.project!!.route.waypoints!!.first { it.id == "hoverla" }
        assertEquals("peak", hoverla.kind)
        assertEquals(2061.0, hoverla.elevationM, 0.001)
        assertTrue(proj.project!!.route.biomes!!.isNotEmpty())
        assertEquals(14, proj.project!!.daily!!.size)
        // Day 1 is the day of the first commit in the local calendar, as the core
        // counts days. Test commits are dated a few hours back, so early in the
        // morning that is already yesterday.
        val zone = ZoneId.systemDefault()
        val firstCommitAt = gitOut(repo, "log", "--reverse", "--format=%at").lines().first().trim().toLong()
        val firstCommitDay = Instant.ofEpochSecond(firstCommitAt).atZone(zone).toLocalDate()
        assertEquals(ChronoUnit.DAYS.between(firstCommitDay, LocalDate.now(zone)).toInt() + 1, proj.project!!.day)

        // Custom routes: template -> import -> remove.
        val work = Files.createTempDirectory("ch-routes").toString()
        val dir = cli.routeTemplate("my-trail", work)
        val imported = cli.importRoute(dir, replace = false)
        assertEquals("Моя стежка", imported.name)
        assertFalse(imported.builtin)
        try {
            cli.importRoute(dir, replace = false)
            fail("expected route_exists")
        } catch (e: CoreException) {
            assertEquals("route_exists", e.code)
        }
        cli.removeRoute("my-trail")

        // Hiker icon: the panel's default figure is itself a valid custom icon.
        assertFalse(cli.avatar().custom)
        val icon = Paths.get("..", "..", "ui", "panel", "hiker-default.png").toString()
        val av = cli.setAvatar(icon)
        assertTrue(av.custom && av.dataUrl!!.startsWith("data:image/png;base64,"))
        try {
            cli.setAvatar("$dir/route.json")
            fail("expected invalid_image")
        } catch (e: CoreException) {
            assertEquals("invalid_image", e.code)
        }
        cli.resetAvatar()
        assertFalse(cli.avatar().custom)
        assertTrue(cli.routes().none { it.id == "my-trail" })

        assertEquals(0, cli.verify(repo.path).removed)
        assertEquals(listOf("me@x.io"), cli.config().emails)

        // Elevation, facts and objects reach the Kotlin models.
        val ridgeRoute = proj.project!!.route
        assertEquals(2061.0, ridgeRoute.maxElevationM, 0.001)
        assertTrue(ridgeRoute.facts!!.isNotEmpty() && ridgeRoute.objects!!.isNotEmpty())
        assertEquals(1313.0, proj.project!!.elevationM!!, 5.0) // 221 m up the ridge: 1290 m + 221/2000 × 210 m

        // A rewrite (reset) is recounted when the previous HEAD is passed.
        val head = gitOut(repo, "rev-parse", "HEAD")
        File(repo, "b.kt").writeText("1\n2\n3\n")
        git(repo, "add", "-A")
        git(repo, "commit", "-qm", "d")
        cli.scan(repo.path)
        val after = gitOut(repo, "rev-parse", "HEAD")
        git(repo, "reset", "-q", "--hard", head)
        val rewritten = cli.scan(repo.path, prevHead = after)
        assertTrue(rewritten.rewritten)
        assertEquals(1, rewritten.removedCommits)

        // Team, language and route pictures.
        cli.setTeam(repo.path, true)
        assertTrue(cli.status(repo.path).team)
        val team = cli.team(repo.path)
        assertEquals(1, team.members!!.size)
        assertTrue(team.members!!.first().me)
        assertEquals("uk", cli.locale("uk").effective)
        assertEquals("", cli.locale("auto").locale)
        val assets = cli.routeAssets("seven-lighthouses")
        assertTrue(assets.images!!["assets/parchment-map.svg"]!!.startsWith("data:image/svg+xml;base64,"))
        assertTrue(assets.html!!.containsKey("assets/aurora.html"))

        // Difficulty, tunnels and encounters.
        // A new install counts its whole history by size: nothing to recount.
        assertTrue(cli.scoring().history)
        assertEquals(0L, cli.scoring().upgradedAt)
        try {
            cli.scoring("off")
            fail("expected invalid_argument")
        } catch (e: CoreException) {
            assertEquals("invalid_argument", e.code)
        }

        assertEquals("easy", cli.difficulty("easy").level)
        assertTrue(cli.difficulty().typicalDayM!!.getValue("easy") > cli.difficulty().typicalDayM!!.getValue("hard"))
        // Tunnels and encounters, from a fixture pack rather than shipped content.
        val tunnel = cli.importRoute(
            Paths.get("..", "..", "core", "internal", "app", "testdata", "routes", "tunnel-test").toString(),
            replace = true,
        )
        assertEquals(2, tunnel.underground!!.size)
        assertEquals(listOf(9.0, 23.5), tunnel.storyTime!!.map { it.hour })
        assertEquals(listOf("autumn", null), tunnel.storyTime.map { it.season })
        assertEquals(listOf(null, "fog"), tunnel.storyTime.map { it.weather })
    }

    @Test
    fun translationsAreComplete() {
        assertEquals(emptyMap<String, Set<String>>(), I18n.missing())
        assertEquals("en", I18n.languages.first())
        assertTrue("the catalog is generated from i18n/*.json: ${I18n.languages}", I18n.languages.size >= 6)
        assertEquals(emptyList<String>(), I18n.languages.filter { I18n.languageNames[it].isNullOrEmpty() })
        I18n.setLanguage("uk-UA")
        assertEquals("uk", I18n.lang)
        assertEquals("8,4 км", I18n.distance(8400.0))
        assertEquals("Сьогодні: 5 м", I18n.t("barToday", I18n.distance(5.0)))
        for ((tag, expected) in listOf("pl-PL" to "8,4 km", "de" to "8,4 km", "es" to "8,4 km", "cs-CZ" to "8,4 km")) {
            I18n.setLanguage(tag)
            assertEquals(tag.take(2), I18n.lang)
            assertEquals(expected, I18n.distance(8400.0))
        }
        I18n.setLanguage("fr") // not translated: English
        assertEquals("en", I18n.lang)
        assertEquals("8.4 km", I18n.distance(8400.0))
    }

    private fun coreBinary(): Path {
        System.getenv("COMMIT_HIKE_TEST_BINARY")?.let { return Paths.get(it) }
        val p = Paths.get("..", "..", "core", "dist", CorePlatform.binaryName())
        if (!Files.exists(p)) fail("Core binary not found at $p. Build it with `task core:dist`")
        p.toFile().setExecutable(true)
        return p
    }

    private fun gitOut(dir: File, vararg args: String): String {
        val p = ProcessBuilder(listOf("git", "-C", dir.path) + args).start()
        val out = p.inputStream.readBytes().toString(Charsets.UTF_8).trim()
        check(p.waitFor() == 0) { "git ${args.toList()}" }
        return out
    }

    // Every git call gets its own minute: commits made within one second
    // share a dedup key (author email + time) and would count as one.
    private var clock = System.currentTimeMillis() / 1000 - 6 * 3600

    private fun git(dir: File, vararg args: String) {
        val pb = ProcessBuilder(listOf("git", "-C", dir.path) + args).redirectErrorStream(true)
        clock += 60
        pb.environment().putAll(
            mapOf(
                "GIT_AUTHOR_NAME" to "T",
                "GIT_AUTHOR_EMAIL" to "me@x.io",
                "GIT_COMMITTER_NAME" to "T",
                "GIT_COMMITTER_EMAIL" to "me@x.io",
                "GIT_AUTHOR_DATE" to "@$clock +0000",
                "GIT_COMMITTER_DATE" to "@$clock +0000",
            ),
        )
        val p = pb.start()
        val out = p.inputStream.readBytes().toString(Charsets.UTF_8)
        check(p.waitFor() == 0) { "git ${args.toList()}: $out" }
    }
}
