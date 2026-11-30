const el=id=>document.getElementById(id)
let rows=[],stamp="",page=0,busy=false,receiptUrl=""
const edits=new Map()
function draw(){
  const body=document.querySelector("tbody")
  body.replaceChildren()
  for(const r of rows.slice(page*40,page*40+40)){
    const fields=Object.entries(r.fields)
    if(!fields.length)fields.push(["",{}])
    for(const [lang,f] of fields){
      const tr=body.insertRow()
      if(f.manual)tr.className="manual"
      for(const text of [r.row+" · "+r.id,lang==="fa"?"فارسی":lang==="en"?"انگلیسی":"—",lang==="fa"?r.brandFA:r.brandEN,f.current,f.previous])tr.insertCell().textContent=text||"—"
      const cell=tr.insertCell()
      if(f.editable){
        const key=r.row+":"+lang,input=document.createElement("input")
        input.dir=lang==="en"?"ltr":"rtl";input.value=edits.get(key)?.value||""
        input.setAttribute("aria-label","پیشنهاد "+lang+" "+r.id)
        input.oninput=()=>{if(input.value.trim())edits.set(key,{row:r.row,lang,value:input.value});else edits.delete(key)}
        cell.append(input)
      }else cell.textContent="—"
      tr.insertCell().textContent=[f.manual,f.reason,r.purple?"علامت بنفش در N":""].filter(Boolean).join(" · ")||"پیشنهاد آماده"
    }
  }
  el("page").textContent=(page+1)+" / "+Math.max(1,Math.ceil(rows.length/40))
  el("prev").disabled=page===0;el("next").disabled=(page+1)*40>=rows.length
  for(const id of ["save","validate"])el(id).disabled=el("mode").value==="verify"||!stamp||!rows.length
}
async function run(action){
  if(busy)return
  busy=true;document.querySelector("progress").hidden=false
  document.querySelector("main").inert=true
  try{
    const res=await fetch("/naming",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,flow:el("flow").value,mode:el("mode").value,stamp,edits:[...edits.values()]})})
    const data=await res.json()
    if(!res.ok)throw Error(data.error||data.errors?.map(e=>"ردیف "+e.row+" ("+e.lang+") "+e.reason).join(" | ")||"درخواست انجام نشد.")
    if(action==="preview"){
      stamp=data.stamp;rows=data.rows;page=0;edits.clear();el("receipt").hidden=true
      for(const r of rows)for(const [lang,f] of Object.entries(r.fields))if(f.proposed)edits.set(r.row+":"+lang,{row:r.row,lang,value:f.proposed})
      el("results").hidden=false;el("empty-note").hidden=rows.length>0;el("status").textContent=rows.length+" ردیف · "+edits.size+" پیشنهاد · "+rows.filter(r=>Object.values(r.fields).some(f=>f.manual)).length+" ردیف نیازمند بررسی دستی"
    }else if(action==="commit"){
      stamp="";el("status").textContent=data.count+" نام ثبت شد. ستون N برای "+data.marked+" ردیف علامت‌گذاری شد."
      if(receiptUrl)URL.revokeObjectURL(receiptUrl)
      receiptUrl=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));el("receipt").href=receiptUrl;el("receipt").hidden=false
    }else{el("status").textContent=data.count+" تغییر نام و "+data.marked+" علامت بنفش آماده ثبت است.";return data}
  }catch(e){el("status").textContent=e.message}
  finally{busy=false;document.querySelector("main").inert=false;document.querySelector("progress").hidden=true;draw()}
}
el("preview").onclick=()=>run("preview");el("validate").onclick=()=>run("validate")
el("save").onclick=async()=>{const result=await run("validate");if(result){el("summary").textContent=el("status").textContent;document.querySelector("dialog").showModal()}}
el("cancel").onclick=()=>document.querySelector("dialog").close()
el("confirm").onclick=()=>{document.querySelector("dialog").close();run("commit")}
el("prev").onclick=()=>{page--;draw()};el("next").onclick=()=>{page++;draw()}
el("flow").onchange=el("mode").onchange=()=>{stamp="";rows=[];edits.clear();el("results").hidden=true;el("status").textContent=""}