'use client'
import React,{useState,useEffect,useRef} from 'react'
import {uid,project} from './model'
import {download} from './work'
import {report} from './strategy.mjs'
import Planner from './planner'

const groups={
 'Brand identity':{'Brand guidelines':'Logo rules|Colour usage|Type hierarchy|Spacing and grids|Photography|Graphics and motion|Applications|Restrictions','Colour palette':'Usage and pairings','Typography':'Source and licence|Fallback fonts|Language support','Logo system':'Variant|Clear space|Minimum size|Backgrounds|Incorrect usage','Creative direction':'Desired emotion|Visual references|Rationale|Feedback'},
 'Strategy':{'Discovery':'Business model|Founding story|Products and pricing|Audience|Business objectives|Challenges|Resources|Deliverables','Brand strategy':'Purpose|Audience|Values|Positioning|Differentiation|Promise|Reasons to believe|Personality|Archetypes','Voice and messaging':'Tagline|Key messages|Tone by situation|Preferred words|Avoid|Examples','Content strategy':'Audience|Objective|Narrative|Pillars|Series|Formats|Cadence|Success criteria','Social strategy':'Platform|Objective|Current performance|Community|Distribution|Tests|Review date','Campaign':'Objective|Audience|Concept|Channels|Timeline|Budget|Success criteria'},
 'Research':{'Audience profile':'Segment|Needs|Pain points|Objections|Exact wording|Trust signals','Competitor':'Category|Positioning|Visual language|Messaging|Content patterns|Audience gaps|Opportunity','Finding':'Observation|Evidence|Hypothesis|Counterevidence|Next test','Social media audit':'Platform|Period|Profile|Performance|Observations|Gaps|Next actions'},
 'Creative':{'Moodboard':'Direction|Visual notes','Idea':'Question|Audience|Angle|Evidence|Payoff','Script':'Hook|Body|Payoff|CTA|Visual notes','Creative brief':'Objective|Audience|Message|Deliverables|Constraints','Note':'Notes','Deliverable':'Summary|Recommendations|Next steps'},
 'Library':{'Reference':'Description|Usage rights','Transcript':'Transcript|Source notes'}
}
const kinds=Object.assign({},...Object.values(groups))
const states=['Exploration','Shortlisted','Approved','Archived']
const visibleFields=x=>(kinds[x.type]||'Notes').split('|')
const smart=x=>[x.title,x.type,x.project,x.status,x.url,...visibleFields(x).map(k=>x[k]),x.excerpt].filter(Boolean).join(' ')
const luminance=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0)
const defaults=['#20211f','#faf8ef','#a34f30']
function Palette({x,set}){
 const colors=x.colors||defaults
 const [a,b]=colors.map(luminance)
 return <><div className="fields">{colors.map((c,i)=><label key={i}>{i===0?'Text':i===1?'Background':'Accent '+(i-1)} · {c.toUpperCase()}<input type="color" value={c} onChange={e=>set({colors:colors.map((v,j)=>j===i?e.target.value:v)})}/><small>{[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)).join(' / ')} RGB</small></label>)}</div><p style={{color:colors[0],background:colors[1],padding:24,borderRadius:12}}>People over Algo. · Contrast {((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)}:1</p>
 <button onClick={()=>set({colors:[...colors,'#808080']})}>Add colour</button>{colors.length>2&&<button onClick={()=>set({colors:colors.slice(0,-1)})}>Remove last</button>}</>
}
const typeDefaults=['Display','Heading','Body','Caption'].map((role,i)=>({role,family:'Arial',size:[48,32,16,12][i],weight:i<2?700:400,leading:1.3,tracking:0}))
function TypeScale({x,set}){
 const [font,F]=use(''),rows=x.scale||typeDefaults
 useEffect(()=>{let live=true,face
 if(x.fontKey){face=new FontFace('Preview'+x.id.replaceAll('-',''),'url("/api?file='+encodeURIComponent(x.fontKey)+'")');face.load().then(f=>{if(live){document.fonts.add(f);F(f.family)}}).catch(()=>F('error'))}
 return()=>{live=false;if(face)document.fonts.delete(face)}
 },[x.fontKey,x.id])
 return <><label>Sample text<input value={x.sample||''} onChange={e=>set({sample:e.target.value})}/></label>{font==='error'&&<p>Font preview unavailable. Check the font file.</p>}{rows.map((row,i)=><details key={i} open><summary>{row.role} · {row.size}px</summary>
 <div className="fields">{Object.keys(row).map(k=><label key={k}>{({leading:'Line height (multiple)',tracking:'Letter spacing (px)',size:'Size (px)'})[k]||k}<input type={['family','role'].includes(k)?'text':'number'} step="any" value={row[k]} onChange={e=>set({scale:rows.map((v,j)=>i===j?{...v,[k]:e.target.value}:v)})}/></label>)}</div>
 <p style={{fontFamily:font&&font!=='error'?font:row.family,fontSize:Math.min(150,+row.size),fontWeight:row.weight,lineHeight:row.leading,letterSpacing:row.tracking+'px'}}>{x.sample||'People over Algo.'}</p></details>)}<button onClick={()=>set({scale:[...rows,{...rows[2],role:'New style'}]})}>Add style</button></>
}
function describe(x){
 return [x.title,x.type+' · '+x.status,x.url,x.excerpt,...visibleFields(x).filter(k=>x[k]).map(k=>k+'\n'+x[k]),...(x.colors||[]),...(x.scale||[]).map(v=>Object.values(v).join(' · ')),...(x.files||[]).map(f=>f.name)].filter(Boolean).join('\n\n')
}
function Canvas({items,layout,save,begin}){
 const [moving,move]=useState(null),[top,raise]=useState('')
 const size=Math.max(900,Math.ceil(items.length/5)*250+50)
 return <><p>Drag a card by its heading. Open a card to edit or link it. Each workspace and project has its own layout.</p>
 <div className="deskScroll"><div style={{width:1500,height:size,position:'relative'}}>
 {items.map((item,i)=>{
 const point=moving?.id===item.id?moving:layout[item.id]||{x:24+(i%5)*285,y:24+Math.floor(i/5)*250}
 const image=item.files.find(f=>f.image)
 const pos=e=>({x:Math.max(0,Math.min(1240,moving.left+e.clientX-moving.startX)),y:Math.max(0,Math.min(size-230,moving.top+e.clientY-moving.startY))})
 return <article key={item.id} style={{left:point.x,top:point.y,zIndex:top===item.id?2:1}}>
 <div className="deskDrag" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);raise(item.id);move({id:item.id,...point,left:point.x,top:point.y,startX:e.clientX,startY:e.clientY})}} onPointerMove={e=>{if(moving?.id===item.id)move({...moving,...pos(e)})}} onPointerCancel={()=>move(null)} onPointerUp={e=>{if(moving?.id===item.id){save({...layout,[item.id]:pos(e)});move(null)}}}>⠿ {item.type} · {item.status}</div>
 <button onClick={()=>begin(item)}><b>{item.title}</b>
 {item.colors&&<div style={{display:'flex'}}>{item.colors.map((c,j)=><span key={j} style={{flex:1,height:34,background:c}}/>)}</div>}
 {image?<img alt="" src={'/api?file='+image.key}/>:<span>{visibleFields(item).map(k=>item[k]).filter(Boolean).join(' · ').slice(0,115)}</span>}</button></article>
 })}
 </div></div></>
}

