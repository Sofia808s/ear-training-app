// Retire the previous cache-first implementation without touching application data.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(name=>name.startsWith('ear-training-pwa-')).map(name=>caches.delete(name)));
 await self.clients.claim();
 await self.registration.unregister();
})()));
