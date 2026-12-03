import { Router } from "express";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import { changePassword, login, me, register, updateProfile } from "./authController.ts";
import { changePasswordSchema, loginSchema, registerSchema, updateProfileSchema } from "./authValidation.ts";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.get("/me", authenticate, me);
router.put(
  "/profile",
  authenticate,
  uploadSingle("profileImage"),
  keepCurrentBodyOnImage("profileImage"),
  validate(updateProfileSchema),
  updateProfile,
);
router.put("/change-password", authenticate, validate(changePasswordSchema), changePassword);

export default router;
