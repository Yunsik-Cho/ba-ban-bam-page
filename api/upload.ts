import { put } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const filename = searchParams.get('filename');

  if (!filename || !request.body) {
    return new Response('Missing filename or body', { status: 400 });
  }

  try {
    const blob = await put(filename, request.body, {
      access: 'public',
    });

    return Response.json(blob);
  } catch (error) {
    return new Response('Upload failed', { status: 500 });
  }
}