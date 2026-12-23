const fs=require('node:fs'), z=require('node:zlib'), {Readable}=require('node:stream'), rl=require('node:readline');
const base='https://amazon-berkeley-objects.s3.amazonaws.com/';
const categories={
 phones:/cell.?phone|smartphone|mobile phone/i, laptops:/laptop|notebook computer/i,
 audio:/headphone|earbud|speaker|headset/i, watches:/smartwatch|smart watch|fitness tracker|activity tracker/i,
 cameras:/digital camera|mirrorless camera|digital slr/i, monitors:/computer monitor|desktop monitor|gaming monitor/i,
 tv:/television|smart tv|led tv|oled tv/i, gaming:/game console|gaming console|handheld game/i,
 charger:/usb.{0,10}charger|power adapter|wall charger/i, mouse:/computer mouse|gaming mouse|wireless mouse/i
};
const brands=/apple|samsung|sony|jbl|logitech|canon|nikon|lenovo|dell|asus|lg|microsoft|huawei|xiaomi|amazon|bose|anker|razer|nintendo/i;
let all=[];
async function scan(key){
 try{
  let r=await fetch(base+key,{signal:AbortSignal.timeout(180000)});if(!r.ok)throw Error(r.status);
  let lines=rl.createInterface({input:Readable.fromWeb(r.body).pipe(z.createGunzip()),crlfDelay:Infinity});
  for await(const line of lines){
   let o;try{o=JSON.parse(line)}catch{continue}
   const get=k=>(o[k]||[]).find(x=>x.language_tag==='en_US')?.value||(o[k]||[])[0]?.value||'';
   const name=get('item_name'),brand=get('brand'), type=get('product_type');
   if(!o.main_image_id||!brands.test(brand)||!name)continue;
   const cat=Object.keys(categories).find(k=>categories[k].test(name+' '+type));
   if(cat)all.push({cat,name,brand,type,id:o.item_id,image:o.main_image_id,model:get('model_number'),bullets:(o.bullet_point||[]).filter(x=>x.language_tag==='en_US').map(x=>x.value).slice(0,6)});
  }
  console.log('Scanned',key);
 }catch(e){console.log('Failed',key,e.message)}
}
async function main(){
 let token='',keys=[];
 do{let u=new URL(base);u.searchParams.set('list-type','2');u.searchParams.set('prefix','listings/metadata/');if(token)u.searchParams.set('continuation-token',token);
 let s=await (await fetch(u)).text();keys.push(...[...s.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m=>m[1]));token=s.match(/<NextContinuationToken>([^<]+)</)?.[1]||'';}while(token);
 for(let i=0;i<keys.length;i+=8){await Promise.all(keys.slice(i,i+8).map(scan));fs.writeFileSync('.packshot-work/candidates.json',JSON.stringify(all));}
 console.log('Candidates',all.length);
}
main().catch(console.error);
