import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import {
  createCertificate,
  listCertificates,
  getCertificate,
  updateCertificate,
  deleteCertificate,
  listCertificateVerificationLogs,
} from "../controllers/certificates.controller";

const router = Router();

router.use(requireAuth);

router.post("/", createCertificate);
router.get("/", listCertificates);
router.get("/:id/verification-logs", listCertificateVerificationLogs);
router.get("/:id", getCertificate);
router.patch("/:id", updateCertificate);
router.delete("/:id", deleteCertificate);

export default router;
