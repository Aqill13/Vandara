const fs=require("node:fs");
const choices={
  0:"IPhone_16e_Black.jpg",1:"Samsung_Galaxy_S25_Ultra_Titanium_Silverblue.jpg",
  5:"MacBook_Air_(13-inch,_M4,_Silver).jpg",
  8:"AirPods_Pro_2.jpg",9:"Galaxy_Watch_7.jpg",11:"Apple_Watch_Series_10.jpg",
  12:"Canon_EOS_R50_Black.jpg",13:"Canon_EOS_R8_27_may_2023c.jpg",
  14:"Canon_EOS_R6_Mark_II_9_jan_2023a.jpg",19:"20251008_ROG_Ally_X_掌机一代（COMICUP_2025_SP漫展的_WD_BLACK展台上的）.jpg",
  20:"PlayStation_5_Pro_no_disc_drive.jpg",22:"Logitech_MX_Master_3S_HS01.jpg"
};
const plain=s=>s.replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&nbsp;/g," ")
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g," ").trim();
async function main(){
 const out={};
 for(const [i,title] of Object.entries(choices)){
  try{
   const page="https://commons.wikimedia.org/wiki/File:"+title;
   const response=await fetch(page);const html=await response.text();
   const source=html.match(/class="fullImageLink"[^>]*>\s*<a href="([^"]+)"/)?.[1]?.split("?")[0];
   const licensing=html.slice(html.indexOf('id="Licensing"'));
   const license=licensing.match(/(?:https?:)?\/\/creativecommons\.org\/(?:licenses\/(?:by-sa|by)\/[\d.]+|publicdomain\/(?:zero|mark)\/[\d.]+)\//)?.[0];
   const author=html.match(/<td id="fileinfotpl(?:_|&#95;)aut"[^>]*>[\s\S]*?<\/td>\s*<td>([\s\S]*?)<\/td>/)?.[1];
   const desc=html.match(/<td id="fileinfotpl(?:_|&#95;)desc"[^>]*>[\s\S]*?<\/td>\s*<td>([\s\S]*?)<\/td>/)?.[1];
   out[i]={title,status:response.status,page,source,license,author:author?plain(author):"",description:desc?plain(desc).slice(0,350):""};
  }catch(e){out[i]={title,error:e.message};}
  await new Promise(r=>setTimeout(r,200));
 }
 fs.writeFileSync("image-metadata.json",JSON.stringify(out,null,2));
}
main();
