function mailEvent(message, account, knownThread = false) {
  const subject = message.payload?.headers?.find(h=>h.name.toLowerCase()==="subject")?.value || "";
  const sent = message.labelIds?.includes("SENT");
  const body = (subject + " " + (message.snippet || "")).replace(/&#39;/g,"'").replace(/&amp;/g,"&");
  if (/\b(job alert|recommended jobs|jobs you may like|application tips)\b/i.test(subject)) return;
  let kind;
  if (sent && !/^(re|fw|fwd):/i.test(subject) && /\breferral\b/i.test(subject)) kind = "Referral requested";
  else if (sent && !/^(re|fw|fwd):/i.test(subject) && /\b(application for|applying for|job application)\b/i.test(body)) kind = "Applied";
  else if (!sent && /\b(interview|assessment|unfortunately|regret to inform|offer letter|next steps)\b/i.test(body)) kind = "Response";
  else if (!sent && /\b(thank you for applying|received your application|application received|thanks for applying)\b/i.test(body)) kind = "Applied";
  if (!sent && knownThread && !kind) kind="Response";
  if (!kind) return;
  if (!sent && kind==="Response" && !knownThread && !/\b(interview|application|candidate|position|hiring|assessment|offer letter)\b/i.test(body)) return;
  const details = subject.match(/(?:application for|applying for|referral for|interview for)\s+(.+?)\s+at\s+(.+?)[.!]?$/i);
  const lever = body.match(/jobs(?:\.eu)?\.lever\.co\/([\w.-]+)\/([a-f\d-]{36})/i);
  const linkedin = body.match(/linkedin\.com\/jobs\/view\/(?:[\w-]*-)?(\d+)(?:[/?#\s]|$)/i);
  const receiptCompany = body.match(/(?:thank(?:s| you) for applying to|your application (?:to|at))\s+([^.!?\n]{2,55}?)(?:[.!?\n]|$)/i);
  const date = new Date(Number(message.internalDate)).toISOString();
  return {id:"gmail/"+account+"/"+message.id,thread:account+"/"+message.threadId,title:subject,source:"Gmail",
    req:lever ? "lever/"+lever[1]+"/"+lever[2] : linkedin ? "linkedin/"+linkedin[1] : "",kind,company:details?.[2] || lever?.[1] || receiptCompany?.[1] || "",role:details?.[1] || "",
    observed:date,date, receipt:!sent && kind==="Applied", note:sent ? "" : subject};
}

async function syncGmail(interactive) {
  return navigator.locks.request("gmail-sync", async () => {
    if (!chrome.runtime.getManifest().oauth2) throw Error("Configure a Chrome OAuth client first. See README.");
    const {token} = await chrome.identity.getAuthToken({interactive});
    async function request(path,params) {
      const url = new URL("https://gmail.googleapis.com/gmail/v1/users/me/"+path);
      url.search = new URLSearchParams(params);
      const response = await fetch(url,{headers:{Authorization:"Bearer "+token}});
      if (response.status === 401) await chrome.identity.removeCachedAuthToken({token});
      if (!response.ok) throw Error("Gmail returned HTTP "+response.status+". Retry sync.");
      return response.json();
    }
    const account = (await request("profile",{})).emailAddress;
    const cursor = "gmail.cursor."+account;
    const since = (await chrome.storage.local.get(cursor))[cursor] || Date.now()-30*86400000;
    const start = Date.now();
    const all=await chrome.storage.local.get(null);
    const known=new Set(Object.entries(all).filter(([k])=>k.startsWith("application.")).flatMap(([,r])=>r.threads || []));
    const ids = new Map();
    async function list(query,trackedOnly) {
      let page;
      do {
      const params = {maxResults:"100",q:"after:"+Math.floor(since/1000-120)+query};
      if (page) params.pageToken = page;
      const batch = await request("messages",params);
      for(const msg of batch.messages || []) if (!trackedOnly || known.has(account+"/"+msg.threadId)) ids.set(msg.id,msg);
      page = batch.nextPageToken;
      } while (page);
    }
    await list(' {application applying interview referral assessment "offer letter" "next steps"}',false);
    if (known.size) await list("",true);
    let count = 0;
    for (const {id} of [...ids.values()].reverse()) {
      const message = await request("messages/"+id,{format:"full",fields:"id,threadId,labelIds,internalDate,snippet,payload/headers"});
      const event = mailEvent(message,account,known.has(account+"/"+message.threadId));
      if (event) known.add(event.thread);
      if (event && await ingest(event) !== "duplicate") count++;
    }
    await chrome.storage.local.set({[cursor]:start});
    return count;
  });
}
if (typeof module !== "undefined") module.exports = {mailEvent};
