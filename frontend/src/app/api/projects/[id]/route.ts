import { NextRequest } from "next/server";
import { proxyApiRequest } from "@/lib/api-proxy";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyApiRequest(request, `/api/projects/${encodeURIComponent(id)}`);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyApiRequest(request, `/api/projects/${encodeURIComponent(id)}`);
}