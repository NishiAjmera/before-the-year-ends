export type Article = {
 id:string; title:string; body:string; date:string; status:'published'; createdAt:string; updatedAt:string;
};
export type ContentFeed = {version:1; author:string; posts:Article[]};
export const REPOSITORY = 'NishiAjmera/before-the-year-ends';
export const CONTENT_PATH = 'content/posts.json';
export const validId = (id:unknown):id is string => typeof id==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
export function feed(posts:Article[]):ContentFeed {
 return {version:1,author:'Nishi Ajmera',posts:[...posts].sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt))};
}
export function parseFeed(value:unknown):ContentFeed {
 const f=value as ContentFeed;
 if(!f||f.version!==1||!Array.isArray(f.posts)||f.posts.length>1000) throw new Error('Invalid content feed');
 const ids=new Set<string>();
 for(const p of f.posts){
  if(!p||!validId(p.id)||ids.has(p.id)||p.status!=='published'||typeof p.title!=='string'||p.title.length>200||typeof p.body!=='string'||p.body.length>100000||!/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(p.date)||typeof p.createdAt!=='string'||typeof p.updatedAt!=='string'||!Number.isFinite(Date.parse(p.createdAt))||!Number.isFinite(Date.parse(p.updatedAt))) throw new Error('Invalid article');
  ids.add(p.id);
 }
 // Project fields explicitly so no unrelated/private metadata enters the public feed.
 return feed(f.posts.map(({id,title,body,date,createdAt,updatedAt})=>({id,title,body,date,createdAt,updatedAt,status:'published'})));
}
export function markdown(p:Article):string {
 return `---\nid: ${JSON.stringify(p.id)}\ntitle: ${JSON.stringify(p.title)}\ndate: ${JSON.stringify(p.date)}\nauthor: "Nishi Ajmera"\ncreatedAt: ${JSON.stringify(p.createdAt)}\nupdatedAt: ${JSON.stringify(p.updatedAt)}\n---\n\n${p.body}\n`;
}
export function sameArticle(a:Article,b:Article){return a.id===b.id&&a.title===b.title&&a.body===b.body&&a.date===b.date;}
export function mergePublished(remote:Article[],legacy:Article[]){const ids=new Set(remote.map(p=>p.id));return feed([...remote,...legacy.filter(p=>!ids.has(p.id))]).posts;}
