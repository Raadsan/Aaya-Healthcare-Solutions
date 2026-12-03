import { Router } from "express";

const router = Router();

router.get("/accounting", (_req, res) => {
  res.json({ success: true, message: "Accounting module is reserved for the next phase", data: [] });
});

export default router;
