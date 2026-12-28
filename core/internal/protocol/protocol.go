// Package protocol defines the JSON contract between the core and IDE
// plugins. It is the only package plugins need to know about.
//
// Every response is one envelope:
//
//	{"api": 1, "ok": true,  "data": {...}}
//	{"api": 1, "ok": false, "error": {"code": "not_initialized", "message": "..."}}
//
// Rules for evolving it: adding fields is fine at any time; renaming or
// removing a field, or changing its meaning, requires bumping Version.
package protocol

import "github.com/Shchusia/commit-hike/core/internal/render"

// Version of the envelope and all types below.
const Version = 1

// Error codes plugins can rely on. Messages are English and for logs only:
// plugins show their own translated text per code.
const (
	CodeNotInitialized  = "not_initialized"
	CodeInvalidArgument = "invalid_argument"
	CodeUnknownRoute    = "unknown_route"
	CodeNotARepo        = "not_a_repo"
	CodeBusy            = "busy"
	CodeInvalidRoute    = "invalid_route" // an imported route pack is broken; message says why
	CodeRouteExists     = "route_exists"
	CodeRouteInUse      = "route_in_use"
	CodeInvalidImage    = "invalid_image" // a hiker icon that isn't a usable PNG
	CodeInternal        = "internal"
	CodeDataExists      = "data_exists"      // importing a backup over existing progress without --replace
	CodeInvalidBackup   = "invalid_backup"   // not a Commit Hike backup, or a damaged one; message says why
	CodeSiteUnreachable = "site_unreachable" // the routes website can't be reached (offline, proxy, down)
)

// Envelope wraps every response the core prints.
type Envelope struct {
	API   int    `json:"api"`
	OK    bool   `json:"ok"`
	Data  any    `json:"data,omitempty"`
	Error *Error `json:"error,omitempty"`
}

// Error describes a failed command.
type Error struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// Config is the part of the user settings plugins may show.
type Config struct {
	Mode   string   `json:"mode"`
	Emails []string `json:"emails"`
	Locale string   `json:"locale,omitempty"`
}

// Waypoint is a named stop on a route, with translated texts.
type Waypoint struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Text       string   `json:"text,omitempty"`
	AtM        float64  `json:"at_m"`
	Kind       string   `json:"kind,omitempty"` // map symbol: peak, lake, bridge, hut…
	ElevationM float64  `json:"elevation_m,omitempty"`
	Lat        *float64 `json:"lat,omitempty"` // real position, on routes with a track
	Lon        *float64 `json:"lon,omitempty"`
	X          *float64 `json:"x,omitempty"` // position on the drawn map (0..1), on routes with a path
	Y          *float64 `json:"y,omitempty"`
}

// Biome is the terrain from AtM until the next biome.
type Biome struct {
	AtM  float64 `json:"at_m"`
	Type string  `json:"type"` // one of routes.BiomeTypes: forest, grove, meadow, fields, steppe, desert, rock, snow, tundra, water, swamp, coast, volcanic, village,
	// jungle, savanna, canyon, glacier, heath, bamboo, sakura, tropical, wasteland, enchanted, city, ruins… since 1.3.0 river, lake, sea and since 1.4.0 basalt, redsand, cloudforest, cavern, poppies, geothermal, prairie, mediterranean, darkwood
}

// TimeMark is the story's time of day from AtM until the next mark; a season or
// a weather holds until a later mark names another one.
type TimeMark struct {
	AtM     float64 `json:"at_m"`
	Hour    float64 `json:"hour"`              // 0..24, 21.5 is half past nine in the evening
	Season  string  `json:"season,omitempty"`  // spring, summer, autumn, winter
	Weather string  `json:"weather,omitempty"` // clear, cloudy, fog, rain, storm, snow, blizzard
}

// ProfilePoint is a known elevation along a route.
type ProfilePoint struct {
	AtM        float64 `json:"at_m"`
	ElevationM float64 `json:"elevation_m"`
}

// Fact is a short piece of knowledge tied to a place on the route, translated.
type Fact struct {
	ID   string  `json:"id"`
	AtM  float64 `json:"at_m"`
	Text string  `json:"text"`
}

// Object is a picture or static HTML standing at AtM. Front ends fade it in
// as the walker approaches and out once they have passed it. The file itself
// comes from `route assets`.
type Object struct {
	ID      string  `json:"id"`
	AtM     float64 `json:"at_m"`
	Asset   string  `json:"asset"` // key into RouteAssets.Images or RouteAssets.HTML
	HeightP float64 `json:"height_px"`
	LiftP   float64 `json:"lift_px,omitempty"`
	OffsetM float64 `json:"offset_m,omitempty"`
	FadeM   float64 `json:"fade_m"`
	Layer   string  `json:"layer"` // trail | far
	Caption string  `json:"caption,omitempty"`
}

