export const dynamic = "force-dynamic";
// GIPHY Web keys are public client identifiers, configured separately per integration.
export function GET() {
  return Response.json({ giphyKey: process.env.GIPHY_WEB_API_KEY || "" }, { headers: { "Cache-Control": "no-store" } });
}
