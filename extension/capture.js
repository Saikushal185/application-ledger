(async function capture() {
  const form = formIdentity(location.pathname);
  if (!form) return;
  const key = "applicationLedger.pending." + form;
  const responseForm = document.querySelector('form[action*="/formResponse"]');
  if (responseForm) {
    const title = document.title.replace(/\s*[-–]\s*Google Forms\s*$/i, "").trim();
    const stage = classifyForm(title);
    if (stage && !sessionStorage.getItem(key)) sessionStorage.setItem(key, JSON.stringify({title,stage,id:crypto.randomUUID()}));
    return;
  }
  if (!isConfirmation(location.pathname,false,!!document.querySelector(".vHW8K"))) return;
  const pending = JSON.parse(sessionStorage.getItem(key) || "null");
  if (!pending) return;
  const date = new Date().toISOString();
  const ack = await chrome.runtime.sendMessage({type:"capture",event:{
    ...jobDetails(pending.title),id:pending.id,title:pending.title,kind:pending.stage,date,observed:date,source:"Google Forms"
  }});
  if (ack?.result) sessionStorage.removeItem(key);
})().catch(error => console.error("Could not capture form",error));
