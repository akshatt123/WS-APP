// Some subcategories come back from the API with a poor representative image.
// Override those specific tiles with a curated, high-quality image.
// Key format: "category|subcategory" (lowercased, matched against the real
// subcategory name from the catalog).
const OVERRIDES: Record<string, any> = {
  // StyleCast printed A-line skirt (non-denim) for the Women > Skirts tile.
  "women|shorts & skirts":
    "https://assets.myntassets.com/assets/images/2025/OCTOBER/28/4F31Kiux_d5fe7a14e680483d8568712ff85850b1.jpg",
};

export const getSubcategoryImage = (category: string, subcategory: string, fallback: string) => {
  const key = `${category}|${subcategory}`.toLowerCase();
  return OVERRIDES[key] ?? fallback;
};

// Clean, consistent representative images for the top-level category circles.
const CATEGORY_IMAGES: Record<string, any> = {
  women: require("@/assets/images/women.png"),
  men: require("@/assets/images/men.png"),
  kids: require("@/assets/images/kids.png"),
};

export const getCategoryImage = (category: string, fallback: string) =>
  CATEGORY_IMAGES[category.toLowerCase()] ?? fallback;

// Some catalog subcategory names should display differently.
const NAME_OVERRIDES: Record<string, string> = {
  "shorts & skirts": "Skirts",
};

export const getSubcategoryLabel = (subcategory: string) =>
  NAME_OVERRIDES[subcategory.toLowerCase()] ?? subcategory;

// Display ordering within a category: clothing first, then footwear, then accessories.
const FOOTWEAR = /shoe|sneaker|sandal|heel|flat|flip|boot|loafer|footwear|slipper/i;
const ACCESSORY = /belt|wallet|perfume|fragrance|jewel|watch|handbag|\bbag\b|clutch|sunglass|cap\b|hat|tie\b|sock|scarf|stole|muffler|glove|accessor/i;

export const subcategoryRank = (subcategory: string) => {
  if (ACCESSORY.test(subcategory)) return 3;
  if (FOOTWEAR.test(subcategory)) return 2;
  return 1;
};
