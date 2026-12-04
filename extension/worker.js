importScripts("events.js");
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:chrome.runtime.getURL("ledger.html")}));
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type !== "capture" || sender.id !== chrome.runtime.id) return;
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
