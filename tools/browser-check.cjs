// Optional development dependency, installed outside the shipped extension.
const {chromium}=require(process.env.LEDGER_PLAYWRIGHT || "playwright-chromium");
const path=require("node:path"),assert=require("node:assert/strict");
(async()=>{
  const fs=require("node:fs"),os=require("node:os");
  const ext=fs.mkdtempSync(path.join(os.tmpdir(),"ledger-e2e-"));
  fs.cpSync(path.resolve(__dirname,"../extension"),ext,{recursive:true});
  const manifest=JSON.parse(fs.readFileSync(path.join(ext,"manifest.json")));
  manifest.host_permissions.push("https://careers.example.test/*");
  fs.writeFileSync(path.join(ext,"manifest.json"),JSON.stringify(manifest));
  const context=await chromium.launchPersistentContext("",{channel:"chromium",headless:true,args:["--disable-extensions-except="+ext,"--load-extension="+ext]});
  try {
    const worker=context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
    // Node treats extension URLs as opaque.
    const base="chrome-extension://"+new URL(worker.url()).hostname;
    const page=await context.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const site="https://docs.google.com/forms/d/e/test/";
    await context.route(site+"**",route=>{
      const success=route.request().url().endsWith("formResponse");
      return route.fulfill({contentType:"text/html",body:success ? '<div class="vHW8K">Recorded</div>' :
        '<title>Employee referral: Engineer at Acme</title><form method="post" action="'+site+'formResponse"><button>Submit</button></form>'});
    });
    await page.goto(site+"viewform");
    await page.waitForFunction(()=>sessionStorage.length>0);
    await page.click("button");
    await page.waitForFunction(()=>sessionStorage.length===0);
    await page.reload();
    const lever="https://jobs.lever.co/acme/11111111-aaaa-bbbb-cccc-111111111111";
    await context.route(lever+"**",route=>route.fulfill({contentType:"text/html",body:route.request().url().endsWith("/thanks")?
      "<h1>Application submitted!</h1>":'<div class="posting-headline"><h2>Engineer</h2></div><form id="application-form" method="post" action="'+lever+'/thanks"><button>Apply</button></form>'}));
    await page.goto(lever+"/apply");
    await page.waitForFunction(()=>sessionStorage.length>0);
    await page.goto(base+"/ledger.html");
    await page.waitForSelector("main article");
    assert.equal(await page.locator("main article").count(),1);
    await page.goto(lever+"/thanks");
    await page.goto(lever+"/apply"); await page.click("button");await page.waitForFunction(()=>sessionStorage.length===0);
    await page.goto(base+"/ledger.html");await page.waitForSelector("main article");
    assert.match(await page.locator(".date").textContent(),/Referral.*Applied/);
    await page.locator('[name="response"]').fill("First round booked");
    await page.locator("main button").click();
    await page.getByText(/First round booked/).waitFor();
    await page.locator("summary").click();
    const csv={name:"Job Applications.csv",mimeType:"text/csv",buffer:Buffer.from("Company Name,Job Title,Application Date,Job URL\nAcme,Analyst,2026-11-01,https://www.linkedin.com/jobs/view/123")};
    for(let i=0;i<2;i++){
      await page.locator("#files").setInputFiles(csv);
      await page.waitForFunction(()=>!document.querySelector("#files").value);
    }
    assert.equal(await page.locator("main article").count(),2);
    await page.getByText("Add a shared update").click();
    await page.locator("#message").fill("Recruiter called about a second interview");
    await page.locator("button").first().click();
    await page.getByText(/Saved for review/).waitFor();
    await page.goto(base+"/ledger.html");
    await page.waitForSelector("#queue select");
    await page.locator("#queue select").selectOption({label:await page.locator("#queue option").filter({hasText:"Analyst"}).textContent()});
    await page.getByText("Confirm match").click();
    await page.getByText(/Date unknown · Recruiter called/).waitFor();
    // Exercise the actual per-site registration UI with access pre-granted to the fixture host.
    await page.locator("summary").click();
    await page.locator("#host input").fill("https://careers.example.test");
    await page.locator("#host button").click();
    await page.getByText(/Enabled for careers.example.test/).waitFor();
    const careers="https://careers.example.test";
    const generic="https://docs.google.com/forms/d/e/generic/";
    await context.route(careers+"/**",route=>route.fulfill({contentType:"text/html",body:
      '<script type="application/ld+json">'+JSON.stringify({"@type":"JobPosting",title:"Writer",identifier:{value:"19"},hiringOrganization:{name:"Example"}})+'</script><a href="'+generic+'viewform">Apply</a>'}));
    await context.route(generic+"**",route=>route.fulfill({contentType:"text/html",body:route.request().url().endsWith("formResponse")?
      '<div class="vHW8K">Recorded</div>':'<title>Candidate details</title><form method="post" action="'+generic+'formResponse"><button>Submit</button></form>'}));
    await page.goto(careers+"/posting"); await page.click("a");
    await page.waitForFunction(()=>sessionStorage.getItem("applicationLedger.pending.generic"));
    await page.click("button"); await page.waitForFunction(()=>!sessionStorage.getItem("applicationLedger.pending.generic"));
    await page.goto(base+"/ledger.html");
    await page.getByRole("heading",{name:"Candidate details"}).waitFor();
    assert.equal(await page.locator("article").filter({hasText:"Candidate details"}).locator('[name="company"]').inputValue(),"Example");
    assert.deepEqual(errors,[]);
    console.log("Chromium passed: Forms submit, refresh, referral transition, Lever capture, note editing, CSV replay and ambiguous share review.");
  } finally { await context.close(); fs.rmSync(ext,{recursive:true,force:true}); }
})().catch(error=>{console.error(error);process.exitCode=1;});
