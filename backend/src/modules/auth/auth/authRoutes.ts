import { Router } from "express";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { requestSchema } from "../../../shared/schemas.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import {
  appleLogin,
  changePassword,
  deleteAccount,
  forgotPassword,
  googleLogin,
  login,
  me,
  register,
  resetPassword,
  updateProfile,
  verifyResetCode,
} from "./authController.ts";
import {
  appleLoginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyResetCodeSchema,
} from "./authValidation.ts";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.post("/google-login", validate(googleLoginSchema), googleLogin);
router.post("/apple-login", validate(appleLoginSchema), appleLogin);
router.delete("/account", authenticate, validate(requestSchema()), deleteAccount);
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
