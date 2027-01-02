// VYRO accounts. Everything that talks to Firebase lives here.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import * as A from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,updateDoc,serverTimestamp,collection,addDoc} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
// Public settings, safe to have in the browser. Your database rules protect the data.
const app=initializeApp({apiKey:"AIzaSyCFeSxsJoZ_Jssc23UW3Hg3qLapEJkqXEs",authDomain:"vyro-a4fd3.firebaseapp.com",projectId:"vyro-a4fd3",storageBucket:"vyro-a4fd3.firebasestorage.app",messagingSenderId:"700517513810",appId:"1:700517513810:web:e7b6ba094eeec672093d8b"});
export const auth=A.getAuth(app);
export const db=getFirestore(app);
const clean=n=>(n||'').trim().slice(0,60)||'Creator';
export async function currentUser(){await auth.authStateReady();return auth.currentUser}
export const watch=f=>A.onAuthStateChanged(auth,f);
export async function profile(user,name){
  const ref=doc(db,'profiles',user.uid);let s=await getDoc(ref);
  if(!s.exists()){await setDoc(ref,{email:user.email,displayName:clean(name||user.displayName),createdAt:serverTimestamp(),updatedAt:serverTimestamp()});s=await getDoc(ref)}
  return s.data();
}
// Records a normal action in the signed-in user's own feed. Never blocks the action itself.
export async function log(type,category,title,description='',refId=''){const u=auth.currentUser;if(!u)return;
  try{await addDoc(collection(db,'profiles',u.uid,'activity'),{userId:u.uid,type,category,severity:'green',title,description:String(description).slice(0,200),refId,read:true,createdAt:serverTimestamp()})}catch(e){console.warn(e)}}
// Email only changes after the person clicks the link sent to the new address.
export async function changeEmail(email,password){const u=auth.currentUser;
  await A.reauthenticateWithCredential(u,A.EmailAuthProvider.credential(u.email,password));await A.verifyBeforeUpdateEmail(u,email)}
export const saveName=(user,name)=>updateDoc(doc(db,'profiles',user.uid),{displayName:clean(name),updatedAt:serverTimestamp()});
export async function signUp(name,email,pass){
  const {user}=await A.createUserWithEmailAndPassword(auth,email,pass);
  await A.updateProfile(user,{displayName:clean(name)});
  await A.sendEmailVerification(user);
  try{await profile(user,name)}catch(e){console.warn(e)} // retried on the dashboard
  await A.signOut(auth);
}
export async function logIn(email,pass){
  const {user}=await A.signInWithEmailAndPassword(auth,email,pass);
  if(user.emailVerified)return true;
  try{await A.sendEmailVerification(user)}catch(e){console.warn(e)}
  await A.signOut(auth);return false;
}
export const google=()=>A.signInWithPopup(auth,new A.GoogleAuthProvider());
export const sendReset=email=>A.sendPasswordResetEmail(auth,email);
export const logOut=()=>A.signOut(auth);
export const checkCode=c=>A.verifyPasswordResetCode(auth,c);
export const newPassword=(c,p)=>A.confirmPasswordReset(auth,c,p);
export const verifyEmail=c=>A.applyActionCode(auth,c);
const M={'email-already-in-use':'That email already has an account. Try logging in.','invalid-credential':'Wrong email or password.','invalid-email':'Please enter a valid email address.','weak-password':'Please choose a stronger password.','password-does-not-meet-requirements':'Please choose a stronger password.','too-many-requests':'Too many tries. Wait a few minutes and try again.','network-request-failed':'Can’t reach the server. Check your connection.','popup-closed-by-user':'Google sign-in was closed.','popup-blocked':'Allow pop-ups for this site, then try again.','unauthorized-domain':'This web address isn’t authorized in Firebase yet.','expired-action-code':'That link has expired. Ask for a new one.','invalid-action-code':'That link was already used or is invalid. Ask for a new one.','permission-denied':'The database refused that. Check your Firestore rules.'};
export const friendly=e=>M[(e.code||'').split('/').pop()]||'Something went wrong. Please try again.';
