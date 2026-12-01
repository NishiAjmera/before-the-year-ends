import {published} from '../../../lib/content-store';
export const dynamic='force-dynamic';
export async function GET(){
 try{return Response.json(await published(),{headers:{'Cache-Control':'no-store'}});}
 catch{return Response.json({error:'Published content is temporarily unavailable.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
