import { NextResponse } from 'next/server';
export function GET(request: Request) {
  const source = new URL(request.url);
  const target = new URL('/auth/kick/callback', source);
  target.search = source.search;
  return NextResponse.redirect(target);
}
