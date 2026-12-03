import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import {
  createCustomer,
  deleteCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from "./customerController.ts";
import {
  createCustomerSchema,
  customerIdSchema,
  listCustomersSchema,
  updateCustomerSchema,
} from "./customerValidation.ts";

const router = Router();

router.use(authenticate);
const view = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.CUSTOMERS, "view");
const create = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.CUSTOMERS, "create");
const update = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.CUSTOMERS, "update");
const remove = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.CUSTOMERS, "delete");

router.get("/", view, validate(listCustomersSchema), listCustomers);
router.post(
  "/",
  create,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(createCustomerSchema),
  createCustomer,
);
router.get("/:id", view, validate(customerIdSchema), getCustomer);
router.put(
  "/:id",
  update,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(updateCustomerSchema),
  updateCustomer,
);
router.delete("/:id", remove, validate(customerIdSchema), deleteCustomer);

export default router;
