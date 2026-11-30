// Full-UI translation dictionary (Ticket 022, TimTracker-Starter repo) —
// closes the gap lib/domain/language.ts's former SCOPE NOTE documented:
// the language PREFERENCE (Ticket 018, Phase 1e) already resolved to a
// concrete "de" | "en" code and drove <html lang> plus Intl-based date
// formatting, but none of the actual UI text followed it. This file is
// that missing piece: a small, own key-value mapping (no next-intl or
// similar — same "no unnecessary dependency" call this repo already made
// for CSV/PDF export, see lib/format.ts's formatHistoryCsv and
// lib/pdf/history-export-document.tsx) analogous in spirit to
// Resources/Localizable.xcstrings on the native side.
//
// Shape: instead of a flat `Record<string, {de,en}>` looked up by a
// string key (which xcstrings uses, but which loses autocomplete and
// invites typo'd/duplicate keys in plain TS), every string is a
// `Translated` object exported directly from a per-feature namespace
// const, e.g. `nav.today`, `projects.editButton`. Call sites do
// `t(lang, nav.today)` — the object reference itself IS the lookup key,
// so a typo is a compile error, not a silent fallback. Same "lightweight
// own mapping" spirit the ticket asked for, adapted to what TypeScript
// makes easiest to keep correct.
//
// Terminology consistency (ticket AK): English wording for concepts that
// already have an established native-app translation (Resources/
// Localizable.xcstrings in TimTracker-Starter) reuses that exact English
// text — e.g. "Automatikzeit" -> "Automatic time", "Abo verwalten" ->
// "Manage Subscription", "Projektzeit" -> "Project time" — so a user of
// both the web dashboard and the native app never sees the same concept
// named two different ways. German strings are IDENTICAL to what already
// shipped (copied verbatim from each component) — this ticket adds
// English, it does not rewrite existing German copy.
export type Lang = "de" | "en";

export interface Translated {
  de: string;
  en: string;
}

// The one lookup function every call site uses. `entry` is a plain
// {de,en} object (usually one of the named consts below, occasionally
// returned ad hoc by one of the interpolating helpers further down).
export function t(lang: Lang, entry: Translated): string {
  return entry[lang];
}

// --- Shared across multiple components -----------------------------

export const common = {
  cancel: { de: "Abbrechen", en: "Cancel" },
  save: { de: "Speichern", en: "Save" },
  saving: { de: "Wird gespeichert…", en: "Saving…" },
  // Generic "action succeeded" confirmation (Ticket 042) — reused as the
  // toast message for any plain save action (display name, language
  // preference) instead of each one duplicating its own near-identical
  // "Saved." string. Was previously duplicated as profile.displayNameSaved
  // (same exact text) before this ticket unified it here.
  saved: { de: "Gespeichert.", en: "Saved." },
  // aria-label for a toast's manual-dismiss button (Ticket 042) — error
  // toasts stay until closed, success toasts auto-dismiss and never show
  // this button.
  close: { de: "Schließen", en: "Close" },
  color: { de: "Farbe", en: "Color" },
  name: { de: "Name", en: "Name" },
  note: { de: "Notiz", en: "Note" },
  email: { de: "E-Mail", en: "Email" },
  password: { de: "Passwort", en: "Password" },
} satisfies Record<string, Translated>;

// --- components/DashboardNav.tsx ------------------------------------

export const nav = {
  today: { de: "Heute", en: "Today" },
  history: { de: "Historie", en: "History" },
  analytics: { de: "Auswertung", en: "Analytics" },
  projects: { de: "Projekte", en: "Projects" },
  // Ticket 121 (TimTracker-Starter repo) — only shown to an owner/admin
  // of the active workspace, see DashboardNav.tsx's own comment.
  teamTimes: { de: "Team-Zeiten", en: "Team times" },
  // Ticket 181 (selbst gefunden) — same owner/admin gate as teamTimes
  // above, see DashboardNav.tsx's own comment. Same label as
  // workspaceMembers.pageTitle below (the page this links to) — not
  // reused directly across namespaces per this file's own established
  // "small string sets stay local" convention, just happens to read the
  // same in both places.
  members: { de: "Mitglieder", en: "Members" },
  // Ticket 173 (TimTracker-Starter repo) — the org-context nav label for
  // the same members page (nav.members above stays the generic term used
  // elsewhere); the user's own nav mockup calls this "Mitarbeiter", not
  // "Mitglieder", specifically in the organization sidebar section.
  employees: { de: "Mitarbeiter", en: "Employees" },
  // Ticket 173 — org-context relabel of nav.today for the exact same
  // route (/dashboard): "Meine Zeiten" reads correctly once "Heute" is no
  // longer the only time-tracking nav entry (Team-Zeiten/Mitarbeiter now
  // sit alongside it) — this is a label swap, not a second nav entry.
  myTime: { de: "Meine Zeiten", en: "My time" },
  // Ticket 173 — links to the already-built-but-never-linked invitation
  // management page (Ticket 115), same "Verwaltung" dropdown group as
  // workspaceSettingsLink/billing below.
  invitations: { de: "Einladungen", en: "Invitations" },
  workspaceSettingsLink: { de: "Workspace-Einstellungen", en: "Workspace settings" },
  // Distinct from nav.billing ("Abo", the short personal-subscription
  // dropdown entry) — same target page for now (no separate workspace
  // billing yet, Ticket 135), but a different label so the "Verwaltung"
  // group reads as organization billing, not a duplicate "Abo" entry.
  workspaceBilling: { de: "Abrechnung", en: "Billing" },
  // Ticket 173 — eyebrow label above the nav links, ORGANIZATION only
  // (PERSONAL already reads clearly from the switcher's own workspace
  // name above, usually literally "Persönlich" — an extra eyebrow there
  // duplicated that same word, confirmed by live browser testing).
  // Reuses the exact same word as workspaceSwitcher.organizationLabel
  // (not re-imported here to avoid a cross-namespace dependency for one
  // string — same "small string sets stay local" convention this file
  // already follows).
  organizationEyebrow: { de: "Unternehmen", en: "Organization" },
  managementSectionLabel: { de: "Verwaltung", en: "Management" },
  // Ticket 030 (TimTracker-Starter repo) — new nav entry, own icon (see
  // DashboardNav.tsx's SupportIcon), otherwise same flat-link treatment
  // as every other entry in NAV_LINKS.
  support: { de: "Support", en: "Support" },
  settings: { de: "Einstellungen", en: "Settings" },
  // Ticket 036: short label for the account-menu entry linking to
  // /dashboard/settings/billing — deliberately shorter than
  // billing.pageTitle ("Abo verwalten") / settings.manageSubscriptionLink
  // ("Abo verwalten →"), which both carry a trailing verb/arrow meant for
  // a full page title or an in-page link, not a compact dropdown item.
  billing: { de: "Abo", en: "Subscription" },
  logout: { de: "Logout", en: "Log Out" },
  loggingOut: { de: "Wird abgemeldet…", en: "Logging out…" },
  // Ticket 073: sidebar-collapse toggle button's aria-label/title — was a
  // duplicated `lang === "de" ? ... : ...` ternary (once per attribute)
  // before this ticket, moved here so both attributes resolve the same
  // translated string once instead of repeating the ternary.
  sidebarExpand: { de: "Seitenleiste einblenden", en: "Expand sidebar" },
  sidebarCollapse: { de: "Seitenleiste ausblenden", en: "Collapse sidebar" },
} satisfies Record<string, Translated>;

// --- components/AccessGate.tsx --------------------------------------

export const accessGate = {
  statusPrefix: { de: "Status:", en: "Status:" },
  message: {
    de: "Kein aktiver Testzeitraum oder Abo mehr.",
    en: "No active trial or subscription anymore.",
  },
  // Distinct from billing.statusLabels — this variant of "active" spells
  // out that the CURRENT billing period has already ended (a user who
  // paid but is now past their period end), which only matters on the
  // read-only gate screen, not on the billing status page itself.
  statusLabels: {
    trialing: { de: "Testphase", en: "Trial" },
    active: { de: "Aktiv (Zeitraum abgelaufen)", en: "Active (period ended)" },
    past_due: { de: "Zahlung überfällig", en: "Payment overdue" },
    canceled: { de: "Gekündigt", en: "Canceled" },
    unpaid: { de: "Nicht bezahlt", en: "Unpaid" },
    incomplete_expired: { de: "Unvollständig (abgelaufen)", en: "Incomplete (expired)" },
    none: { de: "Kein Abo", en: "No subscription" },
  } satisfies Record<string, Translated>,
} as const;

// --- components/DayDetail.tsx ---------------------------------------

export const dayDetail = {
  totalAutomaticTime: { de: "Automatikzeit gesamt", en: "Total automatic time" },
  projectTime: { de: "Projektzeit", en: "Project time" },
  unassignedTime: { de: "Nicht zugeordnete Zeit", en: "Unassigned time" },
  // Ticket 033: label for a "pause" entry's segment/legend dot on the new
  // day timeline — pause time was previously only reachable as a flat list
  // row with no label of its own (its duration isn't part of any of the
  // three summary numbers above, see time-entries.repository.ts's
  // buildBreakdown: pauseSeconds is tracked but excluded from totalSeconds).
  pauseTime: { de: "Pause", en: "Pause" },
  entries: { de: "Einträge", en: "Entries" },
  running: { de: "läuft", en: "running" },
  // Colourful "Heute" layout (follow-up of GitHub #59).
  runningSince: { de: "läuft seit {t}", en: "running since {t}" },
  unassignedShort: { de: "Nicht zugeordnet", en: "Unassigned" },
  pauses: { de: "Pausen", en: "Breaks" },
  // Ticket 044: hero-number progress add-on, only rendered when a daily
  // goal is set (lib/domain/daily-goal.ts#computeDailyGoalProgress). Short
  // aria-label for the progress bar itself — the "X von Y"/"X of Y" text
  // right next to it (dailyGoalProgressLabel below) is already the visible
  // equivalent, this just names the bar for a screen reader that announces
  // role="progressbar" separately from the text next to it.
  goalProgressAriaLabel: {
    de: "Fortschritt zum Tagesziel",
    en: "Progress toward daily goal",
  },
  // AK: "Ziel erreicht/überschritten: klar erkennbarer, aber ruhiger
  // visueller Zustand ... z. B. Balken voll + kurzer Zusatztext" — appended
  // after the "X von Y" text rather than replacing it, so the exact
  // reached value stays visible too.
  goalReached: { de: "Tagesziel erreicht", en: "Daily goal reached" },
  noEntriesToday: {
    de: "Noch keine Zeiteinträge für heute.",
    en: "No time entries for today yet.",
  },
  // Ticket 033: second line of the "Heute" empty state's now-two-line
  // explanation (AK: "was passiert automatisch, was muss der Nutzer selbst
  // tun") — noEntriesToday above stays the terse headline, this is the
  // added explanatory sentence, DayDetail renders both.
  noEntriesTodayDetail: {
    de: "Tiqloo erfasst deine Zeit automatisch, sobald du aktiv bist – dafür musst du nichts tun.",
    en: "Tiqloo tracks your time automatically while you're active — there's nothing you need to start yourself.",
  },
  // GitHub #67: colourful empty "Heute" state.
  emptyHeroLabel: { de: "Heute · noch keine Zeit erfasst", en: "Today · no time tracked yet" },
  lastAutomaticActivity: { de: "Letzte automatische Erfassung: {when}", en: "Last automatic tracking: {when}" },
  activityToday: { de: "heute, {t}", en: "today, {t}" },
  activityYesterday: { de: "gestern, {t}", en: "yesterday, {t}" },
  activityEarlier: { de: "{d}, {t}", en: "{d}, {t}" },
  noAutomaticActivity: { de: "Noch keine automatische Erfassung", en: "No automatic tracking yet" },
  downloadMacApp: { de: "Mac-App laden", en: "Get the Mac app" },
  noEntriesThisDay: {
    de: "Keine Zeiteinträge für diesen Tag.",
    en: "No time entries for this day.",
  },
  // Ticket 033: second line of the "Historie" day-detail empty state —
  // same two-line shape as noEntriesTodayDetail above, but phrased for a
  // past day (no forward-looking "tracking will start automatically"
  // framing, since the day is already over).
  noEntriesThisDayDetail: {
    de: "Für diesen Tag wurden weder automatische noch manuelle Zeiten aufgezeichnet.",
    en: "No automatic or manual time was recorded for this day.",
  },
  // Ticket 034: "Jetzt zuordnen" action, one per unassigned (kind "auto")
  // entry row in the entries list below the timeline — per-entry, not a
  // single whole-day action, per the ticket's own edge case (see
  // components/AssignTimeAction.tsx's header comment for the full
  // reasoning).
  assignAction: { de: "Jetzt zuordnen", en: "Assign now" },
  assignSelectLabel: { de: "Projekt auswählen", en: "Select project" },
  assignSelectPlaceholder: { de: "Projekt wählen…", en: "Choose a project…" },
  assignProjectsLoading: { de: "Projekte werden geladen…", en: "Loading projects…" },
  assignConfirm: { de: "Zuordnen", en: "Assign" },
  assignSuccess: { de: "Zeit wurde zugeordnet.", en: "Time has been assigned." },
  assignError: {
    de: "Zuordnung fehlgeschlagen. Bitte erneut versuchen.",
    en: "Assignment failed. Please try again.",
  },
  assignSelectRequiredError: {
    de: "Bitte ein Projekt auswählen.",
    en: "Please select a project.",
  },
  assignProjectsLoadError: {
    de: "Projekte konnten nicht geladen werden.",
    en: "Projects could not be loaded.",
  },
  // Shown instead of the select when the account has no real (non-system)
  // projects yet — assigning unassigned time to a project first requires
  // having at least one, same underlying list listProjects() (lib/
  // application/projects.ts) already filters to for the "Projekte" page.
  assignNoProjectsYet: {
    de: "Noch keine Projekte angelegt.",
    en: "No projects created yet.",
  },
  assignNoProjectsCta: { de: "Projekt anlegen", en: "Create project" },
  // Ticket 195 ("Zeiteinträge manuell bearbeiten/löschen/nachtragen") —
  // shares this namespace with the Ticket-034 strings above rather than a
  // new one: same page, same per-entry inline-action family, same
  // wording conventions (Speichern/Abbrechen already established by
  // Assign*). editAction/deleteAction are the two new tertiary links
  // rendered on EVERY entry row (Assign* stays limited to unassigned
  // ones — see DayDetail.tsx).
  editAction: { de: "Bearbeiten", en: "Edit" },
  editStartLabel: { de: "Start", en: "Start" },
  editEndLabel: { de: "Ende", en: "End" },
  editProjectLabel: { de: "Projekt", en: "Project" },
  editNoteLabel: { de: "Notiz (optional)", en: "Note (optional)" },
  editSave: { de: "Speichern", en: "Save" },
  editSuccess: { de: "Zeiteintrag wurde aktualisiert.", en: "Time entry updated." },
  editError: {
    de: "Speichern fehlgeschlagen. Bitte erneut versuchen.",
    en: "Saving failed. Please try again.",
  },
  editEndBeforeStartError: {
    de: "Das Ende muss nach dem Start liegen.",
    en: "The end time must be after the start time.",
  },
  deleteAction: { de: "Löschen", en: "Delete" },
  deleteConfirmPrompt: {
    de: "Diesen Zeiteintrag wirklich löschen?",
    en: "Really delete this time entry?",
  },
  deleteConfirm: { de: "Ja, löschen", en: "Yes, delete" },
  deleteSuccess: { de: "Zeiteintrag wurde gelöscht.", en: "Time entry deleted." },
  deleteError: {
    de: "Löschen fehlgeschlagen. Bitte erneut versuchen.",
    en: "Deleting failed. Please try again.",
  },
  // "+ Zeit nachtragen" — a single, always-visible action at the bottom
  // of the entries list (and in the empty state, see DayDetail.tsx),
  // NOT per-entry, since it creates a brand-new one rather than acting on
  // an existing row.
  addAction: { de: "Zeit nachtragen", en: "Add time entry" },
  addSuccess: { de: "Zeiteintrag wurde angelegt.", en: "Time entry created." },
  addError: {
    de: "Anlegen fehlgeschlagen. Bitte erneut versuchen.",
    en: "Creating failed. Please try again.",
  },
} satisfies Record<string, Translated>;

