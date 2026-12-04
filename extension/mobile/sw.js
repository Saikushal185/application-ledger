self.addEventListener("fetch",event=>{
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
