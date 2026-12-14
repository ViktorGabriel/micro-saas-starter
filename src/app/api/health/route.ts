import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Usado pelo healthcheck do Docker e por load balancers. */
export async function GET() {
  try {
    await getDb().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "error" }, { status: 503 });
  }
}
