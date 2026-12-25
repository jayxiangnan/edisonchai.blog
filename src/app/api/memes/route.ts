import { publicManagedMemes } from "@/lib/memes/repository";
export const dynamic = "force-dynamic";
export function GET() { return Response.json({ items: publicManagedMemes() }, { headers: { "Cache-Control": "no-store" } }); }
