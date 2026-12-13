import { Router } from "express";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import {
  changePassword,
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
  updateProfile,
  verifyResetCode,
} from "./authController.ts";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyResetCodeSchema,
} from "./authValidation.ts";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/verify-reset-code", validate(verifyResetCodeSchema), verifyResetCode);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);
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
