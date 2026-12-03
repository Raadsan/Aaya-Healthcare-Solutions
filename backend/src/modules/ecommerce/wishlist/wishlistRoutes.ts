import { Router } from "express";
import { authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { addWishlist, listWishlist, removeWishlist } from "./wishlistController.ts";
import { addWishlistSchema, wishlistProductSchema, wishlistSchema } from "./wishlistValidation.ts";

const router = Router();

router.use(authenticate, requireCustomer);
router.get("/", validate(wishlistSchema), listWishlist);
router.post("/", validate(addWishlistSchema), addWishlist);
router.delete("/:productId", validate(wishlistProductSchema), removeWishlist);

export default router;
