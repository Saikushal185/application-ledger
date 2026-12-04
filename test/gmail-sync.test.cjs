const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../extension/gmail.js"),"utf8");
test("Gmail pages, stops on API failure and retries without losing the cursor",async()=>{
  const storage={},events=new Map(),calls=[];
  let fail=true;
  const ctx=vm.createContext({URL,URLSearchParams,Date,Set,Map,
    navigator:{locks:{request:(_key,fn)=>fn()}},
    chrome:{runtime:{getManifest:()=>({oauth2:{}})},identity:{getAuthToken:async()=>({token:"fixture"})},
      storage:{local:{get:async()=>storage,set:async values=>Object.assign(storage,values)}}},
    ingest:async e=>{const already=events.has(e.id);events.set(e.id,e);return already?"duplicate":"saved";},
    fetch:async url=>{
      calls.push(url.href);const route=url.pathname.split("/").pop();
      let value;
      if(route==="profile") value={emailAddress:"fixture@example.test"};
      else if(route==="messages") value=url.searchParams.has("pageToken") ? {messages:[{id:"a"}]} : {messages:[{id:"b"}],nextPageToken:"second"};
      else if(route==="b" && fail) return {status:503,ok:false};
      else value={id:route,threadId:route,internalDate:"1790000000000",labelIds:["SENT"],payload:{headers:[{name:"Subject",value:"Application for Engineer at Acme"}]}};
      return {status:200,ok:true,json:async()=>value};
    }});
  await assert.rejects(vm.runInContext(source+"\nsyncGmail(true)",ctx),/503/);
  assert.equal(storage["gmail.cursor.fixture@example.test"],undefined);
  fail=false;
  assert.equal(await vm.runInContext("syncGmail(false)",ctx),1);
  assert.ok(storage["gmail.cursor.fixture@example.test"]);
  assert.equal(events.size,2);
  assert.ok(calls.some(url=>url.includes("pageToken=second")));
});