// RouteAssets holds a route's pictures as data URLs and its HTML snippets as
// text. HTML is static: front ends must strip scripts and event handlers.
type RouteAssets struct {
	ID     string            `json:"id"`
	Images map[string]string `json:"images"`
	HTML   map[string]string `json:"html"`
}

// Day is the distance walked on one day (the user's local calendar day).
type Day struct {
	Date    string  `json:"date"` // YYYY-MM-DD
	M       float64 `json:"m"`
	Commits int     `json:"commits,omitempty"`
}

// Story is a piece of narration between waypoints.
type Story struct {
	ID   string  `json:"id"`
	Text string  `json:"text"`
	AtM  float64 `json:"at_m"`
}

// Achievement is a goal on a route, locked or unlocked.
type Achievement struct {
	ID          string `json:"id"`
	Name        string `json:"name,omitempty"`        // empty while a hidden one is locked
	Description string `json:"description,omitempty"` // same
	Hidden      bool   `json:"hidden,omitempty"`
	UnlockedAt  int64  `json:"unlocked_at,omitempty"` // unix seconds; 0 = locked
}

// Route describes a trail and its waypoints, translated.
type Route struct {
	ID           string     `json:"id"`
	Name         string     `json:"name"`
	Description  string     `json:"description"`
	LengthM      float64    `json:"length_m"`
	Locales      []string   `json:"locales"`
	Builtin      bool       `json:"builtin"`
	Waypoints    []Waypoint `json:"waypoints"`
	Biomes       []Biome    `json:"biomes,omitempty"`
	Achievements int        `json:"achievements"` // how many there are

	Profile       []ProfilePoint `json:"profile,omitempty"` // waypoint heights + extra points, sorted
	AscentM       float64        `json:"ascent_m,omitempty"`
	MinElevationM float64        `json:"min_elevation_m,omitempty"`
	MaxElevationM float64        `json:"max_elevation_m,omitempty"`
	Facts         []Fact         `json:"facts,omitempty"`
	Objects       []Object       `json:"objects,omitempty"`
	Path          [][2]float64   `json:"path,omitempty"`      // hand-drawn trail shape, points in 0..1
	Track         [][2]float64   `json:"track,omitempty"`     // real trail, [latitude, longitude] points; maps draw it to scale
	Loop          bool           `json:"loop,omitempty"`      // round trip: the finish is back at the start
	MapImage      string         `json:"map_image,omitempty"` // asset drawn under the path on the map
	Underground   []Span         `json:"underground,omitempty"`
	StoryTime     []TimeMark     `json:"story_time,omitempty"` // absent: the scene follows the device's clock
	Dangers       []Danger       `json:"dangers,omitempty"`
}

// Span is a stretch of a route.
type Span struct {
	FromM float64 `json:"from_m"`
	ToM   float64 `json:"to_m"`
}

// Danger is an encounter or threat on the route, translated.
type Danger struct {
	ID   string  `json:"id"`
	AtM  float64 `json:"at_m"`
	Text string  `json:"text"`
}

// Journey is progress along one route: the global one or a project's own.
type Journey struct {
	Scope        string        `json:"scope"`                // "global" | "project"
	NextRoute    *NextRoute    `json:"next_route,omitempty"` // the next route of this route's series
	Route        Route         `json:"route"`
	DistanceM    float64       `json:"distance_m"`
	Percent      float64       `json:"percent"`
	Finished     bool          `json:"finished"`
	LastWaypoint *Waypoint     `json:"last_waypoint,omitempty"`
	NextWaypoint *Waypoint     `json:"next_waypoint,omitempty"`
	ToNextM      float64       `json:"to_next_m,omitempty"`
	Story        *Story        `json:"story,omitempty"` // latest story beat passed
	Achievements []Achievement `json:"achievements"`
	Commits      int           `json:"commits"`
	StreakDays   int           `json:"streak_days"`
	Daily        []Day         `json:"daily"` // last 14 days, oldest first, today last
	Day          int           `json:"day"`   // day of the journey: 1 on the day it started

	ElevationM    *float64 `json:"elevation_m,omitempty"`     // where the walker stands; absent without a profile
	AscentM       float64  `json:"ascent_m,omitempty"`        // climbed so far on this journey
	MaxElevationM float64  `json:"max_elevation_m,omitempty"` // highest point reached so far
	ToNextClimbM  float64  `json:"to_next_climb_m,omitempty"` // climb left until the next stop
	Underground   bool     `json:"underground,omitempty"`     // the walker is in a tunnel right now
}

