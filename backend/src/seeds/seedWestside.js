// Wipes the catalog and reseeds ONLY from Westside (Shopify) public JSON,
// mapped onto our 4 categories (Men / Women / Kids / Decor) and subcategories.
//
// Run:  node src/seeds/seedWestside.js
import mongoose from "mongoose";
import { ENV } from "../config/env.js";
import { Product } from "../models/product.model.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";
const MAX_PER_COLLECTION = 60;

// Westside collection handle(s) -> our (category, subcategory).
const MAP = [
  // ---------- MEN ----------
  { c: "Men", s: "Casual Shirts", h: ["casual-shirts-for-men"] },
  { c: "Men", s: "Formal Shirts", h: ["formal-shirts-for-men"] },
  { c: "Men", s: "Polo T-Shirts", h: ["polo-t-shirts-for-men"] },
  { c: "Men", s: "T-Shirts", h: ["casual-t-shirts-for-men", "new-essentials-t-shirt-for-men"] },
  { c: "Men", s: "Jeans", h: ["jeans-for-men"] },
  { c: "Men", s: "Sweatshirts", h: ["new-essential-sweatshirts-for-men"] },
  { c: "Men", s: "Casual Trousers", h: ["casual-trousers-chinos-for-men"] },
  { c: "Men", s: "Blazers", h: ["blazers-for-men", "blazers-and-jackets-for-men"] },
  { c: "Men", s: "Formal Trousers", h: ["formal-trousers-for-men"] },
  { c: "Men", s: "Shorts", h: ["joggers-shorts-for-men"] },
  { c: "Men", s: "Perfume", h: ["perfumes-and-fragrances-for-men"] },
  { c: "Men", s: "Footwear", h: ["casual-footwear-for-men", "sneakers-for-men-online", "formal-shoes-for-men"] },
  // ---------- WOMEN ----------
  { c: "Women", s: "Western Wear", h: ["new-in-western-wear-for-women", "shirts-western-wear-for-women", "jeans-for-women", "holiday-dresses-for-women"] },
  { c: "Women", s: "Ethnic Wear", h: ["view-all-ethnic-wear-for-women", "kurta-and-kurtis-for-women"] },
  { c: "Women", s: "Co-ords Sets", h: ["co-ord-sets-for-women"] },
  { c: "Women", s: "Lingerie", h: ["view-all-lingerie-sleepwear-loungewear-for-women"] },
  { c: "Women", s: "Handbags", h: ["multi-bags-for-women"] },
  { c: "Women", s: "Perfumes", h: ["fresh-fragrances-perfumes-men-women"] },
  { c: "Women", s: "Beauty", h: ["makeup"] },
  // ---------- KIDS ----------
  { c: "Kids", s: "New Born", h: ["co-ord-sets-for-newborn-baby", "dresses-for-newborn-baby"] },
  { c: "Kids", s: "Infant Boys", h: ["infants-boys-view-all", "shirts-t-shirts-for-baby-boy", "co-ord-sets-for-baby-boy"] },
  { c: "Kids", s: "Infant Girls", h: ["infants-girls-view-all", "dresses-jumpsuits-for-baby-girl", "co-ord-sets-for-baby-girl"] },
  { c: "Kids", s: "Jr. Boys", h: ["junior-boys-view-all"] },
  { c: "Kids", s: "Jr. Girls", h: ["junior-girls-view-all"] },
  { c: "Kids", s: "Teen Boys", h: ["co-ord-sets-for-teen-boy", "jeans-for-teen-boy", "jackets-for-teen-boy"] },
  { c: "Kids", s: "Teen Girls", h: ["dresses-for-teen-girl", "jeans-for-teen-girl", "ethnic-wear-for-teen-girl"] },
  { c: "Kids", s: "Footwear", h: ["kids-boys-footwear", "kids-girls-footwear"] },
  // ---------- DECOR ----------
  { c: "Decor", s: "Bed", h: ["bed"] },
  { c: "Decor", s: "Decor", h: ["living-decor"] },
  { c: "Decor", s: "Bath", h: ["bath"] },
  { c: "Decor", s: "Kitchen", h: ["kitchen"] },
];

const clean = (html = "") =>
  html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim().slice(0, 500);

const sizesOf = (p) => {
  const opt = (p.options || []).find((o) => /size/i.test(o.name));
  return opt?.values?.length ? opt.values.join(", ") : "Free Size";
};

const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) * 10) / 10;

async function fetchCollection(handle) {
  try {
    const r = await fetch(`https://www.westside.com/collections/${handle}/products.json?limit=250`, {
      headers: { "User-Agent": UA },
    });
    if (!r.ok) return [];
    const d = await r.json();
    return d.products || [];
  } catch {
    return [];
  }
}

async function run() {
  await mongoose.connect(ENV.DB_URL);
  console.log("Connected. Wiping old catalog…");
  const del = await Product.deleteMany({});
  console.log(`Removed ${del.deletedCount} old products.\nFetching Westside…\n`);

  const docs = [];
  const seen = new Set();
  for (const m of MAP) {
    let added = 0;
    for (const handle of m.h) {
      const products = await fetchCollection(handle);
      for (const p of products) {
        if (added >= MAX_PER_COLLECTION) break;
        if (seen.has(p.id)) continue;
        const images = (p.images || []).map((i) => i.src).filter(Boolean).slice(0, 5);
        const price = Number.parseFloat(p.variants?.[0]?.price);
        if (!images.length || !price) continue;
        seen.add(p.id);
        added++;
        docs.push({
          csvId: p.id,
          name: p.title,
          description: clean(p.body_html) || `${p.title} by ${p.vendor || "Westside"}.`,
          price,
          stock: 100,
          category: m.c,
          subcategory: m.s,
          images,
          brandName: p.vendor || "Westside",
          sizes: sizesOf(p),
          averageRating: rnd(3.9, 4.8),
          totalReviews: Math.floor(rnd(15, 400)),
          isActive: true,
          isFeatured: true,
        });
      }
    }
    console.log(`${m.c.padEnd(6)} / ${m.s.padEnd(16)} : ${added}`);
  }

  console.log(`\nInserting ${docs.length} Westside products…`);
  if (docs.length) await Product.insertMany(docs, { ordered: false });
  console.log(`✅ Done. Catalog now = ${await Product.countDocuments()} Westside products.`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
