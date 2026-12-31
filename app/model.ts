export const steps=['Client brief','Content audit','Diagnosis','Competitors','Idea studio']
export const brief=[
 ['Profile',['Client name','Instagram profile','Niche','Sub-niche','Geographical market','Language and cultural context']],
 ['Audience & brand',['Targeted audience','Personas','Content pillars','Brand positioning','Personality','Tone of voice']],
 ['Business & history',['Business objectives','Products and services','Previous content','Performance insights','Direct competitors','Indirect competitors']],
 ['Research & files',['Public research notes','Sources and dates','Questions for the client','Answers','Key findings from uploads']]]
export const required=['Niche','Targeted audience','Content pillars']
export const prompts:any={'Niche':'What do people come to you to understand?', 'Targeted audience':'Who needs your advice this week, and what decision are they making?', 'Content pillars':'Which topics could you teach every week?',Personas:'What separates a beginner from an experienced customer?', 'Brand positioning':'What would you want someone to repeat after watching three posts?', 'Performance insights':'Which posts led to follows? Can you share their Insights?', 'Business objectives':'What should someone do after they follow you?', 'Tone of voice':'What would you never say on camera?', 'Products and services':'What can people buy or book today?'}
export const audit=['Post title','Format','Post link','Pillar','Hook','Storytelling','Caption','CTA','Comment themes','Evidence or screenshot reference','Views','Reach','Shares','Saves','Comments','Retention (%)','Follows','Drop-off point','What to test','Period','Reporting window']
export const rival=['Creator','Account size','Profile link','Post links','Observed pattern','What proves it','Effect on reach','Effect on follow conversion','Opportunity others miss','Original test']
export const diagnosis=['Reason','Evidence','Hypothesis','How to test it','Success measure']
export const scoreKeys=['Mass appeal','Scroll stop','Curiosity','Retention','Shareability']
export const weight=[5,4,4,4,3]
export const idea=['Concept','Pillar','Audience','Format','Status','Hook','Alternative hook','Subject','Stakes','Simple','Super clear','Peak action','First frame','Open loop','Story beats','Payoff and evidence','Caption','CTA','Brand review','Hours needed','Editorial priority','Trend saturation',...scoreKeys]
export const score=(a:any)=>scoreKeys.reduce((n,k,i)=>n+Number(a[k]||0)*weight[i],0)
export const sets:any={Period:['Recent','Earlier'],'Format':['Reel','Static post','Carousel'],'Account size':['Similar','Larger'],Status:['Draft','Review','Approved','In production','Published'],'Trend saturation':['Unknown','Low','Medium','High']}
export const list=(s='')=>s.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean)
export const uid=()=>crypto.randomUUID()
export function project(name:string,color:number,b:any={}):any{return {id:uid(),name,color,b:{...b,'Client name':name},posts:[],ideas:[],rivals:[],why:[{},{},{}],done:[],files:[],updated:Date.now()}}
export function initial(){
return {projects:[],templates:[],events:[],user:'Anand Gupta'}
}
export function removeSamples(data:any){
 const ids=new Set(data.projects.filter((x:any)=>x.demo===true).map((x:any)=>x.id))
 if(!ids.size)return data
 return {...data,projects:data.projects.filter((x:any)=>!ids.has(x.id)),events:data.events.filter((x:any)=>!ids.has(x.id))}
}

