import { CONTENT_PATH,REPOSITORY,feed,markdown,parseFeed,sameArticle,type Article } from './content-format';
export class ContentError extends Error {
 constructor(message:string,public status=502){super(message);}
}
type Snapshot={head:string;tree:string;posts:Article[];initialized:boolean};
export function githubContent(token:string,fetcher:typeof fetch=fetch){
 async function api(path:string,method='GET',body?:unknown):Promise<any>{
  let response:Response;
  try{response=await fetcher(`https://api.github.com/repos/${REPOSITORY}${path}`,{method,headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,'User-Agent':'BeforeTheYearEnds','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});}catch{throw new ContentError('GitHub could not be reached. Your draft is safe. Please try again.');}
  if(!response.ok){
   if(response.status===401||response.status===403)throw new ContentError('GitHub access needs attention. Reconnect a token with Contents read and write permission for this repository.',503);
   if(response.status===409||response.status===422)throw new ContentError('The repository changed during this save. Reload your entries before trying again.',409);
   if(response.status===404)throw new ContentError('The content file or repository was not found.',404);
   throw new ContentError('GitHub did not confirm the save. Check the repository before trying again.');
  }
  return response.json();
 }
 async function snapshot():Promise<Snapshot>{
  const ref=await api('/git/ref/heads/main');
  const commit=await api('/git/commits/'+ref.object.sha);
  let posts:Article[]=[],initialized=false;
  try{
   const file=await api('/contents/'+CONTENT_PATH+'?ref='+ref.object.sha);
   if(file.encoding!=='base64'||typeof file.content!=='string')throw new ContentError('GitHub returned an unreadable content file.');
   const bytes=Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0));
   posts=parseFeed(JSON.parse(new TextDecoder().decode(bytes))).posts;initialized=true;
  }catch(e){if(!(e instanceof ContentError&&e.status===404))throw e;}
  return {head:ref.object.sha,tree:commit.tree.sha,posts,initialized};
 }
 async function commit(snapshot:Snapshot,next:Article[],message:string){
  const entries:any[]=[{path:CONTENT_PATH,mode:'100644',type:'blob',content:JSON.stringify(feed(next),null,2)+'\n'}];
  for(const p of next){const old=snapshot.posts.find(x=>x.id===p.id);if(!old||!sameArticle(old,p)||old.updatedAt!==p.updatedAt)entries.push({path:`content/posts/${p.id}.md`,mode:'100644',type:'blob',content:markdown(p)});}
  for(const p of snapshot.posts){if(!next.some(x=>x.id===p.id))entries.push({path:`content/posts/${p.id}.md`,mode:'100644',type:'blob',sha:null});}
  const tree=await api('/git/trees','POST',{base_tree:snapshot.tree,tree:entries});
  const revision=await api('/git/commits','POST',{message,tree:tree.sha,parents:[snapshot.head]});
  // A fast-forward update rejects concurrent commits. Never force or retry writes automatically.
  try{await api('/git/refs/heads/main','PATCH',{sha:revision.sha,force:false});}
  catch(e){
   // If a response was lost after the update, verify the specific commit before reporting failure.
   try{const current=await api('/git/ref/heads/main');if(current.object.sha===revision.sha)return;}catch{}
   throw e;
  }
 }
 return {
  async read(){const s=await snapshot();if(!s.initialized)throw new ContentError('The GitHub content index is missing. Restore content/posts.json before publishing.',503);return s.posts;},
  async connect(legacy:Article[]){const s=await snapshot();const next=feed([...s.posts,...legacy.filter(p=>!s.posts.some(r=>r.id===p.id))]).posts;await commit(s,next,'Connect journal content');return next;},
  async publish(post:Article,expected?:string){
   const s=await snapshot();if(!s.initialized)throw new ContentError('The content index is missing. Reconnect GitHub.',503);
   const old=s.posts.find(p=>p.id===post.id);
   if(old&&sameArticle(old,post))return old;
   if(old&&old.updatedAt!==expected)throw new ContentError('This article has changed. Reload your entries before editing it.',409);
   await commit(s,[...s.posts.filter(p=>p.id!==post.id),post],`Publish: ${post.title}`);return post;
  },
  async unpublish(id:string,expected?:string){
   const s=await snapshot();if(!s.initialized)throw new ContentError('The content index is missing. Reconnect GitHub.',503);
   const old=s.posts.find(p=>p.id===id);if(!old)return;
   if(old.updatedAt!==expected)throw new ContentError('This article has changed. Reload your entries before editing it.',409);
   await commit(s,s.posts.filter(p=>p.id!==id),`Unpublish: ${old.title}`);
  },
 };
}
