(async function capture() {
  const form = formIdentity(location.pathname);
  if (!form) return;
  const key = "applicationLedger.pending." + form;
  const responseForm = document.querySelector('form[action*="/formResponse"]');
  if (responseForm) {
    const title = document.title.replace(/\s*[-–]\s*Google Forms\s*$/i, "").trim();
    if (sessionStorage.getItem(key)) return;
    const context = await chrome.runtime.sendMessage({type:"getFormContext",form});
    const stage = classifyForm(title) || (context?.req ? "Applied" : null);
    if (stage) sessionStorage.setItem(key, JSON.stringify({title,stage,context,id:crypto.randomUUID()}));
    return;
  }
  if (!isConfirmation(location.pathname,false,!!document.querySelector(".vHW8K"))) return;
  const pending = JSON.parse(sessionStorage.getItem(key) || "null");
  if (!pending) return;
  const date = new Date().toISOString();
  const ack = await chrome.runtime.sendMessage({type:"capture",event:{
    ...jobDetails(pending.title),...(pending.context || {}),id:pending.id,title:pending.title,kind:pending.stage,date,observed:date,source:"Google Forms"
  }});
  if (ack?.result) sessionStorage.removeItem(key);
})().catch(error => console.error("Could not capture form",error));
