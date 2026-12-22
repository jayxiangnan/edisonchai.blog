import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth/session";
import { getProfile, saveProfile, profileSchema } from "@/lib/database/profile";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  if (!(await isAuthenticated())) redirect("/admin");
  const profile = getProfile();
  async function save(form: FormData) {
    "use server";
    if (!(await isAuthenticated())) throw new Error("Unauthorized");
    const parsed = profileSchema.parse({
      name: form.get("name"),
      description: form.get("description"),
      headline: form.get("headline"),
      introduction: String(form.get("introduction") || "")
        .split(/\n\s*\n/)
        .map((x) => x.trim())
        .filter(Boolean),
      location: form.get("location"),
      email: form.get("email"),
      github: form.get("github"),
    });
    saveProfile(parsed);
    revalidatePath("/", "layout");
    redirect("/admin");
  }
  return (
    <div className="admin">
      <h1>站点资料</h1>
      <form action={save} className="admin-card">
        {(["name", "description", "headline", "location", "email", "github"] as const).map(
          (key) => (
            <p key={key}>
              <label>
                {
                  {
                    name: "名称",
                    description: "站点描述",
                    headline: "主叙述",
                    location: "所在地",
                    email: "邮箱",
                    github: "GitHub",
                  }[key]
                }{" "}
                <input
                  name={key}
                  defaultValue={profile?.[key] ?? ""}
                  required={key !== "location"}
                />
              </label>
            </p>
          ),
        )}
        <p>
          <label>
            介绍（段落之间空一行）
            <textarea
              name="introduction"
              defaultValue={profile?.introduction.join("\n\n") ?? ""}
              required
              rows={8}
            />
          </label>
        </p>
        <button className="btn btn-primary" type="submit">
          保存
        </button>
      </form>
    </div>
  );
}