// Native `title` tooltip for one segment on the new day timeline (Ticket
// 033) — same "exact value on hover" precedent as historyChartTooltip
// below, but no `lang` param needed: unlike that helper's template (word
// order differs between "Automatik X, Projekt Y" / "Automatic X, Project
// Y"), every piece here is already a fully localized string the caller
// passes in, so the template shape itself is language-neutral.
export function dayDetailSegmentTooltip(
  kindLabel: string,
  startLabel: string,
  endLabel: string,
  durationLabel: string,
): string {
  return `${kindLabel}: ${startLabel}–${endLabel} (${durationLabel})`;
}

// Ticket 044: the hero number's goal-progress caption — AK's own example,
// "6 h 42 min von 8 h". Both labels are already fully formatted duration
// strings (formatDuration) the caller passes in, same "template is
// language-neutral once every piece is pre-localized" precedent as
// dayDetailSegmentTooltip just above.
export function dailyGoalProgressLabel(lang: Lang, actualLabel: string, goalLabel: string): string {
  return lang === "de" ? `${actualLabel} von ${goalLabel}` : `${actualLabel} of ${goalLabel}`;
}

// Ticket 045: the hero number's week-comparison hint — "Y % mehr/weniger
// als der bisherige Wochenschnitt" for a real gap, or a calmer "about the
// same" phrasing once the gap is within lib/application/dashboard.ts's
// SIMILAR_THRESHOLD_RATIO (that trend decision itself is the "Differenz"
// aggregation the ticket's AK says belongs in the application layer, not
// here — this function only turns an already-decided trend + percent +
// pre-formatted average duration into a sentence, same "plain primitives
// in, language-neutral template" shape as dailyGoalProgressLabel just
// above and dayDetailSegmentTooltip further up; deliberately takes the
// trend as a plain string literal rather than importing
// WeekComparisonTrend from lib/application/dashboard.ts, so this
// universally-imported i18n module stays decoupled from any one
// application-layer module).
export function weekComparisonLabel(
  lang: Lang,
  trend: "above" | "below" | "similar",
  diffPercent: number,
  averageLabel: string,
): string {
  if (trend === "similar") {
    return lang === "de"
      ? `Etwa wie dein bisheriger Wochenschnitt (${averageLabel})`
      : `About the same as your week average so far (${averageLabel})`;
  }
  const moreOrLess =
    trend === "above" ? (lang === "de" ? "mehr" : "more") : lang === "de" ? "weniger" : "less";
  return lang === "de"
    ? `${diffPercent} % ${moreOrLess} als dein bisheriger Wochenschnitt (${averageLabel})`
    : `${diffPercent}% ${moreOrLess} than your week average so far (${averageLabel})`;
}

// --- components/HistoryChart.tsx -------------------------------------

export const historyChart = {
  automaticTime: { de: "Automatikzeit", en: "Automatic time" },
  projectTime: { de: "Projektzeit", en: "Project time" },
  dailyValues: { de: "Tageswerte", en: "Daily values" },
  monthlyValues: {
    de: "Monatswerte (aggregiert)",
    en: "Monthly values (aggregated)",
  },
  // Ticket 043: shown next to the granularity label when the "Historie"
  // project filter is active, so the chart itself makes clear it's
  // showing one project's bars, not the whole period's activity — not
  // just a silent difference in bar height a user might mistake for a
  // quiet day.
  filteredByProjectPrefix: { de: "Projekt:", en: "Project:" },
} satisfies Record<string, Translated>;

export function historyChartAriaLabel(lang: Lang, granularity: "day" | "month"): string {
  const perUnit =
    granularity === "day"
      ? { de: "pro Tag", en: "per day" }
      : { de: "pro Monat", en: "per month" };
  return lang === "de"
    ? `Balkendiagramm Automatikzeit vs. Projektzeit, ${perUnit.de}`
    : `Bar chart, automatic time vs. project time, ${perUnit.en}`;
}

export function historyChartTooltip(
  lang: Lang,
  barLabel: string,
  automaticLabel: string,
  projectLabel: string,
): string {
  return lang === "de"
    ? `${barLabel}: Automatik ${automaticLabel}, Projekt ${projectLabel}`
    : `${barLabel}: Automatic ${automaticLabel}, Project ${projectLabel}`;
}

// --- components/ManageSubscriptionButton.tsx --------------------------

export const manageSubscriptionButton = {
  manage: {
    de: "Im Stripe-Kundenportal verwalten",
    en: "Manage in the Stripe customer portal",
  },
  opening: { de: "Wird geöffnet…", en: "Opening…" },
  error: {
    de: "Abo-Verwaltung konnte nicht geöffnet werden.",
    en: "Could not open subscription management.",
  },
} satisfies Record<string, Translated>;

export const startCheckoutButton = {
  start: { de: "Abo abschließen", en: "Subscribe" },
  opening: { de: "Wird geöffnet…", en: "Opening…" },
  error: {
    de: "Der Bezahlvorgang konnte nicht gestartet werden.",
    en: "Could not start checkout.",
  },
} satisfies Record<string, Translated>;

// --- components/ProjectsClient.tsx / app/(dashboard)/dashboard/projects ---

export const projects = {
  pageTitle: { de: "Projekte", en: "Projects" },
  activeProjects: { de: "Aktive Projekte", en: "Active Projects" },
  archivedProjects: { de: "Archivierte Projekte", en: "Archived Projects" },
  activeShort: { de: "aktiv", en: "active" },
  archivedShort: { de: "archiviert", en: "archived" },
  noProjectsYet: { de: "Noch keine Projekte angelegt.", en: "No projects created yet." },
  // Ticket 039: distinct from noProjectsYet above — this is the empty
  // state for "the search term matched nothing", not "there are no
  // projects at all". Shown only while a search term is active, so a user
  // never sees a bare, unexplained empty list (ticket's own edge case).
  noSearchResults: { de: "Keine Projekte gefunden.", en: "No projects found." },
  searchLabel: { de: "Suchen", en: "Search" },
  searchPlaceholder: {
    de: "Name oder Kunde suchen…",
    en: "Search name or customer…",
  },
  sortLabel: { de: "Sortieren nach", en: "Sort by" },
  sortByRecentOption: { de: "Zuletzt aktualisiert", en: "Last updated" },
  sortByNameOption: { de: "Name (A–Z)", en: "Name (A–Z)" },
  newProject: { de: "Neues Projekt", en: "New Project" },
  customerOptional: { de: "Kunde (optional)", en: "Customer (optional)" },
  noteOptional: { de: "Notiz (optional)", en: "Note (optional)" },
  nameRequiredError: {
    de: "Projektname darf nicht leer sein.",
    en: "Project name cannot be empty.",
  },
  createDuplicateWarning: {
    de: "Ein Projekt mit diesem Namen existiert bereits — Anlegen ist trotzdem möglich (z. B. für unterschiedliche Kunden).",
    en: "A project with this name already exists — creating it anyway is fine (e.g. for different customers).",
  },
  editDuplicateWarning: {
    de: "Ein Projekt mit diesem Namen existiert bereits — Speichern ist trotzdem möglich (z. B. für unterschiedliche Kunden).",
    en: "A project with this name already exists — saving it anyway is fine (e.g. for different customers).",
  },
  creating: { de: "Wird angelegt…", en: "Creating…" },
  createProject: { de: "Projekt anlegen", en: "Create Project" },
  createError: {
    de: "Projekt konnte nicht angelegt werden.",
    en: "Project could not be created.",
  },
  archived: { de: "Archiviert", en: "Archived" },
  edit: { de: "Bearbeiten", en: "Edit" },
  reactivate: { de: "Reaktivieren", en: "Reactivate" },
  archive: { de: "Archivieren", en: "Archive" },
  archiveToggleError: {
    de: "Status konnte nicht geändert werden.",
    en: "Status could not be changed.",
  },
  saveError: {
    de: "Projekt konnte nicht gespeichert werden.",
    en: "Project could not be saved.",
  },
  // Ticket 042 toast success copy — createProject/renameProject already had
  // an *Error counterpart above; archive/unarchive previously had no
  // success feedback at all (the ticket's whole reason for existing), so
  // these two are genuinely new rather than a duplicate of anything.
  createSuccess: { de: "Projekt wurde angelegt.", en: "Project was created." },
  saveSuccess: { de: "Projekt wurde gespeichert.", en: "Project was saved." },
  archiveSuccess: { de: "Projekt wurde archiviert.", en: "Project was archived." },
  reactivateSuccess: { de: "Projekt wurde reaktiviert.", en: "Project was reactivated." },
  // Ticket 123 — Projekt-Mitglieder (Zugriffssteuerung).
  restricted: { de: "Eingeschränkt", en: "Restricted" },
  manageAccess: { de: "Zugriff", en: "Access" },
  restrictedToggleLabel: {
    de: "Nur zugeordneten Mitgliedern zeigen (statt dem ganzen Workspace)",
    en: "Show only to assigned members (instead of the whole workspace)",
  },
  restrictedMembersHint: {
    de: "Owner/Admin sehen dieses Projekt immer. Zusätzlich zugeordnete Mitglieder:",
    en: "Owners/admins always see this project. Additionally assigned members:",
  },
  loadingMembers: { de: "Mitglieder werden geladen…", en: "Loading members…" },
  memberListLoadError: {
    de: "Die Mitgliederliste konnte nicht geladen werden.",
    en: "The member list could not be loaded.",
  },
  noWorkspaceMembers: {
    de: "Dieser Workspace hat sonst keine Mitglieder.",
    en: "This workspace has no other members.",
  },
  restrictSuccess: { de: "Projekt ist jetzt eingeschränkt.", en: "Project is now restricted." },
  unrestrictSuccess: { de: "Projekt ist jetzt für alle sichtbar.", en: "Project is now visible to everyone." },
  restrictToggleError: {
    de: "Die Zugriffsart konnte nicht geändert werden.",
    en: "The access mode could not be changed.",
  },
  memberAssignmentError: {
    de: "Die Zuordnung konnte nicht geändert werden.",
    en: "The assignment could not be changed.",
  },
} satisfies Record<string, Translated>;

// --- app/(dashboard)/dashboard/page.tsx ("Heute") --------------------

export const today = {
  pageTitle: { de: "Heute", en: "Today" },
  goToHistory: { de: "Zur Historie →", en: "Go to History →" },
} satisfies Record<string, Translated>;

// --- app/(dashboard)/dashboard/history/page.tsx -----------------------

export const history = {
  pageTitle: { de: "Historie", en: "History" },
  analyticsTitle: { de: "Auswertung", en: "Analytics" },
  analyticsDescription: { de: "Arbeitszeiten, Trends und Projektanteile auf einen Blick.", en: "Working time, trends, and project shares at a glance." },
  periodOverview: { de: "Zeitraum im Überblick", en: "Period overview" },
  totalHours: { de: "Arbeitszeit gesamt", en: "Total working time" },
  averagePerDay: { de: "Ø pro aktivem Tag", en: "Average per active day" },
  projectCount: { de: "Projekte mit Arbeitszeit", en: "Projects with tracked time" },
  calendarView: { de: "Arbeitskalender", en: "Work calendar" },
  workTimeTrend: { de: "Arbeitszeit-Verlauf", en: "Working-time trend" },
  projectOverview: { de: "Zeit nach Projekten", en: "Time by project" },
  last30Days: { de: "Letzte 30 Tage", en: "Last 30 Days" },
  thisWeek: { de: "Diese Woche", en: "This Week" },
  thisMonth: { de: "Dieser Monat", en: "This Month" },
  thisYear: { de: "Dieses Jahr", en: "This Year" },
  from: { de: "Von", en: "From" },
  to: { de: "Bis", en: "To" },
  apply: { de: "Anwenden", en: "Apply" },
  exportCsv: { de: "Als CSV exportieren", en: "Export as CSV" },
  exportPdf: { de: "Als PDF exportieren", en: "Export as PDF" },
  noActivity: {
    de: "Keine Aktivität in diesem Zeitraum.",
    en: "No activity in this period.",
  },
  // Ticket 043 edge case: project filter + period together yield zero
  // days — shown INSTEAD of noActivity above whenever a project filter is
  // active, so the empty state clearly says "this filter" rather than
  // leaving the user wondering if the whole period is genuinely empty.
  noActivityFiltered: {
    de: "Keine Einträge für diesen Filter.",
    en: "No entries for this filter.",
  },
  automatic: { de: "Automatik", en: "Automatic" },
  project: { de: "Projekt", en: "Project" },
  unassigned: { de: "Nicht zugeordnet", en: "Unassigned" },
  backToHistory: { de: "← Zurück zur Historie", en: "← Back to History" },
  // --- Ticket 043: calendar range picker + project filter ---------------
  allProjects: { de: "Alle Projekte", en: "All Projects" },
  chooseRange: { de: "Zeitraum wählen", en: "Choose period" },
  previousMonth: { de: "Vorheriger Monat", en: "Previous month" },
  nextMonth: { de: "Nächster Monat", en: "Next month" },
  calendarLabel: { de: "Kalender", en: "Calendar" },
  // --- GitHub #59: colourful history layout -------------------------------
  last30DaysShort: { de: "30 Tage", en: "30 days" },
  weekShort: { de: "Woche", en: "Week" },
  monthShort: { de: "Monat", en: "Month" },
  yearShort: { de: "Jahr", en: "Year" },
  periodShort: { de: "Zeitraum", en: "Period" },
  export: { de: "Export", en: "Export" },
  total: { de: "gesamt", en: "total" },
  trackedDays: { de: "{n} Arbeitstage erfasst", en: "{n} workdays tracked" },
  trackedDay: { de: "1 Arbeitstag erfasst", en: "1 workday tracked" },
  averagePerWorkday: { de: "Ø pro Arbeitstag", en: "Average per workday" },
  longestDay: { de: "Längster Tag", en: "Longest day" },
  unassignedShare: { de: "Nicht zugeordnet", en: "Unassigned" },
  weeksChartLabel: { de: "Arbeitszeit pro Woche", en: "Working time per week" },
  week: { de: "Woche", en: "Week" },
  today: { de: "Heute", en: "Today" },
  less: { de: "wenig", en: "less" },
  more: { de: "viel", en: "more" },
  unassignedHint: { de: "{d} warten noch auf ein Projekt.", en: "{d} still need a project." },
  assignNow: { de: "Jetzt zuordnen", en: "Assign now" },
} satisfies Record<string, Translated>;

