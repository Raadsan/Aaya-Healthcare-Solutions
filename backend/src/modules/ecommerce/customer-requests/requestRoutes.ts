import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadProductImages } from "../../../utils/multer.ts";
import {
  createRequest,
  deleteRequest,
  listMyRequests,
  listRequests,
  updateRequest,
} from "./requestController.ts";
import {
  createRequestSchema,
  listRequestsSchema,
  requestIdSchema,
  updateRequestSchema,
} from "./requestValidation.ts";

const router = Router();

router.use(authenticate);
router.get("/mine", requireCustomer, listMyRequests);
router.post(
  "/",
  requireCustomer,
  uploadProductImages,
  keepCurrentBodyOnImage("imageUrl"),
  validate(createRequestSchema),
  createRequest,
);
router.delete("/:id", requireCustomer, validate(requestIdSchema), deleteRequest);
router.get("/", requireMenuPermission(MENU_KEYS.REQUESTS, "view"), validate(listRequestsSchema), listRequests);
router.put("/:id", requireMenuPermission(MENU_KEYS.REQUESTS, "update"), validate(updateRequestSchema), updateRequest);

export default router;
