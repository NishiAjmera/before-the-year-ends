import {published} from '../../../lib/content-store';
import {feed,markdown,validId} from '../../../lib/content-format';
export const dynamic='force-dynamic';
const headers={'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=30','X-Content-Type-Options':'nosniff'};
export async function GET(request:Request){
 try{
  const rows=await published(),url=new URL(request.url);
  if(url.searchParams.get('format')==='markdown'){
   const id=url.searchParams.get('id');if(!validId(id))return Response.json({error:'Invalid article ID'},{status:400,headers});
   const post=rows.find(p=>p.id===id);if(!post)return Response.json({error:'Article not found'},{status:404,headers});
   return new Response(markdown(post),{headers:{...headers,'Content-Type':'text/markdown; charset=utf-8','Content-Disposition':`attachment; filename="${post.date}-${post.id}.md"`}});
  }
  return Response.json(feed(rows),{headers});
 }catch{return Response.json({error:'Published content is temporarily unavailable.'},{status:503,headers:{...headers,'Cache-Control':'no-store'}});}
}
