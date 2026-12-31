'use client'
import React,{useState as state,useEffect,useRef} from 'react'
import {FolderOpen,PanelsTopLeft,Lightbulb,Archive,Plus,Search,LayoutGrid,List,Ellipsis,ChevronRight,ChevronDown,PanelLeft,Settings,Pin,Clock3,Check,FileText,ChartNoAxesColumn,Users,Focus,BookOpen,CloudCheck,Split,Trash2,X,Copy,Upload,SlidersHorizontal,CircleHelp,Layers3,Sun,Leaf,Clapperboard,History,Star,Menu,ArrowDownWideNarrow,NotebookPen,Sparkles} from 'lucide-react'
import {signals,steps,brief,required,prompts,audit,rival,diagnosis,scoreKeys,weight,idea,score,sets,list,uid,project,initial,removeSamples,generate} from './model'
const icons=[FileText,ChartNoAxesColumn,Focus,Users,Lightbulb]
import Desk from './desk'
import {ClipboardList,Palette,LayoutDashboard,Files,BriefcaseBusiness} from 'lucide-react'
import Planner from './planner'
import Hub from './hub'
import {fromIdea} from './work'
import {House,CalendarDays,Film,ChartColumn,Library} from 'lucide-react'
const deskTabs=['My Studio','Toolbox','Library','Brand identity','Audits','Deliverables']
const nav=['My Studio','Home','Clients','Toolbox','Library','Brand identity','Audits','Research','Production','Calendar','Insights','Deliverables','CRM']
const guidance=[
 ['Define the audience and what the client offers.', 'Start with the Instagram profile. Add the niche, target audience and content pillars, then use Research & files for screenshots, sources and unanswered questions.'],
 ['Compare how posts hold attention.', 'Review each hook, caption and call to action. Compare Reels with Reels over the same time window. Keep missing metrics blank.'],
 ['Rank the likely reasons for a plateau.', 'Pair each observation with one possible explanation. For example, if viewers leave before the demo, try showing the result in the opening frame.'],
 ['Find patterns and gaps in the niche.', 'Collect links from similar creators and larger accounts. Look for repeated patterns, record exceptions and decide what the client could do differently.'],
 ['Turn evidence into ideas by pillar.', 'Choose a real moment and a detail you can prove. Compare three draft angles and check the promise of each hook against the payoff.']
]
const navicons=[LayoutDashboard,House,Users,Layers3,Files,Palette,ClipboardList,Library,Film,CalendarDays,ChartColumn,FileText,BriefcaseBusiness]
function Mark({p}:any){return <span className={'mark m'+p.color}>{p.color===0?<svg viewBox="0 0 32 32" fill="currentColor" stroke="none"><path d="M1 28 15 3h6L7 28zm9 0L23 5l8 23H19l4-7-1-3-6 10Z"/></svg>:p.color===1?<Sun/>:<Leaf/>}</span>}
const age=(time:number)=>{const m=Math.floor((Date.now()-time)/60000);return m<1?'Just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' hr ago':Math.floor(m/1440)+'d ago'}
function fields(keys:string[],obj:any,set:any){
return <div className="fields">{keys.map(k=>{
const rating=scoreKeys.includes(k),numeric=audit.slice(10,17).includes(k)||rating,choices=sets[k]
const small=numeric||choices||['Client name','Instagram profile','Niche','Sub-niche','Geographical market','Personality','Tone of voice','Creator','Post title','Pillar','Subject','Concept','Audience','Reason','Template name'].includes(k)||k.endsWith('link')
const props={value:obj[k]??(choices?.[0]||''),onChange:(e:any)=>set({...obj,[k]:e.target.value})}
return <label key={k} className={small?'':'full'}>{k}{required.includes(k)?' *':''}{rating?' · '+weight[scoreKeys.indexOf(k)]*5+'%':''}
{choices?<select {...props}>{choices.map((s:string)=><option key={s}>{s}</option>)}</select>:rating?<select {...props}><option value="">Unrated</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select>:small?<input {...props} type={numeric?'number':'text'} min="0" max={k==='Retention (%)'?100:undefined} step={k==='Retention (%)'?'any':1} placeholder={numeric?'Unknown':k==='Instagram profile'?'@handle or profile URL':''}/>:<textarea rows={k==='Story beats'?5:2} placeholder={k==='Content pillars'?'Separate with commas or new lines':prompts[k]||''} {...props}/>}
</label>})}</div>}
const rate=(a:any,k:string)=>Number(a.Reach)>0&&a[k]!=null&&a[k]!==''?(100*a[k]/a.Reach).toFixed(2)+'%':''
function safeLink(s:string){return /^https?:\/\/\S+$/.test(s)?<a key={s} href={s} rel="noreferrer" target="_blank">{s}</a>:s}
export default function App(){
const [deskClient,setDeskClient]=state('')
const [command,setCommand]=state('')
const [guide,setGuide]=state(-1)
const [data,D]=state<any>(null),[status,S]=state('Loading'),[page,P]=state('My Studio'),[id,I]=state(''),[step,T]=state(0),[part,B]=state(0),[modal,M]=state(''),[draft,A]=state<any>({}),[idx,J]=state(-1),[q,Q]=state(''),[sort,O]=state('Last edited'),[filter,F]=state('All projects'),[grid,G]=state(true),[menu,U]=state(''),[mobile,H]=state(false),[form,L]=state<any>({}),[segment,V]=state('All'),[busy,Y]=state(false),[error,E]=state('')
const [compact,setCompact]=state(false)
const [narrow,setNarrow]=state(false)
useEffect(()=>{
 const mq=window.matchMedia('(max-width:900px)')
 const sync=()=>{setNarrow(mq.matches);H(false)}
 sync()
 try{setCompact(localStorage.getItem('origin-nav')==='compact')}catch{}
 mq.addEventListener('change',sync)
 return ()=>mq.removeEventListener('change',sync)
},[])
useEffect(()=>{
 if(!mobile)return
 const panel=document.getElementById('sidebar')
 panel?.scrollTo(0,0)
 document.getElementById('side-toggle')?.focus({preventScroll:true})
 return ()=>{requestAnimationFrame(()=>{
   if(document.activeElement===document.body||panel?.contains(document.activeElement))
     document.getElementById('open-menu')?.focus({preventScroll:true})
 })}
},[mobile])
function toggleSide(){
 if(narrow){H(v=>!v);return}
 try{localStorage.setItem('origin-nav',compact?'expanded':'compact')}catch{}
 setCompact(!compact)
}
const rev=useRef(0),pending=useRef<any>(null),saving=useRef(false),latest=useRef<any>(null)
useEffect(()=>{fetch('/api').then(r=>r.json()).then((r:any)=>{rev.current=r.rev;const raw=r.data?JSON.parse(r.data):initial();const clean=removeSamples(raw);if(clean!==raw)save(clean);else{latest.current=clean;D(clean);S('Saved')}}).catch(()=>S('Load failed'))
function key(e:KeyboardEvent){if(e.key==='Escape'){M('');U('');H(false)}if((e.metaKey||e.ctrlKey)&&['k','n'].includes(e.key.toLowerCase())&&!document.querySelector('[role=dialog]')){e.preventDefault();H(false);setCommand(e.key.toLowerCase()==='k'?'Search':'Capture')}}
function leave(e:BeforeUnloadEvent){if(saving.current||pending.current){e.preventDefault();e.returnValue=true}}
window.addEventListener('keydown',key);window.addEventListener('beforeunload',leave);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('beforeunload',leave)}},[])
async function flush(){
if(saving.current)return
saving.current=true;S('Saving…')
while(pending.current){
const next=pending.current;pending.current=null
try{const r=await fetch('/api',{method:'POST',headers:{'x-folio':'1'},body:JSON.stringify({data:JSON.stringify(next),rev:rev.current})})
if(!r.ok)throw Error(r.status===409?'Another tab saved changes. Export your edits and reload.':r.status===413?'Workspace full. Export and shorten your notes.':'Save failed')
rev.current++}catch(e:any){pending.current=latest.current;S(e.message||'Save failed');saving.current=false;return}}
saving.current=false;S('Saved')}
function save(d:any){latest.current=d;D(d);pending.current=d;flush()}
if(!data)return <main>{status==='Load failed'?<button onClick={()=>location.reload()}>Couldn't load workspace. Retry</button>:'Opening The Creative Hive…'}</main>
const all:any[]=data.projects,visible=all,active=visible.filter(x=>!x.archive),p=all.find(x=>x.id===id)
function change(x:any,obj:any,title=''){
const now=Date.now(),d=latest.current
save({...d,projects:d.projects.map((a:any)=>a.id===x.id?{...a,...obj,updated:now}:a),events:title?[{id:x.id,title,time:now},...d.events.filter((a:any)=>a.id!==x.id||a.title!==title)].slice(0,80):d.events})}
function go(dest:string,x?:any,n=0){setCommand('');setGuide(-1);P(dest);I(x?.id||'');T(n);B(0);V('All');L({});Q('');U('');M('');H(false);window.scrollTo(0,0)}
function open(type:string,a:any={},i=-1){A({...a});J(i);M(type);E('');U('')}
function add(x:any){F('All projects');save({...data,projects:[x,...all],events:[{title:'Created project',time:x.updated,id:x.id},...data.events]});go('Projects',x)}
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='The-Creative-Hive.json';a.click();URL.revokeObjectURL(a.href)}
const match=(s:string)=>s.toLowerCase().includes(q.toLowerCase())
const shown=visible.filter(x=>!!x.archive===(page==='Archived')&&match(x.name+' '+(x.b['Instagram profile']||'')+' '+(x.b.Niche||''))&&(page==='Archived'||filter==='All projects'||(filter==='Completed')===(x.done.length===5))).sort((a,b)=>sort==='Name'?a.name.localeCompare(b.name):sort==='Progress'?b.done.length-a.done.length:b.updated-a.updated)
const keys:any={posts:audit,rivals:rival,ideas:idea,why:diagnosis,templates:['Template name','Instructions',...idea]}
const labels:any={posts:'Post',rivals:'Competitor',ideas:'Idea',why:'Plateau reason',templates:'Template'}
const mistakes=p?required.filter(k=>!list(p.b[k]).length):[]
const at=step===1?'posts':step===3?'rivals':'ideas'
const stages=['Client brief','Content audit','Diagnosis','Competitors','Ideation','Completed']
function stage(x:any){const n=steps.findIndex((_,i)=>!x.done.includes(i));return n<0?5:n}
const mood=['lilac','orange','blue','green','lilac','green']
function card(x:any){const n=stage(x)
const Icon=n===5?Check:icons[n];return <article key={x.id} className="card" onClick={()=>go(page,x,Math.min(n,4))}>
<div className="cover" style={{backgroundImage:'url(/'+x.color+'.jpg)'}}><Mark p={x}/></div>
<div className="content"><div className="row between"><button className="name">{x.name}</button><button aria-label={'Options for '+x.name} className="plain" onClick={e=>{e.stopPropagation();U(menu===x.id?'':x.id)}}><Ellipsis/></button></div>
<div className="handle">{x.b['Instagram profile']||x.b.Niche||'No profile yet'}</div>
<div className="row between progress"><span className="chip"><Icon/>{stages[n]}</span><span>{x.done.length} of 5 stages</span></div>
<div className="track">{steps.map((s,i)=><i key={s} className={x.done.includes(i)?'on':''}/>)}</div>
<div className="bottom row between"><span><Clock3/>{age(x.updated)}</span><span><Lightbulb/>{x.ideas.length} {x.ideas.length===1?'idea':'ideas'}</span></div></div>
{menu===x.id&&<div className="pop" onClick={e=>e.stopPropagation()}>{!x.archive&&<button onClick={()=>{change(x,{pin:!x.pin});U('')}}>{x.pin?'Unpin':'Pin project'}</button>}<button onClick={()=>open('Rename',{name:x.name,id:x.id,color:x.color})}>Rename & cover</button><button onClick={()=>open('New project',{name:x.name+' copy',color:x.color,base:x.b})}>Reuse brief</button><button onClick={()=>{change(x,{archive:!x.archive});U('')}}>{x.archive?'Restore':'Archive'}</button></div>}</article>}
const newButton=<button className="primary" onClick={()=>open('New project',{color:0})}><Plus/>New project</button>
function heading(title:string,sub:string,action?:any){return <div className="row between heading"><div><h1>{title}</h1><p>{sub}</p></div>{action}</div>}
function records(type:string,items:any[]){
return <div className="records">{items.map((a,i)=>{const name=a[keys[type][0]]||'Untitled'
if(!match(JSON.stringify(a))||segment!=='All'&&segment!==a[type==='ideas'?'Pillar':type==='posts'?'Format':'Account size'])return null
return <section key={i} style={{order:type==="ideas"?-score(a):0}}><div className="row between"><b>{name}</b>{type==='ideas'&&<strong>{scoreKeys.every(k=>a[k])?score(a)+'/100':'Unrated'}</strong>}</div><p>{[a.Format,a.Pillar,a.Status,a['Account size']].filter(Boolean).join(' · ')}</p>
<div className="detail">{a.Hook||a['Observed pattern']||a.Instructions||a.Evidence}</div>
<div className="row wrap"><button onClick={()=>open(type,a,i)}>Edit</button>{type==='ideas'&&<button onClick={()=>open('templates',{...a,'Template name':name,Status:'Draft',verified:false})}><Copy/>Save template</button>}{type==='templates'&&<button onClick={()=>open('Use template',{template:a})}>Use template</button>}</div></section>})}</div>}
function compare(type:string){const arr=p[type],cols=keys[type].slice(1).concat(type==='posts'?['Shares / reach','Saves / reach','Follows / reach']:[])
return <div className="table"><table><thead><tr><th>{labels[type]}</th>{arr.map((a:any,i:number)=><th key={i}><button onClick={()=>open(type,a,i)}>{a[keys[type][0]]}</button></th>)}</tr></thead><tbody>{cols.map((k:string)=><tr key={k}><th>{k}</th>{arr.map((a:any,i:number)=><td key={i}>{k.endsWith('/ reach')?rate(a,k.split(' ')[0]):String(a[k]??'').split('\n').map((s,j)=><div key={j}>{safeLink(s)}</div>)}</td>)}</tr>)}</tbody></table></div>}
function commit(){
if(modal==='New project'||modal==='Rename'){const name=draft.name?.trim();if(!name)return E('Enter a project name.')
if(modal==='New project')add(project(name,draft.color,draft.base||{'Instagram profile':draft.profile||''}))
else{const x=all.find(x=>x.id===draft.id);change(x,{name,color:draft.color,b:{...x.b,'Client name':name}})}}
else if(modal==='Settings'){save({...data,user:draft.user.trim()||data.user})}
else if(modal==='Use template'){const x=active.find(x=>x.id===draft.client);if(!x)return E('Choose a project.')
const missing=required.filter(k=>!list(x.b[k]).length);if(missing.length)return E('Complete the brief first: '+missing.join(', '))
go('Projects',x,4);open('ideas',{...draft.template,ideaId:undefined,Status:'Draft',verified:false,Audience:x.b['Targeted audience']});return}
else if(keys[modal]){
if(modal==='posts'&&!draft.Period)draft.Period='Recent'
if(!draft[keys[modal][0]]?.trim())return E('Enter a '+keys[modal][0].toLowerCase()+'.')
if(modal==='ideas'&&['Approved','In production','Published'].includes(draft.Status)&&!draft.verified)return E('Complete the brand check before approving.')
const arr=[...(modal==='templates'?data.templates:p[modal])];arr[idx<0?arr.length:idx]=draft
if(modal==='ideas'&&['Approved','In production','Published'].includes(draft.Status)){
const a={...draft,ideaId:draft.ideaId||uid()};arr[idx<0?arr.length-1:idx]=a
const work=data.work||[]
save({...data,work:work.some((x:any)=>x.idea===a.ideaId&&!x.removed)?work:[fromIdea(p,a),...work],projects:all.map(x=>x.id===p.id?{...x,updated:Date.now(),ideas:arr}:x)})
}
else if(modal==='templates')save({...data,templates:arr})
else change(p,{[modal]:arr},(idx<0?'Added ':'Updated ')+labels[modal].toLowerCase()+' · '+draft[keys[modal][0]])}
M('')}
async function upload(files:FileList|null){if(!files)return;Y(true);E('')
try{for(const f of Array.from(files)){if(f.size>20971520)throw Error('Choose files under 20 MB each.')
const r=await fetch('/api',{method:'POST',headers:{'x-folio':'1','Content-Type':'application/octet-stream'},body:f})
if(!r.ok)throw Error('Upload failed. Try again.')
const {key}=await r.json() as any,x=latest.current.projects.find((a:any)=>a.id===id)
change(x,{files:[...x.files,{name:f.name,key}]},'Uploaded '+f.name)}}catch(e:any){E(e.message)}finally{Y(false)}}
function studio(){
const pillars=list(p.b['Content pillars']),pillar=form.pillar||pillars[0],inv=form.mode!=='Standard'
return <>{mistakes.length?<section>Complete {mistakes.join(', ')} before generating ideas. <button onClick={()=>go(page,p)}>Open brief</button></section>:<>
<section><div className="row between wrap"><h2>Build from a real observation</h2><div className="tabs">{['Standard','Investigative Reel'].map(s=><button className={(form.mode||'Investigative Reel')===s?'selected':''} key={s} onClick={()=>L({...form,mode:s})}>{s}</button>)}</div></div>
<p>{inv?'Start at peak action. Give viewers one question to follow, then show the proof. Check the 4S hook in each draft.':'Create a Reel, carousel and static post from the same observation.'}</p>
<div className="fields"><label>Pillar<select value={pillar} onChange={e=>L({...form,pillar:e.target.value})}>{pillars.map(s=><option key={s}>{s}</option>)}</select></label>
<label>Use research or audit notes<select value="" onChange={e=>L({...form,Proof:e.target.value})}><option value="">Choose evidence</option>{[p.b['Key findings from uploads'],p.b['Public research notes'],...p.posts.map((a:any)=>a['Evidence or screenshot reference']||a.Hook),...p.why.map((a:any)=>a.Evidence),...p.rivals.map((a:any)=>a['Original test'])].filter(Boolean).map((s,i)=><option key={i}>{s}</option>)}</select></label></div>
{fields(['Subject','Audience','Opening moment','What’s at stake','Proof'],{Audience:p.b['Targeted audience'],...form},L)}
<p>Use a scene you can show, such as “The door opens halfway and hits the sofa.” Add a measurement, source or visible detail as proof.</p>
<button className="primary" disabled={!['Subject','Opening moment','What’s at stake','Proof'].every(k=>form[k]?.trim())||!(form.Audience??p.b['Targeted audience']).trim()} onClick={()=>{
const ideas=generate(p.b,pillar,form.Subject,form['Opening moment'],form.Proof,form['What’s at stake'],inv,form.Audience||p.b['Targeted audience'])
const fresh=ideas.filter(a=>!p.ideas.some((x:any)=>x.Pillar===pillar&&x.Hook===a.Hook&&x.Format===a.Format&&x.Subject===a.Subject&&x['Payoff and evidence']===form.Proof))
if(!fresh.length)return open('Already saved')
change(p,{ideas:[...fresh,...p.ideas]},'Generated ideas for '+pillar);V(pillar);L({pillar,mode:form.mode});setTimeout(()=>document.getElementById('rank')?.scrollIntoView({behavior:'smooth'}),80)
}}><Sparkles/>Generate 3 drafts</button></section></>}
<h2 id="rank">Ranked ideas</h2><p>Starting scores reflect the format, hook length and how soon the clue appears. Edit the five ratings for your audience. These are estimates, not measured performance.</p></>}
function workflow(){
const ok=[!mistakes.length,p.posts.length,true,true,p.ideas.length][step]
const filters=step===1?sets.Format:step===3?sets['Account size']:[...new Set(p.ideas.map((a:any)=>a.Pillar).filter(Boolean))]
return <>
{heading(p.name,[p.b['Instagram profile'],p.b.Niche].filter(Boolean).join(' · '),<button onClick={()=>go(page)}>All projects</button>)}
<div className="steps">{steps.map((s,i)=>{const Icon=p.done.includes(i)?Check:icons[i];return <button key={s} className={step===i?'selected':''} onClick={()=>go(page,p,i)}><Icon/>{s}</button>})}</div>
<h2>{steps[step]}</h2><p>{['Start with what you know. The three starred fields are required for idea generation.','Log one post at a time. Leave unavailable metrics blank. Use the same reporting window for comparisons.','Rank the three most likely causes by impact. Keep what you saw separate from what might explain it.','Compare similar creators with larger accounts. Include examples that challenge your interpretation.','Use a client observation to create editable, scored drafts.'][step]}</p>
{step===0?<section><div className="tabs wrap">{brief.map(([s],i)=><button key={i} className={part===i?'selected':''} onClick={()=>B(i)}>{s}</button>)}</div>
{part===3&&<><h3>Client documents</h3><p>Attach audits, strategy files or screenshots up to 20 MB each. Summarise relevant details below for the idea studio.</p><input type="file" multiple disabled={busy} onChange={e=>upload(e.target.files)}/>{busy?'Uploading…':error}
{p.files.map((a:any)=><p key={a.key}><a href={'/api?file='+a.key} download={a.name}>{a.name}</a></p>)}
<h3>Questions for missing details</h3>{Object.keys(prompts).filter(k=>!p.b[k]?.trim()).map(k=><p key={k}><b>{k}</b> · {prompts[k]}</p>)}</>}
{fields(brief[part][1] as string[],p.b,(b:any)=>change(p,{b,name:b['Client name']?.trim()||p.name},'Updated the client brief'))}
{part<3&&<button onClick={()=>B(part+1)}>Next · {brief[part+1][0]}</button>}</section>:step===2?<><section><h3>Performance signals</h3><p>Label at least two earlier and two recent posts of the same format. Compare equal reporting windows and retention points. The three largest relative drops in post averages appear here. Small samples can be noisy. Review each suggestion before saving it.</p>
{signals(p.posts).map((a,i)=><div key={i}><b>{a.Reason}</b><p>{a.Evidence}</p><button disabled={p.why.every((v:any)=>v.Reason)||p.why.some((v:any)=>v.Reason===a.Reason)} onClick={()=>open('why',a,p.why.findIndex((v:any)=>!v.Reason))}>Review for next empty rank</button></div>)}</section>{p.posts.length>0&&<details><summary>Review post evidence</summary>{compare('posts')}</details>}
{p.why.map((a:any,i:number)=><section key={i}><div className="row between wrap"><h3>#{i+1} · {a.Reason||'Possible cause'}</h3><div className="row">{i>0&&<button onClick={()=>{const why=[...p.why];why.splice(i,1);why.splice(i-1,0,a);change(p,{why})}}>Move up</button>}<button onClick={()=>open('why',a,i)}>Edit reason</button></div></div>{diagnosis.slice(1).map(k=><p key={k}><b>{k}</b> · {a[k]||'Pending'}</p>)}</section>)}</>:<>
{step===4&&studio()}
<div className="row between wrap toolbar"><select value={segment} onChange={e=>V(e.target.value)}>{['All',...filters].map((f:any)=><option key={f}>{f}</option>)}</select><div className="row wrap">{p[at].length>0&&<button onClick={()=>open('Compare')}><Split/>Compare all</button>}<button disabled={step===4&&!!mistakes.length} onClick={()=>open(at,step===1?{Format:'Reel',Period:'Recent'}:step===3?{'Account size':'Similar'}:{Format:'Reel',Status:'Draft',Audience:p.b['Targeted audience']})}><Plus/>Add {labels[at].toLowerCase()}</button></div></div>
{!p[at].length?<section>No entries yet.</section>:records(at,p[at])}</>}
<div className="row between wrap end"><span>{p.done.length} of 5 stages complete</span><button className="primary" disabled={!ok&&!p.done.includes(step)} onClick={()=>{const done=p.done.includes(step);change(p,{done:done?p.done.filter((n:number)=>n!==step):[...p.done,step]},(done?'Reopened ':'Completed ')+steps[step]);if(!done)go(page,p,Math.min(4,step+1))}}><Check/>{p.done.includes(step)?'Reopen stage':'Complete stage'}</button></div></>}
const legacy=['Projects','Idea bank','Templates','Archived'].includes(page)
const group=legacy?'Clients':page
const prog=active.filter(x=>x.done.length<5).length
const pins=active.filter(x=>x.pin)
const blank=page==='Projects'&&!active.length
const savingStatus=status!=='Saved'&&status!=='Saving…'?<button className="error" onClick={()=>flush()}>{status} · Retry</button>:<span className="saveIndicator" title={status}><CloudCheck/><span>{status==='Saved'?'All changes saved':status}</span></span>
const emptyWorkspace=<>
<div className="welcome">
<div><h2>{visible.length?'Start a new project':'Create your first project'}</h2>
<p>Keep each client’s Instagram brief, post audits and content ideas together in one place.</p>
<div className="row wrap">{newButton}
{visible.length>0?<button className="secondary" onClick={()=>go('Archived')}>View archived projects</button>:null}
</div></div>
</div>
<div className="row between recent"><h2>Project workflow</h2></div>
<div className="tour">{steps.map((s,i)=>{const Icon=icons[i];return <button key={s} aria-expanded={guide===i} onClick={()=>{setGuide(guide===i?-1:i);if(guide!==i)requestAnimationFrame(()=>document.querySelector('.tour [aria-expanded=true]')?.scrollIntoView({block:'nearest'}))}}><span className="tourIcon"><Icon/></span><b>{s}</b><span>{guidance[i][0]}</span><ChevronDown/>{guide===i&&<span className="guideText">{guidance[i][1]}</span>}</button>})}</div>

</>

const slim=!narrow&&compact
const toggleName=narrow?'Close sidebar':slim?'Expand sidebar':'Collapse sidebar'
return <div className={'frame'+(slim?' compact':'')+(mobile?' drawerOpen':'')} onClick={()=>U('')}>
<div className="mobileBrand" inert={mobile}><button id="open-menu" aria-label="Open sidebar" aria-controls="sidebar" aria-expanded={mobile} onClick={toggleSide}><Menu/></button>The Creative Hive</div>
{mobile&&<div className="scrim" onClick={()=>H(false)}/>}
<aside className="mast" id="sidebar" role={mobile?"dialog":undefined} aria-modal={mobile||undefined} aria-label="Studio sidebar" inert={narrow&&!mobile}>
<div className="sideHead">
<button className="wordmark" onClick={()=>{go('Home');F('All projects')}}><span>The Creative Hive<em>People over Algo.</em></span></button>
<button id="side-toggle" aria-label={toggleName} title={toggleName} aria-expanded={!slim&&(!narrow||mobile)} aria-controls="sidebar" onClick={toggleSide}>{narrow?<X/>:<PanelLeft/>}</button>
</div>
<div className="railBody">
<button className="railLink searchLink" title="Search workspace" aria-label="Search workspace" onClick={()=>{H(false);setCommand('Search')}}><Search/><span>Search</span><kbd>Ctrl K</kbd></button>
<nav id="workspaceNav" aria-label="Workspace">{nav.map((s,i)=>{const Icon=navicons[i];return <button title={s} aria-label={s} aria-current={group===s?'page':undefined} className={'railLink '+(group===s?'current':'')} key={s} onClick={()=>{setDeskClient('');go(s==='Clients'?'Projects':s);F('All projects')}}><Icon/><span>{s}</span></button>})}</nav>
{pins.length>0&&<div className="railPins"><div><Pin/>Pinned projects</div>{pins.map(x=><button key={x.id} title={x.name} aria-label={'Open '+x.name} className={'railLink '+(id===x.id?'activePin':'')} onClick={()=>go('Projects',x,Math.min(stage(x),4))}><Mark p={x}/><span>{x.name}</span></button>)}</div>}
</div>
<div className="railFoot">
<button className="railLink" title="Help & guide" aria-label="Help & guide" onClick={()=>{H(false);open('Help')}}><CircleHelp/><span>Help & guide</span></button>
<button className="railLink" title="Settings" aria-label="Settings" onClick={()=>{H(false);open('Settings',{user:data.user})}}><Settings/><span>Settings</span></button>
<button className="railLink userLine" title={data.user} aria-label="Workspace settings" onClick={()=>{H(false);open('Settings',{user:data.user})}}><b>{data.user.split(' ').map((s:string)=>s[0]).join('').slice(0,2)}</b><span>{data.user}</span></button>
</div></aside>
<main inert={mobile}>{(p||(!blank&&!['Saved','Saving…'].includes(status)))&&<div className="saveLine">{savingStatus}</div>}<div className="subnav">{!p&&(group==='Clients'||page==='CRM')&&['Projects','CRM','Archived'].map(s=><button className={s===page?'selected':''} key={s} onClick={()=>go(s)}>{s}</button>)}{!p&&['Production','Idea bank','Templates'].includes(page)&&['Production','Idea bank','Templates'].map(s=><button className={s===page?'selected':''} key={s} onClick={()=>go(s)}>{s}</button>)}</div>
{deskTabs.includes(page)&&<Desk key={page+deskClient} initialTab={page} initialClient={active.some(a=>a.id===deskClient)?deskClient:''} active={active} data={data} save={save} go={go} open={open}/>}
{legacy&&p&&<div className="row wrap deskShortcuts">{['Brand identity','Audits','Library','Toolbox'].map(k=><button key={k} onClick={()=>{setDeskClient(p.id);go(k)}}>{k==='Audits'?'Import social media audit':k}</button>)}</div>}
<Hub data={data} save={save} active={active} go={go} page={page} open={open} command={command} setCommand={setCommand} status={status}/>
{legacy&&p&&<Planner key={p.id} p={p} data={data} save={save} open={open}/>}{!legacy?null:p?workflow():page==='Templates'?<>{heading('Templates','Reuse a structure and adapt the evidence for each client.',<button className="primary" onClick={()=>open('templates')}><Plus/>New template</button>)}{data.templates.length?records('templates',data.templates):<section>Save any idea as a template, or create one here.</section>}</>:page==='Idea bank'?<>{heading('Idea bank','Browse saved concepts across active projects.')}<input placeholder="Search ideas" id="search" value={q} onChange={e=>Q(e.target.value)}/>{active.flatMap(x=>x.ideas.map((a:any,i:number)=>({a,x,i}))).filter(({a})=>match(JSON.stringify(a))).sort((a,b)=>score(b.a)-score(a.a)).map(({a,x,i})=><section key={x.id+i}><div className="row between"><b>{a.Concept}</b><strong>{scoreKeys.every(k=>a[k])?score(a)+'/100':'Unrated'}</strong></div><p>{x.name} · {a.Pillar} · {a.Status}</p><p>{a.Hook}</p><button onClick={()=>{go('Projects',x,4);open('ideas',a,i)}}>Edit idea</button></section>)}{!active.some(x=>x.ideas.length)&&<section>No ideas yet. Open a project's Idea studio to start.</section>}</>:<>
{page==='Projects'?<div className="heading overview"><h1>Projects</h1>{blank?savingStatus:<><div className="numbers">{[['In progress',prog],['Completed',active.length-prog],['Saved ideas',active.reduce((n,x)=>n+x.ideas.length,0)]].map(([s,n])=><div key={s}><span>{s}</span><b>{n}</b></div>)}</div>{newButton}</>}</div>:heading(page,'Restore a project from its menu.')}
{blank?emptyWorkspace:<><div className="row between controls"><div className="search"><Search/><input id="search" value={q} aria-label="Search projects" placeholder="Search projects" onChange={e=>Q(e.target.value)}/><kbd>Ctrl K</kbd></div>
<div className="row">{page==='Projects'&&<select aria-label="Filter projects" value={filter} onChange={e=>F(e.target.value)}>{['All projects','In progress','Completed'].map(s=><option key={s}>{s}</option>)}</select>}<div className="sort"><ArrowDownWideNarrow/><select aria-label="Sort projects" value={sort} onChange={e=>O(e.target.value)}>{['Last edited','Name','Progress'].map(s=><option key={s}>{s}</option>)}</select></div><div className="switch row"><button aria-pressed={grid} aria-label="Grid view" className={grid?'selected':''} onClick={()=>G(true)}><LayoutGrid/></button><button aria-pressed={!grid} aria-label="List view" className={!grid?'selected':''} onClick={()=>G(false)}><List/></button></div></div></div>
{shown.length>0&&<div className={grid?'cards':'cards rows'}>{shown.map(card)}</div>}
{!shown.length&&<section className="noResults">{q||page==='Projects'?<>No matching projects.<button onClick={()=>{Q('');F('All projects')}}>Clear filters</button></>:<>No archived projects yet.</>}</section>}
{page==='Projects'&&!q&&filter==='All projects'&&<><div className="row between recent"><h2>Recent activity</h2><button className="plain" onClick={()=>open('Activity history')}>View all</button></div>
<div className="activity">{activity(4)}</div></>}
</>}</>}</main>
{modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!keys[modal])M('')}}><div aria-label={modal} role="dialog" aria-modal="true" className={'dialog '+(modal==='Compare'?'wide':'')}><div className="row between"><h2>{labels[modal]?(idx<0?'New ':'Edit ')+labels[modal].toLowerCase():modal}</h2><button className="plain" aria-label="Close" onClick={()=>M('')}><X/></button></div>
{modal==='Compare'?compare(at):modal==='Activity history'?<div className="activity">{activity(80)}</div>:modal==='Help'?<><p>Press Ctrl K for workspace search or use the magnifier to capture a task, meeting or reference. Open Clients for projects and CRM. Approve an idea to start production. Mark it published in Production to start a test in Insights. Scheduling is for planning only.</p><p>Open a project and work through the five stages. Brief changes save as you type. In an editor, choose Save to keep your work.</p><p>Enter Instagram figures manually. Use Research & files to attach sources and record what they show. Files are stored as references.</p><p>The idea studio uses story templates and your observations. Rate each dimension from 1 (weak) to 5 (strong). Mass appeal counts for 25%, scroll stop, curiosity and retention each count for 20%, and shareability counts for 15%.</p><p>Use the project menu to pin, archive or reuse a brief. Settings lets you export your records.</p></>:modal==='Already saved'?<p>These drafts already exist. Change the scene or evidence to try a new direction.</p>:<form onSubmit={e=>{e.preventDefault();commit()}}>
{modal==='Settings'?<><label>Display name<input value={draft.user} onChange={e=>A({...draft,user:e.target.value})}/></label><button type="button" onClick={download}>Export workspace JSON</button><p>Includes file references. Download attachments separately from each brief.</p></>:modal==='Use template'?<label>Project<select value={draft.client||''} onChange={e=>A({...draft,client:e.target.value})}><option value="">Select a project</option>{active.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>:keys[modal]?<>
{modal==='ideas'&&<><p>Approval creates a linked production draft. Edit the script in Production. 4S hook review · Name the subject, show the stakes, keep it simple and make the first frame super clear.</p>{draft.source&&<details><summary>{draft.source} · {draft.page||draft.row}</summary><p>{draft.text}</p>{draft.links?.map((s:string)=><p key={s}>{safeLink(s)}</p>)}</details>}{draft.Instructions&&<p>{draft.Instructions}</p>}</>}
{fields(keys[modal],draft,(a:any)=>A({...a,verified:false}))}
{modal==='ideas'&&<><h3>Priority · {scoreKeys.every(k=>draft[k])?score(draft)+'/100':'Unrated'}</h3><p>Rate from 1 (weak) to 5 (strong). Check whether someone would send this to a specific person, watch to the payoff and trust the advice.</p><label><input type="checkbox" checked={!!draft.verified} onChange={e=>A({...draft,verified:e.target.checked})}/> I checked the source, hook, payoff, tone and positioning. No invented experience, copied angle, forced jokes or inflated claims.</label></>}
</>:<><label>Project name<input required autoFocus value={draft.name||''} placeholder="Client or brand name" onChange={e=>A({...draft,name:e.target.value})}/></label>{modal==='New project'&&!draft.base&&<label>Instagram profile<input placeholder="@handle or profile URL" onChange={e=>A({...draft,profile:e.target.value})}/></label>}<label>Cover</label><div className="row">{[0,1,2].map(c=><button type="button" key={c} aria-label={'Cover '+(c+1)} className={'sample '+(draft.color===c?'chosen':'')} style={{backgroundImage:'url(/'+c+'.jpg)'}} onClick={()=>A({...draft,color:c})}/>)}</div></>}
{error&&<p className="error">{error}</p>}<div className="row end">{idx>=0&&modal!=='why'&&<button type="button" onClick={()=>{if(confirm('Remove this entry?')){if(modal==='templates')save({...data,templates:data.templates.filter((_:any,i:number)=>idx!==i)});else change(p,{[modal]:p[modal].filter((_:any,i:number)=>idx!==i)});M('')}}}><Trash2/>Remove</button>}<div className="spacer"/><button type="button" onClick={()=>M('')}>Cancel</button><button className="primary">{modal==='New project'?'Create project':'Save'}</button></div></form>}
</div></div>}
</div>
function activity(limit:number){const events=data.events.filter((a:any)=>active.some(x=>x.id===a.id)).slice(0,limit)
return events.length?events.map((a:any,i:number)=>{const x=active.find(x=>x.id===a.id),n=/idea|draft/i.test(a.title)?4:/audit|post/i.test(a.title)?1:0,Icon=icons[n];return <button key={i} onClick={()=>go(page,x,n)}><span className={'badge '+(n===4?'lilac':n?'orange':'green')}><Icon/></span><span>{a.title}</span><em>{x.name}</em><time>{age(a.time)}</time></button>}):<p>Project changes will appear here.</p>}
}
