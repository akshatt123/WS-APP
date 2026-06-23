import axios from "axios";
import path from "path";
import { GoogleAuth } from "google-auth-library";
import { ENV } from "../config/env.js";

export const useVertex = () =>
  !!ENV.VERTEX_PROJECT_ID && (!!ENV.GOOGLE_CREDENTIALS_JSON || !!ENV.GOOGLE_APPLICATION_CREDENTIALS);

const SCOPES = ["https://www.googleapis.com/auth/cloud-platform"];

let _auth = null;
export const getAccessToken = async () => {
  if (!_auth) {
    if (ENV.GOOGLE_CREDENTIALS_JSON) {
      // Hosted: credentials provided inline as a JSON string env var.
      const creds = JSON.parse(ENV.GOOGLE_CREDENTIALS_JSON);
      _auth = new GoogleAuth({
        credentials: { client_email: creds.client_email, private_key: creds.private_key },
        projectId: creds.project_id,
        scopes: SCOPES,
      });
    } else {
      // Local: credentials read from a key file on disk.
      _auth = new GoogleAuth({
        keyFile: path.resolve(process.cwd(), ENV.GOOGLE_APPLICATION_CREDENTIALS),
        scopes: SCOPES,
      });
    }
  }
  const client = await _auth.getClient();
  const { token } = await client.getAccessToken();
  return token;
};

// Download a remote image (e.g. a catalog garment) and return base64 (no prefix).
export async function fetchImageAsBase64(url) {
  const { data } = await axios.get(url, { responseType: "arraybuffer", timeout: 20000 });
  return Buffer.from(data).toString("base64");
}

const prompt = (category) => {
  const other = category === "top" ? "trousers/bottoms and shoes" : category === "bottom" ? "top and shoes" : "shoes and accessories";
  return (
    `You are an expert photorealistic virtual try-on engine. Image 1 = the person. Image 2 = a ${category} product to put on them.\n` +
    `Generate ONE photorealistic image of the SAME person (identical face, hair, skin tone, body shape, pose and background) actually WEARING the ${category} from image 2.\n` +
    `CRITICAL RULES:\n` +
    `1. REPLACE the person's current ${category} entirely with the new one. Do NOT print, paste, stamp or overlay the design flat onto their existing clothes — render it as a real, three-dimensional worn garment with natural fabric, seams, folds, draping, lighting and shadows that match the photo.\n` +
    `2. Match image 2 EXACTLY: same colour, print, pattern, texture, graphics, text and logos, neckline/collar, button placket, and overall silhouette and length.\n` +
    `3. Reproduce the EXACT sleeve length from image 2 — sleeveless, short, half, three-quarter or full. Do NOT add, remove, lengthen or shorten sleeves.\n` +
    `4. Do NOT recolour, restyle or redesign the garment in any way.\n` +
    `5. Keep the person's ${other} and accessories unchanged, and keep them fully clothed.\n` +
    `Output only the final edited image, no text.`
  );
};

const extractImage = (data) => {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p.inline_data?.data || p.inlineData?.data);
  return imgPart?.inline_data?.data || imgPart?.inlineData?.data;
};

// Send parts to the Gemini image model (Vertex preferred, AI Studio fallback).
async function callImageModel(parts) {
  const body = { contents: [{ role: "user", parts }] };
  if (useVertex()) {
    const token = await getAccessToken();
    const loc = ENV.VERTEX_LOCATION;
    const host = loc === "global" ? "aiplatform.googleapis.com" : `${loc}-aiplatform.googleapis.com`;
    const url = `https://${host}/v1/projects/${ENV.VERTEX_PROJECT_ID}/locations/${loc}/publishers/google/models/${ENV.GEMINI_IMAGE_MODEL}:generateContent`;
    const { data } = await axios.post(url, body, { headers: { Authorization: `Bearer ${token}` }, timeout: 90000 });
    const out = extractImage(data);
    if (!out) throw new Error("Vertex returned no image");
    return out;
  }
  if (!ENV.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${ENV.GEMINI_IMAGE_MODEL}:generateContent?key=${ENV.GEMINI_API_KEY}`;
  const { data } = await axios.post(url, body, { timeout: 90000 });
  const out = extractImage(data);
  if (!out) throw new Error("Gemini returned no image");
  return out;
}

// --- Provider: Nano Banana (Gemini 2.5 Flash Image) ---
async function nanoBanana(personB64, garmentB64, category) {
  return callImageModel([
    { text: prompt(category) },
    { inlineData: { mimeType: "image/jpeg", data: personB64 } },
    { inlineData: { mimeType: "image/jpeg", data: garmentB64 } },
  ]);
}

// Text-to-image — used to generate a customised avatar (no input photo).
export async function generateImageFromPrompt(promptText) {
  return callImageModel([{ text: promptText }]);
}

// --- Provider: FASHN AI (dedicated VTON) ---
async function fashn(personB64, garmentB64, category) {
  if (!ENV.FASHN_API_KEY) throw new Error("FASHN_API_KEY is not set");
  const headers = { Authorization: `Bearer ${ENV.FASHN_API_KEY}` };
  const cat = category === "dress" ? "one-pieces" : category === "bottom" ? "bottoms" : "tops";
  const start = await axios.post(
    "https://api.fashn.ai/v1/run",
    {
      model_name: "tryon-v1.6",
      inputs: {
        model_image: `data:image/jpeg;base64,${personB64}`,
        garment_image: `data:image/jpeg;base64,${garmentB64}`,
        category: cat,
      },
    },
    { headers, timeout: 30000 }
  );
  const id = start.data?.id;
  if (!id) throw new Error("FASHN did not return a job id");

  // Poll until complete (max ~60s).
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const { data } = await axios.get(`https://api.fashn.ai/v1/status/${id}`, { headers });
    if (data.status === "completed" && data.output?.[0]) {
      return fetchImageAsBase64(data.output[0]);
    }
    if (data.status === "failed") throw new Error(data.error || "FASHN job failed");
  }
  throw new Error("FASHN timed out");
}

// Provider-agnostic entry point. Returns base64 image (no data: prefix).
export async function generateTryOn({ personB64, garmentB64, category }) {
  if (ENV.VTON_PROVIDER === "fashn") return fashn(personB64, garmentB64, category);
  return nanoBanana(personB64, garmentB64, category);
}

export const tryonConfigured = () =>
  ENV.VTON_PROVIDER === "fashn" ? !!ENV.FASHN_API_KEY : useVertex() || !!ENV.GEMINI_API_KEY;
