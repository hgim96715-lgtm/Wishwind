import { forwardAsVoter, forwardRead } from "@/lib/cases/voter-proxy";

type Context = RouteContext<"/api/weekly/[...path]">;

/** 이번 주의 사건 파일 프록시. 익명 투표자 ID(httpOnly 쿠키)를 헤더로 넘김 */
async function weeklyPath(ctx: Context) {
  const { path } = await ctx.params;
  return `/weekly/${path.map(encodeURIComponent).join("/")}`;
}

export async function GET(request: Request, ctx: Context) {
  return forwardRead(await weeklyPath(ctx) + new URL(request.url).search);
}

export async function PUT(request: Request, ctx: Context) {
  return forwardAsVoter(await weeklyPath(ctx) + new URL(request.url).search, "PUT", await request.text());
}

export async function DELETE(request: Request, ctx: Context) {
  return forwardAsVoter(await weeklyPath(ctx) + new URL(request.url).search, "DELETE");
}
