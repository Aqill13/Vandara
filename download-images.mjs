
import fs from "node:fs/promises";
import path from "node:path";

const images = {
  "galaxy-s25-ultra-256-gb": "https://images.samsung.com/is/image/samsung/p6pim/nz/2501/gallery/nz-galaxy-s25-s938-sm-s938bzsbxnz-544713884",
  "redmi-note-14-4g-128-gb": "https://www.cleverbuy.de/media/17/b0/ac/1754814829/redminote144g-midnightblack-1-png.png",
  "ideapad-slim-3-15abr8-82xm00jgph": "https://microless.com/cdn/products/5c86bbccc5832797c338837ff97bd8b9-hi.jpg",
  "thinkpad-t14-gen-5-amd-21mc0059mx": "https://ap-img.static.pub/ss/img/2026/04/09/img.20260409194520349343.png",
  "macbook-air-13-inch-m4-16-gb-256-gb": "https://digitalcontent.api.tesco.com/v2/media/marketplace/54fda50c-2e8e-4fcc-b908-5100962b2472/8e8c7dd8b4f14994a75ee141514cbed8_1887519346.jpeg",
  "airpods-pro-2-usb-c": "https://cdn.mos.cms.futurecdn.net/4DfX9fPMdXyCZFrHWGZNbC.jpg",
  "galaxy-watch7-40-mm-bluetooth": "https://i5.walmartimages.cl/asr/4bdcfe6d-0b94-4c40-a477-29b7aac94a90.90a59275189455abd5b38d38286a859a.jpeg",
  "apple-watch-series-10-42-mm-gps": "https://img-prd-pim.poorvika.com/product/apple-watch-series-10-gps-cellular-rose-gold-aluminium-case-with-sport-band-m-l-light-blush-42-mm-mwxa3hn-a-left-view.png",
  "canon-eos-r50-body": "https://content.abt.com/image.php/8e3f8f1a94511d61975e8659449fd1ec?canvas=&height=1500&image=%2Fmedia%2Fimages%2Fproducts%2FBDP_Images%2FCanon-EOS-R50-Camera-EOSR50BK-BODY-Front.jpg&width=1500",
  "canon-eos-r8-body": "https://images.matjrah.online/6205/image/cache/catalog/000se2%20contenar/camera%20time/Canon%20EOS%20R8%20Mirrorless%20Camera%20%28Body%20Only%29%20%281%29-1000x1000.jpg",
  "canon-eos-r6-mark-ii-body": "https://content.abt.com/image.php/7dbe5595320cbab00ad1f49be51762ac?canvas=&height=750&image=%2Fmedia%2Fimages%2Fproducts%2FBDP_Images%2FCanon-EOS-R6-Mark-II-Camera-EOSR6II-Front.jpg&width=750",
  "lg-27up850k-w-27-monitor": "https://www.lg.com/content/dam/channel/wcms/de/images/27up850k-w/gallery/ultrafine-uhd-4k-5k-27up850k-2024-gallery-01-2010.jpg",
  "lg-27gs95qe-b-27-monitor": "https://www.lg.com/content/dam/channel/wcms/sa_en/images/monitors/27gs95qe-b/DZ-01.jpg/jcr%3Acontent/renditions/thum-1100x730.jpeg",
  "sony-bravia-3-k-65s30-65-tv": "https://bf1af2.a-cdn.akinoncloud.com/products/2024/09/09/44724/4bbeeec1-e491-4602-b4c8-eeaa31640ee5.jpg",
  "playstation-5-slim-digital-1-tb": "https://bizweb.dktcdn.net/100/202/418/files/ps5-slim-digital-01.jpg",
  "rog-ally-x-rc72la-1-tb": "https://dlcdnwebimgs.asus.com.cn/gain/F12D7B4D-DC78-4228-8426-D2C474B7BD0D",
  "playstation-5-pro-2-tb": "https://dwecxxryy5p59.cloudfront.net/catalogs/3/4/d/2/34d2b82bc7551600b53e04ffba5df9c495cff89d_9ae4d532324423584e5151313780c0348918b067_1_.jpg",
  "logitech-g502-x-wired": "https://s3.us-east-1.amazonaws.com/product-image-bucket-nz-prod-us/415443-Product-0-I-638917018653530784.jpg",
  "jbl-flip-6": "https://cdn.grupoelcorteingles.es/SGFM/dctm/MEDIA03/202110/29/00138545237489____6__1200x1200.jpg",
"xiaomi-smart-band-9": "https://cdn.grupoelcorteingles.es/SGFM/dctm/MEDIA03/202409/27/00189060200501____3__1200x1200.jpg",
"apple-20w-usb-c-power-adapter": "https://content.abt.com/image.php/91248ddc393d0be1096c07091f0d9e2c?canvas=&ck=1&height=750&image=%2Fimages%2Fproducts%2FBDP_Images%2Fapple-power-adapter-MWVV3AMA.jpg&width=750"
};

const folder = path.resolve("image-review");
await fs.mkdir(folder, { recursive: true });

let success = 0;
let failed = 0;

async function download(id, url) {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const type = response.headers.get("content-type") || "";

    if (!type.startsWith("image/")) {
      throw new Error("Invalid image");
    }

    const ext = type.includes("png")
      ? "png"
      : type.includes("webp")
      ? "webp"
      : "jpg";

    const buffer = Buffer.from(await response.arrayBuffer());

    await fs.writeFile(
      path.join(folder, `${id}.${ext}`),
      buffer
    );

    success++;
    console.log(`OK: ${id}`);
  } catch (error) {
    failed++;
    console.log(`FAILED: ${id} - ${error.message}`);
  }
}

const entries = Object.entries(images);

for (let i = 0; i < entries.length; i += 8) {
  await Promise.all(
    entries.slice(i, i + 8).map(
      ([id, url]) => download(id, url)
    )
  );
}

console.log(`Downloaded: ${success}`);
console.log(`Failed: ${failed}`);
console.log(`Folder: ${folder}`);