export function generate(b:any,pillar:string,subject:string,scene:string,proof:string,stakes:string,invest:boolean,audience:string){
const topic=subject.trim(), start=scene.replace(/[.!]+$/,'')
return [
 [start+'. What would explain it?', 'What changed?', 'Freeze on the result. Rewind to the decision. Show the evidence, then replay the opening with the missing detail visible.', 'Which detail changed the outcome?', [4,5,5,5,3]],
 [start+'. Before you decide, look at this: '+proof, 'The decision', 'Pause at the choice. Put both options on screen. Let viewers pick before you show what actually happened.', 'Which option would you pick, and why?', [5,4,4,5,4]],
 [start+'. What would you check first? '+topic+' is where we’ll start.', 'The first check', 'Zoom in on the clue. Show how to check it, repeat the check in real time and explain when it would give the wrong answer.', 'Save this for the next time you need to check '+topic+'.',[4,4,4,4,5]]
 ].map(([hook,title,beats,cta,ratings]:any,i)=>({
 Concept:topic+' · '+title,Pillar:pillar,Audience:audience,Format:invest?'Reel':['Reel','Carousel','Static post'][i],Status:'Draft',Hook:invest?hook:[hook,'Two ways to approach '+topic+'. Which would you choose?', 'Before you decide on '+topic+', check this.'][i],
 'Alternative hook':[start+'. Here’s the detail worth checking: '+proof,start+'. What’s at stake? '+stakes,start+'. Look closely. '+proof][i],Subject:topic,Stakes:stakes,Simple:'Show one decision about '+topic+' in plain language.', 'Super clear':'Open on '+start+'. Keep the consequence visible: '+stakes,
 'Peak action':scene,'Open loop':['What led to this moment?','Which choice makes sense here?','What can you check yourself?'][i], 'Story beats':scene+'\n'+beats+'\nShow: '+proof+'\nExplain why it matters: '+stakes,'Payoff and evidence':proof,Caption:scene+'\n'+proof,CTA:cta,'Brand review':'Check against '+(b['Brand positioning']||b.Niche)+'. Voice: '+(b['Tone of voice']||'plain and direct')+'. Verify each claim against the original source.',...Object.fromEntries(scoreKeys.map((k,j)=>[k,Math.max(1,ratings[j]-(j===1&&start.split(/\s+/).length>12?1:0)-(j===2&&i===1&&invest?1:0)-(j===3&&!invest&&i===2?2:0))]))}))
}
export function signals(posts:any[]){
 const rows:any[]=[]
 for(const format of sets.Format){
 const samples=posts.filter(a=>a.Format===format&&a['Reporting window']&&a.Distribution==='organic'&&a.Account&&a.Period&&!a.warnings?.length)
 if(new Set(samples.map(a=>a.Account+'|'+a['Reporting window'])).size!==1)continue
 for(const [k,name,explanation,test] of [
 ['Follows','Fewer follows per account reached','The post may solve one problem without giving people a reason to return.','Preview a specific follow-up on two similar posts.'],
 ['Retention (%)','Lower retention','The opening promise may take too long to pay off.','Show the result before the explanation and compare the same retention point.'],
 ['Shares','Fewer shares per account reached','Viewers may struggle to think of someone who needs the post.','Open with a decision two people make together.'],
 ['Saves','Fewer saves per account reached','The advice may be hard to use later.','End with a checklist that fits on one screen.'],
 ['Reach','Lower reach','The subject may be too narrow for people outside the existing audience.','Test the same lesson through a situation more people recognise.']]){
 const metric=(a:any)=>a[k]==null||a[k]===''?null:['Reach','Retention (%)'].includes(k)?Number(a[k]):Number(a.Reach)>0?100*a[k]/a.Reach:null
 const groups=sets.Period.map((s:string)=>samples.filter(a=>a.Period===s&&metric(a)!=null))
 if(groups.some((g:any[])=>g.length<2))continue
 const [recent,prior]=groups.map((g:any[])=>g.reduce((n,a)=>n+Number(metric(a)),0)/g.length)
 if(prior<=recent||prior<=0)continue
 const show=(n:number)=>k==='Reach'?n.toFixed(1):n.toFixed(3)+'%'
 rows.push({Reason:format+' · '+name,Evidence:'Average '+k+' '+show(prior)+' earlier ('+groups[1].length+' posts) to '+show(recent)+' recently ('+groups[0].length+' posts). Relative drop '+Math.round(100*(1-recent/prior))+'%.',Hypothesis:explanation,'How to test it':test,'Success measure':'Return to '+show(prior)+' or better for '+(k==='Reach'||k==='Retention (%)'?k:k+' / reach'),drop:1-recent/prior})
 }}
 return rows.sort((a,b)=>b.drop-a.drop).slice(0,3)
}
