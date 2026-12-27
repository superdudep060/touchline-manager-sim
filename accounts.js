/* Optional Firebase email accounts and owner-only Firestore career saves. */
window.TouchlineAccounts=(function(){
'use strict';
const config=window.TOUCHLINE_FIREBASE_CONFIG||{},configured=!!(config.apiKey&&config.authDomain&&config.projectId&&config.appId&&window.firebase);
let auth=null,db=null,user=null,unsubscribe=null,pending=null,timer=null,saveQueue=Promise.resolve(),error='';
if(configured){try{let app=window.firebase.apps?.length?window.firebase.app():window.firebase.initializeApp(config);auth=app.auth();db=app.firestore();}catch(e){error='Firebase could not start. Check the web app configuration.'}}
function ready(){return !!(configured&&auth&&db)}
function onAuth(fn){if(!ready()){fn(null);return ()=>{}}unsubscribe?.();unsubscribe=auth.onAuthStateChanged(async u=>{user=u||null;fn(user)});return ()=>unsubscribe?.()}
async function signup(email,password){if(!ready())throw Error('Firebase is not configured yet.');let cred=await auth.createUserWithEmailAndPassword(email.trim(),password);if(cred.user&&!cred.user.emailVerified)try{await cred.user.sendEmailVerification()}catch(e){}return cred.user}
async function signin(email,password){if(!ready())throw Error('Firebase is not configured yet.');return (await auth.signInWithEmailAndPassword(email.trim(),password)).user}
async function reset(email){if(!ready())throw Error('Firebase is not configured yet.');return auth.sendPasswordResetEmail(email.trim())}
async function signout(){if(ready())return auth.signOut()}
function ref(uid){return db.collection('users').doc(uid).collection('saves').doc('career')}
async function load(uid){if(!ready())return null;let doc=await ref(uid).get();return doc.exists?doc.data()?.state||null:null}
function save(uid,state){if(!ready()||!uid)return;try{pending={uid,state:JSON.parse(JSON.stringify(state))}}catch(e){return}clearTimeout(timer);timer=setTimeout(flush,1600)}
function flush(){if(!pending)return saveQueue;let item=pending;pending=null;clearTimeout(timer);saveQueue=saveQueue.then(()=>ref(item.uid).set({state:item.state,updatedAt:window.firebase.firestore.FieldValue.serverTimestamp()},{merge:false})).catch(e=>{error='Cloud save failed. Your browser save is still available.';console.error(e)});return saveQueue}
async function signout(){if(!ready())return;flush();await saveQueue;return auth.signOut()}
return {configured:()=>configured,ready,user:()=>user,onAuth,signup,signin,reset,signout,load,save,flush,error:()=>error};
})();
