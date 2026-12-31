import {env} from 'cloudflare:workers'
export async function GET(req:Request){
 const key=new URL(req.url).searchParams.get('file')
 if(key){
 const obj=await env.BUCKET!.get(key)
 return obj?new Response(obj.body as any,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':'attachment','Cache-Control':'private, no-store'}}):new Response(null,{status:404})
 }
 return Response.json(await env.DB!.prepare('SELECT rev,data FROM workspace WHERE id=1').first()||{rev:0},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 if(req.headers.get('x-folio')!=='1')return new Response(null,{status:403})
 if(req.headers.get('content-type')==='application/octet-stream'){
 const key=crypto.randomUUID()
 const file=await req.arrayBuffer()
 if(file.byteLength>20*1024**2)return new Response(null,{status:413})
 await env.BUCKET!.put(key,file)
 return Response.json({key})
 }
 const {data,rev}=await req.json() as any
 if(new TextEncoder().encode(data).length>1900000)return new Response(null,{status:413})
 const result=await (rev===0?env.DB!.prepare('INSERT OR IGNORE INTO workspace VALUES (1,1,?)').bind(data):env.DB!.prepare('UPDATE workspace SET rev=rev+1,data=? WHERE id=1 AND rev=?').bind(data,rev)).run()
 return new Response(null,{status:result.meta.changes?200:409})
}
