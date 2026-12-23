const fs=require('node:fs');
const cats=['Computer_hardware_with_transparent_background','Computer_hardware_with_white_background','Mobile_phones_with_transparent_background','Laptop_computers_with_white_background','Digital_cameras_with_white_background','Digital_cameras_with_transparent_background','Headphones_with_white_background','Headphones_with_transparent_background','Computer_monitors_with_white_background','Video_game_consoles_with_transparent_background','Smartwatches_with_white_background','Computer_mice_with_white_background','Loudspeakers_with_white_background','Televisions_with_white_background'];
async function main(){
 let all=[];
 await Promise.all(cats.map(async cat=>{
  let next='https://commons.wikimedia.org/wiki/Category:'+cat;
  for(let j=0;next&&j<3;j++){
   try{
    let r=await fetch(next,{signal:AbortSignal.timeout(25000)});if(!r.ok)break;
    let h=await r.text();
    for(let m of h.matchAll(/<li class="gallerybox"[\s\S]*?<\/li>/g)){
     let s=m[0], title=s.match(/class="galleryfilename[^"]*" title="([^"]+)"/)?.[1]?.replace(/&amp;/g,'&').replace(/^File:/,'');
     let thumb=s.match(/<img[^>]* src="([^"]+)"/)?.[1]?.replace(/&amp;/g,'&');
     if(title&&thumb)all.push({cat,title,thumb});
    }
    let n=h.match(/href="([^"]+)"[^>]*>next page/i)?.[1];next=n?'https://commons.wikimedia.org'+n.replace(/&amp;/g,'&'):null;
   }catch{break}
  }
 }));
 fs.writeFileSync('.packshot-work/commons.json',JSON.stringify(all));console.log('Files',all.length);
}
main();
