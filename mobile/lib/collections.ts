// Seasonal poster collections on the Home screen. Each opens a collection
// screen filtered by a real Westside (category, subcategory) so links are
// never empty.

export interface Collection {
  id: string;
  title: string;
  tagline: string;
  category: "Women" | "Men" | "Kids";
  subcategory: string;
  image: any;
}

export const COLLECTIONS: Collection[] = [
  // ---- WOMEN ----
  { id: "women-saree", title: "The Ethnic Edit", tagline: "Women · Ethnic Wear", category: "Women", subcategory: "Ethnic Wear", image: require("@/assets/images/posters/women-saree.jpg") },
  { id: "women-ethnic", title: "Co-ord Sets", tagline: "Women · Co-ords", category: "Women", subcategory: "Co-ords Sets", image: require("@/assets/images/posters/women-ethnic.jpg") },
  { id: "women-jeans", title: "Western Wear", tagline: "Women · Western", category: "Women", subcategory: "Western Wear", image: require("@/assets/images/posters/women-jeans.jpg") },
  { id: "women-bags", title: "Handbags", tagline: "Women · Bags", category: "Women", subcategory: "Handbags", image: require("@/assets/images/posters/women-bags.jpg") },
  { id: "women-jewelry", title: "Beauty Picks", tagline: "Women · Beauty", category: "Women", subcategory: "Beauty", image: require("@/assets/images/posters/women-jewelry.jpg") },
  // ---- MEN ----
  { id: "men-shirt", title: "The Shirt Room", tagline: "Men · Casual Shirts", category: "Men", subcategory: "Casual Shirts", image: require("@/assets/images/posters/men-shirt.jpg") },
  { id: "men-denim", title: "Denim", tagline: "Men · Jeans", category: "Men", subcategory: "Jeans", image: require("@/assets/images/posters/men-denim.jpg") },
  { id: "men-jacket", title: "Blazers", tagline: "Men · Blazers", category: "Men", subcategory: "Blazers", image: require("@/assets/images/posters/men-jacket.jpg") },
  { id: "men-perfume", title: "Signature Scents", tagline: "Men · Perfume", category: "Men", subcategory: "Perfume", image: require("@/assets/images/posters/men-perfume.jpg") },
  { id: "men-sneakers", title: "Footwear", tagline: "Men · Footwear", category: "Men", subcategory: "Footwear", image: require("@/assets/images/posters/men-sneakers.jpg") },
  { id: "men-sweatshirt", title: "Off Duty", tagline: "Men · Sweatshirts", category: "Men", subcategory: "Sweatshirts", image: require("@/assets/images/posters/men-sweatshirt.jpg") },
  // ---- KIDS ----
  { id: "kids-dresses", title: "Little Looks", tagline: "Kids · Teen Girls", category: "Kids", subcategory: "Teen Girls", image: require("@/assets/images/posters/kids-dresses.jpg") },
];

export const getCollection = (id?: string | string[]) =>
  COLLECTIONS.find((c) => c.id === (Array.isArray(id) ? id[0] : id));
