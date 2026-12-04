(async function capture() {
  const form = formIdentity(location.pathname);
  if (!form) return;
  const key = "applicationLedger.pending." + form;
  const responseForm = document.querySelector('form[action*="/formResponse"]');
  if (responseForm) {
    const title = document.title.replace(/\s*[-–]\s*Google Forms\s*$/i, "").trim();
    const stage = classifyForm(title);
    if (stage && !sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, JSON.stringify({title, stage, id: crypto.randomUUID()}));
    }
    return;
  }
  if (!isConfirmation(location.pathname, false, !!document.querySelector(".vHW8K"))) return;
  const pending = JSON.parse(sessionStorage.getItem(key) || "null");
  if (!pending) return;
  const storageKey = "application." + pending.id;
  const existing = await chrome.storage.local.get(storageKey);
  if (!existing[storageKey]) {
    const date = new Date().toISOString();
    await chrome.storage.local.set({[storageKey]: {
      title: pending.title, stage: pending.stage, ...jobDetails(pending.title),
      recorded: date, applied: pending.stage === "Applied" ? date : "",
      source: "Google Forms", responses: []
    }});
  }
  sessionStorage.removeItem(key);
})().catch(error => console.error("Application Ledger could not record this form", error));
