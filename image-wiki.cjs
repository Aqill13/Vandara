const fs = require("node:fs");
const titles = [
  "IPhone_16e","Samsung_Galaxy_S25","Redmi_Note_14","Lenovo_IdeaPad","ThinkPad_T_series","MacBook_Air",
  "JBL_Flip","Sony_WH-1000XM5","AirPods_Pro","Samsung_Galaxy_Watch_7","Xiaomi_Smart_Band_9","Apple_Watch_Series_10",
  "Canon_EOS_R50","Canon_EOS_R8","Canon_EOS_R6_Mark_II","LG_27UP850K","LG_27GS95QE","Sony_BRAVIA_3",
  "PlayStation_5","ROG_Ally","PlayStation_5_Pro","Apple_20W_USB-C_Power_Adapter","Logitech_MX_Master_3S","Logitech_G502_X"
];
async function main() {
  const out=[];
  for (const title of titles) {
    try {
      const r=await fetch("https://en.wikipedia.org/wiki/"+title);
      const html=await r.text();
      const images=[...html.matchAll(/<img\b[^>]*\bresource="[^"]*\/wiki\/(File:[^"]+)"[^>]*>/g)].map(m=>m[1])
        .filter(src=>!/[.]svg|[.]gif|[.]ogg/i.test(src));
      out.push({title,status:r.status,images:images.slice(0,5)});
    } catch(e){out.push({title,error:e.message});}
    await new Promise(r=>setTimeout(r,200));
  }
  fs.writeFileSync("image-wiki.json",JSON.stringify(out,null,2));
}
main();
