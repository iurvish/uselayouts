import { getAuth } from "@/lib/auth/server";

type Context = { params: Promise<{ path: string[] }> };
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

function handle(method: Method) {
  return async (request: Request, context: Context) => {
    const auth = getAuth();
    if (!auth) {
      return Response.json({ error: "Auth is not configured" }, { status: 503 });
    }
    return auth.handler()[method](request, context);
  };
}

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const PATCH = handle("PATCH");
export const DELETE = handle("DELETE");
