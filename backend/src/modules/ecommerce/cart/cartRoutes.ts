import { Router } from "express";
import { authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { addCartItem, clearCart, getCart, removeCartItem, updateCartItem } from "./cartController.ts";
import { addCartItemSchema, cartItemIdSchema, cartSchema, updateCartItemSchema } from "./cartValidation.ts";

const router = Router();

router.use(authenticate, requireCustomer);
router.get("/", validate(cartSchema), getCart);
router.delete("/", validate(cartSchema), clearCart);
router.post("/items", validate(addCartItemSchema), addCartItem);
router.put("/items/:id", validate(updateCartItemSchema), updateCartItem);
router.delete("/items/:id", validate(cartItemIdSchema), removeCartItem);

export default router;
