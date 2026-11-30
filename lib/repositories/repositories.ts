import type { ProjectsRepository } from "./projects.repository";
import type { TimeEntriesRepository } from "./time-entries.repository";
import type { SubscriptionRepository } from "./subscription.repository";
import type { AuthRepository } from "./auth.repository";
import type { LanguageRepository } from "./language.repository";
import type { DailyGoalRepository } from "./daily-goal.repository";
import type { WorkspaceRepository } from "./workspace.repository";
import type { ActiveWorkspaceRepository } from "./active-workspace.repository";
import type { AdminRepository } from "./admin.repository";

// Pure aggregate of the driven ports — no adapter/Supabase import here,
// on purpose. This is what lib/application/* is allowed to depend on.
// The composition root (lib/composition-root.ts) imports THIS file too,
// it doesn't own the type.
export interface Repositories {
  projects: ProjectsRepository;
  timeEntries: TimeEntriesRepository;
  subscription: SubscriptionRepository;
  auth: AuthRepository;
  language: LanguageRepository;
  // Ticket 044 — same cookie-backed port shape as `language` above.
  dailyGoal: DailyGoalRepository;
  // Ticket 099 — server-side workspace-membership checks.
  workspace: WorkspaceRepository;
  // Ticket 103 — which workspace is currently active, cookie-backed.
  activeWorkspace: ActiveWorkspaceRepository;
  // GitHub #73/#74 — admin console (admin-api Edge Function + MFA).
  admin: AdminRepository;
}
