import { Router } from "express";
import { moodboard, shopTheLook, stylist, transcribe, tryon } from "../controllers/ai.controller.js";

const router = Router();

router.post("/shop-the-look", shopTheLook);
router.post("/moodboard", moodboard);
router.post("/stylist", stylist);
router.post("/tryon", tryon);
router.post("/transcribe", transcribe);

export default router;
