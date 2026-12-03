import { Router } from "express";
import { authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { createAddress, deleteAddress, listAddresses, updateAddress } from "./addressController.ts";
import { addressIdSchema, createAddressSchema, listAddressesSchema, updateAddressSchema } from "./addressValidation.ts";

const router = Router();

router.use(authenticate, requireCustomer);
router.get("/", validate(listAddressesSchema), listAddresses);
router.post("/", validate(createAddressSchema), createAddress);
router.put("/:id", validate(updateAddressSchema), updateAddress);
router.delete("/:id", validate(addressIdSchema), deleteAddress);

export default router;
