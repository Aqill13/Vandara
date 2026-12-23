const fs=require("node:fs");
const queries={2:"Redmi Note 14 4G",3:"Lenovo IdeaPad Slim 3 15ABR8",4:"ThinkPad T14 Gen 5 AMD",
 6:"JBL Flip 6",7:"Sony WH-1000XM5",10:"Xiaomi Smart Band 9",15:"LG 27UP850K",16:"LG 27GS95QE",
 17:"Sony BRAVIA 3 K-65S30",18:"PlayStation 5 Slim Digital",21:"Apple 20W USB-C Power Adapter",23:"Logitech G502 X"};
async function main(){
 const out={};
 for(const [i,q] of Object.entries(queries)){
  try{
   const u=new URL("https://api.openverse.org/v1/images/");
   u.searchParams.set("q",q);u.searchParams.set("page_size","30");
   let r=await fetch(u);
   for(let attempt=0;r.status===429&&attempt<3;attempt++){
    await new Promise(resolve=>setTimeout(resolve,Math.min(65000,Math.max(10000,Number(r.headers.get("retry-after")||30)*1000))));
    r=await fetch(u);
   }
   if(!r.ok){console.error(i,r.status);continue;}
   const data=await r.json();out[i]=data.results.map(({title,creator,license,license_version,license_url,foreign_landing_url,url,source})=>
    ({title,creator,license,license_version,license_url,foreign_landing_url,url,source}));
  }catch(e){console.error(i,e.message);}
  await new Promise(r=>setTimeout(r,500));
 }
 fs.writeFileSync("openverse-results.json",JSON.stringify(out,null,2));
}
main();