// Ticket 073: weekday abbreviations for the work calendar's header row
// (components/HistoryWorkCalendar.tsx). Not part of the `history` object
// above — its values are string[], not the single {de,en} string pair
// `Translated`/`t()` expect (same reason helpcenter.faqs/changelog.entries
// live as their own top-level consts rather than inside a `satisfies
// Record<string, Translated>` object) — but stays in this file section
// since it belongs to the same component/namespace.
export const historyWeekdayAbbreviations: { de: string[]; en: string[] } = {
  de: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

// --- components/SettingsClient.tsx: ProfileSection (Ticket 024) --------

export const profile = {
  sectionTitle: { de: "Profil", en: "Profile" },
  displayNameLabel: { de: "Anzeigename", en: "Display Name" },
  displayNameOptionalHint: { de: "optional", en: "optional" },
  displayNameSaveError: {
    de: "Anzeigename konnte nicht gespeichert werden.",
    en: "Display name could not be saved.",
  },
  // Toast success text for a display-name save now reuses common.saved
  // (Ticket 042) — this used to have its own identical "Gespeichert."/
  // "Saved." entry here, removed as a duplicate.
  // --- Avatar (Ticket 029) — same key-naming convention as workspaces.logo* ---
  avatarTitle: { de: "Profilbild", en: "Profile picture" },
  avatarUploadButton: { de: "Bild hochladen", en: "Upload picture" },
  avatarUploading: { de: "Wird hochgeladen…", en: "Uploading…" },
  avatarUploadSuccess: { de: "Profilbild wurde hochgeladen.", en: "Profile picture was uploaded." },
  avatarUploadError: {
    de: "Das Profilbild konnte nicht hochgeladen werden. Bitte versuche es erneut.",
    en: "The profile picture could not be uploaded. Please try again.",
  },
  avatarTypeError: {
    de: "Das Profilbild muss eine PNG-, JPEG- oder WebP-Datei sein.",
    en: "The profile picture must be a PNG, JPEG or WebP file.",
  },
  avatarSizeError: { de: "Das Profilbild darf höchstens 2 MB groß sein.", en: "The profile picture must not exceed 2 MB." },
  avatarRemoveButton: { de: "Bild entfernen", en: "Remove picture" },
  avatarRemoving: { de: "Wird entfernt…", en: "Removing…" },
  avatarRemoveSuccess: { de: "Profilbild wurde entfernt.", en: "Profile picture was removed." },
  avatarRemoveError: {
    de: "Das Profilbild konnte nicht entfernt werden. Bitte versuche es erneut.",
    en: "The profile picture could not be removed. Please try again.",
  },
  avatarEmptyState: { de: "Noch kein Profilbild hochgeladen.", en: "No profile picture uploaded yet." },
  emailLabel: { de: "E-Mail-Adresse", en: "Email Address" },
  createdAtLabel: { de: "Konto erstellt am", en: "Account Created" },
  // Ticket 032: small subtitle above EmailChangeAction/PasswordChangeAction,
  // marking that sub-section as security-sensitive (visually via
  // bg-paper/border-line, see SettingsClient.tsx) without red/destructive
  // styling — that stays reserved for DeleteAccountSection below.
  securitySectionTitle: { de: "Sicherheit", en: "Security" },
  // --- EmailChangeSection (Ticket 025, follow-up to 024) ---------------
  emailChangeButton: { de: "E-Mail-Adresse ändern…", en: "Change Email Address…" },
  emailChangeIntro: {
    de: "Aus Sicherheitsgründen bitte das aktuelle Passwort bestätigen.",
    en: "For security, please confirm your current password.",
  },
  emailChangeNewEmailLabel: { de: "Neue E-Mail-Adresse", en: "New Email Address" },
  emailChangeCurrentPasswordLabel: { de: "Aktuelles Passwort", en: "Current Password" },
  emailChangeSubmit: { de: "Bestätigungs-E-Mails senden", en: "Send Confirmation Emails" },
  emailChangeSending: { de: "Wird gesendet…", en: "Sending…" },
  // Deliberately generic (does not say "already registered to another
  // account") — anti-enumeration, see
  // lib/repositories/auth.repository.ts#EmailAlreadyInUseError's comment.
  emailAlreadyInUseError: {
    de: "Diese E-Mail-Adresse kann nicht verwendet werden.",
    en: "This email address cannot be used.",
  },
  emailChangeWrongPasswordError: { de: "Passwort ist falsch.", en: "Password is incorrect." },
  emailChangeGenericError: {
    de: "E-Mail-Adresse konnte nicht geändert werden.",
    en: "Email address could not be changed.",
  },
  // --- PasswordChangeAction (Ticket 026, follow-up to 024/025) ---------
  passwordChangeButton: { de: "Passwort ändern…", en: "Change Password…" },
  passwordChangeCurrentPasswordLabel: { de: "Aktuelles Passwort", en: "Current Password" },
  passwordChangeNewPasswordLabel: { de: "Neues Passwort", en: "New Password" },
  passwordChangeConfirmLabel: {
    de: "Neues Passwort bestätigen",
    en: "Confirm New Password",
  },
  passwordChangeSubmit: { de: "Passwort ändern", en: "Change Password" },
  passwordChangeSending: { de: "Wird geändert…", en: "Changing…" },
  // Client-side only (no server roundtrip) — checked before changePassword()
  // is ever called, same text as resetPassword.passwordMismatchError below
  // but its own key since this namespace already keeps every profile-form
  // string self-contained (see emailChange* above, which duplicates rather
  // than reaches into other namespaces).
  passwordChangeMismatchError: {
    de: "Die Passwörter stimmen nicht überein.",
    en: "The passwords do not match.",
  },
  // Deliberately says "current password" (unlike
  // emailChangeWrongPasswordError's plain "Passwort ist falsch.") — this
  // form has two password fields, so the generic phrasing would be
  // ambiguous about which one was wrong.
  passwordChangeWrongPasswordError: {
    de: "Aktuelles Passwort ist falsch.",
    en: "Current password is incorrect.",
  },
  passwordChangeGenericError: {
    de: "Passwort konnte nicht geändert werden.",
    en: "Password could not be changed.",
  },
  passwordChangeSuccess: {
    de: "Passwort erfolgreich geändert.",
    en: "Password changed successfully.",
  },
} satisfies Record<string, Translated>;

// Ticket 025: the AK's required success copy — "Bestätigungs-E-Mails an
// [alte] und [neue Adresse] gesendet — die Änderung wird erst nach
// Bestätigung beider wirksam." Interpolated (needs both addresses), so a
// function rather than a static Translated entry, same pattern as
// trialDaysRemainingParts/historyChartTooltip above. Reflects the double-
// confirmation behavior verified ON for both the local Docker stack and
// production before this was written (see
// docs/tickets/025-profile-email-change.md).
export function emailChangeSuccessMessage(
  lang: Lang,
  oldEmail: string,
  newEmail: string,
): string {
  return lang === "de"
    ? `Bestätigungs-E-Mails an ${oldEmail} und ${newEmail} gesendet — die Änderung wird erst nach Bestätigung beider wirksam.`
    : `Confirmation emails sent to ${oldEmail} and ${newEmail} — the change only takes effect once both are confirmed.`;
}

// --- app/(dashboard)/dashboard/settings/page.tsx + SettingsClient.tsx --

export const settings = {
  pageTitle: { de: "Einstellungen", en: "Settings" },
  // Colourful tile overview (#61).
  tileProfileBody: { de: "Name, Bild, E-Mail", en: "Name, picture, email" },
  tileSecurityTitle: { de: "Sicherheit", en: "Security" },
  tileSecurityBody: { de: "E-Mail-Adresse und Passwort", en: "Email address and password" },
  tileDesignBody: { de: "Hell, Dunkel oder System", en: "Light, dark or system" },
  tileGoalNotSet: { de: "Nicht gesetzt", en: "Not set" },
  tileDataBody: { de: "Export als JSON", en: "Export as JSON" },
  tileHours: { de: "{h} Stunden", en: "{h} hours" },
  // Ticket 073: description paragraph under the "Einstellungen" heading —
  // was a hardcoded `lang === "de" ? ... : ...` ternary in page.tsx.
  pageDescription: {
    de: "Verwalte dein Profil, deine persönlichen Präferenzen und alle Kontoeinstellungen an einem Ort.",
    en: "Manage your profile, personal preferences, and account settings in one place.",
  },
  manageSubscriptionLink: { de: "Abo verwalten →", en: "Manage Subscription →" },
  // Ticket 041: heading for the new compact subscription overview card
  // that replaces the previous bare manageSubscriptionLink text link on
  // the main settings page — see SettingsClient.tsx's SubscriptionSection.
  subscriptionSectionTitle: { de: "Abo", en: "Subscription" },
  languageSectionTitle: { de: "Sprache", en: "Language" },
  designSectionTitle: { de: "Design", en: "Appearance" },
  designSectionBody: {
    de: "Wähle, wie Tiqloo für dich aussehen soll.",
    en: "Choose how Tiqloo should look for you.",
  },
  // Split around the <code>&lt;html lang&gt;</code> markup the component
  // renders inline — see SettingsClient.tsx's LanguageSection.
  languageInfoPrefix: {
    de: "Wirkt sofort auf die gesamte Oberfläche — Texte, Datumsformate und die Seitensprache (",
    en: "Takes effect immediately across the whole interface — text, date formats, and the page language (",
  },
  languageInfoSuffix: { de: ").", en: ")." },
  languageSaveError: {
    de: "Sprache konnte nicht gespeichert werden.",
    en: "Language could not be saved.",
  },
  // "Tägliches Ziel" (Ticket 044, TimTracker-Starter repo — follow-up to
  // 033) — new Settings section placed right after LanguageSection (see
  // SettingsClient.tsx), same "near Profil/Sprache" grouping the ticket's
  // AK asks for. Optional: blank/0 -> no goal, see
  // lib/domain/daily-goal.ts#normalizeDailyGoalHoursInput.
  dailyGoalSectionTitle: { de: "Tägliches Ziel", en: "Daily Goal" },
  dailyGoalLabel: { de: "Tägliches Ziel (Stunden)", en: "Daily Goal (Hours)" },
  dailyGoalHint: {
    de: "Optional — leer lassen oder 0 für kein Ziel. Erlaubt sind 0–24 Stunden.",
    en: "Optional — leave empty or 0 for no goal. Allowed range is 0–24 hours.",
  },
  dailyGoalSaveError: {
    de: "Tägliches Ziel konnte nicht gespeichert werden.",
    en: "Daily goal could not be saved.",
  },
  // "Meine Daten exportieren" (Ticket 046, TimTracker-Starter repo) —
  // DSGVO/GDPR Art. 20 data-portability action, placed directly above
  // deleteAccountTitle below (see SettingsClient.tsx's DataExportSection):
  // both are "Konto-Grundrechte" (Art. 17 vs. Art. 20) and belong next to
  // each other, same reasoning as that ticket's own "Ausgangslage".
  dataExportTitle: { de: "Meine Daten exportieren", en: "Export My Data" },
  dataExportBody: {
    de: "Lädt alle über dich gespeicherten Daten (Profil, Projekte inkl. archivierter, alle Zeiteinträge, Abo-Status) als eine JSON-Datei herunter — dein Recht auf Datenübertragbarkeit (DSGVO Art. 20).",
    en: "Downloads everything stored about you (profile, projects incl. archived, all time entries, subscription status) as one JSON file — your right to data portability (GDPR Art. 20).",
  },
  dataExportButton: { de: "Daten exportieren", en: "Export Data" },
  dataExportPending: { de: "Wird exportiert…", en: "Exporting…" },
  dataExportSuccess: {
    de: "Datenexport heruntergeladen.",
    en: "Data export downloaded.",
  },
  dataExportError: {
    de: "Datenexport fehlgeschlagen.",
    en: "Data export failed.",
  },
  // Ticket 041: replaces the old, always-red "Account löschen" heading —
  // the section itself is now titled neutrally as a "Gefahrenbereich"
  // (danger zone) so it no longer reads as more prominent/alarming than
  // any other card until the user actually starts the delete flow. See
  // SettingsClient.tsx's DeleteAccountSection.
  dangerZoneTitle: { de: "Gefahrenbereich", en: "Danger Zone" },
  // One-sentence explanation shown in the collapsed/default state (AK,
  // Ticket 041) — the fuller deleteAccountBody text below is only shown
  // once the user has clicked through to the actual confirmation step.
  dangerZoneIntro: {
    de: "Unwiderrufliche Kontoaktion.",
    en: "An irreversible account action.",
  },
  deleteAccountBody: {
    de: "Löscht deinen Account unwiderruflich, inklusive aller Cloud-Daten (Projekte, Zeiteinträge, Abo). Lokale Daten auf deinen Geräten bleiben unangetastet. Diese Aktion kann nicht rückgängig gemacht werden.",
    en: "Permanently deletes your account, including all cloud data (projects, time entries, subscription). Local data on your devices stays untouched. This action cannot be undone.",
  },
  deleteAccountButton: { de: "Account löschen…", en: "Delete Account…" },
  deleteConfirmationWord: { de: "LÖSCHEN", en: "DELETE" },
  deletePending: { de: "Wird gelöscht…", en: "Deleting…" },
  deleteConfirm: { de: "Endgültig löschen", en: "Delete Permanently" },
  deleteError: {
    de: "Konto konnte nicht gelöscht werden.",
    en: "Account could not be deleted.",
  },
  // Split around the bolded confirmation word — see SettingsClient.tsx's
  // DeleteAccountSection.
  deleteConfirmPrefix: { de: "Gib", en: "Type" },
  deleteConfirmSuffix: { de: "ein, um zu bestätigen:", en: "to confirm:" },
} satisfies Record<string, Translated>;

export const themeLabels = {
  system: { de: "System", en: "System" },
  light: { de: "Hell", en: "Light" },
  dark: { de: "Dunkel", en: "Dark" },
} satisfies Record<"system" | "light" | "dark", Translated>;

// --- app/(dashboard)/dashboard/settings/billing/page.tsx --------------

export const billing = {
  pageTitle: { de: "Abo verwalten", en: "Manage Subscription" },
  pageDescription: {
    de: "Behalte deinen Abo-Status, die nächste Abrechnung und deine Zahlungsdaten im Blick.",
    en: "Keep track of your subscription status, next billing date, and payment details.",
  },
  overviewTitle: { de: "Dein Abo", en: "Your subscription" },
  overviewDescription: {
    de: "Alle wichtigen Informationen zu deinem persönlichen Tiqloo-Abo.",
    en: "All important information about your personal Tiqloo subscription.",
  },
  statusPrefix: { de: "Status:", en: "Status:" },
  statusLabels: {
    trialing: { de: "Testphase", en: "Trial" },
    active: { de: "Aktiv", en: "Active" },
    past_due: { de: "Zahlung überfällig", en: "Payment overdue" },
    canceled: { de: "Gekündigt", en: "Canceled" },
    unpaid: { de: "Nicht bezahlt", en: "Unpaid" },
    incomplete_expired: { de: "Unvollständig (abgelaufen)", en: "Incomplete (expired)" },
    none: { de: "Kein Abo", en: "No subscription" },
  } satisfies Record<string, Translated>,
  // GitHub #75: courtesy access granted by support.
  courtesyAccessUntil: { de: "Kulanz-Zugang bis", en: "Courtesy access until" },
  trialEndsOn: { de: "Testphase endet am", en: "Trial ends on" },
  nextRenewalOn: { de: "Nächste Verlängerung am", en: "Next renewal on" },
  accessEndedOn: { de: "Zugriff endete am", en: "Access ended on" },
  noSubscriptionOnFile: {
    de: "Kein Testzeitraum oder Abo hinterlegt.",
    en: "No trial period or subscription on file.",
  },
  portalTitle: { de: "Zahlung und Abo verwalten", en: "Manage billing and subscription" },
  portalDescription: {
    de: "Im sicheren Stripe-Kundenportal kannst du Zahlungsmethode, Rechnungen und Kündigung verwalten.",
    en: "Use the secure Stripe customer portal to manage your payment method, invoices, and cancellation.",
  },
  checkoutTitle: { de: "Abo abschließen", en: "Subscribe" },
  checkoutDescription: {
    de: "Schließe dein Abo sicher über Stripe ab. Danach kannst du es hier jederzeit verwalten.",
    en: "Subscribe securely via Stripe. Afterwards you can manage it here at any time.",
  },
  portalSecurityNote: {
    de: "Du wirst dafür sicher zu Stripe weitergeleitet.",
    en: "You will be securely redirected to Stripe.",
  },
  backToSettings: { de: "Zurück zu den Einstellungen", en: "Back to Settings" },
} as const;

// Mirrors the native app's "Noch %@ Tage Testphase" / "%@ days left in
// trial" plural pair (Resources/Localizable.xcstrings) — singular "Tag"/
// "day" at exactly 1, plural otherwise. Split into "before"/"after" the
// actual number (rather than one interpolated string) so the caller can
// keep the number itself in its own `font-mono tabular-nums` span — German
// puts a word before the number ("Noch"), English doesn't, hence `before`
// can be empty.
export function trialDaysRemainingParts(
  lang: Lang,
  days: number,
): { before: string; after: string } {
  if (lang === "de") {
    return { before: "Noch", after: `${days === 1 ? "Tag" : "Tage"} Testphase.` };
  }
  return { before: "", after: `${days === 1 ? "day" : "days"} left in trial.` };
}

// --- app/(dashboard)/dashboard/support (components/SupportClient.tsx) --
// Ticket 030 (TimTracker-Starter repo) — new "Support" page. Deliberately
// mailto:-based for V1 (no new form/Edge Function, no new dependency):
// docs/audit-findings.md's open "kein Custom-SMTP für das
// Produktions-Supabase-Projekt konfiguriert" finding means a Supabase-
// Auth-mailer-backed form would be unreliable right now (built-in mailer
// rate-limited to ~3-4 mails/hour, silently fails above that since the
// API always returns 200 for anti-enumeration reasons) — a real Edge
// Function alternative doesn't share that specific limit but is still
// more moving parts than this ticket's AK asks for as the V1 default.
// SUPPORT_EMAIL below is a clearly-marked placeholder (tiqloo.com is the
// real production domain per TimTracker-Web/README.md's "Produktions-
// Deployment" section, but this exact mailbox has NOT been confirmed to
// exist/receive mail by a human) — flagged in this ticket's report,
// replace with the real address before shipping.
export const support = {
  pageTitle: { de: "Support", en: "Support" },
  // Split around the interpolated display name — see SupportClient.tsx's
  // greeting, same "prefix/name/suffix" split as DashboardNav.tsx uses
  // for the identical truncate-long-name requirement (Ticket 030 Edge
  // Cases: "gleiche truncate-Regel wie in der Nav").
  greetingSuffix: { de: ", wobei können wir dir helfen?", en: ", how can we help you?" },
  requestTitle: { de: "Neue Anfrage", en: "New Request" },
  // Colourful layout (#61).
  searchHelp: { de: "Hilfe durchsuchen", en: "Search help" },
  helpcenterTileBody: { de: "Antworten auf häufige Fragen", en: "Answers to common questions" },
  changelogTileBody: { de: "Was ist neu in Tiqloo", en: "What's new in Tiqloo" },
  requestLabel: { de: "Beschreibe dein Anliegen", en: "Describe your request" },
  requestPlaceholder: { de: "Wobei brauchst du Hilfe?", en: "What do you need help with?" },
  requestSubmit: { de: "Anfrage per E-Mail senden", en: "Send Request via Email" },
  // Edge case (ticket AK): "Absenden ohne konfigurierten Mail-Client ->
  // Nutzer sieht zumindest die Ziel-Adresse als sichtbaren Text daneben,
  // nicht nur als unsichtbaren Link-Href" — requestSendsTo + the visible
  // address next to the button satisfy that.
  requestSendsTo: { de: "Wird gesendet an:", en: "Will be sent to:" },
  requestFallbackHint: {
    de: "Öffnet dein E-Mail-Programm mit einer vorausgefüllten Nachricht. Falls sich nichts öffnet, schreib uns direkt an die Adresse oben.",
    en: "Opens your email app with a pre-filled message. If nothing opens, write to the address above directly.",
  },
  requestMailSubject: { de: "Tiqloo Support-Anfrage", en: "Tiqloo Support Request" },
  // GitHub #71: feedback after the mailto: click — the site cannot know
  // whether a mail was sent, so it never claims "gesendet".
  requestEmpty: { de: "Bitte beschreibe dein Anliegen.", en: "Please describe your request." },
  requestOpenedTitle: { de: "Dein E-Mail-Programm sollte sich jetzt geöffnet haben", en: "Your email app should have opened now" },
  requestOpenedBody: {
    de: "Schick die vorbereitete Nachricht dort ab. Hat sich nichts geöffnet? Kopiere die Nachricht und sende sie aus deinem E-Mail-Postfach an {email}.",
    en: "Send the prepared message from there. Nothing opened? Copy the message and send it from your mailbox to {email}.",
  },
  requestCopyMessage: { de: "Nachricht kopieren", en: "Copy message" },
  requestCopyAddress: { de: "Adresse kopieren", en: "Copy address" },
  requestCopied: { de: "Kopiert", en: "Copied" },
  requestCopyFailed: { de: "Kopieren nicht möglich", en: "Couldn't copy" },
  requestReopen: { de: "Erneut öffnen", en: "Open again" },
  quickLinksTitle: { de: "Schnellzugriffe", en: "Quick Links" },
  feedbackTitle: { de: "Feedback teilen", en: "Share Feedback" },
  feedbackBody: {
    de: "Idee, Kritik oder Lob — wir lesen jede Nachricht.",
    en: "Idea, criticism, or praise — we read every message.",
  },
  feedbackMailSubject: { de: "Tiqloo Feedback", en: "Tiqloo Feedback" },
  // "Kontoinhaber" from the Personio reference is deliberately NOT
  // ported (B2B-only concept, no equivalent in TimTracker's one-person
  // accounts, see the ticket's AK) — this settings quick link is the
  // suggested replacement the ticket names instead.
  settingsQuickLinkTitle: { de: "Einstellungen", en: "Settings" },
  settingsQuickLinkBody: {
    de: "Profil, Sprache, Abo und Account verwalten.",
    en: "Manage profile, language, subscription, and account.",
  },
  footerHelpcenter: { de: "Helpcenter", en: "Help Center" },
  footerChangelog: { de: "Produkt-Neuerungen", en: "What's New" },
} satisfies Record<string, Translated>;

// --- app/(dashboard)/dashboard/support/helpcenter -----------------------
// Static FAQ page (Ticket 030). Every answer below names a feature that
// has actually shipped (grounded against docs/tickets/README.md and the
// live code, not invented) — CSV/PDF export (021/002/018), Stripe
// customer-portal cancellation (007), email/password change (025/026),
// language switching (018 Phase 1e/022), account deletion (018 Phase 1e).
export interface FaqEntry {
  question: Translated;
  answer: Translated;
}

export const helpcenter = {
  pageTitle: { de: "Helpcenter", en: "Help Center" },
  backToSupport: { de: "← Zurück zu Support", en: "← Back to Support" },
  intro: {
    de: "Antworten auf häufige Fragen zu Tiqloo.",
    en: "Answers to common questions about Tiqloo.",
  },
  faqs: [
    {
      question: { de: "Wie exportiere ich meine erfassten Zeiten?", en: "How do I export my tracked time?" },
      answer: {
        de: "Auf der Historie-Seite wählst du den gewünschten Zeitraum und exportierst ihn oben rechts als CSV oder PDF — passend für Excel, Numbers oder die Buchhaltung.",
        en: "On the History page, pick the period you want and export it at the top as CSV or PDF — suited for Excel, Numbers, or accounting.",
      },
    },
    {
      question: { de: "Wie kündige ich mein Abo?", en: "How do I cancel my subscription?" },
      answer: {
        de: "Öffne Einstellungen → \"Abo verwalten\". Das führt dich zum Stripe-Kundenportal, wo du dein Abo jederzeit selbst kündigen oder deine Zahlungsmethode ändern kannst.",
        en: "Open Settings → \"Manage Subscription\". This takes you to the Stripe customer portal, where you can cancel your subscription or update your payment method at any time.",
      },
    },
    {
      question: { de: "Wie ändere ich meine E-Mail-Adresse?", en: "How do I change my email address?" },
      answer: {
        de: "In Einstellungen → Profil → \"E-Mail-Adresse ändern…\" gibst du die neue Adresse und dein aktuelles Passwort ein. Wir schicken Bestätigungslinks an die alte UND die neue Adresse — die Änderung wirkt erst, sobald beide bestätigt sind.",
        en: "In Settings → Profile → \"Change Email Address…\", enter the new address and your current password. We send confirmation links to both the old AND new address — the change only takes effect once both are confirmed.",
      },
    },
    {
      question: { de: "Wie ändere ich mein Passwort?", en: "How do I change my password?" },
      answer: {
        de: "In Einstellungen → Profil → \"Passwort ändern…\" gibst du dein aktuelles und ein neues Passwort ein. Die Änderung wirkt sofort, du bleibst eingeloggt.",
        en: "In Settings → Profile → \"Change Password…\", enter your current and a new password. The change takes effect immediately, you stay logged in.",
      },
    },
    {
      question: { de: "Kann ich die Sprache der Oberfläche ändern?", en: "Can I change the interface language?" },
      answer: {
        de: "Ja — in Einstellungen kannst du zwischen Deutsch und Englisch wechseln. Der Wechsel wirkt sofort auf die gesamte Oberfläche, inklusive Datumsformaten.",
        en: "Yes — in Settings you can switch between German and English. The change takes effect immediately across the whole interface, including date formats.",
      },
    },
    {
      question: {
        de: "Kann ich Tiqloo auch im Browser nutzen, nicht nur auf dem Mac?",
        en: "Can I use Tiqloo in the browser, not just on the Mac?",
      },
      answer: {
        de: "Ja — auf tiqloo.com meldest du dich mit demselben Account wie in der Mac-App an und siehst Heute, Historie, Projekte und Einstellungen direkt im Browser.",
        en: "Yes — at tiqloo.com you sign in with the same account as in the Mac app and see Today, History, Projects, and Settings directly in your browser.",
      },
    },
    {
      question: { de: "Wie lösche ich meinen Account?", en: "How do I delete my account?" },
      answer: {
        de: "Ganz unten in Einstellungen findest du \"Account löschen…\". Das löscht deinen Account und alle Cloud-Daten (Projekte, Zeiteinträge, Abo) unwiderruflich — lokale Daten auf deinen Geräten bleiben unangetastet.",
        en: "At the bottom of Settings you'll find \"Delete Account…\". This permanently deletes your account and all cloud data (projects, time entries, subscription) — local data on your devices stays untouched.",
      },
    },
  ] satisfies FaqEntry[],
} as const;

// --- app/(dashboard)/dashboard/support/changelog -------------------------
// Static "Produkt-Neuerungen" page (Ticket 030). Every entry below is a
// real, already-shipped web feature, dated/ticket-numbered from
// docs/tickets/README.md — not invented placeholder copy. Newest first.
export interface ChangelogEntry {
  date: string;
  ticket: string;
  title: Translated;
  body: Translated;
}

export const changelog = {
  pageTitle: { de: "Produkt-Neuerungen", en: "What's New" },
  backToSupport: { de: "← Zurück zu Support", en: "← Back to Support" },
  entries: [
    {
      date: "2026-09-01",
      ticket: "027",
      title: { de: "Sicherheits-Header", en: "Security Headers" },
      body: {
        de: "Die Verbindung zu Tiqloo ist jetzt zusätzlich per Content-Security-Policy und weiteren Sicherheits-Headern abgesichert.",
        en: "The connection to Tiqloo is now additionally secured with a Content Security Policy and other security headers.",
      },
    },
    {
      date: "2026-08-31",
      ticket: "026",
      title: { de: "Passwort ändern", en: "Change Password" },
      body: {
        de: "Passwort direkt in den Einstellungen ändern, ganz ohne Log-out.",
        en: "Change your password directly in Settings, no log-out required.",
      },
    },
    {
      date: "2026-08-31",
      ticket: "025",
      title: { de: "E-Mail-Adresse ändern", en: "Change Email Address" },
      body: {
        de: "E-Mail-Adresse in den Einstellungen ändern, mit Bestätigung an die alte und die neue Adresse.",
        en: "Change your email address in Settings, confirmed via both the old and new address.",
      },
    },
    {
      date: "2026-08-31",
      ticket: "024",
      title: { de: "Profil: Anzeigename", en: "Profile: Display Name" },
      body: {
        de: "Neuer Profil-Bereich in den Einstellungen mit einstellbarem Anzeigenamen.",
        en: "New profile section in Settings with an editable display name.",
      },
    },
    {
      date: "2026-08-31",
      ticket: "022",
      title: { de: "Zweisprachige Oberfläche", en: "Bilingual Interface" },
      body: {
        de: "Die gesamte Web-Oberfläche ist jetzt auf Deutsch und Englisch verfügbar.",
        en: "The entire web interface is now available in German and English.",
      },
    },
    {
      date: "2026-08-31",
      ticket: "021",
      title: { de: "PDF-Export", en: "PDF Export" },
      body: {
        de: "Historie zusätzlich zu CSV jetzt auch als PDF exportierbar.",
        en: "History can now be exported as PDF, in addition to CSV.",
      },
    },
    {
      date: "2026-08-26",
      ticket: "018",
      title: { de: "Öffentliche Website", en: "Public Website" },
      body: {
        de: "Neue öffentliche Startseite unter tiqloo.com mit Funktionsübersicht und Preis.",
        en: "New public homepage at tiqloo.com with a feature overview and pricing.",
      },
    },
    {
      date: "2026-08-25",
      ticket: "018",
      title: { de: "Web-Dashboard gestartet", en: "Web Dashboard Launched" },
      body: {
        de: "Anmeldung, Heute-Übersicht, Historie, Projekte und Einstellungen jetzt auch im Browser — mit demselben Account wie in der Mac-App.",
        en: "Sign-in, Today overview, History, Projects, and Settings now also in the browser — with the same account as the Mac app.",
      },
    },
  ] satisfies ChangelogEntry[],
} as const;

// --- app/(auth)/login (components/LoginForm.tsx) -----------------------

export const login = {
  title: { de: "Anmelden", en: "Sign In" },
  accountDeleted: {
    de: "Dein Account wurde erfolgreich gelöscht.",
    en: "Your account has been deleted successfully.",
  },
  forgotPassword: { de: "Passwort vergessen?", en: "Forgot password?" },
  signingIn: { de: "Wird angemeldet…", en: "Signing in…" },
  submit: { de: "Anmelden", en: "Sign In" },
  noAccountYet: { de: "Noch kein Konto?", en: "Don't have an account?" },
  registerLink: { de: "Registrieren", en: "Sign Up" },
  genericError: { de: "E-Mail oder Passwort ist falsch.", en: "Email or password is incorrect." },
  emailNotConfirmedError: {
    de: "Bitte bestätige zuerst deine E-Mail-Adresse (Link in der Bestätigungsmail).",
    en: "Please confirm your email address first (link in the confirmation email).",
  },
  // Ticket 077: Google OAuth, offered equally alongside email/password
  // ("genau wie claude.ai" — see the ticket's own title). continueWithGoogle
  // is the button label, orDivider the "oder"/"or" separator text between
  // the OAuth button and the email/password form.
  continueWithGoogle: { de: "Mit Google anmelden", en: "Continue with Google" },
  orDivider: { de: "oder", en: "or" },
  // Shown on /login when Google's OAuth callback carries an
  // `?error=...&error_description=...` query pair — either the user
  // cancelled the Google consent screen, or (current, documented state,
  // see Ticket 077's own "harte Voraussetzung" section) the provider
  // isn't enabled on this Supabase project yet. Deliberately generic/
  // non-technical rather than surfacing Supabase's raw error_description,
  // same "don't show a raw query parameter" principle the ticket's own AK
  // states.
  oauthError: {
    de: "Die Anmeldung mit Google ist fehlgeschlagen oder wurde abgebrochen. Bitte versuche es erneut oder melde dich mit E-Mail und Passwort an.",
    en: "Signing in with Google failed or was cancelled. Please try again, or sign in with email and password.",
  },
} satisfies Record<string, Translated>;

// --- app/(auth)/register (components/RegisterForm.tsx) -----------------

export const register = {
  title: { de: "Konto erstellen", en: "Create Account" },
  // Ticket 180 — shown instead of `title`/no subtitle when RegisterForm
  // renders with flowContext="company" (components/RegistrationChoice.tsx),
  // so the two registration paths visibly differ, not just their eventual
  // destination.
  companyTitle: { de: "Tiqloo für dein Unternehmen", en: "Tiqloo for your organization" },
  companySubtitle: {
    de: "Verwalte Arbeitszeiten und Projekte gemeinsam mit deinem Team.",
    en: "Manage work hours and projects together with your team.",
  },
  // Ticket 077: same Google-OAuth strings as the login namespace's own
  // continueWithGoogle/orDivider/oauthError — duplicated per namespace,
  // same pattern every other login/register pair here already follows
  // (title, submit, genericError, ...) rather than a shared cross-
  // namespace const.
  continueWithGoogle: { de: "Mit Google anmelden", en: "Continue with Google" },
  orDivider: { de: "oder", en: "or" },
  oauthError: {
    de: "Die Anmeldung mit Google ist fehlgeschlagen oder wurde abgebrochen. Bitte versuche es erneut oder registriere dich mit E-Mail und Passwort.",
    en: "Signing in with Google failed or was cancelled. Please try again, or sign up with email and password.",
  },
  passwordConfirm: { de: "Passwort bestätigen", en: "Confirm Password" },
  passwordMismatchError: {
    de: "Die Passwörter stimmen nicht überein.",
    en: "The passwords do not match.",
  },
  // Ticket 074. Client-side-only (no server roundtrip) — checked in
  // handleSubmit before passwordMismatchError, same pattern. Also shown
  // live under the password field while typing (RegisterForm.tsx), via
  // passwordMinLengthHint below.
  passwordTooShortError: {
    de: "Das Passwort muss mindestens 6 Zeichen lang sein.",
    en: "Password must be at least 6 characters long.",
  },
  // Shorter variant for the inline, during-typing hint under the password
  // field (RegisterForm.tsx) — passwordTooShortError above is the
  // submit-time version shown in the form's generic error slot.
  passwordMinLengthHint: {
    de: "Mindestens 6 Zeichen.",
    en: "At least 6 characters.",
  },
  genericError: { de: "Registrierung fehlgeschlagen.", en: "Registration failed." },
  creating: { de: "Wird erstellt…", en: "Creating…" },
  submit: { de: "Konto erstellen", en: "Create Account" },
  alreadyHaveAccount: { de: "Bereits ein Konto?", en: "Already have an account?" },
  loginLink: { de: "Anmelden", en: "Sign In" },
  almostDoneTitle: { de: "Fast geschafft", en: "Almost Done" },
  confirmationSentBody: {
    de: "Wir haben dir eine E-Mail geschickt. Bitte bestätige deine Adresse über den Link darin, um dich anzumelden.",
    en: "We've sent you an email. Please confirm your address via the link in it to sign in.",
  },
  goToLogin: { de: "Zum Login", en: "Go to Login" },
  // Ticket 074 — shown instead of the confirmationSentBody success card
  // when register() detects the email is already registered (see
  // lib/repositories/supabase/auth.repository.ts#register's own comment
  // for the detection logic and the deliberate anti-enumeration tradeoff
  // this represents, a conscious product decision, not an oversight).
  emailAlreadyRegisteredTitle: {
    de: "E-Mail bereits registriert",
    en: "Email Already Registered",
  },
  emailAlreadyRegisteredBody: {
    de: "Für diese E-Mail-Adresse existiert bereits ein Konto. Melde dich an oder setze dein Passwort zurück, falls du es vergessen hast.",
    en: "An account with this email address already exists. Sign in, or reset your password if you've forgotten it.",
  },
  resetPasswordLink: { de: "Passwort zurücksetzen", en: "Reset Password" },
} satisfies Record<string, Translated>;

// Ticket 138: erster Schritt vor dem eigentlichen RegisterForm — "Für
// mich" vs. "Für mein Team". Nur eine eigene Namespace, kein Zusatz zu
// `register` oben, weil dieser Bildschirm komplett andere Inhalte zeigt
// (zwei Auswahlkarten, kein Formular) und nie gleichzeitig mit dessen
// Texten übersetzt werden muss.
export const registrationChoice = {
  title: { de: "Wie möchtest du Tiqloo nutzen?", en: "How do you want to use Tiqloo?" },
  personalTitle: { de: "Für mich", en: "For myself" },
  personalSubtitle: { de: "Privat / Freelancer", en: "Personal / freelancer" },
  companyTitle: { de: "Für mein Team", en: "For my team" },
  companySubtitle: { de: "Unternehmen", en: "Company" },
  back: { de: "Zurück", en: "Back" },
} satisfies Record<string, Translated>;

// Ticket 138: Schritt 2 des Unternehmensflows, nach Kontoerstellung
// (app/(auth)/register/company/page.tsx). Feld-Strings (Name/Placeholder/
// Fehler) sind bewusst NICHT dupliziert — components/
// CreateCompanyWorkspaceClient.tsx nutzt dieselben `workspaces.*`-Keys wie
// die bestehende /dashboard/workspaces/new-Seite (Ticket 100), da es
// exakt dasselbe Feld ist.
export const companyOnboarding = {
  pageTitle: { de: "Dein Unternehmen", en: "Your organization" },
  pageDescription: {
    de: "Fast geschafft — gib den Namen deines Unternehmens ein, um deinen Team-Workspace zu erstellen. Dein persönliches Konto bleibt bestehen.",
    en: "Almost there — enter your organization's name to create your team workspace. Your personal account stays exactly as it is.",
  },
  submit: { de: "Workspace erstellen und loslegen", en: "Create workspace and get started" },
  // Ticket 164 — `{name}` is replaced with a plain `.replace()` call at
  // the one call site (components/CreateCompanyWorkspaceClient.tsx); this
  // i18n module has no general template-interpolation mechanism, so this
  // is a one-off, not a pattern to reuse elsewhere without adding one.
  createdToast: { de: "{name} ist eingerichtet — du bist Owner.", en: "{name} is ready — you're the owner." },
  skipForNow: { de: "Später einrichten", en: "Set up later" },
  skipping: { de: "Wird übersprungen…", en: "Skipping…" },
} satisfies Record<string, Translated>;

// --- app/(dashboard)/dashboard/get-started ---------------------------

export const onboarding = {
  eyebrow: { de: "ERSTE SCHRITTE", en: "GET STARTED" },
  title: { de: "Tiqloo einrichten", en: "Set up Tiqloo" },
  intro: {
    de: "Dein Konto ist bereit. Verbinde jetzt die Mac-App, damit deine Arbeitszeit automatisch im Web erscheint.",
    en: "Your account is ready. Connect the Mac app so your work time appears on the web automatically.",
  },
  progress: { de: "Einrichtungsfortschritt", en: "Setup progress" },
  accountTitle: { de: "Konto bestätigt", en: "Account confirmed" },
  accountBody: { de: "Angemeldet als", en: "Signed in as" },
  downloadTitle: { de: "Mac-App laden", en: "Download the Mac app" },
  downloadBody: {
    de: "Lade ausschließlich die aktuelle, signierte Testversion herunter.",
    en: "Only download the current signed beta version.",
  },
  downloadBetaBody: {
    de: "Lade die aktuelle Beta-Version herunter. Sie ist noch nicht von Apple notarisiert: Beim ersten Start unter Systemeinstellungen → Datenschutz & Sicherheit auf „Trotzdem öffnen“ klicken (Anleitung auf der Download-Seite).",
    en: "Download the current beta. It is not yet notarized by Apple: on first launch click \"Open Anyway\" under System Settings → Privacy & Security (instructions on the download page).",
  },
  downloadAction: { de: "Tiqloo für macOS laden", en: "Download Tiqloo for macOS" },
  downloadUnavailable: {
    de: "Der geprüfte Mac-Download wird gerade vorbereitet. Wir schalten ihn erst frei, wenn Signatur und Notarisierung bestätigt sind.",
    en: "The verified Mac download is being prepared. It will only be enabled after signing and notarization are confirmed.",
  },
  installTitle: { de: "Installieren und anmelden", en: "Install and sign in" },
  installBody: {
    de: "Öffne Tiqloo und melde dich mit derselben E-Mail-Adresse an. Aktiviere anschließend die benötigten macOS-Berechtigungen.",
    en: "Open Tiqloo and sign in with the same email address. Then enable the required macOS permissions.",
  },
  syncTitle: { de: "Ersten Eintrag synchronisieren", en: "Sync your first entry" },
  syncPending: {
    de: "Sobald Tiqloo Aktivität erfasst, erscheint der erste Eintrag automatisch hier.",
    en: "As soon as Tiqloo records activity, your first entry will appear here automatically.",
  },
  syncDone: {
    de: "Der erste Zeiteintrag ist angekommen. Tiqloo ist verbunden.",
    en: "Your first time entry has arrived. Tiqloo is connected.",
  },
  openToday: { de: "Zur Heute-Übersicht", en: "Open Today" },
  trialPrefix: { de: "Deine Testphase läuft noch", en: "Your trial has" },
  trialSuffix: { de: "Tage.", en: "days remaining." },
  done: { de: "Erledigt", en: "Done" },
  next: { de: "Als Nächstes", en: "Next" },
} satisfies Record<string, Translated>;

// --- app/(auth)/reset-password (components/ResetPasswordForm.tsx) ------

export const resetPassword = {
  requestTitle: { de: "Passwort zurücksetzen", en: "Reset Password" },
  setNewTitle: { de: "Neues Passwort setzen", en: "Set New Password" },
  newPassword: { de: "Neues Passwort", en: "New Password" },
  newPasswordConfirm: { de: "Neues Passwort bestätigen", en: "Confirm New Password" },
  passwordMismatchError: {
    de: "Die Passwörter stimmen nicht überein.",
    en: "The passwords do not match.",
  },
  requestGenericError: { de: "Anfrage fehlgeschlagen.", en: "Request failed." },
  updateGenericError: {
    de: "Passwort konnte nicht gesetzt werden.",
    en: "Password could not be set.",
  },
  requestSuccess: {
    de: "Falls ein Konto mit dieser E-Mail existiert, wurde eine E-Mail zum Zurücksetzen des Passworts verschickt.",
    en: "If an account exists for this email, a password reset email has been sent.",
  },
  sending: { de: "Wird gesendet…", en: "Sending…" },
  sendLink: { de: "Link zum Zurücksetzen senden", en: "Send Reset Link" },
  savingPassword: { de: "Wird gespeichert…", en: "Saving…" },
  savePassword: { de: "Passwort speichern", en: "Save Password" },
  backToLogin: { de: "Zurück zum Login", en: "Back to Login" },
} satisfies Record<string, Translated>;

// --- app/page.tsx (public homepage) ------------------------------------

export const home = {
  navPrimaryLabel: { de: "Hauptnavigation", en: "Primary navigation" },
  navAbout: { de: "Das ist Tiqloo", en: "About Tiqloo" },
  navFeatures: { de: "Funktionen", en: "Features" },
  navPricing: { de: "Preis", en: "Pricing" },
  navSignIn: { de: "Anmelden", en: "Sign In" },
  navSignUp: { de: "Registrieren", en: "Sign Up" },
  navTryTiqloo: { de: "Tiqloo ausprobieren", en: "Try Tiqloo" },
  socialLabel: { de: "Tiqloo in sozialen Medien", en: "Tiqloo on social media" },
  socialUnavailable: { de: "Bald verfügbar", en: "Coming soon" },

  heroEyebrow: { de: "Läuft im Hintergrund", en: "Runs in the Background" },
  heroTitle: {
    de: "Zeit erfassen, ohne daran zu denken.",
    en: "Time tracking, without thinking about it.",
  },
  heroBody: {
    de: "Tiqloo beobachtet Login, Sperren und Ruhezustand auf deinem Mac (Windows folgt) und erfasst deine Arbeitszeit automatisch — kein Start-/Stopp-Knopf, den du vergessen kannst. Welchem Projekt die Zeit gehört, ordnest du danach zu.",
    en: "Tiqloo watches login, lock, and sleep on your Mac (Windows coming soon) and tracks your work time automatically — no start/stop button to forget. Which project the time belongs to, you assign afterwards.",
  },
  heroCtaStart: { de: "Kostenlos starten", en: "Start for Free" },
  heroCtaLogin: { de: "Anmelden", en: "Sign In" },
  heroTrialNote: {
    de: "7 Tage kostenlos · keine Kreditkarte nötig",
    en: "7 days free · no credit card required",
  },

  timelineWindowTitle: { de: "Tiqloo — Heute", en: "Tiqloo — Today" },
  timelineSegmentPresent: { de: "Anwesend", en: "Present" },
  timelineSegmentBreak: { de: "Pause", en: "Break" },
  timelineSegmentClient: { de: "Client X", en: "Client X" },
  timelineLoginTime: { de: "09:02 Login", en: "09:02 Login" },
  timelineSleepTime: { de: "18:47 Ruhezustand", en: "18:47 Sleep" },
  timelineLegendAuto: { de: "Automatisch erfasst", en: "Automatically tracked" },
  timelineLegendProject: { de: "Client X zugeordnet", en: "Assigned to Client X" },

  howItWorksTitle: { de: "So funktioniert's", en: "How It Works" },
  step1Title: { de: "Läuft automatisch", en: "Runs Automatically" },
  step1Body: {
    de: "Login, Wake, Sleep und Bildschirmsperre werden erfasst, sobald du am Rechner bist — ohne dass du etwas anklickst.",
    en: "Login, wake, sleep, and screen lock are tracked as soon as you're at your computer — without clicking anything.",
  },
  step2Title: { de: "Du ordnest zu", en: "You Assign It" },
  step2Body: {
    de: "Erfasste Zeit im Nachhinein einem Projekt oder Kunden zuweisen, in der App oder direkt im Web-Dashboard.",
    en: "Assign tracked time to a project or customer afterwards, in the app or directly in the web dashboard.",
  },
  step3Title: { de: "Du exportierst", en: "You Export It" },
  step3Body: {
    de: "Historie ansehen und den gewählten Zeitraum als CSV exportieren — für Excel, Numbers oder die Buchhaltung.",
    en: "View your history and export the selected period as CSV — for Excel, Numbers, or accounting.",
  },

  featuresTitle: { de: "Was Tiqloo macht", en: "What Tiqloo Does" },
  feature1Title: { de: "Automatisches Tracking", en: "Automatic Tracking" },
  feature1Body: {
    de: "Erfasst Anwesenheit anhand von Login, Wake/Sleep und Bildschirmsperre — kein manuelles Starten oder Stoppen nötig.",
    en: "Tracks presence based on login, wake/sleep, and screen lock — no manual starting or stopping needed.",
  },
  feature2Title: { de: "Projekte", en: "Projects" },
  feature2Body: {
    de: "Erfasste Zeit im Nachhinein einzelnen Projekten oder Kunden zuordnen, statt jede Session einzeln zu takten.",
    en: "Assign tracked time to individual projects or customers afterwards, instead of timing every session by hand.",
  },
  feature3Title: { de: "Historie & Export", en: "History & Export" },
  feature3Body: {
    de: "Vergangene Tage einsehen und den gewählten Zeitraum als CSV exportieren — passend für Excel, Numbers oder die Buchhaltung.",
    en: "Review past days and export the selected period as CSV — suited for Excel, Numbers, or accounting.",
  },
  feature4Title: { de: "Web-Dashboard", en: "Web Dashboard" },
  feature4Body: {
    de: "Heute-Übersicht, Historie, Projekte und Einstellungen auch im Browser abrufbar — mit demselben Account wie in der App.",
    en: "Today overview, history, projects, and settings also available in the browser — with the same account as the app.",
  },
  feature5Title: { de: "7 Tage kostenlos testen", en: "Try It Free for 7 Days" },
  feature5Body: {
    de: "Voller Funktionsumfang während der Testphase, danach ein einfaches Abo — jederzeit über die Einstellungen verwaltbar.",
    en: "Full functionality during the trial, then a simple subscription — manageable anytime via settings.",
  },

  downloadEyebrow: { de: "Desktop-App", en: "Desktop app" },
  downloadTitle: { de: "Tiqloo für Mac", en: "Tiqloo for Mac" },
  downloadBody: {
    de: "Lade die signierte und von Apple geprüfte Tiqloo-App herunter. Öffne danach das DMG und ziehe Tiqloo in den Programme-Ordner.",
    en: "Download the signed and Apple-notarized Tiqloo app. Then open the DMG and drag Tiqloo into Applications.",
  },
  downloadBetaBody: {
    de: "Das ist eine Beta-Version. Sie ist noch nicht von Apple notarisiert, deshalb warnt macOS beim ersten Start. Lade sie nur von dieser Seite.",
    en: "This is a beta version. It is not yet notarized by Apple, so macOS warns on first launch. Only download it from this page.",
  },
  downloadBetaStepsTitle: { de: "So öffnest du die Beta", en: "How to open the beta" },
  downloadBetaStep1: {
    de: "DMG öffnen und Tiqloo in den Ordner „Programme“ ziehen.",
    en: "Open the DMG and drag Tiqloo into Applications.",
  },
  downloadBetaStep2: {
    de: "Tiqloo starten. macOS meldet, dass die App nicht überprüft werden konnte – das ist bei dieser Beta erwartet.",
    en: "Launch Tiqloo. macOS says the app could not be verified – this is expected for this beta.",
  },
  downloadBetaStep3: {
    de: "Systemeinstellungen → Datenschutz & Sicherheit öffnen, nach unten scrollen und neben „Tiqloo“ auf „Trotzdem öffnen“ klicken.",
    en: "Open System Settings → Privacy & Security, scroll down and click \"Open Anyway\" next to \"Tiqloo\".",
  },
  downloadBetaStep4: {
    de: "Mit dem Passwort bestätigen. Das ist nur beim ersten Start nötig.",
    en: "Confirm with your password. This is only needed on first launch.",
  },
  downloadAction: { de: "Für Mac herunterladen", en: "Download for Mac" },
  downloadVersion: { de: "Version", en: "Version" },
  downloadRequirement: { de: "Voraussetzung", en: "Requirement" },
  downloadSize: { de: "Größe", en: "Size" },
  downloadUnavailable: {
    de: "Der sichere Mac-Download wird gerade signiert und von Apple geprüft. Er erscheint hier automatisch, sobald die Freigabe abgeschlossen ist.",
    en: "The secure Mac download is currently being signed and verified by Apple. It will appear here automatically once release approval is complete.",
  },

  pricingEyebrow: { de: "Preis", en: "Pricing" },
  pricingTitle: { de: "Ein Plan. Alles dabei.", en: "One Plan. Everything Included." },
  pricingBody: {
    de: "Kein Feature-Gating, keine Staffelung — voller Funktionsumfang ab dem ersten Tag.",
    en: "No feature gating, no tiers — full functionality from day one.",
  },
  pricingAmount: { de: "9,99 €", en: "€9.99" },
  pricingPeriod: { de: "/ Monat", en: "/ month" },
  pricingTrialNote: {
    de: "7 Tage kostenlos testen, danach monatlich kündbar",
    en: "7 days free, cancel anytime after",
  },
  pricingFeature1: { de: "Automatisches Tracking, Mac + Web", en: "Automatic tracking, Mac + Web" },
  pricingFeature2: { de: "Unbegrenzt Projekte & Kunden", en: "Unlimited projects & customers" },
  pricingFeature3: { de: "Historie mit Diagrammen, CSV & PDF-Export", en: "History with charts, CSV & PDF export" },
  pricingFeature4: { de: "Cloud-Sync zwischen App und Web", en: "Cloud sync between app and web" },
  pricingCta: { de: "Jetzt kostenlos testen", en: "Start Your Free Trial" },

  narrativeTag1: { de: "Für wen", en: "Who It's For" },
  narrativeHeading1: {
    de: "Gebaut für Freelancer und Entwickler, die das Tracken vergessen",
    en: "Built for freelancers and developers who forget to track",
  },
  narrativeBody1: {
    de: "Ein manueller Timer wird im Arbeitsalltag zuverlässig vergessen — beim Kunden-Call, beim Debuggen, beim Wechsel zwischen Projekten. Tiqloo setzt deshalb nicht auf Disziplin, sondern erfasst Anwesenheit automatisch im Hintergrund, sobald du am Rechner bist.",
    en: "A manual timer reliably gets forgotten in everyday work — during a client call, while debugging, when switching between projects. Tiqloo doesn't rely on discipline, it tracks presence automatically in the background as soon as you're at your computer.",
  },
  narrativeTag2: { de: "Ehrlich", en: "Honest" },
  narrativeHeading2: {
    de: "Automatik zuerst, Zuordnung im Nachhinein",
    en: "Automatic First, Assignment Afterwards",
  },
  narrativeBody2: {
    de: "Erfasst wird zunächst nur Anwesenheitszeit, keine App- oder Website-Nutzung. Welchem Projekt diese Zeit gehört, ordnest du danach zu — in der App oder direkt hier im Dashboard.",
    en: "Only presence time is tracked at first, never app or website usage. Which project this time belongs to, you assign afterwards — in the app or directly here in the dashboard.",
  },
  narrativeTag3: { de: "Plattformübergreifend", en: "Cross-Platform" },
  narrativeHeading3: { de: "Ein Account, App und Web", en: "One Account, App and Web" },
  narrativeBody3: {
    de: "Login, Historie und Projekte sind zwischen der macOS-App (Windows in Arbeit) und diesem Web-Dashboard synchron — derselbe Account, dieselben Daten, egal von wo du gerade draufschaust.",
    en: "Login, history, and projects stay in sync between the macOS app (Windows in progress) and this web dashboard — the same account, the same data, no matter where you're looking from.",
  },

  footerSupport: {
    de: "Fragen zu deinem Account? Erreichbar über die Support-Adresse in deiner Bestätigungs-E-Mail.",
    en: "Questions about your account? Reach us via the support address in your confirmation email.",
  },
} satisfies Record<string, Translated>;

// --- history/export/route.ts + history/export/pdf/route.ts -------------
// The 403 plain-text response a visitor sees if they follow the export
// link without an active trial/subscription. The generated file CONTENT
// itself (CSV columns, PDF body) deliberately stays German-only in this
// ticket — same scope decision the native app made in Ticket 004 (see
// its "Bewusst NICHT angefasst" section), which deferred export-label
// localization to its own follow-up ticket (015) rather than folding it
// into the UI-text pass. lib/format.ts#formatHistoryCsv and
// lib/pdf/history-export-document.tsx both still say so in their own
// comments.
export const exportGate = {
  noAccess: {
    de: "Kein aktiver Testzeitraum oder Abo mehr. Bitte Abo verwalten, um wieder auf deine Daten zuzugreifen.",
    en: "No active trial or subscription. Please manage your subscription to regain access to your data.",
  },
} satisfies Record<string, Translated>;

// --- app/(dashboard)/dashboard/workspaces/new (Ticket 100) --------------
export const workspaces = {
  pageTitle: { de: "Unternehmens-Workspace erstellen", en: "Create organization workspace" },
  pageDescription: {
    de: "Erstelle einen eigenen Workspace, um Tiqloo gemeinsam mit deinem Team zu nutzen. Dein persönlicher Workspace bleibt davon unberührt bestehen.",
    en: "Create your own workspace to use Tiqloo together with your team. Your personal workspace stays exactly as it is.",
  },
  nameLabel: { de: "Unternehmensname", en: "Organization name" },
  namePlaceholder: { de: "z. B. PROMOS Consult", en: "e.g. Acme Inc." },
  createButton: { de: "Workspace erstellen", en: "Create workspace" },
  creating: { de: "Wird erstellt…", en: "Creating…" },
  nameRequiredError: { de: "Bitte gib einen Unternehmensnamen ein.", en: "Please enter an organization name." },
  nameTooLongError: {
    de: "Der Name darf höchstens 100 Zeichen lang sein.",
    en: "The name must not exceed 100 characters.",
  },
  createError: {
    de: "Der Workspace konnte nicht erstellt werden. Bitte versuche es erneut.",
    en: "The workspace could not be created. Please try again.",
  },
  createSuccess: { de: "Workspace wurde erstellt.", en: "Workspace was created." },
} satisfies Record<string, Translated>;

// --- Ticket 103: Workspace-Wechsel --------------------------------------
export const workspaceSwitcher = {
  menuLabel: { de: "Workspace wechseln", en: "Switch workspace" },
  // Shown only if the active workspace id somehow isn't in the caller's
  // own membership list (should be unreachable — getWorkspaceSwitcherData
  // resolves activeWorkspaceId FROM that same list — but a label beats a
  // blank/undefined string if it ever happens).
  fallbackLabel: { de: "Workspace", en: "Workspace" },
  // Ticket 112 — links to app/(dashboard)/dashboard/workspaces/[workspaceId]/leave.
  leaveLink: { de: "Verlassen", en: "Leave" },
  // Ticket 174 — role subtitle shown under each ORGANIZATION entry (never
  // under PERSONAL, whose own name already says everything there is to
  // say). Same three role strings as every other role-label namespace in
  // this file (e.g. workspaceMembers below) — duplicated per this
  // project's established "small string sets stay local to their own
  // namespace" convention rather than a shared cross-namespace const.
  roleOwner: { de: "Owner", en: "Owner" },
  roleAdmin: { de: "Admin", en: "Admin" },
  roleMember: { de: "Mitglied", en: "Member" },
  organizationLabel: { de: "Unternehmen", en: "Organization" },
  // Ticket 174 — links to the already-existing Ticket 100 flow
  // (app/(dashboard)/dashboard/workspaces/new), same createButton copy
  // components/SettingsClient.tsx's own WorkspaceSection already uses —
  // this is a second, more convenient entry point to the SAME page, not
  // a new capability.
  createWorkspaceLink: { de: "Workspace erstellen", en: "Create workspace" },
} satisfies Record<string, Translated>;

// --- Ticket 102: Mitarbeiter einladen -----------------------------------
export const inviteMember = {
  pageTitle: { de: "Mitarbeiter einladen", en: "Invite a team member" },
  pageDescription: {
    de: "Lade ein bestehendes oder neues Tiqloo-Konto in diesen Workspace ein.",
    en: "Invite an existing or new Tiqloo account to this workspace.",
  },
  emailLabel: { de: "E-Mail-Adresse", en: "Email address" },
  emailPlaceholder: { de: "max@firma.de", en: "max@company.com" },
  roleLabel: { de: "Rolle", en: "Role" },
  roleMember: { de: "Mitglied", en: "Member" },
  roleAdmin: { de: "Admin", en: "Admin" },
  submitButton: { de: "Einladung erstellen", en: "Create invitation" },
  submitting: { de: "Wird erstellt…", en: "Creating…" },
  emailRequiredError: { de: "Bitte gib eine E-Mail-Adresse ein.", en: "Please enter an email address." },
  emailInvalidError: {
    de: "Das sieht nicht wie eine gültige E-Mail-Adresse aus.",
    en: "This does not look like a valid email address.",
  },
  submitError: {
    de: "Die Einladung konnte nicht erstellt werden. Bitte versuche es erneut.",
    en: "The invitation could not be created. Please try again.",
  },
  linkCreatedTitle: { de: "Einladungslink erstellt", en: "Invitation link created" },
  linkCreatedDescription: {
    de: "Teile diesen Link mit der eingeladenen Person — er ist 7 Tage gültig und kann nur einmal verwendet werden. Es wurde noch keine E-Mail verschickt.",
    en: "Share this link with the invited person — it is valid for 7 days and can only be used once. No email has been sent yet.",
  },
  copyLinkButton: { de: "Link kopieren", en: "Copy link" },
  linkCopied: { de: "Link kopiert.", en: "Link copied." },
  copyLinkError: {
    de: "Der Link konnte nicht automatisch kopiert werden. Bitte kopiere ihn manuell.",
    en: "The link could not be copied automatically. Please copy it manually.",
  },
  inviteAnotherButton: { de: "Weitere Person einladen", en: "Invite another person" },
} satisfies Record<string, Translated>;

// --- Ticket 102: /invite/accept -----------------------------------------
export const acceptInvite = {
  pageTitle: { de: "Workspace-Einladung", en: "Workspace invitation" },
  invalidTitle: { de: "Einladung ungültig", en: "Invitation invalid" },
  invalidDescription: {
    de: "Dieser Einladungslink ist ungültig, abgelaufen oder wurde bereits verwendet. Bitte bitte die einladende Person um einen neuen Link.",
    en: "This invitation link is invalid, expired, or has already been used. Please ask whoever invited you for a new link.",
  },
  invitedAs: { de: "eingeladen als", en: "invited as" },
  roleMember: { de: "Mitglied", en: "Member" },
  roleAdmin: { de: "Admin", en: "Admin" },
  needAccountDescription: {
    de: "Melde dich an oder registriere dich, um dieser Einladung zu folgen.",
    en: "Log in or register to follow this invitation.",
  },
  loginButton: { de: "Anmelden", en: "Log in" },
  registerButton: { de: "Registrieren", en: "Register" },
  registerHint: {
    de: "Nach der Registrierung musst du deine E-Mail-Adresse bestätigen — kehre danach zu diesem Link zurück, um beizutreten.",
    en: "After registering you'll need to confirm your email — come back to this link afterwards to join.",
  },
  wrongAccountTitle: { de: "Falsches Konto angemeldet", en: "Wrong account signed in" },
  wrongAccountDescription: {
    de: "Diese Einladung ist an eine andere E-Mail-Adresse gerichtet als dein aktuell angemeldetes Konto. Melde dich mit dem richtigen Konto an, um beizutreten.",
    en: "This invitation was sent to a different email address than your currently signed-in account. Log in with the correct account to join.",
  },
  acceptButton: { de: "Einladung annehmen", en: "Accept invitation" },
  accepting: { de: "Wird angenommen…", en: "Accepting…" },
  acceptError: {
    de: "Die Einladung konnte nicht angenommen werden. Bitte versuche es erneut.",
    en: "The invitation could not be accepted. Please try again.",
  },
  acceptedTitle: { de: "Willkommen im Team", en: "Welcome to the team" },
  goToDashboardButton: { de: "Zum Dashboard", en: "Go to dashboard" },
} satisfies Record<string, Translated>;

// --- Ticket 183 (Fall E aus 168): offene Einladung beim Login ----------
// Anders als acceptInvite oben (eigene Seite, per Token aus dem
// Einladungslink) ist das hier ein dismissbares Banner im Dashboard, für
// einen Nutzer, der nie auf den Link geklickt hat.
export const pendingInvitationBanner = {
  acceptButton: { de: "Annehmen", en: "Accept" },
  accepting: { de: "Wird angenommen…", en: "Accepting…" },
  dismissButton: { de: "Später", en: "Later" },
  acceptError: {
    de: "Die Einladung konnte nicht angenommen werden. Bitte versuche es erneut.",
    en: "The invitation could not be accepted. Please try again.",
  },
} satisfies Record<string, Translated>;

// Interpolated (needs the workspace's name), so a function rather than a
// static Translated entry — same pattern as leaveWorkspacePageDescription
// above.
export function pendingInvitationBannerMessage(lang: Lang, workspaceName: string): string {
  return lang === "de"
    ? `Du wurdest zu „${workspaceName}“ eingeladen.`
    : `You've been invited to "${workspaceName}".`;
}

// --- Ticket 110: Workspace-Mitgliederübersicht --------------------------
export const workspaceMembers = {
  pageTitle: { de: "Mitglieder", en: "Members" },
  pageDescription: {
    de: "Alle Mitglieder und offenen Einladungen dieses Workspace.",
    en: "Every member and open invitation for this workspace.",
  },
  columnName: { de: "Name", en: "Name" },
  columnEmail: { de: "E-Mail", en: "Email" },
  columnRole: { de: "Rolle", en: "Role" },
  columnStatus: { de: "Status", en: "Status" },
  columnSince: { de: "Seit", en: "Since" },
  roleOwner: { de: "Owner", en: "Owner" },
  roleAdmin: { de: "Admin", en: "Admin" },
  roleMember: { de: "Mitglied", en: "Member" },
  statusActive: { de: "Aktiv", en: "Active" },
  statusInvited: { de: "Eingeladen", en: "Invited" },
  statusInvitationExpired: { de: "Einladung abgelaufen", en: "Invitation expired" },
  statusInvitationRevoked: { de: "Deaktiviert", en: "Deactivated" },
  noDisplayNameFallback: { de: "(kein Name hinterlegt)", en: "(no name set)" },
  emptyState: { de: "Dieser Workspace hat noch keine Mitglieder.", en: "This workspace has no members yet." },
  loadError: {
    de: "Die Mitgliederliste konnte nicht geladen werden.",
    en: "The member list could not be loaded.",
  },
  forbiddenError: {
    de: "Nur Owner und Admins können die Mitgliederübersicht sehen.",
    en: "Only owners and admins can view the members overview.",
  },
  roleChangeError: {
    de: "Die Rolle konnte nicht geändert werden. Bitte versuche es erneut.",
    en: "The role could not be changed. Please try again.",
  },
  roleChangeSuccess: { de: "Rolle wurde geändert.", en: "Role was changed." },
  // Ticket 111.
  removeButton: { de: "Entfernen", en: "Remove" },
  confirmRemove: { de: "Wirklich entfernen?", en: "Really remove?" },
  cancelRemove: { de: "Abbrechen", en: "Cancel" },
  removing: { de: "Wird entfernt…", en: "Removing…" },
  removeSuccess: { de: "Mitglied wurde entfernt.", en: "Member was removed." },
  removeError: {
    de: "Das Mitglied konnte nicht entfernt werden. Bitte versuche es erneut.",
    en: "The member could not be removed. Please try again.",
  },
  // Ticket 113.
  transferButton: { de: "Als Owner festlegen", en: "Make owner" },
  transferPasswordPrompt: { de: "Zur Bestätigung dein Passwort eingeben", en: "Enter your password to confirm" },
  confirmTransfer: { de: "Übertragen", en: "Transfer" },
  transferring: { de: "Wird übertragen…", en: "Transferring…" },
  transferSuccess: { de: "Eigentümerschaft wurde übertragen.", en: "Ownership was transferred." },
  transferError: {
    de: "Die Eigentümerschaft konnte nicht übertragen werden. Bitte versuche es erneut.",
    en: "Ownership could not be transferred. Please try again.",
  },
  transferWrongPasswordError: { de: "Falsches Passwort.", en: "Wrong password." },
  // Ticket 115 — die Einladungsverwaltung (erneut senden/widerrufen/Rolle
  // ändern/Link kopieren) lebt auf einer eigenen Seite, siehe
  // WorkspaceInvitationsClient.tsx.
  manageInvitationsLink: { de: "Einladungen verwalten", en: "Manage invitations" },
  workspaceSettingsLink: { de: "Workspace-Einstellungen", en: "Workspace settings" },
} satisfies Record<string, Translated>;

// --- Ticket 115: Einladungsverwaltung ------------------------------------
export const workspaceInvitations = {
  pageTitle: { de: "Einladungen", en: "Invitations" },
  pageDescription: {
    de: "Offene, abgelaufene und widerrufene Einladungen dieses Workspace verwalten.",
    en: "Manage this workspace's open, expired and revoked invitations.",
  },
  backToMembersLink: { de: "Zurück zu den Mitgliedern", en: "Back to members" },
  columnEmail: { de: "E-Mail", en: "Email" },
  columnRole: { de: "Rolle", en: "Role" },
  columnSent: { de: "Versendet", en: "Sent" },
  columnStatus: { de: "Status", en: "Status" },
  roleAdmin: { de: "Admin", en: "Admin" },
  roleMember: { de: "Mitglied", en: "Member" },
  statusPending: { de: "Offen", en: "Pending" },
  statusExpired: { de: "Abgelaufen", en: "Expired" },
  statusRevoked: { de: "Widerrufen", en: "Revoked" },
  statusAccepted: { de: "Angenommen", en: "Accepted" },
  emptyState: {
    de: "Dieser Workspace hat keine offenen, abgelaufenen oder widerrufenen Einladungen.",
    en: "This workspace has no open, expired or revoked invitations.",
  },
  loadError: {
    de: "Die Einladungsliste konnte nicht geladen werden.",
    en: "The invitation list could not be loaded.",
  },
  forbiddenError: {
    de: "Nur Owner und Admins können Einladungen verwalten.",
    en: "Only owners and admins can manage invitations.",
  },
  resendButton: { de: "Erneut senden", en: "Resend" },
  resending: { de: "Wird gesendet…", en: "Sending…" },
  resendSuccess: { de: "Neuer Einladungslink erstellt.", en: "A new invitation link was created." },
  resendError: {
    de: "Die Einladung konnte nicht erneut gesendet werden. Bitte versuche es erneut.",
    en: "The invitation could not be resent. Please try again.",
  },
  // Ticket 115 AK: "sicheren Einladungslink kopieren" — da nur der Hash des
  // Tokens gespeichert wird (nie das Klartext-Token selbst), gibt es für
  // eine bestehende Einladung keinen abrufbaren Link ohne Rotation; "erneut
  // senden" ist deshalb der einzige Weg, an einen frischen, kopierbaren
  // Link zu kommen — dieselbe Aktion erfüllt beide AK-Punkte zugleich.
  linkCreatedDescription: {
    de: "Teile diesen neuen Link mit der eingeladenen Person — der alte Link funktioniert nicht mehr.",
    en: "Share this new link with the invited person — the old link no longer works.",
  },
  copyLinkButton: { de: "Link kopieren", en: "Copy link" },
  linkCopied: { de: "Link kopiert.", en: "Link copied." },
  copyLinkError: {
    de: "Der Link konnte nicht automatisch kopiert werden. Bitte kopiere ihn manuell.",
    en: "The link could not be copied automatically. Please copy it manually.",
  },
  revokeButton: { de: "Widerrufen", en: "Revoke" },
  confirmRevoke: { de: "Wirklich widerrufen?", en: "Really revoke?" },
  cancelRevoke: { de: "Abbrechen", en: "Cancel" },
  revoking: { de: "Wird widerrufen…", en: "Revoking…" },
  revokeSuccess: { de: "Einladung wurde widerrufen.", en: "Invitation was revoked." },
  revokeError: {
    de: "Die Einladung konnte nicht widerrufen werden. Bitte versuche es erneut.",
    en: "The invitation could not be revoked. Please try again.",
  },
  roleChangeSuccess: { de: "Rolle wurde geändert.", en: "Role was changed." },
  roleChangeError: {
    de: "Die Rolle konnte nicht geändert werden. Bitte versuche es erneut.",
    en: "The role could not be changed. Please try again.",
  },
} satisfies Record<string, Translated>;

// --- Ticket 117: Workspace-Einstellungen ---------------------------------
export const workspaceSettings = {
  pageTitle: { de: "Workspace-Einstellungen", en: "Workspace settings" },
  pageDescription: {
    de: "Name, Zeitzone, Sprache und Formate dieses Workspace verwalten.",
    en: "Manage this workspace's name, timezone, language and formats.",
  },
  loadError: {
    de: "Die Einstellungen konnten nicht geladen werden.",
    en: "The settings could not be loaded.",
  },
  forbiddenError: {
    de: "Du bist kein Mitglied dieses Workspace.",
    en: "You are not a member of this workspace.",
  },
  nameLabel: { de: "Name", en: "Name" },
  timezoneLabel: { de: "Zeitzone", en: "Timezone" },
  defaultLanguageLabel: { de: "Standardsprache", en: "Default language" },
  languageDe: { de: "Deutsch", en: "German" },
  languageEn: { de: "Englisch", en: "English" },
  weekStartLabel: { de: "Wochenbeginn", en: "Week start" },
  weekStartMonday: { de: "Montag", en: "Monday" },
  weekStartSunday: { de: "Sonntag", en: "Sunday" },
  dateFormatLabel: { de: "Datumsformat", en: "Date format" },
  timeFormatLabel: { de: "Zeitformat", en: "Time format" },
  timeFormat24h: { de: "24-Stunden (14:30)", en: "24-hour (14:30)" },
  timeFormat12h: { de: "12-Stunden (2:30 PM)", en: "12-hour (2:30 PM)" },
  saveButton: { de: "Speichern", en: "Save" },
  saving: { de: "Wird gespeichert…", en: "Saving…" },
  saveSuccess: { de: "Einstellungen wurden gespeichert.", en: "Settings were saved." },
  saveError: {
    de: "Die Einstellungen konnten nicht gespeichert werden. Bitte versuche es erneut.",
    en: "The settings could not be saved. Please try again.",
  },
  nameRequiredError: { de: "Bitte gib einen Namen ein.", en: "Please enter a name." },
  nameTooLongError: {
    de: "Der Name darf höchstens 100 Zeichen lang sein.",
    en: "The name must not exceed 100 characters.",
  },
  // Nur Owner/Admin dürfen ändern (AK) — get_workspace_settings selbst ist
  // für jedes Mitglied lesbar (dieselbe "READ vs. WRITE"-Trennung wie
  // list_workspace_members/-invitations, 110/115), das Formular wird
  // deshalb schreibgeschützt statt ausgeblendet angezeigt.
  readOnlyNotice: {
    de: "Nur Owner und Admins können diese Einstellungen ändern.",
    en: "Only owners and admins can change these settings.",
  },
  logoTitle: { de: "Logo", en: "Logo" },
  logoUploadButton: { de: "Logo hochladen", en: "Upload logo" },
  logoUploading: { de: "Wird hochgeladen…", en: "Uploading…" },
  logoUploadSuccess: { de: "Logo wurde hochgeladen.", en: "Logo was uploaded." },
  logoUploadError: {
    de: "Das Logo konnte nicht hochgeladen werden. Bitte versuche es erneut.",
    en: "The logo could not be uploaded. Please try again.",
  },
  logoTypeError: {
    de: "Das Logo muss eine PNG-, JPEG- oder WebP-Datei sein.",
    en: "The logo must be a PNG, JPEG or WebP file.",
  },
  logoSizeError: { de: "Das Logo darf höchstens 2 MB groß sein.", en: "The logo must not exceed 2 MB." },
  logoRemoveButton: { de: "Logo entfernen", en: "Remove logo" },
  logoRemoving: { de: "Wird entfernt…", en: "Removing…" },
  logoRemoveSuccess: { de: "Logo wurde entfernt.", en: "Logo was removed." },
  logoRemoveError: {
    de: "Das Logo konnte nicht entfernt werden. Bitte versuche es erneut.",
    en: "The logo could not be removed. Please try again.",
  },
  logoEmptyState: { de: "Noch kein Logo hochgeladen.", en: "No logo uploaded yet." },
} satisfies Record<string, Translated>;

// --- Ticket 121: Team-Zeiten für Admins -----------------------------------
export const teamTimes = {
  pageTitle: { de: "Team-Zeiten", en: "Team times" },
  pageDescription: {
    de: "Erfasste Arbeitszeit deines Teams nach Tag, Mitarbeiter und Projekt.",
    en: "Your team's tracked working time by day, member and project.",
  },
  last7Days: { de: "Letzte 7 Tage", en: "Last 7 Days" },
  last30Days: { de: "Letzte 30 Tage", en: "Last 30 Days" },
  fromLabel: { de: "Von", en: "From" },
  toLabel: { de: "Bis", en: "To" },
  memberLabel: { de: "Mitarbeiter", en: "Member" },
  allMembers: { de: "Alle Mitarbeiter", en: "All members" },
  projectLabel: { de: "Projekt", en: "Project" },
  allProjects: { de: "Alle Projekte", en: "All projects" },
  apply: { de: "Anwenden", en: "Apply" },
  emptyState: {
    de: "Für diesen Zeitraum und diese Filter wurde keine Zeit erfasst.",
    en: "No time was tracked for this period and these filters.",
  },
  loadError: {
    de: "Die Team-Zeiten konnten nicht geladen werden.",
    en: "Team times could not be loaded.",
  },
  forbiddenError: {
    de: "Nur Owner und Admins können Team-Zeiten sehen.",
    en: "Only owners and admins can view team times.",
  },
} satisfies Record<string, Translated>;

// --- Ticket 191: Unternehmensübersicht / Team-Dashboard -----------------
export const companyOverview = {
  pageTitle: { de: "Übersicht", en: "Overview" },
  greeting: { de: "Guten Tag", en: "Hello" },
  membersLabel: { de: "Mitarbeiter", en: "Employees" },
  activeTodayLabel: { de: "Heute aktiv", en: "Active today" },
  totalTimeTodayLabel: { de: "Arbeitszeit heute", en: "Working time today" },
  runningTimersLabel: { de: "Laufende Timer", en: "Running timers" },
  currentlyActiveHeading: { de: "Aktuell aktiv", en: "Currently active" },
  timeTodayHeading: { de: "Arbeitszeit heute", en: "Working time today" },
  noRunningTimers: {
    de: "Gerade läuft kein Timer.",
    en: "No timer is currently running.",
  },
  noTimeToday: {
    de: "Heute wurde noch keine Zeit erfasst.",
    en: "No time has been tracked yet today.",
  },
  noMembersYet: {
    de: "Dieser Workspace hat noch keine Mitarbeiter.",
    en: "This workspace has no employees yet.",
  },
  loadError: {
    de: "Die Übersicht konnte nicht geladen werden.",
    en: "The overview could not be loaded.",
  },
  forbiddenError: {
    de: "Nur Owner und Admins können die Unternehmensübersicht sehen.",
    en: "Only owners and admins can view the company overview.",
  },
} satisfies Record<string, Translated>;

// --- Ticket 193: Unternehmensauswertungen --------------------------------
export const companyAnalytics = {
  pageTitle: { de: "Auswertungen", en: "Analytics" },
  pageDescription: {
    de: "Erfasste Arbeitszeit deines gesamten Unternehmens nach Mitarbeiter und Projekt.",
    en: "Your whole company's tracked working time by employee and project.",
  },
  last7Days: { de: "Letzte 7 Tage", en: "Last 7 Days" },
  last30Days: { de: "Letzte 30 Tage", en: "Last 30 Days" },
  fromLabel: { de: "Von", en: "From" },
  toLabel: { de: "Bis", en: "To" },
  memberLabel: { de: "Mitarbeiter", en: "Employee" },
  allMembers: { de: "Alle Mitarbeiter", en: "All employees" },
  projectLabel: { de: "Projekt", en: "Project" },
  allProjects: { de: "Alle Projekte", en: "All projects" },
  apply: { de: "Anwenden", en: "Apply" },
  totalTimeLabel: { de: "Gesamtzeit", en: "Total time" },
  workingDaysLabel: { de: "Arbeitstage", en: "Working days" },
  byMemberHeading: { de: "Zeit pro Mitarbeiter", en: "Time by employee" },
  byProjectHeading: { de: "Zeit pro Projekt", en: "Time by project" },
  emptyState: {
    de: "Für diesen Zeitraum und diese Filter wurde keine Zeit erfasst.",
    en: "No time was tracked for this period and these filters.",
  },
  loadError: {
    de: "Die Unternehmensauswertung konnte nicht geladen werden.",
    en: "The company analytics could not be loaded.",
  },
  forbiddenError: {
    de: "Nur Owner und Admins können Unternehmensauswertungen sehen.",
    en: "Only owners and admins can view company analytics.",
  },
} satisfies Record<string, Translated>;

// --- Ticket 192: Mitarbeiterprofil und Mitarbeiterdetails ---------------
export const employeeProfile = {
  memberSinceLabel: { de: "Mitglied seit", en: "Member since" },
  todayLabel: { de: "Heute", en: "Today" },
  thisWeekLabel: { de: "Diese Woche", en: "This week" },
  thisMonthLabel: { de: "Dieser Monat", en: "This month" },
  projectsHeading: { de: "Projekte", en: "Projects" },
  noProjectsInRange: {
    de: "Im gewählten Zeitraum wurde kein Projekt bearbeitet.",
    en: "No project was worked on in the selected period.",
  },
  entriesHeading: { de: "Zeiteinträge", en: "Time entries" },
  noEntriesInRange: {
    de: "Im gewählten Zeitraum wurden keine Zeiteinträge erfasst.",
    en: "No time entries were tracked in the selected period.",
  },
  running: { de: "läuft", en: "running" },
  fromLabel: { de: "Von", en: "From" },
  toLabel: { de: "Bis", en: "To" },
  projectLabel: { de: "Projekt", en: "Project" },
  allProjects: { de: "Alle Projekte", en: "All projects" },
  apply: { de: "Anwenden", en: "Apply" },
  backToMembers: { de: "Zurück zu den Mitarbeitern", en: "Back to employees" },
  loadError: {
    de: "Das Mitarbeiterprofil konnte nicht geladen werden.",
    en: "The employee profile could not be loaded.",
  },
  forbiddenError: {
    de: "Nur Owner und Admins können Mitarbeiterprofile sehen.",
    en: "Only owners and admins can view employee profiles.",
  },
  notFoundError: {
    de: "Dieser Mitarbeiter wurde in diesem Workspace nicht gefunden.",
    en: "This employee was not found in this workspace.",
  },
} satisfies Record<string, Translated>;

// --- Ticket 112: Workspace verlassen ------------------------------------
export const leaveWorkspace = {
  pageTitle: { de: "Workspace verlassen", en: "Leave workspace" },
  confirmButton: { de: "Ja, verlassen", en: "Yes, leave" },
  cancelButton: { de: "Abbrechen", en: "Cancel" },
  leaving: { de: "Wird verlassen…", en: "Leaving…" },
  leaveError: {
    de: "Der Workspace konnte nicht verlassen werden. Bitte versuche es erneut.",
    en: "The workspace could not be left. Please try again.",
  },
  lastOwnerError: {
    de: "Du bist die einzige Owner-Person dieses Workspace und kannst ihn deshalb nicht verlassen. Übertrage zuerst die Eigentümerschaft an ein anderes Mitglied.",
    en: "You are the only owner of this workspace, so you cannot leave it. Transfer ownership to another member first.",
  },
  leftTitle: { de: "Workspace verlassen", en: "Workspace left" },
  goToDashboardButton: { de: "Zum Dashboard", en: "Go to dashboard" },
  notAMemberError: {
    de: "Dieser Workspace existiert nicht oder du bist kein Mitglied.",
    en: "This workspace does not exist, or you are not a member.",
  },
} satisfies Record<string, Translated>;

// Interpolated (needs the workspace's name), so a function rather than a
// static Translated entry — same pattern as emailChangeSuccessMessage
// above.
export function leaveWorkspacePageDescription(lang: Lang, workspaceName: string): string {
  return lang === "de"
    ? `Möchtest du „${workspaceName}“ wirklich verlassen? Deine persönlichen Daten und dein Tiqloo-Konto bleiben davon unberührt.`
    : `Do you really want to leave "${workspaceName}"? Your personal data and Tiqloo account are unaffected.`;
}

// --- app/(admin)/admin — admin console (GitHub #73/#74, Epic #77) -------

export const admin = {
  pageTitle: { de: "Admin-Konsole", en: "Admin console" },
  navLink: { de: "Admin-Konsole", en: "Admin console" },
  badge: { de: "Admin", en: "Admin" },
  backToDashboard: { de: "Zum Dashboard", en: "To the dashboard" },
  searchLabel: { de: "Kunde suchen", en: "Find customer" },
  searchPlaceholder: { de: "E-Mail-Adresse oder Teil davon", en: "Email address or part of it" },
  searchSubmit: { de: "Suchen", en: "Search" },
  searchHint: { de: "Mindestens 2 Zeichen. Höchstens 20 Treffer.", en: "At least 2 characters. At most 20 results." },
  noResults: { de: "Keine Kunden gefunden.", en: "No customers found." },
  columnEmail: { de: "E-Mail", en: "Email" },
  columnStatus: { de: "Abo", en: "Subscription" },
  columnSince: { de: "Registriert", en: "Signed up" },
  backToSearch: { de: "Zur Suche", en: "Back to search" },
  customerNotFound: { de: "Kunde nicht gefunden.", en: "Customer not found." },
  access: { de: "Zugang", en: "Access" },
  accessYes: { de: "Hat Zugang", en: "Has access" },
  accessNo: { de: "Kein Zugang", en: "No access" },
  subscription: { de: "Abo", en: "Subscription" },
  periodEnd: { de: "Laufzeit bis {d}", en: "Runs until {d}" },
  noSubscription: { de: "Keine Abo-Zeile", en: "No subscription row" },
  openInStripe: { de: "In Stripe öffnen", en: "Open in Stripe" },
  noStripeCustomer: { de: "Kein Stripe-Kunde", en: "No Stripe customer" },
  lastAppActivity: { de: "Letzte App-Aktivität", en: "Last app activity" },
  never: { de: "nie", en: "never" },
  entriesLast7Days: { de: "Einträge (7 Tage)", en: "Entries (7 days)" },
  projects: { de: "Projekte", en: "Projects" },
  signedUp: { de: "Registriert am {d}", en: "Signed up on {d}" },
  lastSignIn: { de: "Letzte Anmeldung: {d}", en: "Last sign-in: {d}" },
  hintsTitle: { de: "Hinweise", en: "Notes" },
  noHints: { de: "Alles unauffällig.", en: "Nothing unusual." },
  hints: {
    no_access: { de: "Kein Zugang zur App – Abo abgelaufen, gekündigt oder nie abgeschlossen.", en: "No access to the app — subscription expired, canceled or never started." },
    app_never_tracked: { de: "Die Mac-App hat noch nie automatisch erfasst (nicht installiert oder nie angemeldet).", en: "The Mac app has never tracked automatically (not installed or never signed in)." },
    app_inactive: { de: "Die Mac-App war seit über 3 Tagen nicht aktiv.", en: "The Mac app hasn't been active for more than 3 days." },
    no_stripe_customer: { de: "Kein Stripe-Kunde – das Kundenportal lässt sich nicht öffnen, der Kunde muss über „Abo abschließen“ gehen.", en: "No Stripe customer — the billing portal can't open; the customer has to use “Subscribe”." },
    email_unconfirmed: { de: "E-Mail-Adresse ist nicht bestätigt.", en: "Email address is not confirmed." },
  } satisfies Record<string, Translated>,
  auditNote: { de: "Das Öffnen dieser Seite wird im Admin-Protokoll vermerkt.", en: "Opening this page is recorded in the admin log." },
  // Courtesy access (GitHub #75, decision D10)
  grantsTitle: { de: "Kulanz-Zugang", en: "Courtesy access" },
  grantsIntro: {
    de: "Unabhängig von Stripe: gibt Zugang bis zum gewählten Tag (23:59 Uhr). Auch für „Testzeitraum verlängern“. Jede Aktion wird protokolliert.",
    en: "Independent of Stripe: grants access until the chosen day (11:59 pm). Also for “extend trial”. Every action is logged.",
  },
  grantUntilLabel: { de: "Zugang bis", en: "Access until" },
  grantReasonLabel: { de: "Grund (Pflicht)", en: "Reason (required)" },
  grantReasonPlaceholder: { de: "z. B. Zahlung hing, Testzeitraum verlängert", en: "e.g. payment stuck, trial extended" },
  grantSubmit: { de: "Zugang gewähren", en: "Grant access" },
  grantWorking: { de: "Wird gespeichert…", en: "Saving…" },
  grantUntilError: { de: "Bitte ein Datum in der Zukunft wählen, höchstens 1 Jahr.", en: "Please pick a future date, at most 1 year ahead." },
  grantReasonError: { de: "Bitte einen Grund angeben (3–500 Zeichen).", en: "Please enter a reason (3–500 characters)." },
  grantError: { de: "Aktion fehlgeschlagen. Bitte erneut versuchen.", en: "Action failed. Please try again." },
  grantNone: { de: "Noch kein Kulanz-Zugang vergeben.", en: "No courtesy access granted yet." },
  grantActiveUntil: { de: "Kulanz-Zugang bis {d}", en: "Courtesy access until {d}" },
  grantStateActive: { de: "aktiv", en: "active" },
  grantStateRevoked: { de: "beendet", en: "ended" },
  grantStateExpired: { de: "abgelaufen", en: "expired" },
  grantBy: { de: "vergeben am {d} von {who}", en: "granted on {d} by {who}" },
  grantRevokedReason: { de: "Beendet: {r}", en: "Ended: {r}" },
  grantRevoke: { de: "Beenden", en: "End" },
  grantRevokeReasonLabel: { de: "Grund fürs Beenden", en: "Reason for ending" },
  grantRevokeConfirm: { de: "Jetzt beenden", en: "End now" },
  cancel: { de: "Abbrechen", en: "Cancel" },
  loadError: { de: "Daten konnten nicht geladen werden. Bitte erneut versuchen.", en: "Couldn't load the data. Please try again." },
  // Two-factor sign-in (decision D9)
  mfaTitle: { de: "Zwei-Faktor-Anmeldung", en: "Two-factor sign-in" },
  mfaSetupIntro: {
    de: "Für die Admin-Konsole ist ein zweiter Faktor Pflicht. Scanne den QR-Code mit einer Authenticator-App (z. B. Google Authenticator, 1Password, Microsoft Authenticator) und gib den 6-stelligen Code ein.",
    en: "A second factor is required for the admin console. Scan the QR code with an authenticator app (e.g. Google Authenticator, 1Password, Microsoft Authenticator) and enter the 6-digit code.",
  },
  mfaVerifyIntro: { de: "Gib den 6-stelligen Code aus deiner Authenticator-App ein.", en: "Enter the 6-digit code from your authenticator app." },
  mfaStartSetup: { de: "Einrichtung starten", en: "Start setup" },
  mfaSecretLabel: { de: "Kein QR-Scan möglich? Schlüssel manuell eingeben:", en: "Can't scan? Enter this key manually:" },
  mfaCodeLabel: { de: "Code", en: "Code" },
  mfaSubmit: { de: "Bestätigen", en: "Confirm" },
  mfaWorking: { de: "Wird geprüft…", en: "Checking…" },
  mfaWrongCode: { de: "Der Code stimmt nicht oder ist abgelaufen. Bitte den aktuellen Code eingeben.", en: "The code is wrong or expired. Please enter the current code." },
  mfaFormat: { de: "Bitte genau 6 Ziffern eingeben.", en: "Please enter exactly 6 digits." },
  mfaError: { de: "Die Zwei-Faktor-Anmeldung ist gerade nicht möglich. Ist sie im Supabase-Projekt eingeschaltet?", en: "Two-factor sign-in isn't possible right now. Is it enabled in the Supabase project?" },
} as const;
