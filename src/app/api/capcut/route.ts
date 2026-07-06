// Proxy route: forwards all CapCut API requests to the VectCutAPI backend (port 9001)
import { NextRequest, NextResponse } from 'next/server';

const CAPCUT_API_URL = process.env.CAPCUT_API_URL ?? 'http://localhost:9001';

const ALLOWED_ENDPOINTS = new Set([
  '/create_draft',
  '/add_video',
  '/add_audio',
  '/add_text',
  '/add_image',
  '/add_subtitle',
  '/add_keyframe',
  '/add_effect',
  '/add_sticker',
  '/save_draft',
  '/get_duration',
]);

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const endpoint = searchParams.get('endpoint') ?? '';

  if (!ALLOWED_ENDPOINTS.has(endpoint)) {
    return NextResponse.json({ error: `Unknown endpoint: ${endpoint}` }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${CAPCUT_API_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { error: `CapCut API unreachable: ${message}` },
      { status: 502 }
    );
  }
}

export async function GET() {
  try {
    const res = await fetch(`${CAPCUT_API_URL}/health`);
    const ok = res.ok;
    return NextResponse.json({ status: ok ? 'connected' : 'error', capcut_api_url: CAPCUT_API_URL });
  } catch {
    return NextResponse.json({ status: 'disconnected', capcut_api_url: CAPCUT_API_URL }, { status: 502 });
  }
}
