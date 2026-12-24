import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "后台登录" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <div className="admin">
      <div className="admin-card" style={{ maxWidth: 420, margin: "80px auto" }}>
        <h1 style={{ fontSize: 22, fontWeight: 620, marginBottom: 8 }}>后台登录</h1>
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 24 }}>
          输入 ADMIN_PASSWORD 环境变量中设置的密码。
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
