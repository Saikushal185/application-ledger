const $ = id => document.getElementById(id);
const extension = location.protocol === "chrome-extension:";
const draftId = new URLSearchParams(location.search).get("draft");
const eventId = "share/"+(draftId || crypto.randomUUID());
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
  await navigator.serviceWorker.register("./sw.js");
  if (!draftId) return;
  const cache = await caches.open("ledger-shares");
  const key = new URL("draft/"+draftId,location.href).href;
  const text = await cache.match(key), image = await cache.match(key+"/image");
  if (text) $("message").value = await text.text();
  if (image) preview(await image.blob());
  infer();
}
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
      const blob=new Blob([JSON.stringify({ledgerShare:1,event:value})],{type:"application/json"});
      const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="ledger-update-"+eventId.slice(6)+".json";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      $("status").textContent="Import the downloaded update into your desktop ledger.";
      if (draftId) {
        const cache=await caches.open("ledger-shares"), key=new URL("draft/"+draftId,location.href).href;
        await Promise.all([cache.delete(key),cache.delete(key+"/image")]);
      }
    }
    document.querySelector("button").disabled=true;
  } catch(err) { $("status").textContent=err.message; }
};
