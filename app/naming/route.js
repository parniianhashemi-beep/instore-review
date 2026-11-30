import { reviewer,sameSiteWrite } from "../../lib/access.js"
import { namingModes,planNames,validateNamingEdits } from "../../lib/naming-engine.js"
import { readNaming,namingRequests,writeNaming } from "../../lib/naming-store.js"
export const dynamic="force-dynamic"
let writing=false
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}})
export async function POST(request){
  const denied=sameSiteWrite(request)
  if(denied)return denied
  const body=await request.json().catch(()=>({}))
  const {flow,mode,action}=body
  if(!["normal","rename"].includes(flow)||!namingModes.includes(mode)||!["preview","validate","commit"].includes(action))return json({error:"درخواست نامعتبر است."},400)
  const commit=action==="commit"
  const identity=await reviewer(request,{write:commit,permission:commit?"merchantWrite":"merchantRead"})
  if(identity instanceof Response)return identity
  if(commit && writing)return json({error:"ثبت دیگری در حال اجراست."},409)
  if(commit)writing=true
  try{
    const data=await readNaming(flow)
    if(action!=="preview" && data.stamp!==body.stamp)return json({error:"داده‌ها تغییر کرده‌اند. پیش‌نمایش جدید بگیرید."},409)
    const rows=planNames(data,flow,mode)
    if(action==="preview")return json({rows,stamp:data.stamp})
    if(mode==="verify"||!Array.isArray(body.edits))return json({error:"انتخاب نامعتبر است."},400)
    const {errors,changes}=validateNamingEdits(data,rows,body.edits)
    if(errors.length)return json({errors},422)
    const purple=rows.filter(r=>r.purple).map(r=>r.row)
    if(commit)await writeNaming(namingRequests(data.sheetId,changes,purple))
    return json({count:changes.length,marked:purple.length,changes:commit?changes:undefined})
  }catch(e){return json({error:e.message},500)}finally{if(commit)writing=false}
}