import { Router } from "express";
import {
  completeLook,
  getAllProducts,
  getBrands,
  getProductById,
  getProductCategories,
} from "../controllers/product.controller.js";

const router = Router();

router.get("/", getAllProducts);
router.get("/categories", getProductCategories);
router.get("/brands", getBrands);
router.get("/:id/complete-look", completeLook);
router.get("/:id", getProductById);

export default router;
