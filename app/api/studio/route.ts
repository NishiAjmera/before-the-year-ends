import { journalDate } from '../../journal-date';
import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { posts } from '../../../db/schema';
import { eq, desc } from 'drizzle-orm';
export const dynamic = 'force-dynamic';
async function authorized() {
 const user = await getChatGPTUser();
 const author = (env as unknown as {AUTHOR_EMAIL?:string}).AUTHOR_EMAIL;
 return !!(user && author && user.email.toLowerCase() === author.toLowerCase());
}
export async function GET() {
 if (!await authorized()) return Response.json({error:'Author access required'},{status:403});
 const rows = await getDb().select().from(posts).orderBy(desc(posts.date),desc(posts.createdAt));
 return Response.json(rows,{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:Request) {
 if (!await authorized()) return Response.json({error:'Author access required'},{status:403});
 if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({error:'Invalid origin'},{status:403});
 let data:any;
 try { data=await request.json(); } catch { return Response.json({error:'Invalid request'},{status:400}); }
 if (data.action==='delete' && typeof data.id==='string') {
 await getDb().delete(posts).where(eq(posts.id,data.id)); return Response.json({ok:true});
 }
 if (typeof data.title!=='string'||!data.title.trim()||data.title.length>200||typeof data.body!=='string'||data.body.length>100000|| !/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(data.date)||!['draft','published'].includes(data.status)|| (data.status==='published'&&!data.body.trim())) return Response.json({error:'Add a title, content, and a December 2026 date.'},{status:400});
 if(data.date>journalDate()) return Response.json({error:'Future dates are locked. Please choose today or an earlier date.'},{status:400});
 const now=new Date().toISOString();
 const id=typeof data.id==='string'&&data.id?data.id:crypto.randomUUID();
 const values={id,title:data.title.trim(),body:data.body,date:data.date,status:data.status,createdAt:now,updatedAt:now};
 await getDb().insert(posts).values(values).onConflictDoUpdate({target:posts.id,set:{title:values.title,body:values.body,date:values.date,status:values.status,updatedAt:now}});
 return Response.json({id});
}
