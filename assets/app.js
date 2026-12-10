(() => {
 const cfg=window.APP_CONFIG||{}, API=(cfg.API_BASE_URL||"").replace(/\/$/,"");
 let csrf="", me=null, selectedId=null;
 const $=id=>document.getElementById(id);
 const sections=["hero","about","login","changePassword","applicant","admin"];
 function show(id){sections.forEach(x=>$(x)?.classList.add("hidden"));$(id)?.classList.remove("hidden");if(id==="hero"||id==="about"||id==="login"){$("hero").classList.remove("hidden");$("about").classList.remove("hidden");$("login").classList.remove("hidden")}}
 function msg(id,t){$(id).textContent=t||""}
 async function request(path,opts={}) {
   if(!API||API.includes("REPLACE-WITH")) throw new Error("The API address has not been configured in config.js.");
   const headers={"Content-Type":"application/json",...(opts.headers||{})};
   if(csrf) headers["X-CSRF-Token"]=csrf;
   const r=await fetch(API+path,{...opts,headers,credentials:"include"});
   let data={};try{data=await r.json()}catch{}
   if(!r.ok) throw new Error(data.error||`Request failed (${r.status})`);
   return data;
 }
 async function initCsrf(){const d=await request("/api/csrf",{method:"GET",headers:{}});csrf=d.csrf_token}
 function formData(form){return Object.fromEntries(new FormData(form).entries())}
 function renderLogin(){show("hero");$("login").classList.remove("hidden");$("about").classList.remove("hidden");$("logoutBtn").classList.add("hidden")}
 async function refresh(){
   try{await initCsrf();me=await request("/api/me",{method:"GET",headers:{}});$("logoutBtn").classList.remove("hidden");$("navLogin").classList.add("hidden");
    if(me.must_change_password){show("changePassword");return}
    if(me.role==="admin"){show("admin");await loadAdmin()}
    else{show("applicant");$("applicantName").textContent=me.username;await loadApplicant()}
   }catch(e){renderLogin();if(e.message.includes("not been configured"))msg("loginMessage",e.message)}
 }
 $("loginForm").addEventListener("submit",async e=>{e.preventDefault();msg("loginMessage","Signing in…");try{await initCsrf();await request("/api/login",{method:"POST",body:JSON.stringify(formData(e.target))});e.target.reset();await refresh()}catch(err){msg("loginMessage",err.message)}});
 $("passwordForm").addEventListener("submit",async e=>{e.preventDefault();const d=formData(e.target);if(d.password!==d.confirm)return msg("passwordMessage","Passwords do not match.");try{await request("/api/change-password",{method:"POST",body:JSON.stringify({password:d.password})});e.target.reset();await refresh()}catch(err){msg("passwordMessage",err.message)}});
 $("logoutBtn").addEventListener("click",async()=>{try{await request("/api/logout",{method:"POST",body:"{}"})}catch{}me=null;csrf="";$("navLogin").classList.remove("hidden");renderLogin()});
 $("openApplication").addEventListener("click",()=>{$("applicationPanel").classList.toggle("hidden")});
 $("applicationForm").addEventListener("submit",async e=>{e.preventDefault();msg("applicationMessage","Submitting…");try{await request("/api/application",{method:"POST",body:JSON.stringify(formData(e.target))});msg("applicationMessage","Application submitted successfully.");await loadApplicant()}catch(err){msg("applicationMessage",err.message)}});
 async function loadApplicant(){
  const d=await request("/api/application",{method:"GET",headers:{}});
  const status=d.application?.status||"Not submitted";
  $("appStatus").textContent=status;
  $("statusTitle").textContent=status;
  const statusMessages={pending:"Your application is awaiting review.",accepted:"Your application has been accepted.",rejected:"Your application was not accepted."};
  $("statusText").textContent=d.application?.review_note||statusMessages[status]||"Submit an application to see its status here.";
  const verification=d.verification_status||"not reviewed";
  $("verificationTitle").textContent=verification.charAt(0).toUpperCase()+verification.slice(1);
  if(d.application){$("applicationPanel").classList.add("hidden")}
 }
 async function loadAdmin(){const d=await request("/api/admin/applications",{method:"GET",headers:{}});const apps=d.applications||[];$("totalCount").textContent=apps.length;$("pendingCount").textContent=apps.filter(a=>a.status==="pending").length;$("acceptedCount").textContent=apps.filter(a=>a.status==="accepted").length;
  $("applicationList").innerHTML="";if(!apps.length){$("applicationList").textContent="No applications have been submitted yet.";return}
  apps.forEach(a=>{const row=document.createElement("div");row.className="application-row";const info=document.createElement("div");const b=document.createElement("b");b.textContent=a.username+" · "+a.roblox_username;const sm=document.createElement("small");sm.textContent=`${a.position} · Application: ${a.status} · Age check: ${a.verification_status||"not reviewed"} · ${new Date(a.updated_at).toLocaleString()}`;info.append(b,sm);const btn=document.createElement("button");btn.className="button secondary";btn.textContent="Review";btn.addEventListener("click",()=>review(a.id));row.append(info,btn);$("applicationList").append(row)})
 }
 $("createUserForm").addEventListener("submit",async e=>{e.preventDefault();try{const d=await request("/api/admin/users",{method:"POST",body:JSON.stringify(formData(e.target))});const box=$("createdCredentials");box.classList.remove("hidden");box.textContent=`New applicant account — Username: ${d.username} | Temporary password: ${d.temporary_password}. Copy these details now; the password is only shown once.`;e.target.reset()}catch(err){alert(err.message)}});
 async function review(id){selectedId=id;const d=await request(`/api/admin/applications/${id}`,{method:"GET",headers:{}});$("reviewPanel").classList.remove("hidden");$("reviewTitle").textContent=`${d.application.username} · ${d.application.answers.roblox_username||"Applicant"}`;$("reviewNote").value=d.application.review_note||"";$("adminVerificationStatus").textContent=d.application.verification_status||"not reviewed";$("reviewDetails").innerHTML="";
  Object.entries(d.application.answers).forEach(([k,v])=>{const card=document.createElement("div");card.className="detail";const sm=document.createElement("small");sm.textContent=k.replaceAll("_"," ");const p=document.createElement("p");p.textContent=v;card.append(sm,p);$("reviewDetails").append(card)});$("reviewPanel").scrollIntoView({behavior:"smooth"})
 }
 $("reviewPanel").querySelectorAll("[data-status]").forEach(btn=>btn.addEventListener("click",async()=>{if(!selectedId)return;try{await request(`/api/admin/applications/${selectedId}/status`,{method:"POST",body:JSON.stringify({status:btn.dataset.status,review_note:$("reviewNote").value})});msg("reviewMessage","Application status updated.");await loadAdmin()}catch(e){msg("reviewMessage",e.message)}}));
 async function setVerification(status){
  if(!selectedId)return;
  try{
   const d=await request(`/api/admin/applications/${selectedId}/verification`,{method:"POST",body:JSON.stringify({status})});
   $("adminVerificationStatus").textContent=d.verification_status;
   msg("reviewMessage","Age-check status updated.");
   await loadAdmin();
  }catch(e){msg("reviewMessage",e.message)}
 }
 $("verificationAccept").addEventListener("click",()=>setVerification("accepted"));
 $("verificationReject").addEventListener("click",()=>setVerification("rejected"));
 $("verificationReset").addEventListener("click",()=>setVerification("not reviewed"));
 refresh();
})();
