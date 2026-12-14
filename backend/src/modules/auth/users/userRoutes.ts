import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import { appleLogin, googleLogin } from "../auth/authController.ts";
import { appleLoginSchema, googleLoginSchema } from "../auth/authValidation.ts";
import { createUser, deleteUser, getUser, listUsers, updateUser } from "./userController.ts";
import { createUserSchema, listUsersSchema, updateUserSchema, userIdSchema } from "./userValidation.ts";

const router = Router();

router.post("/google-login", validate(googleLoginSchema), googleLogin);
router.post("/apple-login", validate(appleLoginSchema), appleLogin);

router.use(authenticate);

const view = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.USERS, "view");
const create = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.USERS, "create");
const update = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.USERS, "update");
const remove = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.USERS, "delete");

router.get("/", view, validate(listUsersSchema), listUsers);
router.post(
  "/",
  create,
  uploadSingle("profileImage"),
  keepCurrentBodyOnImage("profileImage"),
  validate(createUserSchema),
  createUser,
);
router.get("/:id", view, validate(userIdSchema), getUser);
router.put(
  "/:id",
  update,
  uploadSingle("profileImage"),
  keepCurrentBodyOnImage("profileImage"),
  validate(updateUserSchema),
  updateUser,
);
router.delete("/:id", remove, validate(userIdSchema), deleteUser);

export default router;
