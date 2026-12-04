const shellCache="ledger-mobile-v1";
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(shellCache).then(cache=>cache.addAll(["./","./index.html","./share.js","./share.css","./manifest.webmanifest","./icon-192.png","./icon-512.png"])));
});
self.addEventListener("fetch",event=>{
  if(event.request.method==="GET" && event.request.url.startsWith(self.registration.scope)) {
    event.respondWith((async()=>{
      const cache=await caches.open(shellCache);
      try {return await fetch(event.request);}
      catch(error){
        const saved=await cache.match(event.request.mode==="navigate" ? new URL("./",self.registration.scope).href : event.request.url);
        if(saved) return saved;
        throw error;
      }
    })());
    return;
  }
  const receive = new URL("receive",self.registration.scope).href;
  if (event.request.url !== receive || event.request.method !== "POST") return;
  event.respondWith((async()=>{
    const form = await event.request.formData();
    const id = crypto.randomUUID();
    const cache = await caches.open("ledger-shares");
    const key = new URL("draft/"+id,self.registration.scope).href;
    await cache.put(key,new Response([form.get("title"),form.get("text"),form.get("url")].filter(Boolean).join("\n")));
    const file = form.get("image");
    if (file instanceof File && file.size && file.size <= 12*1024*1024) await cache.put(key+"/image",new Response(file,{headers:{"Content-Type":file.type}}));
    return Response.redirect(new URL("./?draft="+id,self.registration.scope),303);
  })());
});
