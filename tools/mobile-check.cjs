const {chromium}=require(process.env.LEDGER_PLAYWRIGHT || "playwright-chromium");
const fs=require("node:fs"),http=require("node:http"),path=require("node:path"),assert=require("node:assert/strict");
(async()=>{
  const root=path.resolve(__dirname,"../extension/mobile");
  const server=http.createServer((req,res)=>{
    const name=new URL(req.url,"http://localhost").pathname.slice(1) || "index.html";
    if(!fs.readdirSync(root).includes(name)){res.writeHead(404);res.end();return;}
    res.setHeader("Content-Type",({js:"application/javascript",css:"text/css",html:"text/html",webmanifest:"application/manifest+json",png:"image/png"})[name.split(".").pop()]);
    res.end(fs.readFileSync(path.join(root,name)));
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  let browser;
  try{
    browser=await chromium.launch({channel:"chromium"});
    const page=await browser.newPage();
    const base="http://127.0.0.1:"+server.address().port+"/";
    await page.goto(base);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.reload();
    // Send a real multipart navigation through the installed share target.
    await page.evaluate(()=>{
      const form=document.createElement("form");form.method="post";form.enctype="multipart/form-data";form.action="receive";
      const message=document.createElement("input");message.name="text";message.value="Referral for Analyst at Acme";
      form.append(message);document.body.append(form);form.submit();
    });
    await page.waitForURL(/draft=/);
    await page.waitForFunction(()=>document.querySelector("#role").value==="Analyst");
    assert.equal(await page.locator("#company").inputValue(),"Acme");
    assert.equal(await page.locator("#date").inputValue(),"");
    await page.getByText("Save update",{exact:true}).click();
    await page.getByText(/Saved on this device/).waitFor();
    const [file]=await Promise.all([page.waitForEvent("download"),page.locator("#outbox").click()]);
    const packet=JSON.parse(fs.readFileSync(await file.path()));
    assert.equal(packet.events[0].kind,"Referral requested");
    assert.equal(packet.events[0].date,"");
    console.log("Mobile share target, preview, outbox and batch export passed in Chromium.");
  } finally {await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
