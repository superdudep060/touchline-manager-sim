/* Optional cloud copy of the career in Firebase. */
const V='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
let booted=null;
const bar=document.createElement('div');
bar.style.cssText='position:fixed;right:10px;bottom:10px;z-index:1000;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;max-width:92vw;background:#111827;color:#fff;border:1px solid #475569;border-radius:10px;padding:6px;font-size:12px';
document.body.appendChild(bar);
const gate=document.createElement('div');
gate.style.cssText='position:fixed;inset:0;z-index:999;background:#0b1020;color:#fff;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;text-align:center;padding:20px';
gate.innerHTML='<h1>Touchline Manager</h1><p>Sign in to play.</p>';document.body.appendChild(gate);
const button=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){console.error(e);alert('Cloud save: '+(e.code||e.message))}b.disabled=false};return b};
try{
  const [{initializeApp},A,F]=await Promise.all([import(V+'app.js'),import(V+'auth.js'),import(V+'firestore.js')]);
  const app=initializeApp({apiKey:'AIzaSyB5WI12WjqclGq3viiYWfAROhkOFDxMLyo',authDomain:'touchline-manager-sim-852ff.firebaseapp.com',projectId:'touchline-manager-sim-852ff',storageBucket:'touchline-manager-sim-852ff.firebasestorage.app',messagingSenderId:'42974199962',appId:'1:42974199962:web:90fb1f2055b5560e989f23'});
  const auth=A.getAuth(app),db=F.getFirestore(app),SIZE=900000;
  const meta=uid=>F.doc(db,'touchlineSaves',uid),part=(uid,id,i)=>F.doc(db,'touchlineSaves',uid,'chunks',id+'-'+i);
  const pipe=async(data,stream)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
  // Three slots. A save made before slots existed appears as slot 1.
  const slotsOf=data=>data?.slots||(data?.id?{1:data}:{});
  const readSlots=async uid=>slotsOf((await F.getDoc(meta(uid))).data());
  const when=s=>new Date(s.savedAt).toLocaleString();
  function menu(title,slots,emptyAllowed){
    return new Promise(resolve=>{
      const box=document.createElement('dialog');box.style.cssText='background:#111827;color:#fff;border:1px solid #475569;border-radius:12px;padding:16px;width:min(340px,90vw)';
      const heading=document.createElement('h3');heading.textContent=title;box.appendChild(heading);
      const pick=value=>{box.close();box.remove();resolve(value)};
      const row=(text,value,off)=>{const b=document.createElement('button');b.textContent=text;b.disabled=off;b.style.cssText='display:block;width:100%;margin:6px 0;padding:10px;text-align:left';b.onclick=()=>pick(value);box.appendChild(b)};
      for(const n of [1,2,3]){const s=slots[n];row('Slot '+n+': '+(s?(s.club||'Saved career')+' · '+when(s):'Empty'),n,!s&&!emptyAllowed)}
      row('Cancel',null,false);box.oncancel=()=>pick(null);document.body.appendChild(box);box.showModal();
    });
  }
  const current=()=>{const store=window.TouchlineStore,text=store?.lastKey&&store.get(store.lastKey);return text?{store,text,data:JSON.parse(text)}:null};
  // every account keeps its own slot pointer and unsaved-changes flag
  const note=(name,value)=>{try{const k='touchline-'+name+':'+booted;if(value===undefined)return localStorage.getItem(k);if(value===null)localStorage.removeItem(k);else localStorage.setItem(k,value)}catch(e){return null}};
  async function write(n){
    const uid=booted,c=current(),old=(await readSlots(uid))[n];
    const bytes=await pipe(c.text,new CompressionStream('gzip')),id=Date.now()+'-s'+n,count=Math.ceil(bytes.length/SIZE);
    for(let i=0;i<count;i++)await F.setDoc(part(uid,id,i),{data:F.Bytes.fromUint8Array(bytes.slice(i*SIZE,(i+1)*SIZE))});
    const slots=await readSlots(uid);slots[n]={id,count,key:c.store.lastKey,savedAt:Date.now(),club:c.data.club||'',career:c.data.careerId||''};
    await F.setDoc(meta(uid),{slots});
    if(old)for(let i=0;i<old.count;i++)await F.deleteDoc(part(uid,old.id,i));
    note('slot',n);note('pending',null);
  }
  async function upload(){
    if(!current())return alert('There is no saved career yet.');
    const uid=auth.currentUser.uid,n=await menu('Save to which slot?',await readSlots(uid),true);
    if(!n)return;
    const old=(await readSlots(uid))[n];
    if(old&&!confirm('Replace slot '+n+' ('+(old.club||'Saved career')+', '+when(old)+')?'))return;
    await within(write(n));show('Saved to slot '+n+' · '+new Date().toLocaleTimeString());alert('Career saved to slot '+n+'.');
  }
  // Autosave only touches the slot holding this career, or an empty one.
  const status=document.createElement('span'),retry=button('Retry save',async()=>autosave());retry.style.display='none';
  status.setAttribute('role','status');
  const show=(text,failed)=>{status.textContent=text;status.style.color=failed?'#fca5a5':'#86efac';retry.style.display=failed?'':'none'};
  // Firestore waits for ever when offline, so give each attempt a limit
  const within=job=>Promise.race([job,new Promise((_,no)=>setTimeout(()=>no(new Error('Timed out')),60000))]);
  const DELAYS=[3,10,30];let busy=false,again=false,stop=false;
  async function autosave(){
    if(!booted||auth.currentUser?.uid!==booted)return;
    note('pending','1');if(busy){again=true;return}busy=true;stop=false;
    for(let attempt=0;!stop;){
      again=false;show('Saving to cloud…');
      try{
        const c=current();if(!c)break;
        const slots=await within(readSlots(booted)),last=+note('slot');
        const mine=n=>slots[n]&&slots[n].career===c.data.careerId,n=mine(last)?last:[1,2,3].find(mine)||[1,2,3].find(n=>!slots[n]);
        if(!n){show('Not saved: all cloud slots are full. Use Save to cloud.',true);break}
        await within(write(n));show('Saved to slot '+n+' · '+new Date().toLocaleTimeString());
        if(!again)break;note('pending','1');attempt=0;
      }catch(e){
        console.error(e);
        if(attempt>=DELAYS.length){show('Cloud save failed. Saved on this device only.',true);break}
        const wait=DELAYS[attempt++];
        for(let left=wait;left>0&&!stop;left--){show('Save failed, retrying in '+left+'s',true);await new Promise(r=>setTimeout(r,1000))}
      }
    }
    busy=false;
  }
  addEventListener('touchline-advance',autosave);
  addEventListener('online',()=>{if(note('pending'))autosave()});
  async function deleteCareer(careerId){
    if(!auth.currentUser)throw new Error('Sign in first');
    again=false;stop=true;while(busy)await new Promise(r=>setTimeout(r,200));
    const uid=auth.currentUser.uid,slots=await readSlots(uid),removed=[];
    for(const n of [1,2,3]){const x=slots[n];if(!x)continue;
      // saves made by older versions carry no career ID, so ask about those
      if(x.career?x.career===careerId:confirm('Cloud slot '+n+' ('+(x.club||'Saved career')+', '+when(x)+') is an older save. Is it part of this career and should it be deleted?')){removed.push(x);delete slots[n]}}
    if(removed.length){await F.setDoc(meta(uid),{slots});for(const x of removed)for(let i=0;i<x.count;i++)await F.deleteDoc(part(uid,x.id,i))}
    note('pending',null);show('');
    return removed.length;
  }
  const safely=fn=>async()=>{try{await fn()}catch(e){console.error(e);alert('Cloud save: '+(e.code||e.message))}};
  window.TouchlineCloud={deleteCareer,save:safely(upload),load:safely(download)};
  async function download(){
    const uid=auth.currentUser.uid,slots=await readSlots(uid),n=await menu('Load which save?',slots,false);
    if(!n)return;
    const info=slots[n];
    if(!confirm('Replace the career on this device with slot '+n+' from '+when(info)+'?'))return;
    const parts=[];for(let i=0;i<info.count;i++)parts.push((await F.getDoc(part(uid,info.id,i))).data().data.toUint8Array());
    const text=new TextDecoder().decode(await pipe(new Blob(parts),new DecompressionStream('gzip')));
    await window.TouchlineStore.set(info.key,text);try{sessionStorage.setItem('touchline-loaded:'+booted,'1')}catch(e){}location.reload();
  }
  const signIn=button('Sign in with Google',()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()));signIn.style.cssText='padding:12px 22px;font-size:16px';gate.appendChild(signIn);
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-cloud-load]');if(!b||!auth.currentUser)return;b.disabled=true;try{await download()}catch(err){console.error(err);alert('Cloud load: '+(err.code||err.message))}b.disabled=false});
  A.onAuthStateChanged(auth,async user=>{
    if(booted){
      // signing out or switching account: stop saving and start again with empty memory
      if(user?.uid!==booted){stop=true;gate.style.display='flex';window.TouchlineStore.freeze();await window.TouchlineStore.flush();location.reload()}
      return;
    }
    if(!user){gate.style.display='flex';signIn.style.display='';return}
    booted=user.uid;signIn.style.display='none';
    try{await window.TouchlineBoot(booted)}catch(e){console.error(e);gate.insertAdjacentHTML('beforeend','<p>The game could not load. Refresh the page.</p>');return}
    gate.style.display='none';
    bar.replaceChildren(status,retry,button('Save to cloud',upload),button('Load from cloud',download),button('Sign out',async()=>{await window.TouchlineStore.flush();await A.signOut(auth)}));
    if(note('pending'))autosave();
  });
}catch(e){console.warn('Sign in unavailable',e);bar.remove();gate.insertAdjacentHTML('beforeend','<p>Sign in could not load. Check your connection.</p>');const retry=button('Retry',async()=>location.reload());gate.appendChild(retry)}
