import assert from 'node:assert/strict'
import {parse,normalize,mapping,compare,schedule,identity,num,topics} from '../app/strategy.mjs'
const raw=parse('id,caption,reach,leads\n0003,"two, words","1,00,000",0').Table[0]
const x=normalize(raw,mapping(Object.keys(raw)),{Account:'A'},2)
assert.equal(x.Reach,100000);assert.equal(x.Leads,0);assert.equal(x.ID,'0003')
assert.equal(num('1.2L'),120000);assert.equal(num(''),null)
assert.notEqual(identity(x),identity({...x,'Reporting window':'24 hours'}))
const o={account:'a',left:'B',right:'P',format:'Reel',goal:'Follows per post',age:'7 days',start:'2027-01-04',days:[2,5],skip:'',mix:'B=4\nP=4',hours:'5',reserve:'1',cost:'2',lead:'1'}
const posts=[150,180,210,180,165,195,120,140,160,140,130,150].map((Follows,i)=>({ID:String(i),Account:'a',Format:'Reel',Published:'2026-10-'+(10+i),Distribution:'organic','Reporting window':'7 days',Follows,Reach:i<6?60000:20000,Pillar:i<6?'B':'P'}))
assert.equal(compare(posts,o).winner,'B')
assert.equal(compare(posts,{...o,goal:'Follows per 1k'}).winner,'P')
assert.equal(compare(posts,{...o,goal:'Qualified enquiries'}).winner,undefined)
assert.equal(compare(posts,{...o,age:'30 days'}).winner,undefined)
const ideas=posts.map(a=>({...a,verified:true,Status:'Approved',ideaId:a.ID,Concept:a.ID}))
const s=schedule(o,ideas,[]);assert.equal(s.filter(x=>x.idea).length,8)
assert.equal(schedule({...o,hours:'5,3,5,5'},ideas,[]).filter(x=>x.idea).length,7)
const work=s.map(x=>({kind:'Content',idea:x.idea.ideaId,'Publish date':x.date,Pillar:x.idea.Pillar}))
assert.equal(schedule(o,ideas,work).filter(x=>x.idea).length,0)
assert.equal(schedule(o,ideas.slice(0,3),[]).filter(x=>x.idea).length,3)
console.log('Passed import, zero/missing values, comparison, age limits, planning and locked-date tests.')
