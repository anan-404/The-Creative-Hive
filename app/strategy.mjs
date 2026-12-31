import Papa from 'papaparse'
export async function report(pdf,data){
 const doc=await pdf.getDocument({data,isEvalSupported:false}).promise,rows=[]
 try{
 for(let n=1;n<=doc.numPages;n++){
 const page=await doc.getPage(n),lines=[]
 for(const t of (await page.getTextContent()).items){
 if(!t.str?.trim())continue
 const y=t.transform[5],x=t.transform[4]
 let line=lines.find(l=>Math.abs(l.y-y)<2)
 if(!line)lines.push(line={y,items:[]})
 line.items.push({x,s:t.str})
 }
 const text=lines.sort((a,b)=>b.y-a.y).map(l=>l.items.sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ').replace(/\s+/g,' ').trim()).join('\n')
 const links=(await page.getAnnotations()).map(a=>a.url).filter(u=>/^https?:/.test(u))
 rows.push(section(text,n,links))
 }
 return rows
 }finally{await doc.destroy()}
}
export function section(text,page,links=[]){
 const base={text,page,links,kind:'Reference',Title:text.split('\n')[0]||'Image only'}
 const match=text.match(/^(?:pillar\s*\d+\s*\/\s*)?([^\n]+?)\s*\/\s*idea\s*\d+\s*\n/i)
 if(!match)return base
 const lines=text.slice(match[0].length).split('\n'),cut=lines.findIndex(l=>/^(REEL OPENING|.* \/ (PRIORITY|Mass|Owners|B2C|Operating|Founders|Business|Aspiring|Target|All|Broad|Consumers|Early|D2C|General|Indian|Adults|Young|Curious|Working|First|Online|Retail|Existing|Growing|Small))/i.test(l)||/^[A-Z 0-9+\-]+ \/ /.test(l))
 if(cut<1)return base
 const rest=lines.slice(cut+1).join(' ').split(/(?:alternate opening\.|first frame (?:\+ text|\/ overlay)\.|story direction|specific payoff|evidence & why this now|hook trigger \+ fit\.|accuracy check\.|what we know\.|why we chose it\.|different angle for [^.]+\.|instagram performance signal\.|source links|instagram research \/)/i).map(x=>x.trim())
 const old=/^reel opening/i.test(lines[cut])
 return {...base,kind:'Idea',Concept:lines.slice(0,cut).join(' '),Pillar:match[1].trim(),Format:'Reel',Status:'Draft',Audience:old?'':lines[cut].split(' / ').pop(),Hook:rest[0],'Alternative hook':old?'':rest[1],'First frame':rest[old?1:2],'Story beats':rest[old?5:3],'Payoff and evidence':old?[rest[3],rest[6]].join('\n'):[rest[4],rest[5]].join('\n'),'Brand review':old?rest[4]:rest[7],Trigger:old?'':rest[6]}
}
export function arrays(o,path='root',res={}){
 if(Array.isArray(o)){if(o.length&&typeof o[0]==='object')res[path]=o}
 else if(o&&typeof o==='object')for(const k of Object.keys(o))arrays(o[k],path+'.'+k,res)
 return res
}
export function parse(s){
 if(/^[\s]*[\[{]/.test(s))return arrays(JSON.parse(s.replace(/(:\s*)(\d{16,})(?=\s*[,}])/g,'$1"$2"')))
 const a=Papa.parse(s.trim(),{header:true,skipEmptyLines:'greedy',transformHeader:x=>x.trim()})
 if(a.errors.some(e=>e.type!=='Delimiter'))throw Error('Check delimiters or quotes near row '+((a.errors[0].row??0)+2))
 return {Table:a.data}
}
export const aliases={'Post title':'title|posttitle|name',Account:'account|username|ownerusername|handle',ID:'id|shortcode|mediaid|postid','Post link':'permalink|url|postlink|posturl',Caption:'caption|description',Format:'type|format|mediatype|producttype',Pillar:'pillar|series|contentpillar',Published:'published|timestamp|publishdate|postedat|date|publishtime',Measured:'measured|snapshot|measuredat','Reporting window':'age|window|reportingwindow|postage',Distribution:'distribution|exposure',Views:'views|videoviewcount',Plays:'plays|videoplaycount',Reach:'reach|accountsreached',Follows:'follows|attributedfollows',Shares:'shares',Saves:'saves|saved',Likes:'likes|likescount',Comments:'comments|commentscount','Non-follower reach':'nonfollowerreach',Leads:'qualifiedleads|leads',Question:'question|comment|commenttext|text',Author:'author|authorid',Replies:'replies|replycount'}
export function mapping(cols){return Object.fromEntries(Object.entries(aliases).map(([k,v])=>[k,cols.find(c=>v.split('|').includes(c.toLowerCase().replace(/[^a-z]/g,'')))||'']))}
export const counts=Object.keys(aliases).slice(11,21)
export function num(s){
 if(s==null||!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})(?:\.\d+)?\s*(?:k|m|l|cr)?$/i.test(String(s).trim()))return null
 const t=String(s).trim().toLowerCase().replaceAll(',',''),v=parseFloat(t)*({k:1000,m:1e6,l:1e5,cr:1e7}[t.match(/[a-z]+$/)?.[0]]||1)
 return Number.isSafeInteger(Math.round(v))&&Math.abs(v-Math.round(v))<1e-6?Math.round(v):null
}
export function normalize(raw,map,defaults,row){
 const a={row,raw,kind:'Post',warnings:[]}
 for(const [k,c] of Object.entries(map)){
 const v=String(raw[c]??'').trim()||defaults[k]||''
 if(counts.includes(k)){
 a[k]=num(v)
 if(v&&a[k]==null)a.warnings.push('Check '+k)
 else if(/[a-z]/i.test(v))a.warnings.push('Approximate '+k)
 }else a[k]=v
 }
 a.Account=a.Account.toLowerCase().replace(/^@/,'')
 a['Post link']=a['Post link'].replace(/(instagram\.com\/[^?#]+?)\/?[?#].*$/,'$1').replace(/\/$/,'')
 a.Format=({reel:'Reel',reels:'Reel',carousel:'Carousel',image:'Static post',sidecar:'Carousel'})[a.Format.toLowerCase()]||a.Format
 a.Distribution=a.Distribution.toLowerCase()
 a['Reporting window']=({'24h':'24 hours','72h':'72 hours','7d':'7 days','30d':'30 days'})[a['Reporting window'].toLowerCase()]||a['Reporting window']
 a['Post title'] ||= a.Caption.slice(0,80)||a.ID||a['Post link']
 if(a.Question)a.kind='Question'
 if(a.Published&&!/^\d{4}-\d\d-\d\d/.test(a.Published))a.warnings.push('Check date')
 if(!a.ID&&!a['Post link'])a.warnings.push('No post ID')
 if(!a['Post title'])a.kind=a.Question?'Question':'Reference'
 return a
}
export const identity=a=>[a.Account,a.ID||a['Post link'],a['Reporting window']||a.Measured].join('|')
export const goals={'Follows per post':'Follows','Follows per 1k':'Follows','Qualified enquiries':'Leads','Discovery':'Non-follower reach','Reach per post':'Reach','Saves per 1k':'Saves','Shares per 1k':'Shares'}
export const median=arr=>{const a=[...arr].sort((a,b)=>a-b);return a.length?(a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2:null}
export function compare(posts,o){
 const groups=[o.left,o.right].map(p=>{
 const all=posts.filter(x=>x.Pillar===p&&x.Format===o.format&&x.Distribution==='organic'&&x['Reporting window']===o.age&&x.Account===o.account&&x.Published?.match(/^\d{4}-\d\d-\d\d/)&&(x.ID||x['Post link'])&&!x.warnings?.length&&x.kind!=='Reference').sort((x,y)=>x.Published.localeCompare(y.Published))
 const valid=all.filter(x=>num(x[goals[o.goal]])!=null&&(!o.goal.endsWith('1k')||x.Reach>0))
 const values=valid.map(x=>+x[goals[o.goal]]*(o.goal.endsWith('1k')?1000/x.Reach:1))
 return {p,all,valid,values,m:median(values)}
 })
 const [a,b]=[...groups].sort((x,y)=>y.m-x.m)
 const out=reason=>({groups,reason})
 if(!o.account||!o.left||!o.right||o.left===o.right)return out('Select an account and two different pillars.')
 if(groups.some(g=>g.values.length<3))return out('Examples only. Need at least three comparable posts per group with the goal metric.')
 if(groups.some(g=>g.values.length<6||g.values.length/g.all.length<.8))return out('Test only. Need six valid posts and 80% coverage per group.')
 if(!b.m||a.m<1.2*b.m)return out('Hold the mix. Zero baseline or less than 20% advantage.')
 const half=(g,i)=>median(i?g.values.slice(Math.floor(g.values.length/2)):g.values.slice(0,Math.floor(g.values.length/2)))
 const drop=g=>median([...g.values].sort((x,y)=>x-y).slice(0,-1))
 if([0,1].some(i=>half(a,i)<=half(b,i))||drop(a)<=b.m||a.m<=drop(b))return out('Hold. Direction changes across periods or after removing a top result.')
 return {groups,winner:a.p,loser:b.p,reason:'Move one flexible slot from '+b.p+' to '+a.p+' for '+o.goal+' (+'+Math.round((a.m/b.m-1)*100)+'%). Review after another comparable cycle. Reverse if the advantage disappears.'}
}
export function topics(posts){
 const bag=new Map()
 for(const x of posts){
 const words=(x.Caption||x['Post title']||'').toLowerCase().match(/#?[\p{L}\p{M}\d]+/gu)||[]
 const add=t=>{if(!bag.has(t))bag.set(t,new Map());bag.get(t).set(x.ID||x['Post link']||x.uid,x)}
 words.slice(0,180).forEach((w,i)=>{
 if(w.startsWith('#'))add(w)
 for(let n=2;n<=4&&i+n<=words.length;n++){
 const phrase=words.slice(i,i+n).join(' ')
 if(!/\b(follow|dm|save|link|bio|comment|like|share|and|the|for|you|this|that|your|from|with|what|how|are)\b/.test(phrase)&&phrase.length>7)add(phrase)
 }
 })
 }
 return [...bag].filter(([,m])=>m.size>1).sort((a,b)=>b[1].size-a[1].size).slice(0,40)
}
export function shiftDay(s,i){
 const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)
}
export function schedule(o,ideas,work){
 const slots=[],blocked=new Set(o.skip.split(/[,\s]+/)),target=new Map()
 for(const line of o.mix.split('\n')){const i=line.lastIndexOf('=');if(i>0)target.set(line.slice(0,i).trim(),Math.max(0,Number(line.slice(i+1))||0))}
 const used=new Map(),inc=k=>used.set(k,(used.get(k)||0)+1)
 const fixed=work.filter(x=>x.kind==='Content'&&!x.removed&&x['Publish date'])
 const pool=ideas.filter(a=>a.verified&&a.ideaId&&a.Status==='Approved'&&!fixed.some(x=>x.idea===a.ideaId))
 const occupied=new Set(fixed.map(x=>x['Publish date']))
 const start=o.start,end=shiftDay(start,28)
 fixed.filter(x=>x['Publish date']>=start&&x['Publish date']<end).forEach(x=>inc(x.Pillar))
 let last=''
 for(let w=0;w<4;w++){
 const first=shiftDay(start,w*7),next=shiftDay(first,7)
 let hours=Number(o.hours.split(',')[w]??o.hours.split(',')[0])-Number(o.reserve)
 for(const x of fixed.filter(x=>x['Publish date']>=first&&x['Publish date']<next)){
 hours-=Number(x.effort||o.cost)
 slots.push({date:x['Publish date'],fixed:true,title:x.Title,error:hours<0?'Over capacity':blocked.has(x['Publish date'])?'Blackout conflict':''})
 }
 for(let j=0;j<7;j++){
 const date=shiftDay(first,j)
 if(!o.days.includes(new Date(date+'T12:00Z').getUTCDay())||occupied.has(date)||blocked.has(date))continue
 const gap=a=>target.size?(target.get(a.Pillar)||0)-(used.get(a.Pillar)||0):-(used.get(a.Pillar)||0)
 const eligible=pool.filter(a=>(Number(a['Hours needed'])>0?Number(a['Hours needed']):Number(o.cost))<=hours&&(!target.size||gap(a)>0)).sort((a,b)=>gap(b)-gap(a)||Number(a.Pillar===last)-Number(b.Pillar===last)||Number(b['Editorial priority']||b.priority||0)-Number(a['Editorial priority']||a.priority||0))
 const idea=eligible[0],due=shiftDay(date,-o.lead)
 if(!idea||due<start||blocked.has(due)){slots.push({date,error:due<start||blocked.has(due)?'Preparation conflict':hours<o.cost?'Capacity limit':'No approved brief fits the mix and hours'});continue}
 last=idea.Pillar;inc(last);pool.splice(pool.indexOf(idea),1);hours-=(Number(idea['Hours needed'])>0?Number(idea['Hours needed']):Number(o.cost))
 slots.push({date,title:idea.Concept,idea,due,review:shiftDay(date,parseInt(o.age)*(o.age.includes('hours')?1/24:1))})
 }
 }
 return slots.sort((a,b)=>a.date.localeCompare(b.date))
}
