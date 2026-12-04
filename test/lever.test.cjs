const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const program=fs.readFileSync(path.join(__dirname,"../extension/lever.js"),"utf8");
test("a success URL alone, failed validation or an abandoned Lever attempt yields no record",async()=>{
  const data=new Map(),events=[];
  let submit;
  async function visit(step,heading="Application submitted!") {
    await vm.runInNewContext(program,{URL,crypto,location:{pathname:"/acme/33333333-3333-3333-3333-333333333333/"+step},
      document:{querySelector:()=>({textContent:"Analyst"}),referrer:"https://www.linkedin.com/jobs/view/321",
        body:{innerText:heading},addEventListener:(_,fn)=>submit=fn},
      sessionStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
      chrome:{runtime:{sendMessage:async m=>{events.push(m.event);return {result:"saved"};}}}});
  }
  await visit("thanks");await visit("apply");await visit("thanks");
  assert.equal(events.length,0);
  await visit("apply");submit({target:{matches:()=>true}});
  await visit("thanks","Please correct the required fields");
  assert.equal(events.length,0);
  await visit("apply");submit({target:{matches:()=>true}});
  await visit("thanks");await visit("thanks");
  assert.equal(events.length,1);
  assert.equal(events[0].discovery,"https://www.linkedin.com/jobs/view/321");
});
