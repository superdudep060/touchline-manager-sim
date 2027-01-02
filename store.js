/* Career saves live in IndexedDB, separated by signed-in account.
   Nothing is read, and the game does not start, until an account is known. */
window.TouchlineBoot=async uid=>{
  const prefix='u:'+uid+':',cache=new Map(),pending=new Set();let db=null,warned=false,frozen=false;
  const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const local=(method,...args)=>{try{return localStorage[method](...args)}catch(e){return null}};
  const write=(action,fallback)=>{
    if(!db){fallback?.();return Promise.resolve()}
    const job=new Promise(ok=>{const t=db.transaction('saves','readwrite');action(t.objectStore('saves'));t.oncomplete=ok;t.onabort=()=>{fallback?.();ok()}});
    pending.add(job);job.then(()=>pending.delete(job));return job;
  };
  const store=window.TouchlineStore={uid,lastKey:null,
    get(k){this.lastKey=k;return cache.has(k)?cache.get(k):local('getItem',prefix+k)},
    set(k,v){
      if(frozen)return Promise.resolve();
      this.lastKey=k;cache.set(k,v);
      return write(os=>os.put(v,prefix+k),()=>{try{localStorage.setItem(prefix+k,v)}catch(e){if(!warned){warned=true;alert('Your career could not be saved. Export it from Save & settings.')}}});
    },
    remove(k){cache.delete(k);local('removeItem',prefix+k);return write(os=>os.delete(prefix+k))},
    freeze(){frozen=true},
    flush(){return Promise.all(pending)}
  };
  const legacy=new Map();
  try{
    const open=indexedDB.open('touchline',1);open.onupgradeneeded=()=>open.result.createObjectStore('saves');db=await done(open);
    const os=db.transaction('saves').objectStore('saves'),[keys,values]=await Promise.all([done(os.getAllKeys()),done(os.getAll())]);
    keys.forEach((k,i)=>{if(k.startsWith(prefix))cache.set(k.slice(prefix.length),values[i]);else if(!k.startsWith('u:'))legacy.set(k,values[i])});
  }catch(e){console.warn('IndexedDB unavailable',e);db=null}
  // A career saved before accounts were separated has no owner: ask before giving it to anyone
  try{for(const k of Object.keys(localStorage))if(k.startsWith('touchline-manager')&&!legacy.has(k))legacy.set(k,localStorage.getItem(k))}catch(e){}
  if(legacy.size&&!cache.size&&!local('getItem','touchline-declined:'+uid)){
    if(confirm('This device has a career saved before accounts were separated. Does it belong to the account you just signed in with? Choose Cancel if it is someone else’s.')){
      for(const [k,v] of legacy){await store.set(k,v);await write(os=>os.delete(k));local('removeItem',k)}
    }else local('setItem','touchline-declined:'+uid,'1');
  }
  // game.js starts the game, so it loads after the files it uses
  for(const src of ['market.js','youth.js','match.js','game.js'])await new Promise((ok,no)=>{const script=document.createElement('script');script.src=src;script.onload=ok;script.onerror=no;document.body.appendChild(script)});
};
