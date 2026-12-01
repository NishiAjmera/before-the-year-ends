import {journalDate} from '../../journal-date';
import {isAuthor,originMatches,privateHeaders} from '../../../lib/author';
import {getDb} from '../../../db';
import {posts} from '../../../db/schema';
import {eq} from 'drizzle-orm';
import {authorEntries,connection,ContentError} from '../../../lib/content-store';
import {validId,type Article} from '../../../lib/content-format';
export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});
export async function GET(){
 if(!await isAuthor())return json({error:'Author access required'},403);
 try{return json(await authorEntries());}catch(e){return json({error:e instanceof ContentError?e.message:'Your entries could not load. Please try again.'},503);}
}
export async function POST(request:Request){
 if(!await isAuthor())return json({error:'Author access required'},403);
 if(!originMatches(request))return json({error:'Invalid origin'},403);
 let data:any;
 try{data=await request.json();}catch{return json({error:'Invalid request'},400);}
 if(!data||typeof data!=='object'||!validId(data.id))return json({error:'Invalid entry ID. Reopen the editor and try again.'},400);
 try{
  const github=await connection();
  if(data.action==='delete'){
   if(github)await github.unpublish(data.id,data.updatedAt);
   await getDb().delete(posts).where(eq(posts.id,data.id));return json({ok:true});
  }
  if(typeof data.title!=='string'||!data.title.trim()||data.title.length>200||typeof data.body!=='string'||data.body.length>100000||typeof data.date!=='string'||!/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(data.date)||!['draft','published'].includes(data.status)||(data.status==='published'&&!data.body.trim()))return json({error:'Add a title, content, and a December 2026 date.'},400);
  if(data.date>journalDate())return json({error:'Future dates are locked. Please choose today or an earlier date.'},400);
  const previous=await getDb().select().from(posts).where(eq(posts.id,data.id)).get();
  const now=new Date().toISOString();
  const values={id:data.id,title:data.title.trim(),body:data.body,date:data.date,status:data.status,createdAt:previous?.createdAt||(typeof data.createdAt==='string'&&Number.isFinite(Date.parse(data.createdAt))?data.createdAt:now),updatedAt:now};
  // Preserve a private copy before asking GitHub to unpublish an article.
  if(values.status==='draft'){
   await getDb().insert(posts).values({...values,status:github?'draft':values.status}).onConflictDoUpdate({target:posts.id,set:{title:values.title,body:values.body,date:values.date,status:'draft',updatedAt:now}});
   if(github)await github.unpublish(values.id,data.updatedAt);
   return json({id:values.id,createdAt:values.createdAt,updatedAt:now});
  }
  let published=values as Article;
  if(github)published=await github.publish(values as Article,data.updatedAt);
  try{
   await getDb().insert(posts).values(published).onConflictDoUpdate({target:posts.id,set:{title:published.title,body:published.body,date:published.date,status:published.status,updatedAt:published.updatedAt}});
  }catch(e){if(!github)throw e;/* GitHub already confirmed publication; the private backup is secondary. */}
  return json({id:published.id,createdAt:published.createdAt,updatedAt:published.updatedAt});
 }catch(e){return json({error:e instanceof ContentError?e.message:'The save could not be confirmed. Reload your entries before trying again.'},e instanceof ContentError?e.status:502);}
}