// Avatar is the hiker icon: a custom PNG as a data URL, or empty for the default.
type Avatar struct {
	Custom  bool   `json:"custom"`
	DataURL string `json:"data_url,omitempty"`
}

// Status is the full picture for the current project.
type Status struct {
	Tracked bool   `json:"tracked"`
	Reason  string `json:"reason,omitempty"` // English, for logs
	// ReasonCode says why a project isn't tracked: not_a_repo | not_enabled.
	ReasonCode string `json:"reason_code,omitempty"`
	// Team is true when the user turned on teammates for this project.
	Team bool `json:"team,omitempty"`
	// Difficulty is easy | medium | hard; TypicalDayM is how far a typical
	// day of commits (≈6 of ~60 lines) goes at that level.
	Difficulty  string   `json:"difficulty,omitempty"`
	TypicalDayM float64  `json:"typical_day_m,omitempty"`
	Locale      string   `json:"locale"` // language actually used for texts
	Global      *Journey `json:"global,omitempty"`
	Project     *Journey `json:"project,omitempty"`
	TodayM      float64  `json:"today_m"`
	TotalM      float64  `json:"total_m"`
	// History is every day with counted commits, all time, oldest first: the
	// activity calendar and the year in review are drawn from it.
	History []Day `json:"history,omitempty"`
	// RestDays are the weekdays off (0 = Sunday … 6 = Saturday).
	RestDays []int `json:"rest_days,omitempty"`
	// Settings are the panel and notification choices.
	Settings Settings `json:"settings"`
	// Passport is every stop reached on every journey, current and past, oldest first.
	Passport []Stamp `json:"passport,omitempty"`
	// RouteStops is how many stops each route in the passport has, for "7 of 12".
	RouteStops map[string]int `json:"route_stops,omitempty"`
}

// Settings answers `settings` and is part of every status.
type Settings struct {
	ReduceMotion  string `json:"reduce_motion"` // auto | on | off
	HighContrast  string `json:"high_contrast"` // auto | on | off
	Notifications string `json:"notifications"` // all | milestones | off
	Festive       string `json:"festive"`       // on | off: holidays in the scene
	Ambient       string `json:"ambient"`       // on | off: weather and wildlife in the scene
}

// RestDaysInfo answers `rest-days`.
type RestDaysInfo struct {
	Days []int `json:"days"` // 0 = Sunday … 6 = Saturday
}

// Event types reported by scan.
const (
	EventWaypoint    = "waypoint"
	EventStory       = "story"
	EventAchievement = "achievement"
	EventFinished    = "finished"
	EventFact        = "fact"
	EventDanger      = "danger"
)

// Reason codes for an untracked project.
const (
	ReasonNotARepo   = "not_a_repo"
	ReasonNotEnabled = "not_enabled"
)

// Event is something that happened during a scan, for notifications.
type Event struct {
	Type        string       `json:"type"`
	Journey     string       `json:"journey"` // "global" | "project"
	Waypoint    *Waypoint    `json:"waypoint,omitempty"`
	Story       *Story       `json:"story,omitempty"`
	Achievement *Achievement `json:"achievement,omitempty"`
	Fact        *Fact        `json:"fact,omitempty"`
	Danger      *Danger      `json:"danger,omitempty"`
}

// ScanResult is Status plus what the scan changed.
type ScanResult struct {
	Status
	NewCommits     int     `json:"new_commits"`
	UpdatedCommits int     `json:"updated_commits"`
	RemovedCommits int     `json:"removed_commits,omitempty"` // gone from history (squash, rebase, reset)
	Rewritten      bool    `json:"rewritten,omitempty"`       // history was rewritten and recounted in full
	AddedM         float64 `json:"added_m"`
	Events         []Event `json:"events,omitempty"`
}

// Scoring says which rules count the commits (command `scoring`).
type Scoring struct {
	// From: commits from then on follow the volume rules (1.2.0), older ones
	// keep the per-commit rules with the daily cap they were counted with.
	From int64 `json:"from"`
	// History: the volume rules count the whole history.
	History bool `json:"history"`
	// UpgradedAt is when this install moved to the volume rules; 0 when it
	// started with them, and then the whole history is counted by them anyway.
	UpgradedAt int64 `json:"upgraded_at,omitempty"`
	// TotalM is the distance by the rules now in force; PreviousM what it was
	// before this command changed them.
	TotalM    float64 `json:"total_m"`
	PreviousM float64 `json:"previous_m"`
	// Verified: with --repo, how re-reading that project from git changed it.
	Verified *VerifyResult `json:"verified,omitempty"`
}

