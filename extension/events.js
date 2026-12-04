const normalized = value => (value || "").trim().toLowerCase();
function decideEvent(entries, event) {
  const rows = Object.entries(entries).filter(([key]) => key.startsWith("application."));
  const seen = rows.find(([,row]) => row.events?.includes(event.id));
  if (seen) return {duplicate: true};
  const exact = rows.filter(([,row]) => event.req && row.refs?.includes(event.req));
  if (exact.length === 1) return {key:exact[0][0]};
  if (exact.length > 1) return {review:true};
  const candidates = rows.filter(([, row]) => {
    const sameReq = event.req && row.refs?.includes(event.req);
    const sameThread = event.thread && row.threads?.includes(event.thread);
    const company = normalized(row.company), role = normalized(row.role);
    if (company && event.company && company !== normalized(event.company)) return false;
    if (role && event.role && role !== normalized(event.role)) return false;
    if (event.req && row.refs?.some(ref=>ref.split("/")[0] === event.req.split("/")[0]) && !sameReq) return false;
    return sameReq || sameThread || (company && role && company === normalized(event.company) && role === normalized(event.role));
  });
  if (candidates.length === 1) {
    const [key,row] = candidates[0];
    if (event.thread && row.threads?.includes(event.thread)) return {key};
    if (row.stage === "Referral requested" || event.kind === "Referral requested") return {key};
    // Company and role can be identical on separate requisitions.
    return {review:true};
  }
  if (event.source === "Gmail" && !event.req && (!event.role || !event.company)) return {review:true};
  if (candidates.length || event.kind === "Response" || (!event.req && !event.company && !event.role && event.source === "Gmail")) return {review: true};
  return {};
}
function incorporate(previous, event) {
  const row = structuredClone(previous || {title:event.title, stage:event.kind, company:"", role:"",
    recorded:event.date || event.observed, applied:"", source:event.source, responses:[]});
  if (previous?.stage === "Referral requested" && !previous.events) row.referred ||= previous.recorded;
  row.company ||= event.company || "";
  row.role ||= event.role || "";
  row.events = [...(row.events || []), event.id];
  for (const [field,value] of [["refs",event.req],["threads",event.thread],["sources",event.source]]) {
    row[field] = [...new Set([...(row[field] || (field === "sources" ? [row.source] : [])), ...(value ? [value] : [])])];
  }
  if (event.discovery) row.discovery = event.discovery;
  if (event.kind === "Applied") {
    row.stage = "Applied";
    if (event.receipt) row.received ||= event.date;
    else if (event.date && (!row.applied || event.date < row.applied)) row.applied = event.date;
  }
  if (event.kind === "Referral requested" && event.date) row.referred = row.referred && row.referred < event.date ? row.referred : event.date;
  if (event.note) row.responses.push({date:event.date, text:event.note});
  return row;
}
async function ingest(event, choice) {
  return navigator.locks.request("ledger-write", async () => {
    const data = await chrome.storage.local.get(null);
    const pending = "review." + event.id;
    if (data["ignored."+event.id]) return "duplicate";
    if (choice === "dismiss") {
      await chrome.storage.local.set({["ignored."+event.id]:true});
      await chrome.storage.local.remove(pending);
      return "dismissed";
    }
    const decision = decideEvent(data,event);
    if (decision.duplicate) {
      if (data[pending]) await chrome.storage.local.remove(pending);
      return "duplicate";
    }
    if (decision.review && !choice) {
      if (data[pending]) return "duplicate";
      await chrome.storage.local.set({[pending]:event});
      return "review";
    }
    const key = choice === "new" ? "application." + event.id : choice || decision.key || "application." + event.id;
    if (choice && choice !== "new" && !data[key]) throw Error("Selected application no longer exists");
    await chrome.storage.local.set({[key]:incorporate(data[key],event)});
    if (data[pending]) await chrome.storage.local.remove(pending);
    return "saved";
  });
}
if (typeof module !== "undefined") module.exports = {decideEvent, incorporate};
