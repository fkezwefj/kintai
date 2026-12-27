const V='kintai-v7',F=['./','index.html','calc.js','app.js','manifest.json','icon.png'];
self.oninstall=e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('kintai-')&&n!=V).map(n=>caches.delete(n)))));
self.onfetch=e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
