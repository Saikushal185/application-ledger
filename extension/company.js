// Enabled explicitly per employer host in the ledger.
(async function observeEmployer() {
  const host=location.hostname,key="ledger.pendingPosting";
  const canonical=url=>new URL(url,location.href);
  let posting;
  for(const tag of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const items=[JSON.parse(tag.textContent)].flat();
      for(const item of items) {
        if (item?.["@graph"]) items.push(...item["@graph"]);
        if ([item?.["@type"]].flat().includes("JobPosting")) {posting=item;break;}
      }
    } catch { /* Some sites include malformed structured data. */ }
    if(posting) break;
  }
  let draft=JSON.parse(sessionStorage.getItem(key) || "null");
  if(posting?.title && posting.hiringOrganization?.name) {
    const jobId=posting.identifier?.value || (typeof posting.identifier==="string" && posting.identifier);
    const req=host+"/"+(jobId || location.pathname);
    if(draft?.req!==req) draft=null;
    draft={id:draft?.id || crypto.randomUUID(),role:posting.title,company:posting.hiringOrganization.name,
      req,source:host,started:draft?.started || false,expires:Date.now()+4*3600000};
    sessionStorage.setItem(key,JSON.stringify(draft));
  }
  if(!draft || draft.expires<Date.now()) return;
  function saveFormLink(anchor) {
    if (!anchor) return;
    const url=canonical(anchor.href);
    if (url.hostname!=="docs.google.com") return;
    const form=url.pathname.match(/\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?([^/]+)\/viewform/);
    if(form) chrome.runtime.sendMessage({type:"formContext",form:form[1],company:draft.company,role:draft.role,req:draft.req});
  }
  document.addEventListener("click",event=>saveFormLink(event.target.closest("a[href]")),true);
  document.addEventListener("submit",event=>{
    const form=event.target;
    if(!/appl(?:y|ication)|candidate|resume|résumé/i.test([form.action,form.id,form.innerText].join(" "))) return;
    draft.started=true;sessionStorage.setItem(key,JSON.stringify(draft));
  },true);
  let saving=false,done=false;
  async function confirmed(){
    if(done || saving || !draft.started) return;
    const headings=[...document.querySelectorAll('h1,h2,[role="status"],[role="alert"]')];
    if (!headings.some(h=>/^(?:application (?:successfully )?(?:submitted|received)|(?:thanks|thank you) for (?:applying|your application))[!. ]*$/i.test(h.innerText.trim()))) return;
    saving=true;
    try {
      const date=new Date().toISOString();
      const ack=await chrome.runtime.sendMessage({type:"capture",event:{id:draft.id,title:draft.role,
        role:draft.role,company:draft.company,req:draft.req,kind:"Applied",source:host,date,observed:date}});
      if(ack?.result){done=true;sessionStorage.removeItem(key);}
    } finally {saving=false;}
  }
  new MutationObserver(confirmed).observe(document.body,{childList:true,subtree:true,characterData:true});
  await confirmed();
})();
