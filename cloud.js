/* Optional cloud copy of the career in Firebase. */
const V='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const bar=document.createElement('div');
bar.style.cssText='position:fixed;right:10px;bottom:10px;z-index:1000;display:flex;gap:6px;align-items:center;background:#111827;color:#fff;border:1px solid #475569;border-radius:10px;padding:6px;font-size:12px';
document.body.appendChild(bar);
const button=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){console.error(e);alert('Cloud save: '+(e.code||e.message))}b.disabled=false};return b};
try{
  const [{initializeApp},A,F]=await Promise.all([import(V+'app.js'),import(V+'auth.js'),import(V+'firestore.js')]);
  const app=initializeApp({apiKey:'AIzaSyB5WI12WjqclGq3viiYWfAROhkOFDxMLyo',authDomain:'touchline-manager-sim-852ff.firebaseapp.com',projectId:'touchline-manager-sim-852ff',storageBucket:'touchline-manager-sim-852ff.firebasestorage.app',messagingSenderId:'42974199962',appId:'1:42974199962:web:90fb1f2055b5560e989f23'});
  const auth=A.getAuth(app),db=F.getFirestore(app),SIZE=900000;
  const meta=uid=>F.doc(db,'touchlineSaves',uid),part=(uid,id,i)=>F.doc(db,'touchlineSaves',uid,'chunks',id+'-'+i);
  const pipe=async(data,stream)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
  async function upload(){
    const store=window.TouchlineStore,text=store?.lastKey&&store.get(store.lastKey);
    if(!text)return alert('There is no saved career yet.');
    const uid=auth.currentUser.uid,old=(await F.getDoc(meta(uid))).data();
    if(old&&!confirm('Replace the cloud save from '+new Date(old.savedAt).toLocaleString()+'?'))return;
    const bytes=await pipe(text,new CompressionStream('gzip')),id=String(Date.now()),count=Math.ceil(bytes.length/SIZE);
    for(let i=0;i<count;i++)await F.setDoc(part(uid,id,i),{data:F.Bytes.fromUint8Array(bytes.slice(i*SIZE,(i+1)*SIZE))});
    await F.setDoc(meta(uid),{id,count,key:store.lastKey,savedAt:Date.now()});
    if(old)for(let i=0;i<old.count;i++)await F.deleteDoc(part(uid,old.id,i));
    alert('Career saved to the cloud.');
  }
  async function download(){
    const uid=auth.currentUser.uid,info=(await F.getDoc(meta(uid))).data();
    if(!info)return alert('No cloud save found for this account.');
    if(!confirm('Replace the career on this device with the cloud save from '+new Date(info.savedAt).toLocaleString()+'?'))return;
    const parts=[];for(let i=0;i<info.count;i++)parts.push((await F.getDoc(part(uid,info.id,i))).data().data.toUint8Array());
    const text=new TextDecoder().decode(await pipe(new Blob(parts),new DecompressionStream('gzip')));
    await window.TouchlineStore.set(info.key,text);location.reload();
  }
  A.onAuthStateChanged(auth,user=>{bar.replaceChildren(...(user?[button('Save to cloud',upload),button('Load from cloud',download),button('Sign out',()=>A.signOut(auth))]:[button('Sign in for cloud saves',()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()))]))});
}catch(e){console.warn('Cloud saves unavailable',e);bar.remove()}
