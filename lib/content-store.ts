import {env} from 'cloudflare:workers';
import {eq,desc} from 'drizzle-orm';
import {getDb} from '../db';
import {posts,settings} from '../db/schema';
import {feed,parseFeed,type Article} from './content-format';
import {githubContent,ContentError} from './github-content';
const SETTING='github-content-token';
const encode=(b:Uint8Array)=>btoa(String.fromCharCode(...b));
const decode=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function encryptionKey(){
 const key=(env as unknown as {CONTENT_ENCRYPTION_KEY?:string}).CONTENT_ENCRYPTION_KEY;
 if(!key)throw new ContentError('GitHub connection setup is unavailable.',503);
 return crypto.subtle.importKey('raw',decode(key),'AES-GCM',false,['encrypt','decrypt']);
}
export async function connection(){
 const row=await getDb().select().from(settings).where(eq(settings.key,SETTING)).get();
 if(!row)return null;
 try{const value=JSON.parse(row.value);const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(value.iv)},await encryptionKey(),decode(value.data));return githubContent(new TextDecoder().decode(plain));}
 catch{throw new ContentError('The GitHub connection needs to be reconnected.',503);}
}
export async function connect(token:string){
 // Encrypt first: missing encryption setup must never cause a remote write.
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await encryptionKey(),new TextEncoder().encode(token));
 const existing=await getDb().select().from(settings).where(eq(settings.key,SETTING)).get();
 const legacy=existing?[]:await databasePublished();
 await githubContent(token).connect(legacy);
 const value=JSON.stringify({iv:encode(iv),data:encode(new Uint8Array(data))});
 await getDb().insert(settings).values({key:SETTING,value}).onConflictDoUpdate({target:settings.key,set:{value}});
}
export async function databasePublished():Promise<Article[]>{
 const rows=await getDb().select().from(posts).where(eq(posts.status,'published')).orderBy(desc(posts.date),desc(posts.createdAt));
 return parseFeed(feed(rows as Article[])).posts;
}
export async function published(){const github=await connection();return github?github.read():databasePublished();}
export async function authorEntries(){
 const github=await connection();
 const rows=await getDb().select().from(posts).orderBy(desc(posts.date),desc(posts.createdAt));
 if(!github)return rows;
 const live=await github.read(),ids=new Set(live.map(p=>p.id));
 return [...live,...rows.filter(p=>p.status==='draft'&&!ids.has(p.id))].sort((a,b)=>b.date.localeCompare(a.date));
}
export {ContentError};
