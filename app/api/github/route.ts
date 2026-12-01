import {isAuthor,originMatches,privateHeaders} from '../../../lib/author';
import {connect,connection,ContentError} from '../../../lib/content-store';
export const dynamic='force-dynamic';
export async function GET(){
 if(!await isAuthor())return Response.json({error:'Author access required'},{status:403,headers:privateHeaders});
 try{return Response.json({connected:!!await connection()},{headers:privateHeaders});}
 catch{return Response.json({connected:false,error:'Reconnect GitHub to restore publishing.'},{headers:privateHeaders});}
}
export async function POST(request:Request){
 if(!await isAuthor()||!originMatches(request))return Response.json({error:'Author access required'},{status:403,headers:privateHeaders});
 try{
  const {token}=await request.json() as {token:unknown};
  if(typeof token!=='string'||!/^github_pat_[A-Za-z0-9_]{20,240}$/.test(token))return Response.json({error:'Use a fine-grained GitHub token limited to this repository.'},{status:400,headers:privateHeaders});
  await connect(token);
  return Response.json({connected:true},{headers:privateHeaders});
 }catch(e){return Response.json({error:e instanceof ContentError?e.message:'Could not connect GitHub. The credential was not saved; your drafts remain private.'},{status:e instanceof ContentError?e.status:502,headers:privateHeaders});}
}
