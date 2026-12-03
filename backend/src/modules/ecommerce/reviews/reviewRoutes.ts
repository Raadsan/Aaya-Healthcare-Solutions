import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import {
  approveReview,
  createReview,
  deleteReview,
  listMyReviews,
  listReviews,
  updateReview,
} from "./reviewController.ts";
import {
  approveReviewSchema,
  createReviewSchema,
  listReviewsSchema,
  reviewIdSchema,
  updateReviewSchema,
} from "./reviewValidation.ts";

const router = Router();

router.use(authenticate);
router.get("/mine", requireCustomer, listMyReviews);
router.post("/", requireCustomer, validate(createReviewSchema), createReview);
router.put(
  "/:id/approval",
  requireMenuPermission(MENU_KEYS.REVIEWS, "update"),
  validate(approveReviewSchema),
  approveReview,
);
router.put("/:id", requireCustomer, validate(updateReviewSchema), updateReview);
router.delete("/:id", requireCustomer, validate(reviewIdSchema), deleteReview);
router.get("/", requireMenuPermission(MENU_KEYS.REVIEWS, "view"), validate(listReviewsSchema), listReviews);

export default router;
