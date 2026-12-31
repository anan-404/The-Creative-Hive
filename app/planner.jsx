'use client'
import React,{useState as use} from 'react'
import {median,mapping,normalize,parse,report,identity,topics,schedule,compare,goals,counts,shiftDay} from './strategy.mjs'
import {uid,list} from './model'
import {dateKey,fromIdea,download} from './work'

function stamp(value){
 const s=JSON.stringify(value)
 let a=2166136261,b=5381
 for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b,33)^s.charCodeAt(i)}
 return [s.length,a,b].join('-')
}
const unique=a=>[...new Set(a.filter(Boolean))]
const ages=['24 hours','72 hours','7 days','30 days']
const show=x=>x==null?'—':Math.round(x*100)/100
function field(k,obj,set,choices=null,label=k,type='text'){
 const props={value:obj[k]??'',onChange:e=>set({...obj,[k]:e.target.value})}
 return <label key={k}>{label}{choices?<select {...props}><option value="">Choose…</option>{choices.map(x=><option key={x}>{x}</option>)}</select>:type==='area'?<textarea rows={3} {...props}/>:<input type={type} {...props}/>}</label>
}
export default function Planner({p,data,save,open,initialTab="",personal=false}){
 const [tab,T]=use(initialTab),[msg,M]=use(''),[paste,F]=use(''),[source,S]=use(''),[tables,B]=use({}),[sheet,H]=use(''),[pdf,P]=use([]),[map,K]=use({}),[defaults,D]=use({Account:p.strategy?.account||''}),[edits,E]=use({}),[busy,Y]=use(false),[query,Q]=use(''),[batch,A]=use(''),[phrase,G]=use(''),[group,L]=use(''),[qsel,J]=use(''),[ref,V]=use(''),[result,Z]=use(''),[match,U]=use({})
 const [flex,W]=use(false),[labels,N]=use(''),[filter,R]=use(''),[exclude,X]=use([]),[confirmGap,C]=use(false)
 const [o,O]=use({goal:'Follows per post',age:'7 days',format:'Reel',account:'',left:'',right:'',hours:'5',reserve:'1',cost:'2',lead:'1',start:dateKey(),days:[2,5],skip:'',mix:'',owner:'',test:'',floor:'',...p.strategy})
 const work=data.work||[],own=work.filter(x=>x.client===p.id&&!x.removed),refs=p.sources||[],batches=p.batches||[],decisions=p.decisions||[]
 const pillars=unique([...list(p.b['Content pillars']),...[...p.posts,...p.ideas].map(x=>x.Pillar)])
 function commit(changes,note,w=work){
 const next={...data,work:w,projects:data.projects.map(x=>x.id===p.id?{...p,...changes,updated:Date.now()}:x)}
 if(new Blob([JSON.stringify(next)]).size>1880000){M('Workspace limit. Select a smaller batch. Nothing saved.');return false}
 save(next);M(note);return true
 }
 function reset(){P([]);B({});E({});H('');K({});Q('');M('');A(uid());N('')}
 function choose(t,k){
 const cols=unique(t[k].slice(0,100).flatMap(Object.keys))
 if(!cols.length)throw Error('No columns found.')
 H(k);K({...mapping(cols),...p.maps?.[JSON.stringify(cols)]});E({})
 }
 async function read(file){
 reset();Y(true)
 try{
 if(file?.size>20971520)throw Error('Choose a file under 20 MB.')
 const name=file?.name||'Pasted table';S(name)
 if(/\.pdf$/i.test(name)){
 const lib=await import('pdfjs-dist')
 lib.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
 P(await report(lib,new Uint8Array(await file.arrayBuffer())))
 }else{
 let t={}
 if(/\.xlsx$/i.test(name)){
 const lib=await import('read-excel-file')
 for(const name of await lib.readSheetNames(file)){
 const [head,...rows]=await lib.default(file,{sheet:name})
 if(head&&rows.length)t[name]=rows.map(r=>Object.fromEntries(head.map((k,i)=>[String(k),r[i] instanceof Date?r[i].toISOString():r[i]])))
 }
 }else t=parse(file?await file.text():paste)
 const key=Object.keys(t).find(x=>t[x]?.length)
 if(!key)throw Error('No records. Try a table with column headings.')
 choose(t,key);B(t)
 }
 }catch(e){M(e.message||'Could not read file. Try a text export.')}finally{Y(false)}
 }
 const raw=tables[sheet]||[],cols=unique(raw.slice(0,100).flatMap(Object.keys))
 const known=new Set([...p.posts,...refs,...p.ideas].map(x=>x.origin))
 const seen=new Set(p.posts.map(identity))
 const rows=(pdf.length?pdf:raw.map((x,i)=>normalize(x,map,defaults,i+2))).map((v,i)=>{
 const origin=stamp([sheet,v.row||v.page,v.text||v.raw,v.links])
 const parts=labels.split('|').map(t=>t.trim())
 const pos=parts.map(t=>v.text?.toLowerCase().indexOf(t.toLowerCase())??-1)
 const custom=v.kind==='Reference'&&v.text&&parts.length===3&&parts.every(Boolean)&&pos[0]>=0&&pos[1]>pos[0]&&pos[2]>pos[1]?{kind:'Idea',Concept:v.text.slice(pos[0]+parts[0].length,pos[1]).trim(),Hook:v.text.slice(pos[1]+parts[1].length,pos[2]).trim(), 'Payoff and evidence':v.text.slice(pos[2]+parts[2].length).trim(),Pillar:group,Format:'Reel'}:{}
 const a={...v,...custom,origin,source,batch,index:i,...edits[i]}
 if(a.kind==='Post'&&!a.Pillar)a.Pillar=(p.rules||[]).find(r=>(a.Caption||a['Post title']).toLowerCase().includes(r.phrase))?.group||''
 a.issue=known.has(origin)?'Already imported':a.Account&&defaults.Account&&a.Account!==defaults.Account.toLowerCase().replace(/^@/,'')?'Different account':a.kind==='Post'&&(!a.Account||!a['Post title'])?'Need account and title':a.kind==='Post'&&(a.ID||a['Post link'])&&seen.has(identity(a))?'Existing snapshot · check conflict':''
 if(a.kind==='Post'&&a.warnings)a.warnings=a.warnings.filter(w=>!(w==='Check date'&&/^\d{4}-\d\d-\d\d/.test(a.Published)))
 if(!a.issue&&!a.skip&&a.kind==='Post')seen.add(identity(a))
 return a})
 const ready=rows.filter(a=>!a.skip&&!a.issue)
 function apply(){
 const rec=ready.map(({index,issue,...x})=>({...x,uid:uid(),...(x.kind==='Idea'?{ideaId:uid(),Status:'Draft',verified:false}:{})}))
 const meta={id:batch,name:source,when:Date.now(),items:rec.map(x=>[x.uid,stamp(x)])}
 const acc=unique(rec.map(x=>x.Account))
 const config={...o,account:o.account||acc[0]||''}
 if(acc.length&&o.account&&acc[0]!==o.account)return M('Different account. Import into the matching project.');if(commit({strategy:config,posts:[...p.posts,...rec.filter(x=>x.kind==='Post')],ideas:[...p.ideas,...rec.filter(x=>x.kind==='Idea')],sources:[...refs,...rec.filter(x=>!['Idea','Post'].includes(x.kind))],maps:sheet?{...p.maps,[JSON.stringify(cols)]:map}:p.maps,batches:[...batches,meta]},'')){O(config);reset();F('');M(rec.length+' records imported into '+p.name)}
 }
 function undo(b){
 const keys=new Map(b.items)
 const keep=x=>keys.get(x.uid)!==stamp(x)||x.ideaId&&own.some(w=>w.idea===x.ideaId)
 if(confirm('Remove unchanged items from this batch? Edited and linked items stay.'))commit({ideas:p.ideas.filter(keep),posts:p.posts.filter(keep),sources:refs.filter(keep),batches:batches.filter(x=>x.id!==b.id)},'Removed unchanged records.')
 }
 const groups=tab==='Research'?topics(p.posts):[]
 const matches=p.posts.filter(x=>phrase.trim()&&(x.Caption||x['Post title']||'').toLowerCase().includes(phrase.toLowerCase()))
 const questions=refs.filter(x=>x.Question)
 const canon=x=>x.Question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 const visibleQuestions=questions.filter(x=>!filter||canon(x).includes(filter.toLowerCase()))
 const times=unique(p.posts.map(x=>x.Published?.slice(0,10)).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x))).sort()
 const intervals=times.slice(1).map((x,i)=>Math.round((Date.parse(x)-Date.parse(times[i]))/86400000))
 const q=questions.find(x=>x.uid===qsel),r=refs.find(x=>x.uid===ref)
 const audit=compare(p.posts,o)
 const movable=own.filter(x=>x.planned&&!x.locked&&x['Publish date']>=o.start&&o.start&&x['Publish date']<shiftDay(o.start,28)&&!['Published','Scheduled','Performance review','Production','Editing','Client approval'].includes(x.Stage)&&p.ideas.some(a=>a.ideaId===x.idea&&a.verified))
 const planningWork=flex?own.filter(x=>!movable.includes(x)):own
 const planningIdeas=flex?p.ideas.map(a=>movable.some(x=>x.idea===a.ideaId)?{...a,Status:'Approved'}:a):p.ideas
 const slots=o.start&&o.cost>0&&o.lead>=0&&Number.isInteger(+o.lead)&&o.age&&o.hours.split(',').every(x=>x.trim()&&Number.isFinite(+x)&&+x>=0)?schedule(o,planningIdeas,planningWork):[]
 const plan=slots.filter(s=>s.idea)
 const summary=[p.name,o.goal,p.b['Targeted audience'],o.age,o.format,...audit.groups.map(g=>[g.p,show(g.m),g.valid.length+'/'+g.all.length].join(' · ')),audit.reason,o.test,...slots.map(s=>s.date+' · '+(s.title||s.error))].join('\n')
 function accept(){
 const next=work.map(x=>flex&&movable.includes(x)&&!plan.some(s=>s.idea.ideaId===x.idea)?{...x,planned:false,'Publish date':'',Due:''}:x)
 for(const s of plan){
 let item=own.find(x=>x.kind==='Content'&&x.idea===s.idea.ideaId)
 if(item&&['Published','Performance review','Scheduled'].includes(item.Stage))continue
 const changes={'Publish date':s.date,Due:s.due,effort:Number(s.idea['Hours needed'])>0?s.idea['Hours needed']:o.cost,Owner:item?.Owner||o.owner,planned:true,objective:o.goal,reviewAge:o.age,hypothesis:o.test,guardrail:o.floor,baseline:audit.groups.find(g=>g.p===s.idea.Pillar)?.m??null}
 if(item)next[next.indexOf(item)]={...item,...changes}
 else next.push({...fromIdea(p,s.idea),...changes})
 }
 W(false);commit({strategy:o,decisions:[...decisions,{date:dateKey(),summary}]},'Plan saved to Production and Calendar. No posts published.',next)
 }
 const options=(k,c,l,t)=>field(k,o,O,c,l,t)
 const edit=(a,k)=>field(k,a,v=>E({...edits,[a.index]:{...edits[a.index],[k]:v[k]}}),null,k,k==='Hook'?'area':'text')
 const review=own.filter(x=>x.kind==='Experiment')
 return <section className="planner">
 <div className="row wrap between"><strong>Strategy planner</strong><div className="row wrap">{(personal?['Import','Research','Compare']:['Import','Research','Compare','Plan','Review']).map(k=><button key={k} className={tab===k?'primary':''} onClick={()=>{T(tab===k?'':k);M('')}}>{k}</button>)}</div></div>
 {msg&&<p role="status"><b>{msg}</b></p>}
 {tab==='Import'&&<>
 <h3>Bring in an audit</h3><p>Review reports, posts or comments for {p.name}. Only selected records are saved. Keep the original in Library if needed.</p>
 <input type="file" disabled={busy} accept=".pdf,.csv,.tsv,.xlsx,.json" onChange={e=>{const f=e.target.files[0];if(f)read(f);e.target.value=''}}/>
 <details><summary>Paste a table or JSON</summary><textarea value={paste} onChange={e=>F(e.target.value)}/><button disabled={!paste||busy} onClick={()=>read()}>Read table</button></details>
 {busy&&<p>Reading locally…</p>}
 {sheet&&<><div className="fields"><label>List or sheet<select value={sheet} onChange={e=>choose(tables,e.target.value)}>{Object.keys(tables).filter(k=>tables[k].length).map(k=><option key={k}>{k}</option>)}</select></label>
 {field('Account',defaults,D,null,'Confirm account or supply missing handle')}{field('Reporting window',defaults,D,ages,'Missing post age')}{field('Distribution',defaults,D,['organic','paid','trial','collaboration'],'Missing distribution')}{field('Format',defaults,D,['Reel','Carousel','Static post'],'Missing format')}</div>
 <details><summary>Check column mapping</summary><div className="fields">{Object.keys(map).map(k=>field(k,map,v=>{K(v);E({})},cols))}</div></details></>}
  {!!pdf.length&&<details><summary>Map an unfamiliar page layout</summary><p>For one brief per page, enter three repeated labels in order separated by |. Matching reference pages become drafts. Check the preview.</p><input value={labels} placeholder="Title | Opening | Evidence" onChange={e=>N(e.target.value)}/></details>}
 {!!rows.length&&<>
 <p>{ready.length} ready · {ready.filter(x=>x.kind==='Idea').length} ideas · {rows.filter(x=>x.issue).length} blocked · {rows.filter(x=>x.skip).length} skipped. Verify the account, titles and evidence before importing. Warning rows stay out of comparisons.</p>
 <input placeholder="Find a row or excerpt" value={query} onChange={e=>Q(e.target.value)}/>
 <div className="recordsList">{rows.filter(a=>JSON.stringify(a).toLowerCase().includes(query.toLowerCase())).map(a=><details key={a.index}><summary>{a.page?'Page '+a.page:'Row '+a.row} · {a.issue|| (a.skip?'Skipped':a.kind)} · {(a.Concept||a.Question||a.Title||a['Post title'])?.slice(0,75)} {a.warnings?.join(', ')}</summary>
 <button onClick={()=>E({...edits,[a.index]:{...edits[a.index],skip:!a.skip}})}>{a.skip?'Include':'Skip'}</button>
 {a.kind==='Reference'&&<button onClick={()=>E({...edits,[a.index]:{kind:'Idea',Concept:a.Title,Hook:'','Story beats':a.text}})}>Use page as draft</button>}
 <div className="fields">{(a.kind==='Idea'?['Concept','Pillar','Hook','Alternative hook','First frame','Story beats','Payoff and evidence','Brand review']:a.kind==='Post'?['Post title','Pillar','Published','Reporting window',...counts.filter(k=>a[k]!=null)]:[]).map(k=>edit(a,k))}</div>
 <pre>{a.text||JSON.stringify(a.raw,null,2)}</pre>{a.links?.map((u,i)=><p key={i}>{u}</p>)}</details>)}</div>
 <button className="primary" disabled={!ready.length||ready.some(a=>a.kind==='Idea'&&!a.Concept.trim())||sheet&&(!defaults.Account.trim()||unique(ready.map(a=>a.Account)).length>1)} onClick={apply}>Import {ready.length} into {p.name}</button></>}
 {batches.map(b=><p key={b.id}>{b.name} · {b.items.length} <button onClick={()=>undo(b)}>Undo batch</button></p>)}
 </>}
 {tab==='Research'&&<>
 <h3>Find recurring subjects</h3>{times.length>1&&<p>{times.length} publishing dates · median gap {median(intervals)} days · longest gap {Math.max(...intervals)} days. Based on imported dates only.</p>}<p>Confirm a phrase across matching posts. Existing labels are protected. {p.posts.filter(x=>!x.Pillar).length} posts without pillars.</p>
 <div className="row wrap">{groups.slice(0,12).map(([k,v])=><button key={k} onClick={()=>{G(k);X([])}}>{k} · {v.size}</button>)}</div>
 <div className="fields"><label>Phrase<input value={phrase} onChange={e=>{G(e.target.value);X([])}}/></label><label>Pillar<input value={group} onChange={e=>L(e.target.value)}/></label></div>
 <details><summary>{matches.length} matching posts</summary>{matches.map((a,i)=><p key={i}>{a.Pillar||'Unlabelled'} · {a.Caption||a['Post title']} {!a.Pillar&&<button onClick={()=>X(exclude.includes(a)?exclude.filter(x=>x!==a):[...exclude,a])}>{exclude.includes(a)?'Include':'Exclude'}</button>}</p>)}</details>
 <button disabled={!group.trim()||!matches.length} onClick={()=>commit({posts:p.posts.map(a=>matches.includes(a)&&!exclude.includes(a)&&!a.Pillar?{...a,Pillar:group}:a),rules:[{phrase:phrase.toLowerCase(),group},...p.rules||[]]},'Applied to unlabelled matches.')}>Apply and remember</button>
 {(p.rules||[]).map((rule,i)=><p key={i}>{rule.phrase} → {rule.group} <button onClick={()=>commit({rules:p.rules.filter(x=>x!==rule)},'Removed future mapping.')}>Forget rule</button></p>)}
 <button disabled={!pillars.length} onClick={()=>commit({b:{...p.b,'Content pillars':pillars.join(', ')}},'Pillars added to brief.')}>Use {pillars.length} pillars in brief</button>
 <h3>Audience questions</h3><p>Check the parent post and replies. Missing replies in an export cannot establish an unanswered question.</p>
 <input placeholder="Filter comment wording" value={filter} onChange={e=>R(e.target.value)}/>
 <p>{visibleQuestions.length} comments · {unique(visibleQuestions.map(x=>x.Author)).length} known authors · {unique(visibleQuestions.map(x=>x['Post link']||x.ID)).length} identified posts</p>
 <select value={qsel} onChange={e=>{J(e.target.value);C(false)}}><option value="">Review {questions.length} comments</option>{visibleQuestions.map(a=><option key={a.uid} value={a.uid}>{/\?|kaise|kitna|where can i|nahi|how|why|unable|cannot|problem/i.test(a.Question)?'Check':'Other'} · {a.Question.slice(0,95)}</option>)}</select>
 {q&&<><p>{q.Question} · {q['Post link']} · {!q.Replies?'Reply data missing':q.Replies==='0'?'No replies in capture':'Replies present · '+q.Replies}</p><p>{questions.filter(x=>x.Question.toLowerCase()===q.Question.toLowerCase()).length} exact matches. Check for repeated CTA keywords.</p><button onClick={()=>C(!confirmGap)}>{confirmGap?'Gap confirmed · undo':'I checked the post and replies and confirmed a gap'}</button></>}
 <h3>Source pages</h3><select value={ref} onChange={e=>V(e.target.value)}><option value="">Choose supporting evidence</option>{refs.filter(a=>a.text).map(a=><option key={a.uid} value={a.uid}>{a.source} · p{a.page} · {a.Title}</option>)}</select>
 {r&&<pre>{r.text}{'\n'}{r.links.join('\n')}</pre>}
 <button disabled={!q||p.ideas.some(x=>x.question===q.uid)} onClick={()=>commit({ideas:[...p.ideas,{ideaId:uid(),question:q.uid,gapVerified:confirmGap,priority:confirmGap?2:0,Concept:q.Question,Pillar:group||q.Pillar,Status:'Draft',Format:'Reel','Payoff and evidence':r?.text||'Research needed',source:q.source+' · row '+q.row,links:[q['Post link'],...r?.links||[]].filter(Boolean),'Brand review':confirmGap?'Gap reviewed. Verify the supporting evidence.':'Verify the question, evidence and reply status.'}]},'Working brief added to Idea studio.')}>Create question brief</button>
 </>}
 {['Compare','Plan','Review'].includes(tab)&&<>
 <div className="fields">{options('goal',Object.keys(goals),'Primary outcome')}{options('age',ages,'Age after publication')}{options('format',['Reel','Static post','Carousel'],'Format')}</div>
 </>}
 {tab==='Compare'&&<>
 <h3>Compare organic posts</h3><div className="fields">{options('account',unique(p.posts.map(x=>x.Account)),'Account')}{options('left',pillars,'First pillar')}{options('right',pillars,'Second pillar')}</div>
 <p>Only dated, identified organic posts at the selected age without import warnings qualify. Missing counts stay blank. Values per 1k use reach.</p>
 {audit.groups.map((g,i)=><details key={i}><summary>{g.p||'Choose pillar'} · median {show(g.m)} · {g.valid.length} of {g.all.length} eligible</summary>{g.valid.map((a,j)=><p key={j}>{a.Published} · {a['Post title']} · {show(g.values[j])} · {a.source} row {a.row}</p>)}</details>)}
 <p>{audit.reason}</p><small>Planning rules only. A shift requires 6 valid posts per group, 80% coverage, a 20% lift and consistent direction in both halves and without the top result.</small>
 {audit.winner&&!personal&&<button onClick={()=>{
 const targets=new Map(o.mix.split('\n').map(l=>l.split('=')))
 if(!(Number(targets.get(audit.loser))>0))return M('Enter your existing counts under Plan first.')
 targets.set(audit.winner,Number(targets.get(audit.winner)||0)+1);targets.set(audit.loser,Number(targets.get(audit.loser))-1)
 O({...o,mix:[...targets].map(x=>x.join('=')).join('\n')});T('Plan');M('Proposed change only. Check locked dates before applying.')
 }}>Preview one-slot change</button>}
 </>}
 {tab==='Plan'&&<>
 <h3>Four-week calendar</h3><p>Review ideas first. Only approved, brand-checked briefs without publication dates fill open slots. Existing dates are fixed. All dates follow your client’s local calendar.</p>
 <details><summary>{p.ideas.length} briefs · review and approve</summary><div className="recordsList">{p.ideas.map((a,i)=><div key={i}><button onClick={()=>open('ideas',a,i)}>{a.Status} · {a.Concept}</button><small> {a.Pillar} · {a.verified?'Checked':a['Payoff and evidence']?'Review evidence':'Needs proof'} {p.ideas.some(b=>b!==a&&b.Concept?.toLowerCase()===a.Concept?.toLowerCase())?'· Possible repeat':''}</small></div>)}</div></details>
 <div className="fields">{options('start',null,'Start date','date')}{options('owner',null,'Owner')}{options('hours',null,'Weekly hours (one or four comma-separated values)')}{options('reserve',null,'Revision hours / week','number')}{options('cost',null,'Hours per post','number')}{options('lead',null,'Preparation days','number')}{options('skip',null,'Blackout dates (YYYY-MM-DD, comma separated)')}{options('mix',null,'Pillar counts, one per line. Blank rotates.','area')}{options('test',null,'What are you testing?')}{options('floor',null,'Minimum acceptable result','number')}</div>
 <button onClick={()=>O({...o,mix:pillars.map(k=>k+'='+p.ideas.filter(a=>a.Pillar===k&&a.verified).length).join('\n')})}>Start with verified counts</button>
 <div className="row wrap">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=><button className={o.days.includes(i)?'primary':''} key={d} onClick={()=>O({...o,days:o.days.includes(i)?o.days.filter(x=>x!==i):[...o.days,i]})}>{d}</button>)}</div>
 <details><summary>Manage planned dates and effort</summary>
 {own.filter(x=>x.planned).map(x=><p key={x.id}>{x['Publish date']} · {x.Title} <button onClick={()=>commit({},'Updated date lock.',work.map(y=>x===y?{...y,locked:!y.locked}:y))}>{x.locked?'Unlock':'Lock'}</button></p>)}
 <button onClick={()=>W(!flex)}>{flex?'Keep existing dates':'Replan '+movable.length+' flexible drafts'}</button></details>
 {flex&&<p>Replanning active. Work without an available slot returns to undated drafts on apply. {movable.filter(x=>!plan.some(s=>s.idea.ideaId===x.idea)).map(x=>x.Title).join(', ')}</p>}
 {slots.map((s,i)=><p key={i}><b>{s.date}</b> · {s.fixed?'Fixed · ':''}{s.title} {s.error}{s.idea&&' · prepare by '+s.due+' · review '+s.review}</p>)}
 <button className="primary" disabled={!plan.length||!o.hours.split(',').every(x=>x.trim()&&+x>=0)||o.reserve<0||!o.goal} onClick={accept}>Apply {plan.length} dates</button>
 </>}
 {tab==='Review'&&<>
 <h3>Match published work</h3><p>Select an existing published experiment and its matching post. Empty metrics never close a review.</p>
 {review.map(x=>{
 const a=p.posts.find(a=>a.uid===match[x.id])
 const primary=x.objective||o.goal||'Follows per post',age=x.reviewAge||o.age||'7 days'
 const val=k=>x[age+' '+k],complete=num(val(goals[primary]))!=null&&(!primary.endsWith('1k')||val('Reach')>0)
 const observed=complete?val(goals[primary])*(primary.endsWith('1k')?1000/val('Reach'):1):null
 const advice=!complete?'Wait for required metrics.':x.guardrail&&Number.isFinite(+x.guardrail)&&observed<+x.guardrail?'Below your minimum. Revise before repeating.':!(x.baseline>0)?'No comparable baseline. Collect more matched examples.':observed>=1.2*x.baseline?'Repeat on another topic before expanding.':observed<x.baseline?'Below baseline. Check execution and retest.':'Hold the mix. The gain is below 20%.'
 return <details key={x.id}><summary>{x.Title} · {age} · {complete?'Ready for decision':'Missing '+primary}</summary>
 <p>{x.Hypothesis} · {primary} · minimum {x.guardrail||'unset'} · baseline {show(x.baseline)}</p><p>{advice}</p>
 <select value={match[x.id]||''} onChange={e=>U({...match,[x.id]:e.target.value})}><option value="">Choose a matching snapshot</option>{p.posts.filter(a=>a.uid&&a['Reporting window']===age&&!a.warnings?.length).map(a=><option key={a.uid} value={a.uid}>{a.Published} · {a['Post title']} · {a.ID}</option>)}</select>
 <button disabled={!a} onClick={()=>{
 if(x.matched&&a.uid!==x.matched)return M('Already matched. Review the existing link before changing it.');const patch={}
 for(const k of counts)if(a[k]!=null){if(val(k)!=null&&val(k)!==''&&Number(val(k))!==a[k])return M('Conflicting '+k+'. Review manually.');patch[age+' '+k]=a[k]}
 commit({},'Snapshot linked.',work.map(w=>w.id===x.id?{...x,...patch,matched:a.uid}:w))
 }}>Confirm match</button>
 {complete&&<p>Observed {show(val(goals[primary])*(primary.endsWith('1k')?1000/val('Reach'):1))} · {x.Decision}. Record your decision in Insights.</p>}</details>})}
 <h3>Saved plans</h3>{decisions.map((d,i)=><details key={i}><summary>{d.date} · Plan {i+1}</summary><pre>{d.summary}</pre></details>)}
 <textarea rows={8} value={result||summary} onChange={e=>Z(e.target.value)}/><button onClick={()=>download('Strategy.txt',result||summary)}>Export reviewed summary</button>
 </>}
 {['Compare','Plan','Review'].includes(tab)&&<button onClick={()=>commit({strategy:o},'Settings saved.')}>Save planning settings</button>}
 </section>
}
