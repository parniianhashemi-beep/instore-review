import { candidates, createNameIndex, learnApproved, namingKey } from "./naming-engine.js"
const models = new WeakMap()
function profile(examples) {
  if (!models.has(examples)) {
    const rows = examples.map(e => ({brandFA:e.sourceFa,brandEN:e.sourceEn,cat:e.cat,sub:e.sub,currentFa:e.fa,currentEn:e.en,keyFa:namingKey(e.fa,"fa"),keyEn:namingKey(e.en,"en"),p:"Ready to Live"}))
    models.set(examples,learnApproved(rows,createNameIndex({Venture:[],Final:[],"New Flow":[]})))
  }
  return models.get(examples)
}
export function makeNameSuggestions(item,examples,existingFa,existingEn,seenFa,seenEn){
  const row={brandFA:item.fa,brandEN:item.en,cat:item.cat,sub:item.sub}
  function choose(lang,counts,seen,own,flag){
    return candidates(row,lang,profile(examples)).find(value=>{
      const key=namingKey(value,lang),same=key===namingKey(own,lang)
      return !seen.has(key) && !(same && flag) && (counts.get(key)||0)<=(same?1:0)
    })
  }
  const suggestionFa=choose("fa",existingFa,seenFa,item.sampleFa,item.duplicateFa)
  const suggestionEn=choose("en",existingEn,seenEn,item.sampleEn,item.duplicateEn)
  if(!suggestionFa||!suggestionEn)return {suggestionFa:"",suggestionEn:""}
  seenFa.add(namingKey(suggestionFa,"fa")); seenEn.add(namingKey(suggestionEn,"en"))
  return {suggestionFa,suggestionEn}
}
export const suggestedPersian=item=>String(item?.suggestionFa||"").trim()
export const suggestedEnglish=item=>String(item?.suggestionEn||"").trim()
