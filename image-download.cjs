const fs=require("node:fs"),path=require("node:path");
const root="templates.zikzen.com/vantara/demo/electronics";
const catalog=path.join(root,"assets/js/data/electronics-products.js");
const source=fs.readFileSync(catalog,"utf8");
const match=source.match(/^window\.VANTARA_PRODUCTS\s*=\s*(\[[\s\S]*?^\]);/m);
const products=JSON.parse(match[1]), metadata=require("./image-metadata.json");
const dir=path.join(root,"assets/images/products");
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
async function main(){
 fs.mkdirSync(dir,{recursive:true});
 const credits=[];
 for(const [index,m] of Object.entries(metadata)){
  if(!m.source||!m.author||!m.license||!/(?:licenses\/(?:by-sa|by)\/|publicdomain\/zero\/)/.test(m.license)) {console.error("Skipped",index);continue;}
  const p=products[Number(index)];
  try{
   const page=await (await fetch(m.page)).text();
   const thumb=page.match(/class="fullImageLink"[^>]*>[\s\S]*?<img[^>]*\bsrc="([^"]+)"/)?.[1]
     ?.replace(/&amp;/g,"&").split("?")[0];
   const r=await fetch(thumb||m.source,{headers:{"User-Agent":"VantaraCatalogDemo/1.0 (educational attribution)"}});
   if(!r.ok)throw Error("HTTP "+r.status);
   const bytes=Buffer.from(await r.arrayBuffer());
   const ext=bytes[0]===0xff&&bytes[1]===0xd8?".jpg":bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?".png":null;
   if(!ext||bytes.length>30000000)throw Error("Unsupported image");
   const filename=p.id+ext;
   fs.writeFileSync(path.join(dir,filename),bytes);
   p.image="assets/images/products/"+filename;p.imageAlt=p.image;
   p.colors.forEach(c=>{c.image=p.image;});
   const license=m.license.startsWith("//")?"https:"+m.license:m.license;
   credits.push({id:p.id,name:p.name,author:m.author,page:m.page,license});
   console.log(p.id,bytes.length);
  }catch(e){console.error("Failed",index,e.message);}
  await new Promise(r=>setTimeout(r,500));
 }
 fs.writeFileSync(catalog,source.replace(match[1],JSON.stringify(products,null,2)));
 const rows=credits.map(c=>'<li id="'+escape(c.id)+'"><strong>'+escape(c.name)+'</strong> — '+escape(c.author)+
  ' · <a href="'+escape(c.page)+'">Source</a> · <a href="'+escape(c.license)+'">'+
  (c.license.includes("by-sa")?"CC BY-SA":c.license.includes("/by/")?"CC BY":"CC0")+
  ' '+escape(c.license.match(/[\d.]+(?=\/$)/)?.[0]||"")+'</a></li>').join("\n");
 fs.writeFileSync(path.join(root,"image-credits.html"),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Image credits | Vantara</title></head><body><main><h1>Image credits</h1><p>Product photographs are Wikimedia Commons thumbnails, stored locally. See each source for the original and the linked license.</p><ul>'+rows+'</ul><p><a href="shop.html">Back to shop</a></p></main></body></html>');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
