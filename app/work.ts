import {uid} from './model'
export type Item=Record<string,any>
export const lane=['Idea bank','Research','Scriptwriting','Internal review','Client approval','Production','Editing','Scheduled','Published','Performance review']
export const sales=['New lead','Contacted','Discovery call','Proposal sent','Won','Lost']
export const decisions=['Insufficient data','Scale','Refine','Retest','Discontinue']
export const metrics=['Leads','Non-follower reach','Views','Reach','Average watch (s)','Retention (%)','Shares','Saves','Profile visits','Follows']
export const windows=['24 hours','72 hours','7 days','30 days']
export const proof=['Hypothesis','Verified fact','Observed pattern','Client-provided information','Requires validation']
export const modules=['Business','Niche','Audience','Consumer psychology','Content audit','Competitors','Trend research','Opportunity mapping']
export const prompts=[
 ['Research analyst','Find primary sources, note dates and flag gaps.'],
 ['Audience researcher','Build personas from observed behaviour. Separate current followers from the intended audience.'],
 ['Content auditor','Rank three possible causes of stalled growth, each with evidence and a test.'],
 ['Competitor analyst','Compare repeated patterns across creators. Show exceptions and an original opportunity.'],
 ['Creative strategist','Propose three distinct pillar-led ideas. Rate mass appeal, scroll stop, curiosity, retention and shareability.'],
 ['Scriptwriter','Start at peak action. Write two simple, specific hooks with subject and stakes, build an open loop and pay it off.'],
 ['Creative critic','Challenge the assumption and identify likely drop-off points. Offer a tighter edit.'],
 ['Performance analyst','Compare like formats and time windows. Recommend scale, refine, retest or discontinue only with enough evidence.'],
 ['Brand guardian','Check authority, claim accuracy, tone, copied angles and misleading promises.']
]
const common='|Owner|Due|Priority|Dependency|Checklist|Comments|Minutes'
export const schema:Record<string,string>={
 Task:'Stage|Repeat'+common,
 Meeting:'Due|Time|Owner|Meeting link|Agenda|Notes|Next action|Stage',
 Note:'Notes|Source|Tags',
 Lead:'Stage|Contact|Email|Phone|Instagram|Services|Value|Proposal link|Contract link|Communication history|Next action|Due|Owner',
 Account:'Contact|Email|Phone|Social profiles|Monthly deliverables|Preferences|Proposal link|Contract link|Communication history|Next action|Due|Owner',
 Invoice:'Amount|Currency|Payment|Due|Line items|Billing details|Terms',
 Finding:'Module|Evidence type|Confidence|Source|Observed|Evidence|Implication|Next test|Tags',
 Resource:'Category|Source|Notes|Tags|Related clients',
 Swipe:'Source|Platform|Format|Hook type|Trigger|Framework|Why it worked|Saturation|Original adaptation|Tags|Related clients',
 Content:'Stage|Pillar|Format|Trigger|Framework|Publish date|Research|Angle|Hook|Alternative hook|Subject|Stakes|Simple|Super clear|First frame|Script|Open loop|Emotional progression|Story beats|Pattern interrupts|Payoff|CTA|B-roll|Editing instructions|Caption|Asset link|Approvals|Feedback'+common,
 Experiment:'Content|Hypothesis|Variable|Published|Mass appeal|Scroll stop|Curiosity|Retention|Shareability|Decision|Reason|Next test'
}
export function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function shift(s:string,n:number){const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dateKey(d)}
export const due=(x:Item)=>x.kind==='Content'&&(x.planned||x.Stage==='Scheduled')?x['Publish date']||x.Due:x.Due||x['Publish date']
export function done(x:Item){return ['Done','Published','Performance review','Lost','Won'].includes(x.Stage)||x.Payment==='Paid'}
export function fresh(kind:string,client='',a:Item={}):Item{
 const stages:Item={Task:'To do',Content:'Idea bank',Meeting:'Planned',Lead:'New lead'}
 return {id:uid(),kind,client,Title:'',...(stages[kind]?{Stage:stages[kind]}:{}),...(['Meeting','Task'].includes(kind)?{Due:dateKey()}:{}),...(kind==='Invoice'?{Currency:'INR',Payment:'Unpaid'}:{}),...(kind==='Finding'?{Observed:dateKey(),'Evidence type':'Hypothesis'}:{}),...(kind==='Experiment'?{Decision:decisions[0]}:{}),...a}
}
export function fromIdea(p:any,a:any){
 return fresh('Content',p.id,{Title:a.Concept,'First frame':a['First frame'],Trigger:a.Trigger,idea:a.ideaId,Pillar:a.Pillar,Hook:a.Hook,Format:a.Format,Caption:a.Caption,CTA:a.CTA,'Alternative hook':a['Alternative hook'],Subject:a.Subject,Stakes:a.Stakes,Simple:a.Simple,'Super clear':a['Super clear'],'Open loop':a['Open loop'],'Story beats':a['Story beats'],Payoff:a['Payoff and evidence'],Stage:a.Status==='Published'?'Published':a.Status==='In production'?'Production':'Scriptwriting',checked:!!a.verified,...Object.fromEntries(['Mass appeal','Scroll stop','Curiosity','Retention','Shareability'].map(k=>[k,a[k]]))})
}
export function download(name:string,body:string,type='text/plain'){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([body],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export function review(x:Item){
 const esc=(s:string)=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const body=['Title','Publish date','First frame','Hook','Script','Caption','CTA','Asset link'].filter(k=>x[k]).map(k=>'<h3>'+k+'</h3><div>'+esc(x[k])+'</div>').join('')
 download('Review.html','<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Content review</title><style>body{background:#f2f1ea;color:#111;max-width:680px;margin:48px auto;font:17px/1.6 system-ui;padding:20px}h3{margin-bottom:5px}div{white-space:pre-wrap;overflow-wrap:anywhere}textarea,button,select{display:block;font:inherit;padding:12px;margin:16px 0;border-radius:14px}textarea{width:92%}button{background:#111;color:white}</style><h1>The Creative Hive</h1>'+body+'<hr><h2>Your review</h2><select id="choice"><option>Request changes</option><option>Approved</option></select><textarea id="reply" rows="6" placeholder="Include timestamps for video edits"></textarea><button id="save">Download feedback</button>Return the downloaded file to your strategist.<script>document.getElementById("save").onclick=()=>{let a=document.createElement("a");a.download="feedback.json";a.href=URL.createObjectURL(new Blob([JSON.stringify({id:'+JSON.stringify(x.id)+',version:'+JSON.stringify(x.updated||0)+',decision:document.getElementById("choice").value,notes:document.getElementById("reply").value})]));a.click()}</script>','text/html')
}
