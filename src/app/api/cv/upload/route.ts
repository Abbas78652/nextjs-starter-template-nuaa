import { NextRequest, NextResponse } from 'next/server';
import { parseCv } from '@/lib/cvParser';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const allowed = ['application/pdf', 'text/html', 'text/plain'];
    if (!allowed.includes(file.type) && !file.name.endsWith('.pdf') && !file.name.endsWith('.html')) {
      return NextResponse.json({ error: 'Only PDF or HTML files are supported' }, { status: 400 });
    }

    const cvText = await parseCv(file);

    if (!cvText || cvText.length < 50) {
      return NextResponse.json({ error: 'Could not extract text from the file' }, { status: 422 });
    }

    return NextResponse.json({ cvText });
  } catch (err) {
    console.error('[cv/upload]', err);
    return NextResponse.json({ error: 'Failed to process file' }, { status: 500 });
  }
}
