// Seasonal poster collections shown on the Home screen (Zara-style).
// Each poster opens a collection screen filtered by `category` + `search`.
// `search` uses a loose stem so it matches DB subcategory/name variants
// (e.g. "jewel" → Jewellery/Jewelry, "jacket" → Jacket/Jackets).

export interface Collection {
  id: string;
  title: string;
  tagline: string;
  category: "Women" | "Men" | "Kids";
  search: string;
  image: any;
}

export const COLLECTIONS: Collection[] = [
  { id: "women-saree", title: "Saree Lifestyle", tagline: "Women · Saree", category: "Women", search: "saree", image: require("@/assets/images/posters/women-saree.jpg") },
  { id: "women-ethnic", title: "The Ethnic Edit", tagline: "Women · Ethnic", category: "Women", search: "ethnic", image: require("@/assets/images/posters/women-ethnic.jpg") },
  { id: "women-heels", title: "Heels & Heights", tagline: "Women · Heels", category: "Women", search: "heel", image: require("@/assets/images/posters/women-heels.jpg") },
  { id: "women-jeans", title: "Denim Stories", tagline: "Women · Jeans", category: "Women", search: "jean", image: require("@/assets/images/posters/women-jeans.jpg") },
  { id: "women-jackets", title: "Layer Up", tagline: "Women · Jackets", category: "Women", search: "jacket", image: require("@/assets/images/posters/women-jackets.jpg") },
  { id: "women-jewelry", title: "Fine Jewelry", tagline: "Women · Jewelry", category: "Women", search: "jewel", image: require("@/assets/images/posters/women-jewelry.jpg") },
  { id: "women-bags", title: "Carry On", tagline: "Women · Bags", category: "Women", search: "bag", image: require("@/assets/images/posters/women-bags.jpg") },
  { id: "men-shirt", title: "The Shirt Room", tagline: "Men · Shirts", category: "Men", search: "shirt", image: require("@/assets/images/posters/men-shirt.jpg") },
  { id: "men-denim", title: "Raw Denim", tagline: "Men · Denim", category: "Men", search: "denim", image: require("@/assets/images/posters/men-denim.jpg") },
  { id: "men-jacket", title: "The Jacket Edit", tagline: "Men · Jackets", category: "Men", search: "jacket", image: require("@/assets/images/posters/men-jacket.jpg") },
  { id: "men-perfume", title: "Signature Scents", tagline: "Men · Perfume", category: "Men", search: "perfume", image: require("@/assets/images/posters/men-perfume.jpg") },
  { id: "men-sneakers", title: "Sneaker Drop", tagline: "Men · Sneakers", category: "Men", search: "sneaker", image: require("@/assets/images/posters/men-sneakers.jpg") },
  { id: "men-sweatshirt", title: "Off Duty", tagline: "Men · Sweatshirts", category: "Men", search: "sweatshirt", image: require("@/assets/images/posters/men-sweatshirt.jpg") },
  { id: "kids-dresses", title: "Little Looks", tagline: "Kids · Dresses", category: "Kids", search: "dress", image: require("@/assets/images/posters/kids-dresses.jpg") },
];

export const getCollection = (id?: string | string[]) =>
  COLLECTIONS.find((c) => c.id === (Array.isArray(id) ? id[0] : id));
