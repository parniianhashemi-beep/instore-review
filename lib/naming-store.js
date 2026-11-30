import { createHash } from "node:crypto"
import { googleSheetsAccessToken } from "./google-sheets-auth.js"
import { requestKey } from "./naming-engine.js"
const source = "19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M"
const report = "1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I"
const base = "https://sheets.googleapis.com/v4/spreadsheets/"
async function google(token, path, body) {
  const response = await fetch(base + path, { cache:"no-store", method:body ? "POST" : "GET", headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"}, body:body && JSON.stringify(body) })
  if (!response.ok) throw Error("ارتباط با Google Sheets موفق نبود ("+response.status+").")
  return response.json()
}
async function values(token,id,ranges,render="FORMATTED_VALUE") {
  const query=new URLSearchParams({valueRenderOption:render})
  for(const range of ranges) query.append("ranges",range)
  const result=await google(token,id+"/values:batchGet?"+query)
  return result.valueRanges.map(range=>(range.values||[]).map(row=>row.map(value=>String(value).trim())))
}
const rtab="'نیاز به تغییر نام'!"
const ntab="'New Flow'!"
function column(i){let s="";for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
async function renameRows(token){
  const [headers]=await values(token,report,[rtab+"1:1"])
  const clean=s=>s.replace(/[\s\u200c]/g,"")
  const names=(headers[0]||[]).map(clean)
  const cols=[["شناسه درخواست","شناسه قرارداد","کد قرارداد"],["پیشنهاد نام فارسی"],["پیشنهاد نام انگلیسی"]].map(options=>names.findIndex(h=>options.map(clean).includes(h)))
  if(cols.includes(-1))throw Error("ستون‌های لازم در گزارش تغییر نام پیدا نشد.")
  const [ids,fas,ens]=await values(token,report,cols.map(i=>rtab+column(i)+"2:"+column(i)))
  const map=new Map()
  ids.forEach(([raw],i)=>{const id=requestKey(raw);if(!id)return
    const old=map.get(id)||{},fa=fas[i]?.[0]||"",en=ens[i]?.[0]||""
    if(fa && en){if(old.fa && (old.fa!==fa||old.en!==en))old.conflict=true;else Object.assign(old,{fa,en})}
    map.set(id,old)
  })
  return map
}
export async function readNaming(flow){
  const token=await googleSheetsAccessToken({readOnly:true})
  const [blocks,formulas,reports,meta]=await Promise.all([
    values(token,source,["A1:E","I2:J","L2:N","P2:P","V2:Z"].map(s=>ntab+s).concat(["'_Venture_Cache_Auto'!A2:B","'_Venture_Cache_Auto'!F2:F","'_Final_Names'!A2:C"])),
    values(token,source,[ntab+"I2:I",ntab+"L2:L"],"FORMULA"),
    flow==="rename"?renameRows(token):new Map(),
    google(token,source+"?"+new URLSearchParams(flow==="rename"?{ranges:ntab+"N2:N",fields:"sheets(properties(sheetId,title),data(rowData(values(userEnteredFormat(backgroundColorStyle,backgroundColor)))))"}:{fields:"sheets(properties(sheetId,title))"}))
  ])
  const [a,j,m,p,v,venture,ids,final]=blocks
  if(["Request ID","Brand Name (fa)","Brand Name (en)","Category","Sub Category"].some((h,i)=>a[0]?.[i]!==h))throw Error("ستون‌های New Flow با ساختار مورد انتظار متفاوت‌اند.")
  if(blocks.some(block=>block.some(row=>row.some(value=>/^#(?:REF!|N\/A|VALUE!|ERROR!|DIV\/0!|NAME\?|NUM!|NULL!)/.test(value)))))throw Error("یکی از سلول‌های مرجع خطای فرمول دارد.")
  const rows=Array.from({length:Math.max(a.length-1,v.length)},(_,i)=>{
    const [id="",brandFA="",brandEN="",cat="",sub=""]=a[i+1]||[]
    const [oldFa="",currentFa=""]=j[i]||[],[oldEn="",currentEn="",n=""]=m[i]||[],[keyFa="",keyEn="",flagFa="",flagEn="",z=""]=v[i]||[]
    const fmt=meta.sheets[0].data?.[0]?.rowData?.[i]?.values?.[0]?.userEnteredFormat; const rgb=fmt?.backgroundColorStyle?.rgbColor||fmt?.backgroundColor; const purple=!!rgb && [rgb.red,rgb.green,rgb.blue].map(v=>Math.round(v*255)).join(",")==="230,214,245";
    return {row:i+2,purple,id,brandFA,brandEN,cat,sub,oldFa,currentFa,oldEn,currentEn,n,p:p[i]?.[0]||"",z,keyFa:keyFa.toLowerCase(),keyEn:keyEn.toLowerCase(),flagFa,flagEn,formulaFa:formulas[0][i]?.[0]?.startsWith("=")||false,formulaEn:formulas[1][i]?.[0]?.startsWith("=")||false}
  })
  const banks={Venture:venture.map(([en="",fa=""],i)=>({en:en.toLowerCase(),fa:fa.toLowerCase(),id:ids[i]?.[0]})),Final:final.map(([id,en="",fa=""])=>({id,en:en.toLowerCase(),fa:fa.toLowerCase()})),"New Flow":rows.map(r=>({id:r.id,row:r.row,fa:r.keyFa,en:r.keyEn}))}
  const sheetId=meta.sheets.find(s=>s.properties.title==="New Flow").properties.sheetId
  const stamp=createHash("sha256").update(JSON.stringify([sheetId,rows,banks,[...reports]])).digest("hex")
  return {rows,banks,reports,sheetId,stamp}
}
export function namingRequests(sheetId,changes,purple){
  const range=(row,col)=>({sheetId,startRowIndex:row-1,endRowIndex:row,startColumnIndex:col,endColumnIndex:col+1})
  return changes.map(({row,lang,value})=>({updateCells:{range:range(row,lang==="fa"?8:11),rows:[{values:[{userEnteredValue:{stringValue:value}}]}],fields:"userEnteredValue"}})).concat(purple.map(row=>({repeatCell:{range:range(row,13),cell:{userEnteredFormat:{backgroundColorStyle:{rgbColor:{red:230/255,green:214/255,blue:245/255}}}},fields:"userEnteredFormat.backgroundColorStyle"}})))
}
export async function writeNaming(requests){
  if(requests.length)await google(await googleSheetsAccessToken(),source+":batchUpdate",{requests})
}