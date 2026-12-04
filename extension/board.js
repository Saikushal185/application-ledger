function csvRows(text) {
  const rows = []; let row = [], field = "", quoted = false;
  text = text.replace(/^\uFEFF/,"");
  for (let i=0; i<text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i+1] === '"') {field += '"'; i++;} else quoted = !quoted;
    } else if (c === "," && !quoted) {row.push(field); field="";}
    else if (c === "\n" && !quoted) {row.push(field.replace(/\r$/,"")); rows.push(row); row=[]; field="";}
    else field += c;
  }
  if (quoted) throw Error("Unclosed CSV quote.");
  if (field || row.length) {row.push(field.replace(/\r$/,"")); rows.push(row);}
  return rows;
}
function boardEvents(text) {
  const [header,...rows] = csvRows(text);
  const names = (header || []).map(h=>h.trim().toLowerCase());
  function column(...aliases) {return names.findIndex(h=>aliases.includes(h));}
  const c = column("company name","company"), r = column("job title","title"), d = column("application date","applied date","date applied"),
    link = column("job url","job posting url","linkedin job posting url","job link");
  if ([c,r,d,link].includes(-1)) throw Error("Choose the LinkedIn Job Applications CSV with company, job title, application date and job URL.");
  return rows.filter(row=>row.some(Boolean)).map((row,i)=>{
    const id = (row[link] || "").match(/^https?:\/\/(?:[\w-]+\.)?linkedin\.com\/(?:jobs\/view|jobs2\/view)\/(?:[\w-]*-)?(\d+)(?:[/?#]|$)/i)?.[1];
    const date = Date.parse(row[d]);
    if (!id || !Number.isFinite(date) || !row[c] || !row[r]) throw Error("Incomplete application in CSV row "+(i+2));
    return {id:"linkedin/"+id,req:"linkedin/"+id,title:row[r],role:row[r],company:row[c],source:"LinkedIn",kind:"Applied",date:new Date(date).toISOString()};
  });
}
if (typeof module !== "undefined") module.exports = {boardEvents};
