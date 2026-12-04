function classifyForm(title) {
  if (/\breferral\b/i.test(title)) return "Referral requested";
  if (/\b(job application|career application|internship application|hiring|recruitment|job opening)\b/i.test(title)) return "Applied";
  return null;
}

function jobDetails(title) {
  const match = title.match(/^(?:job application|internship application|hiring|employee referral|referral)\s*[:–-]\s*(.+?)\s+at\s+(.+)$/i);
  return {role: match?.[1]?.trim() || "", company: match?.[2]?.trim() || ""};
}

function formIdentity(path) {
  return path.match(/^\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?([^/]+)\/(?:viewform|formResponse)\/?$/)?.[1];
}

function isConfirmation(path, hasResponseForm, hasConfirmationPanel) {
  return /\/formResponse\/?$/.test(path) && !hasResponseForm && hasConfirmationPanel;
}

if (typeof module !== "undefined") module.exports = {classifyForm, formIdentity, isConfirmation};
