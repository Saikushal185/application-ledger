const $ = id => document.getElementById(id);
const extension = location.protocol === "chrome-extension:";
const draftId = new URLSearchParams(location.search).get("draft");
let eventId = "share/"+(draftId || crypto.randomUUID());
function infer() {
  const text = $("message").value;
  const match = text.match(/(?:applying for|applied for|referral for|interview for)\s+(.+?)\s+at\s+([^\n.!?]+)/i);
  if (match) { $("role").value ||= match[1]; $("company").value ||= match[2]; }
  if (/referral request|referral for/i.test(text)) $("kind").value="Referral requested";
  else if (/applied for|application submitted/i.test(text)) $("kind").value="Applied";
}
function preview(file) {
  if (!file) return;
  if ($("preview").src) URL.revokeObjectURL($("preview").src);
  $("preview").src = URL.createObjectURL(file); $("preview").hidden=false;
}
$("message").addEventListener("change",infer);
$("image").onchange=()=>preview($("image").files[0]);
async function init() {
  if (extension) return;
  $("outbox").hidden=false;
  await navigator.serviceWorker.register("./sw.js");
  if (!draftId) return;
  const cache = await caches.open("ledger-shares");
  const key = new URL("draft/"+draftId,location.href).href;
  const text = await cache.match(key), image = await cache.match(key+"/image");
  if (text) $("message").value = await text.text();
  if (image) preview(await image.blob());
  infer();
}
$("outbox").onclick=()=>{
  const events=Object.values(JSON.parse(localStorage.getItem("ledger.outbox") || "{}"));
  if (!events.length) { $("status").textContent="No saved updates yet.";return; }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify({ledgerShare:2,events})],{type:"application/json"}));
  a.download="ledger-updates.json";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
init().catch(e=>$("status").textContent=e.message);
document.querySelector("form").onsubmit=async e=>{
  e.preventDefault();
  const company=$("company").value.trim(),role=$("role").value.trim(),note=$("message").value.trim();
  if (!company && !role && !note) { $("status").textContent="Add a company, role or message from the screenshot."; return; }
  const value={id:eventId,kind:$("kind").value,source:"Shared",company,role,note,
    title:role || company || "Shared update",date:$("date").value,observed:new Date().toISOString()};
  try {
    if (extension) {
      const ack=await chrome.runtime.sendMessage({type:"capture",event:value});
      if (!ack?.result) throw Error(ack?.error || "Could not save update");
      $("status").textContent=ack.result==="review" ? "Saved for review in the ledger." : "Saved to ledger.";
    } else {
      const saved = JSON.parse(localStorage.getItem("ledger.outbox") || "{}");
      saved[value.id] = value;
      localStorage.setItem("ledger.outbox",JSON.stringify(saved));
      $("status").textContent="Saved on this device. Export saved updates together when ready.";
      if (draftId) {
        const cache=await caches.open("ledger-shares"), key=new URL("draft/"+draftId,location.href).href;
        await Promise.all([cache.delete(key),cache.delete(key+"/image")]);
      }
    }
    if (extension) document.querySelector("button").disabled=true;
    else {
      history.replaceState(null,"","./");
      eventId="share/"+crypto.randomUUID();
      document.querySelector("form").reset();
      $("preview").hidden=true;
    }
  } catch(err) { $("status").textContent=err.message; }
};
