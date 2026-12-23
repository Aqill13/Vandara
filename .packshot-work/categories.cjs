const cats=['Smartphones','Mobile_phones','Digital_cameras','Digital_single-lens_reflex_cameras','Mirrorless_cameras','Headphones','Loudspeakers','Smartwatches','Activity_trackers','Computer_monitors','Televisions','Video_game_consoles','Power_adapters','USB_chargers','Laptop_computers','Computer_mice','Computer_accessories'];
Promise.all(cats.map(async c=>{
 try{
  let r=await fetch('https://commons.wikimedia.org/wiki/Category:'+c,{signal:AbortSignal.timeout(18000)}),s=await r.text();
  let section=s.slice(s.indexOf('id="mw-subcategories"'),s.indexOf('id="mw-pages"'));
  let links=[...section.matchAll(/href="\/wiki\/Category:([^"]+)"/g)].map(m=>decodeURIComponent(m[1])).filter(x=>/white.background|transparent.background|product|by_model/i.test(x));
  console.log(c,r.status,[...new Set(links)].slice(0,30).join(' | '));
 }catch(e){console.log(c,e.message)}
}));
