import mongoose from "mongoose";

// Caches generated try-on images so repeated swipes are instant and we don't
// pay to regenerate the same (photo + product + provider) combination.
const tryonCacheSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    url: { type: String, required: true },
  },
  { timestamps: true }
);

export const TryonCache = mongoose.model("TryonCache", tryonCacheSchema);
