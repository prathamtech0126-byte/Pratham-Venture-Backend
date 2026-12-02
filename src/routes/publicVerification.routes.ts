import { Router } from "express";
import { getStudentByVerificationId } from "../controllers/publicVerification.controller";

const router = Router();

router.get("/by-verification-id/:id", getStudentByVerificationId);

export default router;
