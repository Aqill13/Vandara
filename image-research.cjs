const fs = require("node:fs");
global.window = {};
require("./templates.zikzen.com/vantara/demo/electronics/assets/js/data/electronics-products.js");
const products = window.VANTARA_PRODUCTS;
const queries = [
  "iPhone 16e", "Galaxy S25 Ultra", "Redmi Note 14 4G", "Lenovo IdeaPad Slim 3 15ABR8",
  "ThinkPad T14 Gen 5 AMD", "MacBook Air M4 13", "JBL Flip 6", "Sony WH-1000XM5",
  "AirPods Pro 2 USB-C", "Galaxy Watch7 40mm", "Xiaomi Smart Band 9", "Apple Watch Series 10",
  "Canon EOS R50", "Canon EOS R8", "Canon EOS R6 Mark II", "LG 27UP850K",
  "LG 27GS95QE", "Sony BRAVIA 3 K-65S30", "PlayStation 5 Slim Digital", "ROG Ally X",
  "PlayStation 5 Pro", "Apple 20W USB-C Power Adapter", "Logitech MX Master 3S", "Logitech G502 X"
];
async function main() {
  const results = [];
  const cats = [
    "IPhone 16e","Samsung Galaxy S25 Ultra","Xiaomi Redmi Note 14","Lenovo IdeaPad Slim 3",
    "ThinkPad T14 Gen 5","MacBook Air (M4)","JBL Flip 6","Sony WH-1000XM5","AirPods Pro (2nd generation)",
    "Samsung Galaxy Watch 7","Xiaomi Smart Band 9","Apple Watch Series 10","Canon EOS R50","Canon EOS R8",
    "Canon EOS R6 Mark II","LG 27UP850K","LG 27GS95QE","Sony BRAVIA 3","PlayStation 5 Slim",
    "ROG Ally X","PlayStation 5 Pro","Apple 20W USB-C Power Adapter","Logitech MX Master 3S","Logitech G502 X"
  ];
  for (let i = 0; i < queries.length; i++) {
    const response = await fetch("https://commons.wikimedia.org/wiki/Category:" +
      encodeURIComponent(cats[i].replace(/ /g, "_")));
    if (!response.ok) { console.error(queries[i], response.status); results.push([]); continue; }
    const html = await response.text();
    const links = [...new Set([...html.matchAll(/href="\/wiki\/(File:[^"#?]+)"/g)].map(m => m[1]))];
    results.push(links.filter(t => /\.(jpg|jpeg|png|webp)$/i.test(t)).slice(0, 12));
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  fs.writeFileSync("image-candidates.json", JSON.stringify(results, null, 2));
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
