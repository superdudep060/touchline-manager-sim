/* Career saves live in IndexedDB; an older localStorage save is picked up automatically. */
(async()=>{
  const cache=new Map();let db=null,warned=false;
  const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  try{
    const open=indexedDB.open('touchline',1);open.onupgradeneeded=()=>open.result.createObjectStore('saves');db=await done(open);
    const os=db.transaction('saves').objectStore('saves'),[keys,values]=await Promise.all([done(os.getAllKeys()),done(os.getAll())]);
    keys.forEach((k,i)=>cache.set(k,values[i]));
  }catch(e){console.warn('IndexedDB unavailable',e);db=null}
  const fallback=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){if(!warned){warned=true;alert('Your career could not be saved. Export it from Save & settings.')}}};
  window.TouchlineStore={lastKey:null,
    get(k){this.lastKey=k;if(cache.has(k))return cache.get(k);try{return localStorage.getItem(k)}catch(e){return null}},
    remove(k){cache.delete(k);try{localStorage.removeItem(k)}catch(e){}if(!db)return Promise.resolve();
      return new Promise(ok=>{const t=db.transaction('saves','readwrite');t.objectStore('saves').delete(k);t.oncomplete=t.onabort=ok})},
    set(k,v){this.lastKey=k;cache.set(k,v);if(!db){fallback(k,v);return Promise.resolve()}
      return new Promise(ok=>{const t=db.transaction('saves','readwrite');t.objectStore('saves').put(v,k);t.oncomplete=ok;t.onabort=()=>{fallback(k,v);ok()}})}};
  const script=document.createElement('script');script.src='game.js';document.body.appendChild(script);
})();