// VerifyResult reports how a recount changed the stored data.
type VerifyResult struct {
	Added   int `json:"added"`
	Updated int `json:"updated"`
	Removed int `json:"removed"`
}

// Render holds a drawn journey: SVG markup or a scene to draw yourself.
type Render struct {
	Format string        `json:"format"` // "svg" | "scene"
	SVG    string        `json:"svg,omitempty"`
	Scene  *render.Scene `json:"scene,omitempty"`
}

// Member is one person on the team view of a project.
type Member struct {
	ID           string   `json:"id"` // stable per machine, for colors; not an email
	Name         string   `json:"name"`
	Me           bool     `json:"me,omitempty"`
	DistanceM    float64  `json:"distance_m"`
	Percent      float64  `json:"percent"`
	Finished     bool     `json:"finished,omitempty"`
	Commits      int      `json:"commits"`
	TodayM       float64  `json:"today_m"`
	LastCommitAt int64    `json:"last_commit_at"`
	ElevationM   *float64 `json:"elevation_m,omitempty"`
}

// Team places everyone who commits to a project on the same route. It is
// computed from git history on demand and never stored.
type Team struct {
	Scope   string   `json:"scope"` // the journey whose route is used: project, else global
	RouteID string   `json:"route_id"`
	LengthM float64  `json:"length_m"`
	Members []Member `json:"members"`          // furthest first
	Hidden  int      `json:"hidden,omitempty"` // people beyond the list limit
	// Week is this calendar week (Monday to Sunday, the user's time zone).
	Week TeamWeek `json:"week"`
	// Goal is the route the team walks together, when one is set.
	Goal *TeamGoal `json:"goal,omitempty"`
	// Routes to choose a goal from, translated.
	Routes []RouteChoice `json:"routes"`
}

// TeamWeek sums up the team's week. Everyone, the user included, is counted
// from git history with the same rules, so the numbers match on every
// teammate's computer.
type TeamWeek struct {
	From        string       `json:"from"` // YYYY-MM-DD, a Monday
	To          string       `json:"to"`   // the Sunday
	TotalM      float64      `json:"total_m"`
	Commits     int          `json:"commits"`
	ActiveDays  int          `json:"active_days"` // days anyone committed
	PrevTotalM  float64      `json:"prev_total_m"`
	BestDay     string       `json:"best_day,omitempty"` // the team's best day this week
	BestDayM    float64      `json:"best_day_m,omitempty"`
	Members     []WeekMember `json:"members"` // most distance first; only people who committed this week
	Hidden      int          `json:"hidden,omitempty"`
	DaysElapsed int          `json:"days_elapsed"` // 1 on Monday … 7 on Sunday
}

// WeekMember is one person's week.
type WeekMember struct {
	ID         string  `json:"id"`
	Name       string  `json:"name"`
	Me         bool    `json:"me,omitempty"`
	DistanceM  float64 `json:"distance_m"`
	Commits    int     `json:"commits"`
	ActiveDays int     `json:"active_days"`
}

// TeamGoal is a route the team walks together: everyone's distance since
// the goal was set adds up.
type TeamGoal struct {
	RouteID      string       `json:"route_id"`
	RouteName    string       `json:"route_name"`
	LengthM      float64      `json:"length_m"`
	Since        int64        `json:"since"`
	DistanceM    float64      `json:"distance_m"`
	Percent      float64      `json:"percent"`
	Finished     bool         `json:"finished,omitempty"`
	LastWaypoint *Waypoint    `json:"last_waypoint,omitempty"`
	NextWaypoint *Waypoint    `json:"next_waypoint,omitempty"`
	ToNextM      float64      `json:"to_next_m,omitempty"`
	PaceM        float64      `json:"pace_m"`              // the team's meters per day over the last 14 days
	DaysLeft     int          `json:"days_left,omitempty"` // at that pace; 0 when finished or no pace yet
	Members      []GoalMember `json:"members"`             // who walked how much of it, most first
}

// GoalMember is one person's part of a team goal.
type GoalMember struct {
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	Me        bool    `json:"me,omitempty"`
	DistanceM float64 `json:"distance_m"`
}

// RouteChoice is a route to choose as a team goal.
type RouteChoice struct {
	ID      string  `json:"id"`
	Name    string  `json:"name"`
	LengthM float64 `json:"length_m"`
}

