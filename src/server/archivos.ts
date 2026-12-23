import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { variable } from './db.ts';

let s3: S3Client;
function cliente() {
  return (s3 ??= new S3Client({
    endpoint: variable('R2_ENDPOINT'),
    region: 'auto',
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    credentials: {
      accessKeyId: variable('R2_ACCESS_KEY_ID'),
      secretAccessKey: variable('R2_SECRET_ACCESS_KEY'),
    },
  }));
}

const formatos = {
  foto: { mb: 10, extensiones: ['jpg', 'png', 'webp'] },
  pdf: { mb: 30, extensiones: ['pdf'] },
  audio: { mb: 100, extensiones: ['mp3', 'm4a', 'ogg', 'oga', 'opus'] },
};

export async function subir(request: Request, tipo: string) {
  if (!Object.hasOwn(formatos, tipo)) return new Response(null, { status: 400 });
  const formato = formatos[tipo as keyof typeof formatos];
  const largo = Number(request.headers.get('content-length'));
  if (!largo || largo > formato.mb * 1_000_000) return new Response(null, { status: 413 });
  const bytes = Buffer.from(await request.arrayBuffer());
  const real = await fileTypeFromBuffer(bytes).catch(() => undefined);
  if (!real || !formato.extensiones.includes(real.ext)) return new Response(null, { status: 415 });
  let archivo: Buffer = bytes;
  let ext: string = real.ext;
  let mime: string = real.mime;
  if (tipo === 'foto') {
    const imagen = await sharp(bytes, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 83 })
      .toBuffer()
      .catch(() => null);
    if (!imagen) return new Response(null, { status: 415 });
    archivo = imagen;
    ext = 'webp';
    mime = 'image/webp';
  }
  if (['oga', 'opus'].includes(ext)) ext = 'ogg';
  const key = crypto.randomUUID() + '.' + ext;
  await cliente().send(
    new PutObjectCommand({
      Bucket: variable('R2_BUCKET'),
      Key: key,
      Body: archivo,
      ContentType: mime,
    }),
  );
  return Response.json({ ruta: 'media/' + key }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function descargar(key: string, request: Request) {
  const range = request.headers.get('range');
  if (range && !/^bytes=\d*-\d*$/.test(range)) return new Response(null, { status: 416 });
  try {
    const obj = await cliente().send(
      new GetObjectCommand({
        Bucket: variable('R2_BUCKET'),
        Key: key,
        Range: range || undefined,
      }),
    );
    const headers = new Headers({
      'Content-Type': obj.ContentType || 'application/octet-stream',
      'Content-Length': String(obj.ContentLength),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
      'Accept-Ranges': 'bytes',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    if (obj.ContentRange) headers.set('Content-Range', obj.ContentRange);
    return new Response(obj.Body!.transformToWebStream(), { status: obj.ContentRange ? 206 : 200, headers });
  } catch (err: any) {
    const status = err.$metadata?.httpStatusCode;
    if (status === 404 || status === 416) return new Response(null, { status });
    throw err;
  }
}
