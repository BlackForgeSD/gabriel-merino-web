import { db, config } from '../server/db.ts';
export async function GET() {
  await config(db);
  return new Response('ok', { headers: { 'Cache-Control': 'no-store' } });
}
