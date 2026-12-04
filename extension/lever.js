(async function () {
  const match = location.pathname.match(/^\/([\w.-]+)\/([a-f\d-]{36})(?:\/(apply|thanks))?\/?$/i);
  if (!match) return;
  const [, company, posting, step] = match;
  const req = "lever/" + company + "/" + posting;
  const key = "ledger." + req;
  const draft = JSON.parse(sessionStorage.getItem(key) || "null");
  if (step !== "thanks") {
    const role = document.querySelector(".posting-headline h2")?.textContent.trim() || draft?.role || "";
    const from = document.referrer && new URL(document.referrer);
    const discovery = from && ["www.linkedin.com","www.indeed.com"].includes(from.hostname) ? from.origin + from.pathname : draft?.discovery;
    const attempt={role,discovery,id:draft?.id || crypto.randomUUID(),submitted:false};
    sessionStorage.setItem(key,JSON.stringify(attempt));
    if (step==="apply") document.addEventListener("submit",event=>{
      if (!event.target.matches("form#application-form, form[action*='/apply']")) return;
      sessionStorage.setItem(key,JSON.stringify({...attempt,submitted:true}));
    },true);
    return;
  }
  if (!draft?.submitted || !/application (?:has been )?(?:submitted|received)|thank you for (?:applying|your application)/i.test(document.body.innerText)) return;
  const date = new Date().toISOString();
  const ack = await chrome.runtime.sendMessage({type:"capture",event:{
    id:draft.id,kind:"Applied",company,role:draft.role,title:draft.role || company,
    date,observed:date,req,source:"Lever",discovery:draft.discovery
  }});
  if (ack?.result) sessionStorage.removeItem(key);
})();
