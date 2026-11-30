// Synthetic acceptance checks. Copy modules into a temporary ESM package for Node versions without type detection.
import { mkdtemp,cp,writeFile,rm,readFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import assert from "node:assert/strict"
import vm from "node:vm"
const dir=await mkdtemp(join(tmpdir(),"naming-check-"))
try{
  await cp(new URL("../lib",import.meta.url),join(dir,"lib"),{recursive:true})
  await writeFile(join(dir,"package.json"),'{"type":"module"}')
  const m=await import(pathToFileURL(join(dir,"lib/naming-engine.js")))
  const {namingRequests}=await import(pathToFileURL(join(dir,"lib/naming-store.js")))
  const r={row:2,id:"SMR-1",brandFA:"روناک",brandEN:"Ronak",cat:"مد و پوشاک",sub:"پوشاک زنانه",currentFa:"روناک",currentEn:"Ronak",keyFa:"روناک",keyEn:"ronak",oldFa:"",oldEn:"",flagFa:"",flagEn:"",n:"",p:"",z:""}
  const banks={Final:[],Venture:[],"New Flow":[{id:r.id,row:2,fa:r.keyFa,en:r.keyEn}]}
  const data={banks,rows:[r],reports:new Map()}
  assert(m.eligible(r,"normal",data.reports))
  for(const col of ["p","z","n"])assert(!m.eligible({...r,[col]:"x"},"normal",data.reports))
  const rename={...r,n:m.renameStatus}
  assert(!m.eligible(rename,"rename",data.reports));data.reports.set(r.id,{})
  assert(m.eligible(rename,"rename",data.reports))
  const [p]=m.planNames(data,"normal","generate")
  for(const lang of m.languages)assert(p.fields[lang].proposed)
  assert.equal(m.planNames(data,"normal","fixBoth").length,0)
  const edits=m.languages.map(lang=>({row:2,lang,value:p.fields[lang].proposed}))
  assert.equal(m.validateNamingEdits(data,[p],edits).changes.length,2)
  assert(m.validateNamingEdits(data,[p],[{...edits[1],value:"1-TEST"}]).errors.length)
  assert(!m.planNames({...data,rows:[{...r,formulaFa:true}]},"normal","generate")[0].fields.fa.editable)
  for(const source of Object.keys(banks)){
    const sample={id:r.id,fa:"x",en:"x"}
    const index=entries=>m.createNameIndex({...banks,[source]:entries})
    assert.equal(m.collision(index([sample]),"en","x",r),"")
    assert.equal(m.collision(index([sample,sample]),"en","x",r),source)
    assert.equal(m.collision(index([{...sample,id:"other"}]),"en","x",r),source)
  }
  const req=namingRequests(23,edits,[2])
  assert.deepEqual(req.map(x=>(x.updateCells||x.repeatCell).range.startColumnIndex),[8,11,13])
  assert.equal(req[2].repeatCell.fields,"userEnteredFormat.backgroundColorStyle")
  if(process.argv[2]){
    const original=vm.runInNewContext((await readFile(process.argv[2],"utf8"))+"\nNAMING_V6")
    const samples=["پوشاک زنانه","انواع کفش","ساعت","عینک","کلینیک دندان‌پزشکی"].map(sub=>({...r,sub,cat:sub}))
    for(const s of samples)for(const l of m.languages){
      const ref=Array.from((l==="fa"?original.faCandidates:original.enCandidates)(s,new Map()))
      assert.deepEqual(m.candidates(s,l),ref)
    }
    for(const [name,generate] of [["V6",(s,l)=>(l==="fa"?original.faCandidates:original.enCandidates)(s,new Map())],["App",m.candidates]]){
      const t=performance.now();for(let i=0;i<250;i++)for(const l of m.languages)generate(samples[i%5],l)
      console.log(name,"500 candidate batches",Math.round(performance.now()-t),"ms")
    }
  }
  console.log("Naming checks passed")
}finally{await rm(dir,{recursive:true,force:true})}
