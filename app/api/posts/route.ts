import { getDb } from '../../../db';
import { posts } from '../../../db/schema';
import { eq, desc } from 'drizzle-orm';
export const dynamic = 'force-dynamic';
export async function GET() {
 const rows = await getDb().select().from(posts).where(eq(posts.status,'published')).orderBy(desc(posts.date),desc(posts.createdAt));
 return Response.json(rows,{headers:{'Cache-Control':'no-store'}});
}
