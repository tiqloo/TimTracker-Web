"use client";

import { useRouter } from "next/navigation";
import type { Project } from "@/lib/domain/project";

// GitHub #59: the project filter applies on change (no "Anwenden" button).
// Keeps the current period; "" means all projects.
export function HistoryProjectSelect({
  from,
  to,
  projectId,
  activeProjects,
  archivedProjects,
  labels,
  className,
  basePath = "/dashboard/history",
}: {
  from: string;
  to: string;
  projectId?: string;
  activeProjects: Pick<Project, "id" | "name">[];
  archivedProjects: Pick<Project, "id" | "name">[];
  labels: { allProjects: string; active: string; archived: string; archivedSuffix: string; project: string };
  className?: string;
  basePath?: string;
}) {
  const router = useRouter();

  return (
    <select
      aria-label={labels.project}
      value={projectId ?? ""}
      onChange={(event) => {
        const query = new URLSearchParams({ from, to });
        if (event.target.value) query.set("project", event.target.value);
        router.push(`${basePath}?${query.toString()}`);
      }}
      className={className}
    >
      <option value="">{labels.allProjects}</option>
      {activeProjects.length > 0 && (
        <optgroup label={labels.active}>
          {activeProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </optgroup>
      )}
      {archivedProjects.length > 0 && (
        <optgroup label={labels.archived}>
          {archivedProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {`${project.name} (${labels.archivedSuffix})`}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