export default function Desk({data,active,save,go,open,initialClient,initialTab}){
 const [scope,S]=useState(initialClient),[tab,T]=useState(initialTab),[name,N]=useState(''),[filter,Q]=useState(''),[draft,A]=useState(null),[message,M]=useState(''),[busy,B]=useState(false),[excerpt,E]=useState(''),[target,K]=useState('Finding'),[search,H]=useState(''),[archived,R]=useState(false)
 const dialog=useRef(null),last=useRef(data);last.current=data
 const items=data.studioItems||[],client=active.find(x=>x.id===scope),personal=data.soloAudit||{...project('My Studio',0),id:'personal-audit'},p=client||personal
 const projects=data.studioProjects||[],names=[...new Set([...projects,...items].filter(x=>x.client===scope).map(x=>x.project).filter(Boolean))]
 const scoped=items.filter(x=>x.client===scope&&(!name||x.project===name))
 const show=scoped.filter(x=>(archived||x.status!=='Archived')&&smart(x).toLowerCase().includes(filter.toLowerCase())&&(tab!=='Brand identity'||x.type in groups['Brand identity']||x.type==='Brand strategy'||x.type==='Voice and messaging')&&(tab!=='Library'||x.files?.length||x.url||x.type==='Reference'))
 const create=(type,more={})=>({id:uid(),type,client:scope,project:name,title:'',status:states[0],links:[],files:[],...(type==='Typography'?{scale:typeDefaults}:{}),...(type==='Colour palette'?{colors:defaults}:{}),...more})
 function begin(x){A(x);E('');H('');M('')}
 useEffect(()=>{if(draft&&!dialog.current?.open)dialog.current?.showModal()},[draft])
 const set=patch=>A(x=>({...x,...patch}))
 function persist(next){
 if(new Blob([JSON.stringify(next)]).size>1880000){M('Workspace full. Shorten excerpts or remove large text before saving.');return false}
 save(next);return true
 }
 function store(x){
 const all=last.current.studioItems||[],old=all.find(y=>y.id===x.id)
 const version=old?{...old,history:undefined}:null
 const rec={...x,title:x.title.trim()||x.files[0]?.name||x.type,updated:Date.now(),history:old?[version,...old.history||[]].slice(0,4):[]}
 if(persist({...last.current,studioItems:[rec,...all.filter(y=>y.id!==x.id)]})){S(rec.client);N(rec.project);Q('');A(null);M('Saved '+rec.title);return true}
 }
 async function attach(files){
 B(true);M('')
 try{
 for(const f of files){
 if(f.size>20971520)throw Error('Maximum 20 MB per file.')
 const res=await fetch('/api',{method:'POST',headers:{'x-folio':'1','Content-Type':'application/octet-stream'},body:f})
 if(!res.ok)throw Error('Upload failed. Please retry.')
 const {key}=await res.json(),file={key,name:f.name,image:/^image\/(jpeg|png|webp|gif)$/.test(f.type)}
 A(x=>({...x,files:[...x.files,file],title:x.title||f.name,...(/\.(ttf|otf|woff2?)$/i.test(f.name)?{fontKey:key}:{})}))
 if(/\.pdf$/i.test(f.name)){
 const lib=await import('pdfjs-dist')
 lib.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
 const pages=await report(lib,new Uint8Array(await f.arrayBuffer()))
 const text=pages.filter(a=>a.text).map(a=>'Page '+a.page+'\n'+a.text).join('\n\n')
 if(!text)M('Image-only document. The file is attached but there is no selectable text.')
 else {A(x=>({...x,document:[x.document,f.name,text.slice(0,80000)].filter(Boolean).join('\n')}));if(text.length>80000)M('Preview limited to 80,000 characters. Full file attached.')}
 }
 if(file.image&&draft.type==='Colour palette'){
 const img=await createImageBitmap(f),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=canvas.height=60;ctx.drawImage(img,0,0,60,60);img.close()
 const d=ctx.getImageData(0,0,60,60).data,map=new Map()
 for(let i=0;i<d.length;i+=4)if(d[i+3]>128){const c='#'+Array.from(d.slice(i,i+3),v=>(v>>4).toString(16).repeat(2)).join('');map.set(c,(map.get(c)||0)+1)}
 const colors=[...map].sort((a,b)=>b[1]-a[1]).slice(0,6).map(v=>v[0])
 if(colors.length)set({suggestions:colors})
 }
 }
 }catch(e){M('Check attachment and preview. '+e.message)}finally{B(false)}
 }
 const x=draft
 const choose=(value,onChange)=><select aria-label="Client workspace" value={value} onChange={e=>onChange(e.target.value)}><option value="">My Studio · personal</option>{active.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select>
 const types=(tab==='Brand identity'?{...groups['Brand identity'],'Brand strategy':'','Voice and messaging':''}:tab==='Library'?{'Reference':'','Brand guidelines':'','Transcript':'','Social media audit':''}:tab==='My Studio'?{Note:'',Idea:'',Moodboard:'','Creative brief':''}:null)
 const personalData={...data,projects:[...data.projects,personal]}
 function transfer(){
 const clean=a=>({...a,uid:uid(),batch:undefined,...(a.ideaId?{ideaId:uid(),verified:false,Status:'Draft'}:{})})
 const dest=active.find(v=>v.id===transferId)
 if(!dest)return
 if(dest.strategy?.account&&personal.posts.some(a=>a.Account&&a.Account!==dest.strategy.account))return M('Account mismatch. Choose the matching client.')
 if(new Set(personal.posts.map(a=>a.Account).filter(Boolean)).size>1)return M('Personal audit contains mixed accounts. Review the batches before copying.')
 const patch={}
 for(const k of ['posts','ideas','sources']){
 const current=dest[k]||[]
 patch[k]=[...current,...(personal[k]||[]).filter(a=>a.origin&&!current.some(b=>a.origin===b.origin)).map(clean)]
 }
 if(persist({...data,projects:data.projects.map(v=>v===dest?{...v,...patch}:v)}))M('Copied new source records to '+dest.name+'. Originals retained.')
 }
 const [canvas,setCanvas]=useState(false)
 const layoutId=JSON.stringify([scope,name])
 const [projectName,rename]=useState(null)
 const [transferId,U]=useState('')
 return <div className="desk">
 <div className="heading row between wrap"><h1>{tab}</h1><button className="primary" onClick={()=>begin(create(tab==='Brand identity'?'Brand guidelines':tab==='Library'?'Reference':'Note'))}>{tab==='Brand identity'?'Add guidelines':tab==='Library'?'Add file':'New note'}</button></div>
 <div className="row wrap deskFilters">{choose(scope,v=>{S(v);N('');M('');U('')})}
 <select aria-label="Project" value={name} onChange={e=>N(e.target.value)}><option value="">All projects</option>{names.map(k=><option key={k}>{k}</option>)}</select>
 <button onClick={()=>rename('')}>+ Project</button>
 {projectName!==null&&<div className="row wrap"><input aria-label="New project name" placeholder="Project name" value={projectName} onChange={e=>rename(e.target.value)}/><button disabled={!projectName.trim()} onClick={()=>{const v=projectName.trim();if(!names.includes(v))save({...data,studioProjects:[...projects,{client:scope,project:v}]});N(v);rename(null)}}>Create project</button><button onClick={()=>rename(null)}>Cancel</button></div>}
 {client&&<button onClick={()=>go('Projects',client)}>Client brief</button>}</div>
 <div className="row wrap deskNav">{['My Studio','Toolbox','Library','Brand identity','Audits','Deliverables'].map(k=><button className={tab===k?'primary':''} key={k} onClick={()=>{T(k);Q('');M('');setCanvas(false)}}>{k}</button>)}</div>
 {message&&!x&&<p role="status">{message}</p>}
 {tab==='Audits'?<>
 <p>Import a social media report or exported post data into <b>{p.name}</b>. Audit records belong to this workspace across projects.</p>
 <Planner key={p.id} initialTab="Import" personal={!client} p={p} data={client?data:personalData} save={client?save:d=>save({...data,soloAudit:d.projects.at(-1)})} open={(k,a,i)=>{if(client){go("Projects",client,4);open(k,a,i)}}}/>
 <section><h3>{p.posts.length} post snapshots · {p.ideas.length} briefs</h3>
 {client?<button onClick={()=>go('Projects',client,1)}>Open content audit</button>:<><p>Copy personal imports to a client to schedule production. Review the destination first.</p>{choose(transferId,U)}<button disabled={!transferId} onClick={()=>{if(confirm('Copy all new personal audit imports into the selected client?'))transfer()}}>Copy imports</button></>}
 {[...p.ideas,...p.posts].map((v,i)=><details key={i}><summary>{v.Concept||v['Post title']}</summary><pre>{v.text||JSON.stringify(v.raw||v,null,2)}</pre><button onClick={()=>begin(create('Finding',{title:v.Concept||v['Post title'],Evidence:v.text||JSON.stringify(v.raw||v),url:v['Post link']||'',excerpt:v.source}))}>Use as evidence</button></details>)}</section></>:<>
 {tab==='Toolbox'&&Object.entries(groups).map(([k,v])=><section key={k}><h3>{k}</h3><div className="row wrap">{Object.keys(v).map(t=><button key={t} onClick={()=>begin(create(t))}>+ {t}</button>)}</div></section>)}
 {types&&<section><h3>{tab==='My Studio'?'Start anywhere':tab==='Library'?'Collect references':'Build a brand system'}</h3><div className="row wrap">{Object.keys(types).map(k=><button key={k} onClick={()=>begin(create(k))}>+ {k}</button>)}</div>
 {tab==='My Studio'&&<div className="row wrap"><button onClick={()=>T('Audits')}>Import social media audit</button><button onClick={()=>begin(create('Brand guidelines'))}>Upload brand guidelines</button><button onClick={()=>T('Toolbox')}>All tools</button></div>}</section>}
 {tab==='Library'&&client&&client.files?.map(f=><p key={f.key}><a href={'/api?file='+f.key} download={f.name}>{f.name}</a> · Client brief</p>)}
 {tab==='Deliverables'&&<section><h3>Approved work</h3><p>Review the approved records for this scope before sharing. Attached files stay in the library.</p><button disabled={!scoped.some(v=>v.status==='Approved')} onClick={()=>download('Approved-work.txt',scoped.filter(v=>v.status==='Approved').map(describe).join('\n\n———\n\n'))}>Export approved text</button><button onClick={()=>begin(create('Deliverable'))}>New deliverable</button></section>}
 <div className="row wrap between"><h3>{show.length} saved {show.length===1?'item':'items'}</h3><button onClick={()=>setCanvas(!canvas)}>{canvas?'Card view':'Canvas view'}</button><button onClick={()=>R(!archived)}>{archived?'Hide archived':'Include archived'}</button></div>
 <input aria-label="Search studio" placeholder="Search titles, notes and references" value={filter} onChange={e=>Q(e.target.value)}/>
 {canvas&&show.length>0?<Canvas key={layoutId} items={show} begin={begin} layout={data.layouts?.[layoutId]||{}} save={layout=>persist({...data,layouts:{...data.layouts,[layoutId]:layout}})}/>:<div className="deskGrid">{show.map(v=><button key={v.id} onClick={()=>begin(v)}>
 <small>{v.type} · {v.status}</small><strong>{v.title}</strong>{v.colors&&<div style={{display:'flex'}}>{v.colors.map((c,i)=><span key={i} style={{background:c,flex:1,height:34}}/>)}</div>}
 {v.files.some(f=>f.image)&&<img alt="" src={'/api?file='+v.files.find(f=>f.image).key}/>}<small>{v.project||'Unassigned'} · {v.files.length} files · {v.links.length} links</small></button>)}</div>}
 {!show.length&&<p>Nothing saved here yet. Open a tool or add a reference to start.</p>}
 </>}
 {x&&<dialog ref={dialog} className="dialog deskDialog" onCancel={e=>{e.preventDefault();if(!busy&&confirm('Close without saving changes?'))A(null)}}>
 <div className="row between"><h2>{x.type}</h2><button disabled={busy} onClick={()=>{if(!items.includes(x)&&!confirm('Discard unsaved changes?'))return;A(null)}}>Close</button></div>
 <div className="fields"><label>Title<input value={x.title} placeholder={x.type} onChange={e=>set({title:e.target.value})}/></label>
 <label>Stage<select value={x.status} onChange={e=>set({status:e.target.value})}>{states.map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Workspace{choose(x.client,v=>set({client:v,project:''}))}</label>
 <label>Project · optional<input list="projects" value={x.project} onChange={e=>set({project:e.target.value})}/></label><datalist id="projects">{[...new Set([...projects,...items].filter(a=>a.client===x.client).map(a=>a.project))].map(k=><option key={k} value={k}/>)}</datalist></div>
 <label>Attach files · up to 20 MB each<input type="file" multiple disabled={busy} onChange={e=>{attach(Array.from(e.target.files));e.target.value=''}}/></label>
 {busy&&<p>Adding files…</p>}{message&&<p role="status">{message}</p>}
 <div className="deskGrid">{x.files.map((f,i)=><div key={f.key}>{f.image&&<img src={'/api?file='+f.key} alt={f.name}/>}<a download={f.name} href={'/api?file='+f.key}>{f.name}</a>{i>0&&<button onClick={()=>{const files=[...x.files];files.splice(i,1);files.splice(i-1,0,f);set({files})}}>Move earlier</button>}</div>)}</div>
 <label>Source link<input value={x.url||''} onChange={e=>set({url:e.target.value})}/></label>
 {x.document&&<details open><summary>PDF text · highlight a passage to reuse</summary><textarea rows={8} readOnly value={x.document} onSelect={e=>{const t=e.currentTarget;E(t.value.slice(t.selectionStart,t.selectionEnd))}}/>
 {!!excerpt&&<><p>{excerpt.slice(0,180)}</p><select aria-label="Send passage to" value={target} onChange={e=>K(e.target.value)}>{Object.keys(kinds).map(k=><option key={k}>{k}</option>)}</select>
 <button disabled={busy} onClick={()=>{if(store(x)){T('My Studio');begin(create(target,{client:x.client,project:x.project,excerpt,links:[x.id],[visibleFields({type:target})[0]]:excerpt}))}}}>Save source and start linked draft</button></>}</details>}
 {x.excerpt&&<blockquote>{x.excerpt}</blockquote>}
 {x.type==='Colour palette'&&<>{x.suggestions&&<button onClick={()=>set({colors:x.suggestions.length>1?x.suggestions:[...x.suggestions,'#ffffff']})}>Use colours from image</button>}<Palette x={x} set={set}/></>}
 {x.type==='Typography'&&<TypeScale x={x} set={set}/>}
 <div className="fields">{visibleFields(x).map(k=><label key={k} className={['Body','Transcript','Notes','Summary','Description'].includes(k)?'full':''}>{k}<textarea rows={['Transcript','Body','Notes'].includes(k)?6:3} value={x[k]||''} onChange={e=>set({[k]:e.target.value})}/></label>)}</div>
 {['Transcript','Script'].includes(x.type)&&<p>{['Transcript','Hook','Body','Payoff','CTA'].map(k=>x[k]).join(' ').split(/\s+/).filter(Boolean).length} words</p>}
 <details><summary>Connections · {x.links.length} linked · {items.filter(v=>v.links.includes(x.id)).length} uses</summary>
 {items.filter(v=>v.links.includes(x.id)).map(v=><p key={v.id}>Used by {v.title} · {v.type}</p>)}
 <input value={search} placeholder="Find a saved item" onChange={e=>H(e.target.value)}/>
 {items.filter(v=>v.id!==x.id&&(x.links.includes(v.id)||((v.client===x.client||!v.client)&&smart(v).toLowerCase().includes(search.toLowerCase())))).map(v=><div key={v.id}><button className={x.links.includes(v.id)?'primary':''} onClick={()=>set({links:x.links.includes(v.id)?x.links.filter(k=>k!==v.id):[...x.links,v.id]})}>{x.links.includes(v.id)?'Unlink':'Link'} · {v.title} · {v.type}</button>{x.links.includes(v.id)&&<pre>{describe(v)}</pre>}</div>)}</details>
 {x.history?.length>0&&<details><summary>Previous versions</summary>{x.history.map((v,i)=><button key={i} onClick={()=>A({...v,history:x.history,status:'Exploration'})}>Load {new Date(v.updated).toLocaleString()}</button>)}</details>}
 <div className="row wrap savebar"><button disabled={busy} onClick={()=>begin({...x,id:uid(),history:[],title:(x.title||x.type)+' copy',status:'Exploration'})}>Duplicate as draft</button><button onClick={()=>download('Studio-item.txt',describe(x))}>Export text</button><div className="spacer"/><button className="primary" disabled={busy} onClick={()=>store(x)}>Save item</button></div>
 </dialog>}
 </div>
}
