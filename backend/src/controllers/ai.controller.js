import axios from "axios";
import crypto from "crypto";
import { ENV } from "../config/env.js";
import cloudinary from "../config/cloudinary.js";
import { Product } from "../models/product.model.js";
import { TryonCache } from "../models/tryonCache.model.js";
import { searchProducts } from "../lib/productSearch.js";
import { fetchImageAsBase64, generateTryOn, getAccessToken, tryonConfigured, useVertex } from "../lib/tryon.js";

// Text/vision AI runs on Gemini. Prefer Vertex AI (billed project, high quota)
// when a service account is configured; fall back to the AI-Studio key.
const GEMINI_TEXT_MODEL = ENV.GEMINI_TEXT_MODEL || "gemini-2.5-flash";

const aiReady = () => useVertex() || !!ENV.GEMINI_API_KEY;

// Build inline-image parts (camelCase works for both Vertex and AI Studio).
const imageParts = (images = []) =>
  images
    .filter(Boolean)
    .slice(0, 5)
    .map((data) => ({ inlineData: { mimeType: "image/jpeg", data } }));

// Low-level call — routes to Vertex (Bearer token) or AI Studio (?key=).
async function callGemini({ system, parts, maxTokens = 400, json = true }) {
  const generationConfig = { maxOutputTokens: maxTokens, temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } };
  if (json) generationConfig.responseMimeType = "application/json";
  const body = { contents: [{ role: "user", parts }], generationConfig };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  let url;
  const headers = { "Content-Type": "application/json" };
  if (useVertex()) {
    const token = await getAccessToken();
    const loc = ENV.VERTEX_LOCATION;
    const host = loc === "global" ? "aiplatform.googleapis.com" : `${loc}-aiplatform.googleapis.com`;
    url = `https://${host}/v1/projects/${ENV.VERTEX_PROJECT_ID}/locations/${loc}/publishers/google/models/${GEMINI_TEXT_MODEL}:generateContent`;
    headers.Authorization = `Bearer ${token}`;
  } else {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TEXT_MODEL}:generateContent?key=${ENV.GEMINI_API_KEY}`;
  }
  const { data } = await axios.post(url, body, { headers, timeout: 60000 });
  return (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
}

// Ask Gemini (forcing JSON) and parse the object/array it returns.
async function ask({ system, text, images, maxTokens = 400 }) {
  const raw = await callGemini({ system, parts: [...imageParts(images), { text }], maxTokens, json: true });
  const match = raw.match(/[[{][\s\S]*[\]}]/);
  return match ? JSON.parse(match[0]) : null;
}

const guard = (res) => {
  if (!aiReady()) {
    res.status(503).json({ error: "AI is not configured. Set GEMINI_API_KEY or Vertex credentials." });
    return false;
  }
  return true;
};

// 1) Shop the Look — detect garments in a photo, match each to the catalog.
export async function shopTheLook(req, res) {
  if (!guard(res)) return;
  try {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: "image is required" });

    const detected = await ask({
      system:
        'Identify wearable garments/accessories in the photo. Return ONLY a JSON array, max 5 items: [{"item":"Blazer","query":"navy tailored blazer"}]. query = 2-4 keywords to search a fashion catalog.',
      text: "What clothing items are in this image?",
      images: [image],
      maxTokens: 300,
    });

    const items = Array.isArray(detected) ? detected : [];
    const results = await Promise.all(
      items.map(async (it) => ({
        item: it.item,
        query: it.query,
        products: await searchProducts({ search: it.query, limit: 6 }),
      }))
    );
    res.status(200).json({ results: results.filter((r) => r.products?.length) });
  } catch (error) {
    console.error("shopTheLook error:", error?.message);
    res.status(500).json({ error: "Could not analyze the image" });
  }
}

// 2) Moodboard → outfit. Analyze 1-5 inspo images, return a vibe + matching CLOTHES.
const MOODBOARD_SYSTEM = `You are a fashion stylist. The user uploads inspiration images for OUTFIT ideas.
From the image(s), extract the dominant colours and the scene/setting, then describe matching CLOTHING ONLY — never furniture, home decor, kitchenware or interiors.
Detect the setting (e.g. a beach background => beachwear, an office => formals, festive => ethnic) and the gender of any person shown.
Return ONLY JSON:
{"colors":["#hex","#hex"],"palette":["beige","olive"],"setting":"beach|party|wedding|festive|formal|office|casual|street|vacation|sport","gender":"men|women|kids|any","vibe":["boho","minimal"],"search_query":"colour + garment + occasion keywords for CLOTHES only, e.g. 'beige linen beach shirt shorts'"}
The search_query MUST contain only clothing/garment terms (garment types, colours, occasion). Never include words like home, decor, cushion, bed, kitchen, furniture.`;

const CLOTHING_CATEGORIES = ["Men", "Women", "Kids"];

export async function moodboard(req, res) {
  if (!guard(res)) return;
  try {
    const { images } = req.body;
    if (!images?.length) return res.status(400).json({ error: "images are required" });

    const vibe = await ask({
      system: MOODBOARD_SYSTEM,
      text: "What clothing colours and vibe match these images? Suggest matching outfits.",
      images,
      maxTokens: 320,
    });
    if (!vibe) return res.status(502).json({ error: "Could not read the moodboard" });

    const g = (vibe.gender || "any").toLowerCase();
    const category = g === "men" ? "Men" : g === "women" ? "Women" : g === "kids" ? "Kids" : undefined;

    const query =
      vibe.search_query ||
      [...(vibe.palette || []), ...(vibe.vibe || []), vibe.setting].filter(Boolean).join(" ");

    // Search, then keep CLOTHING ONLY (drop Decor) so a person photo never returns homeware.
    let products = (await searchProducts({ search: query, category, limit: 60 })).filter((p) =>
      CLOTHING_CATEGORIES.includes(p.category)
    );
    // Fallback if the strict query found too little.
    if (products.length < 6) {
      const broad = (vibe.palette || []).concat(vibe.setting || "").filter(Boolean).join(" ");
      products = (await searchProducts({ search: broad || "outfit", category, limit: 60 })).filter((p) =>
        CLOTHING_CATEGORIES.includes(p.category)
      );
    }

    res.status(200).json({ vibe, products: products.slice(0, 40) });
  } catch (error) {
    console.error("moodboard error:", error?.message);
    res.status(500).json({ error: "Could not analyze the moodboard" });
  }
}

// 3) AI Stylist chatbot — natural language (+ optional image) → reply, products, follow-ups.
const STYLIST_SYSTEM = `You are "Gem", a warm, professional fashion stylist for a premium Indian retail brand.
RULES (always follow):
- Only help with fashion, outfits, styling, sizing and our products. Politely decline anything else in one short line.
- Be kind, respectful and inclusive to everyone. NEVER produce sexual, vulgar, profane, hateful, harassing, violent, self-harm, illegal, political or religiously/communally divisive or racist content. Refuse such requests gently and steer back to fashion.
- Keep replies short and friendly (max ~2 sentences). Do not give medical, legal or financial advice.
When the user wants outfit/product ideas, put concise search keywords in search_query so we can show products.
Return ONLY JSON: {"reply":"one short friendly line","search_query":"keywords, or empty string if none needed","suggestions":["short follow-up","short follow-up","short follow-up"]}`;

export async function stylist(req, res) {
  if (!guard(res)) return;
  try {
    const { message, image } = req.body;
    if (!message && !image) return res.status(400).json({ error: "message or image is required" });

    const parsed = await ask({
      system: STYLIST_SYSTEM,
      text: message || "Suggest an outfit based on this image.",
      images: image ? [image] : [],
      maxTokens: 260,
    });
    if (!parsed) return res.status(502).json({ error: "Could not understand the request" });

    const query = (parsed.search_query || "").trim();
    const products = query ? await searchProducts({ search: query, limit: 5 }) : [];
    const suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [];

    res.status(200).json({
      reply: parsed.reply || "Here are some picks for you.",
      products,
      suggestions,
    });
  } catch (error) {
    console.error("stylist error:", error?.message);
    res.status(500).json({ error: "Could not generate suggestions" });
  }
}

// Voice → text (ASR) via Gemini audio understanding (Vertex or AI Studio).
export async function transcribe(req, res) {
  if (!aiReady()) return res.status(503).json({ error: "Voice needs Gemini/Vertex configured on the server." });
  try {
    const { audio, mimeType } = req.body;
    if (!audio) return res.status(400).json({ error: "audio is required" });

    const text = (
      await callGemini({
        parts: [
          { text: "Transcribe this audio to plain text. Return ONLY the transcription with no extra words." },
          { inlineData: { mimeType: mimeType || "audio/aac", data: audio } },
        ],
        maxTokens: 200,
        json: false,
      })
    ).trim();
    res.status(200).json({ text });
  } catch (error) {
    console.error("transcribe error:", error?.response?.data?.error?.message || error?.message);
    res.status(500).json({ error: "Could not transcribe audio" });
  }
}

// 4) Virtual Try-On — person photo + product garment → generated image (cached).
const tryonCategory = (sub = "") => {
  if (/dress|gown|kurta|saree|jumpsuit|lehenga/i.test(sub)) return "dress";
  if (/jean|trouser|pant|skirt|short|legging|chino|track/i.test(sub)) return "bottom";
  return "top";
};

export async function tryon(req, res) {
  if (!tryonConfigured()) {
    return res.status(503).json({
      error:
        ENV.VTON_PROVIDER === "fashn"
          ? "Try-on is not configured. Set FASHN_API_KEY on the server."
          : "Try-on is not configured. Set GEMINI_API_KEY on the server.",
    });
  }
  try {
    const { productId, personImage } = req.body;
    if (!productId || !personImage) return res.status(400).json({ error: "productId and personImage are required" });

    const product = await Product.findById(productId);
    if (!product?.images?.[0]) return res.status(404).json({ error: "Product not found" });

    // Bump TRYON_VERSION when the generation prompt changes so cached images refresh.
    const TRYON_VERSION = "v3";
    const key = crypto.createHash("sha256").update(`${TRYON_VERSION}:${ENV.VTON_PROVIDER}:${productId}:${personImage}`).digest("hex");
    const cached = await TryonCache.findOne({ key });
    if (cached) return res.status(200).json({ image: cached.url, cached: true });

    const garmentB64 = await fetchImageAsBase64(product.images[0]);
    const outB64 = await generateTryOn({
      personB64: personImage,
      garmentB64,
      category: tryonCategory(product.subcategory),
    });

    const upload = await cloudinary.uploader.upload(`data:image/jpeg;base64,${outB64}`, {
      folder: "tryon",
      resource_type: "image",
    });

    await TryonCache.create({ key, url: upload.secure_url });
    res.status(200).json({ image: upload.secure_url, cached: false });
  } catch (error) {
    const status = error?.response?.status;
    const detail = (error?.response?.data?.error?.message || error?.message || "").toLowerCase();
    console.error("tryon error:", detail);
    if (status === 429 || detail.includes("quota") || detail.includes("billing")) {
      return res.status(402).json({
        error: "Try-on needs billing enabled on the AI key (image generation isn't free-tier). Enable billing in Google AI Studio, then try again.",
      });
    }
    res.status(500).json({ error: "Could not generate the try-on. Try a clearer full-body photo." });
  }
}
