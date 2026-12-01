import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../app/chatgpt-auth';
export async function isAuthor(){const user=await getChatGPTUser();const email=(env as unknown as {AUTHOR_EMAIL?:string}).AUTHOR_EMAIL;return !!(user&&email&&user.email.toLowerCase()===email.toLowerCase());}
export const privateHeaders={'Cache-Control':'private, no-store'};
export function originMatches(request:Request){return request.headers.get('origin')===new URL(request.url).origin;}
