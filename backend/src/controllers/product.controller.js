import { Product } from "../models/product.model.js";
import { searchProducts } from "../lib/productSearch.js";

export async function getAllProducts(req, res) {
  try {
    const { category, subcategory, brand, search, featured, limit } = req.query;
    const productLimit = Number.parseInt(limit, 10);

    const products = await searchProducts({
      search,
      category,
      subcategory,
      brand,
      featured: featured === undefined ? undefined : featured === "true",
      limit: productLimit,
    });

    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

// Distinct brands with a product count and a representative image.
export async function getBrands(_req, res) {
  try {
    const brands = await Product.aggregate([
      { $match: { isActive: { $ne: false }, brandName: { $exists: true, $nin: ["", null] } } },
      { $addFields: { _imageCount: { $size: { $ifNull: ["$images", []] } } } },
      { $sort: { _imageCount: -1, createdAt: -1 } },
      {
        $group: {
          _id: "$brandName",
          count: { $sum: 1 },
          image: { $first: { $arrayElemAt: ["$images", 0] } },
        },
      },
      { $project: { _id: 0, name: "$_id", count: 1, image: 1 } },
      { $sort: { count: -1, name: 1 } },
    ]);
    res.status(200).json(brands);
  } catch (error) {
    console.error("Error fetching brands:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function getProductCategories(_, res) {
  try {
    const categories = await Product.aggregate([
      { $match: { isActive: { $ne: false }, category: { $exists: true, $ne: "" } } },
      // Prefer a well-photographed product (featured, with the most images) as
      // the representative image for each subcategory tile.
      { $addFields: { _imageCount: { $size: { $ifNull: ["$images", []] } } } },
      { $sort: { isFeatured: -1, _imageCount: -1, createdAt: -1 } },
      {
        $group: {
          _id: { category: "$category", subcategory: "$subcategory" },
          count: { $sum: 1 },
          image: { $first: { $arrayElemAt: ["$images", 0] } },
        },
      },
      {
        $group: {
          _id: "$_id.category",
          count: { $sum: "$count" },
          image: { $first: "$image" },
          subcategories: {
            $push: {
              name: "$_id.subcategory",
              count: "$count",
              image: "$image",
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          count: 1,
          image: 1,
          subcategories: {
            $sortArray: {
              input: {
                $filter: {
                  input: "$subcategories",
                  as: "subcategory",
                  cond: {
                    $and: [
                      { $ne: ["$$subcategory.name", null] },
                      { $ne: ["$$subcategory.name", ""] },
                    ],
                  },
                },
              },
              sortBy: { name: 1 },
            },
          },
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.status(200).json(categories);
  } catch (error) {
    console.error("Error fetching product categories:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

// "Complete the Look" — recommend complementary products to pair with this one.
const RE = {
  top: /shirt|t-shirt|polo|sweatshirt|sweater|top|tee|blazer|kurta|ethnic|western|co-?ord|tunic/i,
  bottom: /jean|trouser|chino|short|skirt|pant|legging/i,
  footwear: /footwear|shoe|sneaker|heel|sandal|boot|loafer/i,
  accessory: /handbag|\bbag\b|perfume|fragrance|beauty|makeup|jewel|wallet|belt/i,
};

export async function completeLook(req, res) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    const sub = product.subcategory || "";

    // Choose what pairs well with the item.
    let want;
    if (RE.bottom.test(sub)) want = [RE.top, RE.footwear, RE.accessory];
    else if (RE.footwear.test(sub)) want = [RE.top, RE.bottom];
    else if (RE.accessory.test(sub)) want = [RE.top, RE.bottom, RE.footwear];
    else want = [RE.bottom, RE.footwear, RE.accessory]; // tops / dresses / ethnic

    const pattern = want.map((r) => r.source).join("|");

    const base = { isActive: { $ne: false }, category: product.category, _id: { $ne: product._id } };
    let recs = await Product.aggregate([
      { $match: { ...base, subcategory: { $regex: pattern, $options: "i" } } },
      { $sample: { size: 12 } },
    ]);
    // Fallback: any other subcategory in the same category.
    if (recs.length < 4) {
      recs = await Product.aggregate([
        { $match: { ...base, subcategory: { $ne: product.subcategory } } },
        { $sample: { size: 12 } },
      ]);
    }
    res.status(200).json(recs);
  } catch (error) {
    console.error("completeLook error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function getProductById(req, res) {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.status(200).json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ message: "Internal server error" });
  }
}
