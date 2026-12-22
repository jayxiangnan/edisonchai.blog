import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { normalizeSlug, isValidSlug } from "@/lib/content/slug";
import { projectRepository } from "@/lib/project-repository";
import { projectInputSchema, toProject } from "@/lib/projects";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const isNew = body.isNew === true;
  const rawSlug = typeof body.slug === "string" ? normalizeSlug(body.slug) : "";
  const parsed = projectInputSchema.safeParse({ ...body, slug: rawSlug });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid project", issues: parsed.error.issues }, { status: 400 });
  }
  if (!isValidSlug(parsed.data.slug)) {
    return NextResponse.json({ error: "slug 含非法字符" }, { status: 400 });
  }

  const project = toProject(parsed.data);
  try {
    projectRepository.save(project, isNew);
  } catch (error) {
    if (error instanceof Error && error.message === "SLUG_CONFLICT") {
      return NextResponse.json({ error: "slug 已被占用，请更换后重试" }, { status: 409 });
    }
    return NextResponse.json({ error: "保存失败" }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath(`/projects/${project.slug}`);

  return NextResponse.json({ ok: true, slug: project.slug });
}
