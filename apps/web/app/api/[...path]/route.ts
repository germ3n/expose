import { handleMock } from "@/lib/mock/handler";

/**
 * Mock API (NEXT_PUBLIC_MOCK_API=1). In normal mode next.config.ts rewrites
 * /api/* to the FastAPI backend before this handler is reached.
 */
async function handler(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  if (process.env.NEXT_PUBLIC_MOCK_API !== "1") {
    return Response.json({ error: { code: "mock_disabled" } }, { status: 404 });
  }
  const { path } = await ctx.params;
  return handleMock(req, path);
}

export { handler as GET, handler as POST, handler as PATCH, handler as PUT, handler as DELETE };
