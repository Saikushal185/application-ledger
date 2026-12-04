const test = require("node:test"), assert = require("node:assert/strict");
const {decideEvent,incorporate} = require("../extension/events.js");
const event = {id:"first",title:"Engineer at Acme",kind:"Referral requested",date:"2026-06-12",company:"Acme",role:"Engineer",source:"Shared"};
test("referral followed by application keeps both dates and survives replay",()=>{
  const rows = {"application.1":incorporate(null,event)};
  const applied = {...event,id:"next",kind:"Applied",date:"2026-06-14",source:"Lever",req:"lever/acme/1"};
  assert.equal(decideEvent(rows,applied).key,"application.1");
  rows["application.1"] = incorporate(rows["application.1"],applied);
  assert.equal(rows["application.1"].referred,event.date);
  assert.equal(rows["application.1"].applied,applied.date);
  assert.ok(decideEvent(rows,applied).duplicate);
});
test("ambiguous employer reply waits for review, distinct requisitions stay separate",()=>{
  const rows={"application.a":incorporate(null,{...event,req:"lever/a/1"}),"application.b":incorporate(null,{...event,role:"Designer"})};
  assert.ok(decideEvent(rows,{...event,id:"b",kind:"Response",role:""}).review);
  assert.deepEqual(decideEvent(rows,{...event,id:"c",req:"lever/a/2"}),{});
});
