import { newId, parseJsonColumn, query } from "./db";
import {
  blobCreateProject,
  blobDeleteFix,
  blobDeleteProject,
  blobEnabled,
  blobGetProject,
  blobGetScan,
  blobGetSitePages,
  blobInsertFix,
  blobInsertScan,
  blobListFixes,
  blobListProjects,
  blobListProjectsWithLatest,
  blobListScans,
  blobSaveSitePages,
  blobUpdateProject,
} from "./blobRepo";
import type { FixDraft, FixKind, Project, Scan, SiteAudit, SitePage, VisibilityReport } from "./types";

type Row = Record<string, unknown>;

function mapProject(row: Row): Project {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: String(row.brand),
    website: String(row.website ?? ""),
    category: String(row.category ?? ""),
    competitors: parseJsonColumn<string[]>(row.competitors, []),
    prompts: parseJsonColumn<string[]>(row.prompts, []),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

function mapScan(row: Row): Scan {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    visibility: parseJsonColumn<VisibilityReport>(row.visibility, {} as VisibilityReport),
    audit: parseJsonColumn<SiteAudit>(row.audit, {} as SiteAudit),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

function mapFix(row: Row): FixDraft {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    scanId: row.scan_id ? String(row.scan_id) : null,
    kind: String(row.kind) as FixKind,
    title: String(row.title),
    content: String(row.content),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function listProjects(sessionId: string): Promise<Project[]> {
  if (blobEnabled()) return blobListProjects(sessionId);
  const { rows } = await query(
    `SELECT * FROM projects WHERE session_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [sessionId],
  );
  return rows.map(mapProject);
}

export async function getProject(id: string, sessionId: string): Promise<Project | null> {
  if (blobEnabled()) return blobGetProject(id, sessionId);
  const { rows } = await query(`SELECT * FROM projects WHERE id = $1 AND session_id = $2`, [id, sessionId]);
  return rows[0] ? mapProject(rows[0]) : null;
}

export interface CreateProjectInput {
  sessionId: string;
  brand: string;
  website: string;
  category: string;
  competitors: string[];
  prompts: string[];
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  if (blobEnabled()) return blobCreateProject(input);
  const id = newId("prj");
  const name = input.brand;
  await query(
    `INSERT INTO projects (id, session_id, name, brand, website, category, competitors, prompts)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)`,
    [
      id,
      input.sessionId,
      name,
      input.brand,
      input.website,
      input.category,
      JSON.stringify(input.competitors),
      JSON.stringify(input.prompts),
    ],
  );
  return {
    id,
    name,
    brand: input.brand,
    website: input.website,
    category: input.category,
    competitors: input.competitors,
    prompts: input.prompts,
    createdAt: new Date().toISOString(),
  };
}

export interface UpdateProjectInput {
  brand?: string;
  website?: string;
  category?: string;
  competitors?: string[];
  prompts?: string[];
}

export async function updateProject(id: string, sessionId: string, input: UpdateProjectInput): Promise<Project | null> {
  if (blobEnabled()) return blobUpdateProject(id, sessionId, input);
  const existing = await getProject(id, sessionId);
  if (!existing) return null;
  const next = {
    brand: input.brand ?? existing.brand,
    website: input.website ?? existing.website,
    category: input.category ?? existing.category,
    competitors: input.competitors ?? existing.competitors,
    prompts: input.prompts ?? existing.prompts,
  };
  await query(
    `UPDATE projects SET name = $3, brand = $4, website = $5, category = $6, competitors = $7::jsonb, prompts = $8::jsonb
     WHERE id = $1 AND session_id = $2`,
    [
      id,
      sessionId,
      next.brand,
      next.brand,
      next.website,
      next.category,
      JSON.stringify(next.competitors),
      JSON.stringify(next.prompts),
    ],
  );
  return { ...existing, ...next, name: next.brand };
}

export async function deleteProject(id: string, sessionId: string): Promise<boolean> {
  if (blobEnabled()) return blobDeleteProject(id, sessionId);
  const existing = await getProject(id, sessionId);
  if (!existing) return false;
  await query(`DELETE FROM projects WHERE id = $1 AND session_id = $2`, [id, sessionId]);
  return true;
}

export async function listScans(projectId: string): Promise<Scan[]> {
  if (blobEnabled()) return blobListScans(projectId);
  const { rows } = await query(`SELECT * FROM scans WHERE project_id = $1 ORDER BY created_at DESC LIMIT 30`, [projectId]);
  return rows.map(mapScan);
}

export async function getScan(id: string, projectId: string): Promise<Scan | null> {
  if (blobEnabled()) return blobGetScan(id, projectId);
  const { rows } = await query(`SELECT * FROM scans WHERE id = $1 AND project_id = $2`, [id, projectId]);
  return rows[0] ? mapScan(rows[0]) : null;
}

export async function insertScan(
  projectId: string,
  visibility: VisibilityReport,
  audit: SiteAudit,
): Promise<Scan> {
  if (blobEnabled()) return blobInsertScan(projectId, visibility, audit);
  const id = newId("scan");
  const { rows } = await query(
    `INSERT INTO scans (id, project_id, visibility, audit) VALUES ($1, $2, $3::jsonb, $4::jsonb) RETURNING *`,
    [id, projectId, JSON.stringify(visibility), JSON.stringify(audit)],
  );
  return mapScan(rows[0]);
}

export async function listFixes(projectId: string): Promise<FixDraft[]> {
  if (blobEnabled()) return blobListFixes(projectId);
  const { rows } = await query(`SELECT * FROM fixes WHERE project_id = $1 ORDER BY created_at DESC LIMIT 50`, [projectId]);
  return rows.map(mapFix);
}

export async function insertFix(input: {
  projectId: string;
  scanId: string | null;
  kind: FixKind;
  title: string;
  content: string;
}): Promise<FixDraft> {
  if (blobEnabled()) return blobInsertFix(input);
  const id = newId("fix");
  const { rows } = await query(
    `INSERT INTO fixes (id, project_id, scan_id, kind, title, content) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [id, input.projectId, input.scanId, input.kind, input.title, input.content],
  );
  return mapFix(rows[0]);
}

export async function deleteFix(id: string, sessionId: string): Promise<boolean> {
  if (blobEnabled()) return blobDeleteFix(id, sessionId);
  const { rows } = await query(
    `DELETE FROM fixes WHERE id = $1 AND project_id IN (SELECT id FROM projects WHERE session_id = $2) RETURNING id`,
    [id, sessionId],
  );
  return rows.length > 0;
}

export interface ProjectSummary {
  project: Project;
  latest: {
    mentionRate: number;
    shareOfVoice: number;
    readinessScore: number;
    promptsRun: number;
    createdAt: string;
  } | null;
  scanCount: number;
}

export async function listProjectsWithLatest(sessionId: string): Promise<ProjectSummary[]> {
  if (blobEnabled()) return blobListProjectsWithLatest(sessionId);
  const { rows } = await query(
    `SELECT p.*,
            s.visibility AS latest_visibility,
            s.audit AS latest_audit,
            s.created_at AS latest_scan_at,
            (SELECT count(*) FROM scans WHERE scans.project_id = p.id) AS scan_count
     FROM projects p
     LEFT JOIN LATERAL (
       SELECT visibility, audit, created_at FROM scans WHERE scans.project_id = p.id ORDER BY created_at DESC LIMIT 1
     ) s ON true
     WHERE p.session_id = $1
     ORDER BY p.created_at DESC
     LIMIT 50`,
    [sessionId],
  );
  return rows.map((row) => {
    const project = mapProject(row);
    const vis = row.latest_visibility ? parseJsonColumn<VisibilityReport>(row.latest_visibility, null as unknown as VisibilityReport) : null;
    const audit = row.latest_audit ? parseJsonColumn<SiteAudit>(row.latest_audit, null as unknown as SiteAudit) : null;
    return {
      project,
      latest:
        vis && audit
          ? {
              mentionRate: vis.mentionRate,
              shareOfVoice: vis.shareOfVoice,
              readinessScore: audit.score,
              promptsRun: vis.promptsRun,
              createdAt: new Date(String(row.latest_scan_at)).toISOString(),
            }
          : null,
      scanCount: Number(row.scan_count ?? 0),
    };
  });
}

export async function saveSitePages(projectId: string, pages: SitePage[]): Promise<void> {
  if (blobEnabled()) return blobSaveSitePages(projectId, pages);
  await query(`DELETE FROM site_pages WHERE project_id = $1`, [projectId]);
  for (const page of pages) {
    await query(
      `INSERT INTO site_pages (project_id, url, title, text) VALUES ($1, $2, $3, $4)
       ON CONFLICT (project_id, url) DO UPDATE SET title = EXCLUDED.title, text = EXCLUDED.text, crawled_at = now()`,
      [projectId, page.url, page.title, page.text],
    );
  }
}

export async function getSitePages(projectId: string): Promise<SitePage[]> {
  if (blobEnabled()) return blobGetSitePages(projectId);
  const { rows } = await query(`SELECT url, title, text FROM site_pages WHERE project_id = $1 ORDER BY crawled_at DESC`, [
    projectId,
  ]);
  return rows.map((r) => ({ url: String(r.url), title: String(r.title), text: String(r.text) }));
}
