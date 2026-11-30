import { namingPatterns } from "./naming-v6-patterns.js"

const s = x => String(x ?? '');
// EXACT V and W formulas; do not strip punctuation/digits in FA.
export const faKey = x => s(x).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\t\n\f\r \u200C\u064B-\u0652\u0670\u0640]+/g,'').toLowerCase();
export const enKey = x => s(x).toLowerCase().replace(/[^a-z0-9]+/g,'');
const tidy = x => s(x).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[\s\u200C]+/g,' ').trim();
const catKey = x => faKey(x).replace(/[،,().…]/g,'');
export const validFA = x => /[آ-ی]/.test(x) && !/^[=+\-@]/.test(x) && !/[*?~]/.test(x) && !/^(فروشگاه|گالری|بوتیک|مغازه|آنلاین شاپ|خانه|استور|شاپ|مرکز|کلینیک|مطب|درمانگاه|دکتر)$/.test(x);
export const validEN = x => /^[a-z][a-z0-9]*(?:-[a-z0-9]+){0,2}$/.test(x);
const dict = new Map(namingPatterns.split('\n').map(line=>{const [k,f,e]=line.split('|');return [catKey(k),{fa:f.split('،'),en:e.split(',')}];}));
const dentalKey=catKey('کلینیک دندان‌پزشکی'), beautyKey=catKey('کلینیک زیبایی'), salonKey=catKey('آرایشگاه');
const serviceKeys=new Set([dentalKey,beautyKey,salonKey]);
const retailCats=new Set(['مد و پوشاک','کیف و کفش','آرایشی و بهداشتی','ساعت و عینک','لوازم غیر برقی خانه','لوازم برقی خانه','لوازم دکوراتیو خانه','تجهیزات و لوازم جانبی دیجیتال','ابزار و تجهیزات','لوازم یدکی و مصرفی خودرو','پوشاک ورزشی','کودک و نوزاد','کتاب و لوازم التحریر و اسباب بازی','اکسسوری و بدلیجات','وسایل برقی شخصی','نقره','کالاهای تند مصرف','صنایع دستی و آثار هنری'].map(catKey));
const fallback=new Map(Object.entries({
  'مد و پوشاک':'پوشاک جنرال (زنانه و مردانه)','پوشاک ورزشی':'پوشاک، کفش و تجهیزات ورزشی',
  'پت شاپ':'پت شاپ','نقره':'نقره','صنایع دستی و آثار هنری':'صنایع دستی',
  'لوازم غیر برقی خانه':'لوازم غیر برقی خانه','آرایشی و بهداشتی':'آرایشی و بهداشتی',
  'لوازم یدکی و مصرفی خودرو':'لوازم یدکی و مصرفی خودرو','کودک و نوزاد':'کودک و نوزاد',
  'کلینیک دندان‌پزشکی':'کلینیک دندان‌پزشکی','کلینیک زیبایی':'کلینیک زیبایی','آرایشگاه':'آرایشگاه'
}).map(([a,b])=>[catKey(a),catKey(b)]));
const aliases=new Map(Object.entries({'لوازم تحریر':'لوازم التحریر','پوشاک جنرال':'پوشاک جنرال (زنانه و مردانه)','لوازم بهداشتی ساختمان':'لوازم بهداشتی ساختمان (شیرآلات، سرویس بهداشتی و ...)','سیستم‌های سرمایش و گرمایش':'سیستم‌های سرمایش و گرمایش (کولر، بخاری، پکیج و...)','ورزشی و کمپینگ جنرال':'پوشاک، کفش، تجهیزات ورزشی، کوهنوردی و کمپینگ (جنرال)','دندانپزشکی':'کلینیک دندان‌پزشکی'}).map(([a,b])=>[catKey(a),catKey(b)]));
const hasWord=(text,word)=>(' '+tidy(text)+' ').includes(' '+tidy(word)+' ');
const evidenceRules=[['لباس زیر','لباس زیر جنرال (زنانه و مردانه)'],['پوشاک بچگانه','پوشاک بچگانه'],['لباس کودک','پوشاک بچگانه'],['کفش بچگانه','کفش بچگانه'],['عینک','عینک'],['کفش','انواع کفش'],['پوشاک','پوشاک جنرال (زنانه و مردانه)'],['لباس','پوشاک جنرال (زنانه و مردانه)'],['ساعت','ساعت'],['عطر','عطر و ادکلن'],['ادکلن','عطر و ادکلن'],['آرایشی','لوازم آرایشی، محصولات پوست و مو'],['کتاب','کتاب'],['پارچه','پارچه'],['خرازی','خرازی و لوازم خیاطی'],['قهوه','قهوه و محصولات مرتبط'],['آجیل','مغزها و آجیل‌ها'],['پرده','پرده فروشی'],['مبلمان','مبلمان و لوازم چوبی'],['نقره','نقره'],['بدلیجات','بدلیجات'],['سیسمونی','سیسمونی (کالسکه، کریر، بازی و سرگرمی کودک و ...)'],['پلاسکو','لوازم آشپزخانه پلاسکو'],['اکسسوری','کلاه، جوراب، اکسسوری و تزئینات مو'],['کلاه','کلاه، جوراب، اکسسوری و تزئینات مو'],['جوراب','کلاه، جوراب، اکسسوری و تزئینات مو']];
export function scope(r){
  const c=catKey(r.cat), sub=catKey(r.sub);
  if(serviceKeys.has(c))return c;
  if(sub)return aliases.get(sub)||sub;
  if(c===catKey('خدمات')||c===catKey('تفریح و سرگرمی'))return '';
  const hits=evidenceRules.filter(([w])=>hasWord(r.brandFA,w));
  if(hits.length){const longest=Math.max(...hits.map(([w])=>w.length));const keys=[...new Set(hits.filter(([w])=>w.length===longest).map(([,k])=>catKey(k)))];if(keys.length===1)return keys[0];}
  return fallback.get(c)||'';
}
const conditional=new Map(Object.entries({
  'کلاه':['کلاه','hat'],'جوراب':['جوراب','socks'],'لاستیک':['لاستیک','tire','tyre'],'باتری':['باتری','battery'],
  'پوشاک ورزشی':['پوشاک','لباس','sportswear'],'کفش ورزشی':['کفش','shoes'],'لوازم کوهنوردی':['کوهنوردی','hiking'],
  'تراول ماگ':['تراول ماگ','travelmug'],'ماگ و فلاسک':['فلاسک','flask'],'لوستر':['لوستر','chandelier'],
  'hat':['کلاه','hat'],'socks':['جوراب','socks'],'coffeeshop':['فروشگاه قهوه','coffeeshop'],'caraudio':['صوتی','audio'],'caralarm':['دزدگیر','alarm'],
  'کلینیک زیبایی':['کلینیک','clinic'],'کلینیک':['کلینیک','clinic'],'مطب دندانپزشکی':['مطب'],'کلینیک دندانپزشکی':['کلینیک','clinic'],'درمانگاه دندانپزشکی':['درمانگاه'],'مرکز دندانپزشکی':['مرکز'],
  'beautyclinic':['کلینیک','clinic'],'aestheticclinic':['کلینیک','clinic'],'dentalclinic':['کلینیک','clinic'],'dentalcenter':['مرکز','center']
}));
function evidence(r,d){const a=conditional.get(d);return !a||a.some(w=>hasWord(r.brandFA,w)||('-'+enBrand(r.brandEN)+'-').includes('-'+w+'-'));}
const genericFA=['فروشگاه','گالری','استور','شاپ'];
const genericEN=['shop','store','gallery'];
const bannedEN=/^(?:womenswear|menswear|formalwear|eveningwear|footwear|kidsfootwear|eyewear|watcheyewear|opticwatch|nailsupply|silverjewelry)$/;
const bannedFA=x=>/تز[یئ]ینات\s*مو|تزیینات\s*مو|لوازم\s*جانبی\s*پوشاک|پوشاک\s*زیر/.test(x);
const forbiddenAccessoryEN=x=>/(^|-)hair(?:-?accessor(?:y|ies))?(-|$)|clothing-?accessor/.test(x);
const stop=new Set(['و','فروشگاه','گالری','خانه','فروشی','لوازم','تجهیزات','محصولات','کالای','استور','شاپ']);
const terms=x=>tidy(x).split(' ').filter(t=>t&&!stop.has(t));
const group=t=>({لباس:'پوشاک',البسه:'پوشاک',بچگانه:'کودک',نوشت:'تحریر',افزار:'تحریر',اپتیک:'عینک',مبل:'مبلمان',ابزارآلات:'ابزار',دکور:'دکوراسیون',دکوری:'دکوراسیون',پلاسکویی:'پلاسکو'}[t]||t);
const overlap=(a,b)=>terms(a).some(t=>terms(b).map(group).includes(group(t)));
// Strip only explicit category descriptors at a brand boundary, never arbitrary words.
function stripFA(brand, descriptors){
  const ds=[...new Set(descriptors.map(tidy))].filter(Boolean).sort((a,b)=>b.length-a.length);
  let b=brand;
  for(let i=0;i<3;i++){let next=b;for(const d of ds){if(b.startsWith(d+' ')){next=b.slice(d.length+1);break;}if(b.endsWith(' '+d)){next=b.slice(0,-d.length-1);break;}}if(next===b||!validFA(next))break;b=next;}
  return b;
}
export function faCandidates(r,model){
  const k=scope(r),entry=dict.get(k),medical=serviceKeys.has(k),brand=tidy(r.brandFA).replace(/دندان\s+پزشکی/g,'دندانپزشکی');
  const retail=!medical&&(retailCats.has(catKey(r.cat))||!!entry)&&!k.includes('پزشکی');
  if(!validFA(brand)||(!entry&&!retail))return [];
  const ds=(entry?.fa||[]).filter(d=>!bannedFA(d)&&evidence(r,d));
  const dental=k===dentalKey;
  const strip=ds.concat(medical?[]:genericFA);
  if(dental)strip.push('مطب دندانپزشکی دکتر','کلینیک دندانپزشکی دکتر','درمانگاه دندانپزشکی','مطب دندانپزشکی','کلینیک دندانپزشکی','دندانپزشکی');
  let core=stripFA(brand,strip);
  // Keep Dr. when present; optional omission only in the specifically approved dental pattern.
  const coreDr=dental&&hasWord(brand,'دکتر')&&!hasWord(core,'دکتر')?'دکتر '+core:core;
  const values=[],seen=new Set();
  const add=v=>{v=tidy(v);const key=faKey(v);if(!validFA(v)||bannedFA(v)||(dental&&!key.includes('دندانپزشکی'))||seen.has(key))return;seen.add(key);values.push(v);};
  for(const d of ds){
    if(dental&&d==='مطب دندانپزشکی'&&hasWord(brand,'دکتر'))add(d+' '+core.replace(/^دکتر /,''));
    if(!overlap(d,core))add(d+' '+coreDr);
    if(overlap(d,brand)){
      const prefix=genericFA.find(g=>d.startsWith(g+' '));
      if(prefix&&!genericFA.some(g=>hasWord(brand,g)))add(prefix+' '+brand);
    }
  }
  if(retail){
    for(const g of genericFA){if(!genericFA.some(x=>hasWord(brand,x))&&!bannedFA(brand))add(g+' '+brand);add(g+' '+core);if(g==='استور'||g==='شاپ')add(core+' '+g);}
  }
  if(overlap(ds.join(' '),brand)||(model.get(k+'|FA|')||0)>=2&&!medical)add(brand);
  return values;
}
export function enBrand(x){return s(x).trim().toLowerCase().replace(/[\s_.]+/g,'-');}
export function enCandidates(r,model){
  const b=enBrand(r.brandEN),k=scope(r),entry=dict.get(k),medical=serviceKeys.has(k),dental=k===dentalKey;
  const retail=!medical&&(retailCats.has(catKey(r.cat))||!!entry)&&!k.includes('پزشکی');
  if(!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(b)||(!entry&&!retail)||forbiddenAccessoryEN(b))return [];
  const ds=(entry?.en||[]).filter(d=>!bannedEN.test(d)&&evidence(r,d)).map((d,i)=>({d,i,n:model.get(k+'|EN|'+d)||0})).sort((a,b)=>b.n-a.n||a.i-b.i).map(x=>x.d);
  // When the source includes a separated category descriptor, it may be replaced by an approved synonym.
  // Never strip from a concatenated brand or delete an arbitrary token to meet the dash limit.
  const strip=[...new Set(ds.concat(retail?genericEN:[],medical?['clinic','dental','dentistry','salon','beauty-salon','dental-clinic']:[],['women','womenwear','womenswear','men','menwear','menswear','kids','baby','fashion','wear'].filter(d=>k.startsWith('پوشاک'))))].sort((a,b)=>b.length-a.length);
  let core=b;
  for(let i=0;i<3;i++){let next=core;for(const d of strip){if(core.startsWith(d+'-')){next=core.slice(d.length+1);break;}if(core.endsWith('-'+d)){next=core.slice(0,-d.length-1);break;}}if(next===core||!/[a-z]/.test(next))break;core=next;}
  const values=[],seen=new Set();
  const add=v=>{const key=enKey(v);if(!validEN(v)||v.split('-').some(x=>bannedEN.test(x))||forbiddenAccessoryEN(v)||(dental&&!/(?:^|-)(?:dental(?:clinic|center)?|dentistry)(?:-|$)/.test(v))||seen.has(key))return;seen.add(key);values.push(v);};
  for(const d of ds){if(!('-'+core+'-').includes('-'+d+'-'))add(core+'-'+d);else add(core);}
  if(retail)for(const d of genericEN){for(const base of [...new Set([core,b])]){if(!('-'+base+'-').includes('-'+d+'-')){add(base+'-'+d);add(d+'-'+base);}}}
  if(!medical||ds.some(d=>('-'+b+'-').includes('-'+d+'-')))add(b);
  return values;
}
export function validNamingValue(value, language, row) {
  const v = String(value || "");
  if (!v || v.length > 160 || v !== v.trim()) return false;
  const dental = row && scope(row) === dentalKey;
  if (language === "fa") return validFA(v) && !bannedFA(v) &&
    !/[\u0000-\u001f]/.test(v) && (!dental || faKey(v).includes("دندانپزشکی"));
  return validEN(v) && !v.split("-").some(part => bannedEN.test(part)) && !forbiddenAccessoryEN(v) &&
    (!dental || /(?:^|-)(?:dental(?:clinic|center)?|dentistry)(?:-|$)/.test(v));
}
export function approvedDescriptor(row, language, value) {
  return dict.get(scope(row))?.[language]?.includes(value) ?? false;
}

