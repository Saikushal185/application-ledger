const $ = id => document.getElementById(id);
const displayDate = date => date ? (/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date(date).toLocaleString()) : "Date unknown";
function add(parent,tag,text) {
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function showReview(data,rows) {
  const list=$("queue").querySelector("div");
  list.replaceChildren();
  const pending=Object.entries(data).filter(([key])=>key.startsWith("review."));
  $("queue").hidden=!pending.length;
  for (const [,event] of pending) {
    const card=add(list,"article","");
    add(card,"h3",event.title);
    add(card,"p",[event.source,event.kind,displayDate(event.date),event.note].filter(Boolean).join(" · "));
    const select=add(card,"select","");
    select.setAttribute("aria-label","Application to update");
    add(select,"option","Choose an application").value="";
    for (const [key,row] of rows) add(select,"option",[row.company,row.role || row.title,displayDate(row.recorded)].filter(Boolean).join(" · ")).value=key;
    add(select,"option","Create a separate record").value="new";
    add(select,"option","Ignore this update").value="dismiss";
    const button=add(card,"button","Confirm match");
    button.onclick=async()=>{
      if (!select.value) return;
      button.disabled=true;
      try {await ingest(event,select.value);await loadLedger();}
      catch(error){$("notice").textContent=error.message;button.disabled=false;}
    };
  }
}
async function loadLedger() {
  const data=await chrome.storage.local.get(null);
  const rows=Object.entries(data).filter(([key])=>key.startsWith("application."))
    .sort((a,b)=>b[1].recorded.localeCompare(a[1].recorded));
  showReview(data,rows);
  $("pause").hidden=!data["gmail.enabled"];
  if (data["gmail.error"]) $("notice").textContent=data["gmail.error"];
  const main=document.querySelector("main");
  main.replaceChildren();
  const query=$("search").value.toLowerCase();
  const filtered=rows.filter(([,r])=>[r.company,r.role,r.title,...(r.sources || [r.source])].join(" ").toLowerCase().includes(query));
  $("state").textContent=filtered.length+" of "+rows.length+" applications";
  for (const [key,row] of filtered) {
    const card=document.querySelector("template").content.cloneNode(true);
    card.querySelector("h2").textContent=row.title;
    const dates=[row.stage];
    if (row.referred || row.stage==="Referral requested") dates.push("Referral · "+displayDate(row.referred || (row.events ? "" : row.recorded)));
    if (row.applied || row.stage==="Applied") dates.push("Applied · "+displayDate(row.applied));
    if (row.received) dates.push("Receipt · "+displayDate(row.received));
    card.querySelector(".date").textContent=dates.join("   ");
    card.querySelector(".source").textContent=(row.sources || [row.source]).join(" · ")+(row.discovery ? " · Found via "+row.discovery : "");
    const form=card.querySelector("form");
    for (const field of ["role","company"]) form.elements[field].value=row[field];
    function notes(values) {
      const list=form.querySelector("ul"); list.replaceChildren();
      for(const note of values) add(list,"li",displayDate(note.date)+" · "+note.text);
    }
    notes(row.responses);
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector("button"); button.disabled=true;
      try {
        await navigator.locks.request("ledger-write",async()=>{
          const current=(await chrome.storage.local.get(key))[key];
          for (const field of ["role","company"]) {
            const value=form.elements[field].value.trim();
            if (value!==row[field]) current[field]=value;
          }
          const note=form.elements.response.value.trim();
          if(note) current.responses.push({date:new Date().toISOString(),text:note});
          await chrome.storage.local.set({[key]:current});
          Object.assign(row,current);
          for(const field of ["role","company"]) form.elements[field].value=row[field];
          form.elements.response.value="";notes(current.responses);
        });
        form.querySelector("[role=status]").textContent="Saved";
      } catch(error){form.querySelector("[role=status]").textContent=error.message;}
      finally{button.disabled=false;}
    };
    main.append(card);
  }
}
function readShare(value){
  const e=value?.event;
  if(value?.ledgerShare!==1 || !e || !/^share\/[a-f\d-]{36}$/i.test(e.id) ||
    !["Applied","Referral requested","Response"].includes(e.kind) || e.source!=="Shared" ||
    !["title","company","role","note","date","observed"].every(k=>typeof e[k]==="string") ||
    !Number.isFinite(Date.parse(e.observed)) || (e.date && !Number.isFinite(Date.parse(e.date)))) throw Error("Invalid mobile update file.");
  return {id:e.id,title:e.title,company:e.company,role:e.role,note:e.note,source:e.source,
    observed:e.observed,date:e.date,kind:e.kind};
}
$("files").onchange=async e=>{
  const input=e.target;
  let count=0;
  try {
    for(const file of input.files){
      const text=await file.text();
      let events;
      if (file.name.toLowerCase().endsWith(".csv")) events=boardEvents(text);
      else {
        const packet=JSON.parse(text);
        events=packet.ledgerShare===2 && Array.isArray(packet.events)
          ? packet.events.map(event=>readShare({ledgerShare:1,event})) : [readShare(packet)];
      }
      for(const event of events) if(await ingest(event)!=="duplicate") count++;
    }
    $("notice").textContent=count+" new updates processed.";
  } catch(error){$("notice").textContent=count+" processed. "+error.message;}
  finally{input.value="";await loadLedger();}
};
$("gmail").onclick=async()=>{
  $("gmail").disabled=true;$("notice").textContent="Syncing Gmail…";
  try {
    const count=await syncGmail(true);
    await chrome.storage.local.remove("gmail.error");
    await chrome.storage.local.set({"gmail.enabled":true});
    await chrome.alarms.create("gmail-sync",{periodInMinutes:30});
    $("notice").textContent=count+" updates processed. Automatic sync is on.";
    await loadLedger();
  } catch(error){$("notice").textContent=error.message;}
  finally{$("gmail").disabled=false;}
};
$("pause").onclick=async()=>{
  await chrome.storage.local.set({"gmail.enabled":false});await chrome.alarms.clear("gmail-sync");
  await chrome.storage.local.remove("gmail.error");$("notice").textContent="Automatic sync paused.";await loadLedger();
};
$("search").oninput=loadLedger;
loadLedger().catch(error=>$("notice").textContent=error.message);
$("host").onsubmit=async event=>{
  event.preventDefault();
  try {
    const url=new URL(event.target.querySelector("input").value);
    if(url.protocol!=="https:") throw Error("Enter an HTTPS careers site.");
    const origin=url.origin+"/*";
    if(!await chrome.permissions.request({origins:[origin]})) throw Error("Site access was declined.");
    const id="company-"+url.hostname;
    const current=await chrome.scripting.getRegisteredContentScripts({ids:[id]});
    if(!current.length) await chrome.scripting.registerContentScripts([{id,matches:[origin],js:["company.js"]}]);
    $("notice").textContent="Enabled for "+url.hostname+". Reload open job pages there.";
  } catch(error){$("notice").textContent=error.message;}
};
