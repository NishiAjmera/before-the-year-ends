import {test} from 'node:test';
import assert from 'node:assert/strict';
import {githubContent,ContentError} from '../lib/github-content';
import {feed,markdown,parseFeed,type Article} from '../lib/content-format';
const first:Article={id:'entry-one',title:'A title: "नमस्ते"',body:'Hello, दुनिया.\n\n## A heading',date:'2026-12-01',status:'published',createdAt:'2026-12-01T01:00:00.000Z',updatedAt:'2026-12-01T01:00:00.000Z'};
function mock(initial:Article[]=[],options:{conflict?:boolean;missing?:boolean;deny?:boolean;lostResponse?:boolean}={}){
 let head='head1',current=initial,tree:any=null,newCommit:any=null;const calls:any[]=[];
 const fetcher:typeof fetch=async(input,init)=>{
  const url=new URL(String(input)),path=url.pathname.replace('/repos/NishiAjmera/before-the-year-ends','');
  const body=init?.body?JSON.parse(String(init.body)):null;calls.push({path,method:init?.method,body});
  assert.equal((init?.headers as any).Authorization,'Bearer TEST');
  if(options.deny)return Response.json({}, {status:403});
  if(path==='/git/ref/heads/main')return Response.json({object:{sha:head}});
  if(path==='/git/commits/'+head)return Response.json({tree:{sha:'base-tree'}});
  if(path==='/contents/content/posts.json'){
   if(options.missing)return Response.json({}, {status:404});
   return Response.json({encoding:'base64',content:Buffer.from(JSON.stringify(feed(current))).toString('base64')});
  }
  if(path==='/git/trees'){tree=body;return Response.json({sha:'new-tree'});}
  if(path==='/git/commits'&&init?.method==='POST'){newCommit=body;return Response.json({sha:'new-commit'});}
  if(path==='/git/refs/heads/main'){
   if(options.conflict)return Response.json({}, {status:422});
   assert.equal(body.force,false);head=body.sha;current=JSON.parse(tree.tree.find((e:any)=>e.path==='content/posts.json').content).posts;
   if(options.lostResponse)throw Error('Network lost after GitHub accepted commit');
   return Response.json({object:{sha:head}});
  }
  throw Error('Unexpected request '+path);
 };
 return {client:githubContent('TEST',fetcher),calls,get tree(){return tree},get commit(){return newCommit},get posts(){return current}};
}
test('UTF-8 content and safely quoted front matter are portable',()=>{
 const result=parseFeed({...feed([first]),secret:'not public'});
 assert.deepEqual(result,feed([first]));assert.ok(markdown(first).includes('title: "A title: \\"नमस्ते\\""'.replaceAll('\\\\','\\')));assert.ok(markdown(first).includes(first.body));
});
test('drafts, duplicate IDs, and path traversal are rejected from the public feed',()=>{
 assert.throws(()=>parseFeed(feed([{...first,status:'draft'} as any])));
 assert.throws(()=>parseFeed(feed([first,first])));
 assert.throws(()=>parseFeed(feed([{...first,id:'../../secrets'}])));
});
test('published data is read from the selected Git commit',async()=>{const m=mock([first]);assert.deepEqual(await m.client.read(),[first]);assert.equal(m.calls.length,3);assert.equal(m.tree,null);});
test('publication updates JSON and Markdown atomically while preserving the source tree',async()=>{
 const m=mock();await m.client.publish(first);
 assert.equal(m.tree.base_tree,'base-tree');assert.equal(m.tree.tree.length,2);
 assert.ok(m.tree.tree.some((e:any)=>e.path==='content/posts/entry-one.md'&&e.content.includes(first.body)));
 assert.deepEqual(m.posts,[first]);assert.deepEqual(m.commit.parents,['head1']);
});
test('a repeated publish is idempotent and does not create another commit',async()=>{const m=mock([first]);assert.deepEqual(await m.client.publish({...first,updatedAt:'2026-12-01T02:00:00Z'}),first);assert.equal(m.tree,null);});
test('editing checks the previous article version',async()=>{const m=mock([first]);await assert.rejects(m.client.publish({...first,body:'New body'},'old-version'),(e:any)=>e.status===409);assert.equal(m.tree,null);});
test('unpublishing deletes only the selected current Markdown file and feed entry',async()=>{
 const second={...first,id:'entry-two'};const m=mock([first,second]);await m.client.unpublish(first.id,first.updatedAt);
 assert.deepEqual(m.posts,[second]);assert.ok(m.tree.tree.some((e:any)=>e.path==='content/posts/entry-one.md'&&e.sha===null));assert.ok(!m.tree.tree.some((e:any)=>e.path==='content/posts/entry-two.md'));
});
test('concurrent repository updates are rejected, never force-pushed or retried',async()=>{const m=mock([],{conflict:true});await assert.rejects(m.client.publish(first),(e:any)=>e.status===409);assert.equal(m.calls.filter(c=>c.method==='PATCH').length,1);assert.deepEqual(m.posts,[]);});
test('lost acknowledgement is verified against the exact remote commit',async()=>{const m=mock([],{lostResponse:true});await m.client.publish(first);assert.deepEqual(m.posts,[first]);assert.equal(m.calls.filter(c=>c.method==='PATCH').length,1);});
test('existing published content is imported without replacing GitHub edits',async()=>{const m=mock([first]);const second={...first,id:'entry-two'};await m.client.connect([{...first,body:'Stale D1 backup'},second]);assert.equal(m.posts.find(p=>p.id===first.id)?.body,first.body);assert.equal(m.posts.length,2);});
test('missing content files do not silently become an empty public journal',async()=>{const m=mock([],{missing:true});await assert.rejects(m.client.read(),(e:any)=>e instanceof ContentError);assert.equal(m.tree,null);});
test('denied credentials produce a controlled error without publishing',async()=>{const m=mock([],{deny:true});await assert.rejects(m.client.publish(first),(e:any)=>e.status===503&&!e.message.includes('TEST'));assert.equal(m.tree,null);});
