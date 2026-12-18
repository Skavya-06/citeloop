import { del, get, list, put, type GetBlobResult } from "@vercel/blob";
import { newId } from "./db";
import type {
  FixDraft,
  FixKind,
  Project,
  Scan,
  SiteAudit,
  SitePage,
  VisibilityReport,
} from "./types";
import type { CreateProjectInput, ProjectSummary, UpdateProjectInput } from "./repo";

const PREFIX = "workspaces/";
const ACCESS = "private" as const;

interface StoredProject extends Project {
  sessionId: string;
}

interface Workspace {
  project: StoredProject;
  scans: Scan[];
  fixes: FixDraft[];
  pages: SitePage[];
}

export function blobEnabled(): boolean {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

function pathFor(projectId: string): string {
  return `${PREFIX}${projectId}.json`;
}

function publicProject(p: StoredProject): Project {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    website: p.website,
    category: p.category,
    competitors: p.competitors,
    prompts: p.prompts,
    createdAt: p.createdAt,
  };
}

async function parseWorkspace(res: GetBlobResult): Promise<Workspace> {
  if (res.statusCode !== 200 || !res.stream) throw new Error("Unexpected blob response");
  return JSON.parse(await new Response(res.stream).text()) as Workspace;
}

async function readWorkspace(projectId: string): Promise<Workspace | null> {
  const res = await get(pathFor(projectId), { access: ACCESS, useCache: false });
  return res ? parseWorkspace(res) : null;
}

async function writeWorkspace(ws: Workspace): Promise<void> {
  await put(pathFor(ws.project.id), JSON.stringify(ws), {
    access: ACCESS,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

async function readAllWorkspaces(): Promise<Workspace[]> {
  const blobs: { pathname: string }[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: PREFIX, limit: 1000, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const workspaces: Workspace[] = [];
  for (const blob of blobs) {
    const res = await get(blob.pathname, { access: ACCESS, useCache: false });
    if (res) workspaces.push(await parseWorkspace(res));
  }
  return workspaces;
}

async function readSessionWorkspaces(sessionId: string): Promise<Workspace[]> {
  const all = await readAllWorkspaces();
  return all.filter((w) => w.project.sessionId === sessionId);
}

export async function blobListProjects(sessionId: string): Promise<Project[]> {
  const workspaces = await readSessionWorkspaces(sessionId);
  return workspaces
    .map((w) => publicProject(w.project))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 50);
}

export async function blobGetProject(id: string, sessionId: string): Promise<Project | null> {
  const ws = await readWorkspace(id);
  if (!ws || ws.project.sessionId !== sessionId) return null;
  return publicProject(ws.project);
}

export async function blobCreateProject(input: CreateProjectInput): Promise<Project> {
  const project: Project = {
    id: newId("prj"),
    name: input.brand,
    brand: input.brand,
    website: input.website,
    category: input.category,
    competitors: input.competitors,
    prompts: input.prompts,
    createdAt: new Date().toISOString(),
  };
  await writeWorkspace({
    project: { ...project, sessionId: input.sessionId },
    scans: [],
    fixes: [],
    pages: [],
  });
  return project;
}

export async function blobUpdateProject(
  id: string,
  sessionId: string,
  input: UpdateProjectInput,
): Promise<Project | null> {
  const ws = await readWorkspace(id);
  if (!ws || ws.project.sessionId !== sessionId) return null;
  const next = {
    brand: input.brand ?? ws.project.brand,
    website: input.website ?? ws.project.website,
    category: input.category ?? ws.project.category,
    competitors: input.competitors ?? ws.project.competitors,
    prompts: input.prompts ?? ws.project.prompts,
  };
  ws.project = { ...ws.project, ...next, name: next.brand };
  await writeWorkspace(ws);
  return publicProject(ws.project);
}

export async function blobDeleteProject(id: string, sessionId: string): Promise<boolean> {
  const ws = await readWorkspace(id);
  if (!ws || ws.project.sessionId !== sessionId) return false;
  await del(pathFor(id));
  return true;
}

export async function blobListScans(projectId: string): Promise<Scan[]> {
  const ws = await readWorkspace(projectId);
  if (!ws) return [];
  return [...ws.scans].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
}

export async function blobGetScan(id: string, projectId: string): Promise<Scan | null> {
  const ws = await readWorkspace(projectId);
  return ws?.scans.find((s) => s.id === id) ?? null;
}

export async function blobInsertScan(
  projectId: string,
  visibility: VisibilityReport,
  audit: SiteAudit,
): Promise<Scan> {
  const ws = await readWorkspace(projectId);
  if (!ws) throw new Error("Project not found");
  const scan: Scan = {
    id: newId("scan"),
    projectId,
    visibility,
    audit,
    createdAt: new Date().toISOString(),
  };
  ws.scans.unshift(scan);
  await writeWorkspace(ws);
  return scan;
}

export async function blobListFixes(projectId: string): Promise<FixDraft[]> {
  const ws = await readWorkspace(projectId);
  if (!ws) return [];
  return [...ws.fixes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50);
}

export async function blobInsertFix(input: {
  projectId: string;
  scanId: string | null;
  kind: FixKind;
  title: string;
  content: string;
}): Promise<FixDraft> {
  const ws = await readWorkspace(input.projectId);
  if (!ws) throw new Error("Project not found");
  const fix: FixDraft = {
    id: newId("fix"),
    projectId: input.projectId,
    scanId: input.scanId,
    kind: input.kind,
    title: input.title,
    content: input.content,
    createdAt: new Date().toISOString(),
  };
  ws.fixes.unshift(fix);
  await writeWorkspace(ws);
  return fix;
}

export async function blobDeleteFix(id: string, sessionId: string): Promise<boolean> {
  const workspaces = await readSessionWorkspaces(sessionId);
  for (const ws of workspaces) {
    const idx = ws.fixes.findIndex((f) => f.id === id);
    if (idx === -1) continue;
    ws.fixes.splice(idx, 1);
    await writeWorkspace(ws);
    return true;
  }
  return false;
}

export async function blobListProjectsWithLatest(sessionId: string): Promise<ProjectSummary[]> {
  const workspaces = await readSessionWorkspaces(sessionId);
  return workspaces
    .sort((a, b) => b.project.createdAt.localeCompare(a.project.createdAt))
    .slice(0, 50)
    .map((ws) => {
      const latest = [...ws.scans].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      return {
        project: publicProject(ws.project),
        latest: latest
          ? {
              mentionRate: latest.visibility.mentionRate,
              shareOfVoice: latest.visibility.shareOfVoice,
              readinessScore: latest.audit.score,
              promptsRun: latest.visibility.promptsRun,
              createdAt: latest.createdAt,
            }
          : null,
        scanCount: ws.scans.length,
      };
    });
}

export async function blobSaveSitePages(projectId: string, pages: SitePage[]): Promise<void> {
  const ws = await readWorkspace(projectId);
  if (!ws) return;
  ws.pages = pages;
  await writeWorkspace(ws);
}

export async function blobGetSitePages(projectId: string): Promise<SitePage[]> {
  const ws = await readWorkspace(projectId);
  return ws?.pages ?? [];
}
