importScripts("events.js");
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:chrome.runtime.getURL("ledger.html")}));
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type !== "capture" || sender.id !== chrome.runtime.id) return;
  ingest(message.event).then(result => reply({result}), e => reply({error:e.message}));
  return true;
});
