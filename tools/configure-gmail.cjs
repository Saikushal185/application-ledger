const fs = require("node:fs"), path = require("node:path");
const client = process.argv[2];
if (!client || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(client)) throw Error("Supply your Chrome Extension OAuth client ID.");
const file = path.join(__dirname,"../extension/manifest.json");
const manifest = JSON.parse(fs.readFileSync(file));
manifest.oauth2 = {client_id:client,scopes:["https://www.googleapis.com/auth/gmail.readonly"]};
fs.writeFileSync(file,JSON.stringify(manifest,null,2)+"\n");
console.log("Reload the extension, then choose Connect Gmail.");
