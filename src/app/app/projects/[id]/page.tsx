import { Suspense } from "react";
import { ProjectWorkspace } from "@/components/ProjectWorkspace";

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProjectWorkspace id={id} />;
}

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center p-16 text-sm text-muted">Loading workspace…</div>
      }
    >
      <Inner params={params} />
    </Suspense>
  );
}