// LocaleInfo is the language setting.
type LocaleInfo struct {
	Locale    string   `json:"locale"`    // fixed language, "" = follow the IDE
	Effective string   `json:"effective"` // what texts are shown in right now
	Available []string `json:"available"` // languages route texts exist in
}

// DifficultyInfo is the difficulty setting.
type DifficultyInfo struct {
	Level       string             `json:"level"`
	Levels      []string           `json:"levels"`
	TypicalDayM map[string]float64 `json:"typical_day_m"` // per level
}

// BackupResult answers `backup export` and `backup import`.
type BackupResult struct {
	Path      string `json:"path"`
	CreatedAt int64  `json:"created_at"` // when the backup was made, unix seconds
	Commits   int    `json:"commits"`    // counted commits it holds
	Routes    int    `json:"routes"`     // user route files it holds
	Avatar    bool   `json:"avatar"`     // a custom hiker icon is included
}

// Diagnostics answers `diagnostics`: what a bug report needs, nothing personal
// (no e-mail addresses, paths, project or repository names).
type Diagnostics struct {
	CoreVersion string           `json:"core_version"`
	OS          string           `json:"os"`
	Arch        string           `json:"arch"`
	GoVersion   string           `json:"go_version"`
	Initialized bool             `json:"initialized"`
	Emails      int              `json:"emails,omitempty"` // how many, not which
	Mode        string           `json:"mode,omitempty"`
	Locale      string           `json:"locale,omitempty"`
	Difficulty  string           `json:"difficulty,omitempty"`
	RestDays    []int            `json:"rest_days,omitempty"`
	Settings    *Settings        `json:"settings,omitempty"`
	Commits     int              `json:"commits"`
	Projects    int              `json:"projects"`
	UserRoutes  []string         `json:"user_routes,omitempty"`
	Journeys    []DiagnosticTrip `json:"journeys,omitempty"`
	AvatarSet   bool             `json:"avatar_set"`
}

// DiagnosticTrip is one journey in a diagnostics report.
type DiagnosticTrip struct {
	Scope     string  `json:"scope"`
	RouteID   string  `json:"route_id"`
	DistanceM float64 `json:"distance_m"`
}

// BadgeResult answers `badge`: an SVG for a README, e.g. a GitHub profile.
type BadgeResult struct {
	SVG      string `json:"svg"`
	FileName string `json:"file_name"`
	Markdown string `json:"markdown"` // how to show it in a README next to the file
}

// Stamp is a stop in the hiker's passport: the first time a journey reached it.
type Stamp struct {
	RouteID    string  `json:"route_id"`
	RouteName  string  `json:"route_name"`
	WaypointID string  `json:"waypoint_id"`
	Name       string  `json:"name"`
	Kind       string  `json:"kind,omitempty"`
	ElevationM float64 `json:"elevation_m,omitempty"`
	ReachedAt  int64   `json:"reached_at"` // unix seconds: the commit that got there
}

// NextRoute is the route after the current one in its series.
type NextRoute struct {
	ID         string  `json:"id"`
	Name       string  `json:"name"`
	LengthM    float64 `json:"length_m"`
	SeriesID   string  `json:"series_id"`
	SeriesName string  `json:"series_name"`
}

// SitePage is a page of the routes website's catalogue (commit-hike site routes).
type SitePage struct {
	Site   string      `json:"site"` // the website's address
	Total  int         `json:"total"`
	Page   int         `json:"page"`
	Pages  int         `json:"pages"`
	Routes []SiteRoute `json:"routes"`
}

// SiteRoute is a route on the website, and whether it's installed here.
type SiteRoute struct {
	ID               string   `json:"id"`
	Title            string   `json:"title"`
	Author           string   `json:"author"`
	LengthM          float64  `json:"length_m"`
	Stops            int      `json:"stops"`
	AscentM          float64  `json:"ascent_m"`
	Real             bool     `json:"real"`
	GPS              bool     `json:"gps"`
	Languages        []string `json:"languages"`
	Tags             []string `json:"tags"`
	Downloads        int      `json:"downloads"`
	Rating           float64  `json:"rating"`
	Ratings          int      `json:"ratings"`
	Version          int      `json:"version"`
	Cover            string   `json:"cover,omitempty"`
	Page             string   `json:"page"`
	Installed        string   `json:"installed,omitempty"` // "" | site | local (the user's own route, same id) | builtin
	InstalledVersion int      `json:"installed_version,omitempty"`
	Update           bool     `json:"update,omitempty"` // installed from the site, and the site has a newer version
}

// SiteInstalled is a route just installed from the website.
type SiteInstalled struct {
	Route   Route  `json:"route"`
	Version int    `json:"version"`
	Page    string `json:"page"`
}
