const test=require("node:test"),assert=require("node:assert/strict");
const {boardEvents}=require("../extension/board.js"),{mailEvent}=require("../extension/gmail.js");
const {incorporate,decideEvent}=require("../extension/events.js");
function mail(subject,sent,snippet=""){
  return {id:"m1",threadId:"thread",internalDate:"1780000000000",payload:{headers:[{name:"Subject",value:subject}]},labelIds:sent?["SENT"]:["INBOX"],snippet};
}
test("LinkedIn import handles quoted company names, BOM, CRLF and replay",()=>{
  const csv='\uFEFFCompany Name,Job Title,Application Date,Job URL\r\n"Acme, Ltd",Engineer,2026-10-01,https://www.linkedin.com/jobs/view/123\r\n';
  const [e]=boardEvents(csv);
  assert.equal(e.company,"Acme, Ltd");assert.equal(e.req,"linkedin/123");
  assert.equal(decideEvent({"application.x":incorporate(null,e)},e).duplicate,true);
  assert.throws(()=>boardEvents("Company,Title\nAcme,Engineer"));
});
test("Gmail separates sent applications, referrals and follow-ups",()=>{
  assert.equal(mailEvent(mail("Application for Engineer at Acme",true),"a").company,"Acme");
  assert.equal(mailEvent(mail("Referral for Engineer at Acme",true),"a").kind,"Referral requested");
  assert.equal(mailEvent(mail("Re: Application for Engineer at Acme",true),"a"),undefined);
  assert.equal(mailEvent(mail("Job alert: application for Engineer at Acme",false),"a"),undefined);
  assert.equal(mailEvent(mail("Scheduling",false),"a",true).kind,"Response");
});
test("receipt with a posting link joins its browser record, relative dates remain unknown",()=>{
  const req="lever/acme/11111111-1111-1111-1111-111111111111";
  const original={id:"browser",source:"Lever",title:"Engineer",role:"Engineer",company:"acme",kind:"Applied",date:"2026-02-01",req};
  const receipt=mailEvent(mail("Application received",false,"https://jobs.lever.co/"+req.slice(6)),"a");
  const row=incorporate(null,original);
  assert.equal(decideEvent({"application.one":row},receipt).key,"application.one");
  assert.equal(incorporate(row,receipt).applied,original.date);
  assert.equal(incorporate(null,{...original,date:"",observed:"2026-01-01"}).applied,"");
});
