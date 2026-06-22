import { Product } from "../models/product.model.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Light stemmer — collapses plural/gerund forms so "shoes"↔"shoe", "dresses"↔"dress".
const stem = (word) => {
  if (word.length > 4 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && (word.endsWith("es") || word.endsWith("ies"))) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s")) return word.slice(0, -1);
  return word;
};

const SEARCH_FIELDS = [
  { field: "name", weight: 5 },
  { field: "subcategory", weight: 4 },
  { field: "brandName", weight: 3 },
  { field: "category", weight: 2 },
  { field: "description", weight: 1 },
];

// Relevance (BM25-style term-coverage) search shared by the products list and
// the AI endpoints. Tolerant to word order, partials, plurals and hyphenation.
export async function searchProducts({ search, category, subcategory, brand, featured, limit } = {}) {
  const baseMatch = { isActive: { $ne: false } };
  if (category) baseMatch.category = category;
  if (subcategory) baseMatch.subcategory = subcategory;
  if (brand) baseMatch.brandName = brand;
  if (featured !== undefined) baseMatch.isFeatured = featured;

  const cappedLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 200) : 0;
  const term = typeof search === "string" ? search.trim() : "";

  if (!term) {
    let q = Product.find(baseMatch).sort({ isFeatured: -1, createdAt: -1 });
    if (cappedLimit) q = q.limit(cappedLimit);
    return q;
  }

  const rawTokens = [...new Set(term.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 2))].slice(0, 8);
  const terms = rawTokens.length ? rawTokens.map((t) => escapeRegex(stem(t))) : [escapeRegex(term)];
  const phrase = escapeRegex(term.toLowerCase()).replace(/\s+/g, "[\\s-]*");

  const orConditions = [];
  const scoreParts = [];
  for (const t of terms) {
    for (const { field, weight } of SEARCH_FIELDS) {
      orConditions.push({ [field]: { $regex: t, $options: "i" } });
      scoreParts.push({
        $cond: [{ $regexMatch: { input: { $ifNull: [`$${field}`, ""] }, regex: t, options: "i" } }, weight, 0],
      });
    }
  }
  scoreParts.push({
    $cond: [{ $regexMatch: { input: { $ifNull: ["$name", ""] }, regex: phrase, options: "i" } }, 25, 0],
  });

  const pipeline = [
    { $match: { ...baseMatch, $or: orConditions } },
    { $addFields: { _score: { $add: scoreParts } } },
    { $sort: { _score: -1, isFeatured: -1, createdAt: -1 } },
  ];
  if (cappedLimit) pipeline.push({ $limit: cappedLimit });
  pipeline.push({ $project: { _score: 0 } });

  return Product.aggregate(pipeline);
}
