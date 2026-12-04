importScripts("events.js");
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:chrome.runtime.getURL("ledger.html")}));
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message.type === "formContext" && sender.tab && /^[\w-]+$/.test(message.form)) {
    chrome.storage.session.set({["link."+sender.tab.id+"."+message.form]:{
      company:message.company,role:message.role,req:message.req,expires:Date.now()+120000
    }}).then(()=>reply({ok:true}),()=>reply(null));
    return true;
  }
  if (message.type === "getFormContext" && sender.tab) {
    (async()=>{
      const tab=await chrome.tabs.get(sender.tab.id);
      const keys=[tab.id,tab.openerTabId].filter(Number.isInteger).map(id=>"link."+id+"."+message.form);
      const found=await chrome.storage.session.get(keys);
      const value=keys.map(k=>found[k]).find(v=>v?.expires>Date.now());
      await chrome.storage.session.remove(keys);
      return value || null;
    })().then(reply,()=>reply(null));
    return true;
  }
  if (message.type !== "capture") return;
  ingest(message.event).then(result => reply({result}), e => reply({error:e.message}));
  return true;
});
importScripts("gmail.js");
chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== "gmail-sync") return;
  try {
    await syncGmail(false);
    await chrome.storage.local.remove("gmail.error");
  } catch (error) {
    await chrome.storage.local.set({"gmail.error":error.message});
  }
});
async function restoreSchedule() {
  if ((await chrome.storage.local.get("gmail.enabled"))["gmail.enabled"]) {
    await chrome.alarms.create("gmail-sync",{periodInMinutes:30});
  }
}
chrome.runtime.onStartup.addListener(restoreSchedule);
chrome.runtime.onInstalled.addListener(restoreSchedule);
