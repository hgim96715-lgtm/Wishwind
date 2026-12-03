import { NextResponse, type NextRequest } from "next/server";

export function GET(request: NextRequest) {
  const destination = new URL("/", request.url);
  destination.searchParams.set("utm_source", "facebook");
  return NextResponse.redirect(destination, 307);
}
