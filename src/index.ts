import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.routes";
import submissionsRoutes from "./routes/submissions.routes";
import offerLettersRoutes from "./routes/offerLetters.routes";
import salarySlipsRoutes from "./routes/salarySlips.routes";
import nocCertificatesRoutes from "./routes/nocCertificates.routes";
import employmentVerificationLettersRoutes from "./routes/employmentVerificationLetters.routes";
import jobDutyCertificatesRoutes from "./routes/jobDutyCertificates.routes";
import certificatesRoutes from "./routes/certificates.routes";
import publicVerificationRoutes from "./routes/publicVerification.routes";
import appointmentLettersRoutes from "./routes/appointmentLetters.routes";
import promotionLettersRoutes from "./routes/promotionLetters.routes";
import engagementLettersRoutes from "./routes/engagementLetters.routes";
import bondRenewalsRoutes from "./routes/bondRenewals.routes";
import hrAssetsRoutes from "./routes/hrAssets.routes";
import employeesRoutes from "./routes/employees.routes";
import companiesRoutes from "./routes/companies.routes";
import designationsRoutes from "./routes/designations.routes";
import searchRoutes from "./routes/search.routes";
import usersRoutes from "./routes/users.routes";
import { Role } from "@prisma/client";
import { requireAuth, requireRole } from "./middleware/auth.middleware";
import { createSubmission, getStats, listSites } from "./controllers/submissions.controller";

const app = express();
// Coolify / reverse proxies: needed so verification logs get the real client IP
app.set("trust proxy", 1);

const allowedOrigins = [
  "https://admin.inklinedigitalsolution.in",
  "http://admin.inklinedigitalsolution.in",
  "https://inklinedigitalsolutions.in",
  "https://www.inklinedigitalsolutions.in",
  "https://inklinedigitalsolution.in",
  "https://www.inklinedigitalsolution.in",
  "https://prarambhmanufacturing.in",
  "https://www.prarambhmanufacturing.in",
  "https://aarogyapathhub.in",
  "https://www.aarogyapathhub.in",
  "https://aarogyapathwellnesscenter.in",      // ADD
  "https://www.aarogyapathwellnesscenter.in",  // ADD
  "https://dearstrangercafe.in",
  "https://www.dearstrangercafe.in",
  "https://sompindia.org",
  "https://www.sompindia.org",
  "https://sompindia.in",
  "https://www.sompindia.in",
];

// Any localhost / 127.0.0.1 port is allowed during development
const localhostRegex = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (no Origin header) and whitelisted origins
      if (!origin || allowedOrigins.includes(origin) || localhostRegex.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
  })
);
// Custom document HTML (pasted from Word/Docs) can exceed the default 100kb limit
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

const contactRateMax = Math.max(
  1,
  parseInt(process.env.CONTACT_RATE_LIMIT_MAX || "10", 10) || 10
);

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: contactRateMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many submissions from this IP, please try again later." },
  skip: () => process.env.CONTACT_RATE_LIMIT_DISABLED === "1",
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts, please try again later." },
});

// Public
app.post("/api/contact", contactLimiter, createSubmission);
app.use("/api/students", publicVerificationRoutes);

// Auth
app.use("/api/auth", loginLimiter, authRoutes);

// Protected
app.use("/api/submissions", submissionsRoutes);
app.use("/api/offer-letters", offerLettersRoutes);
app.use("/api/salary-slips", salarySlipsRoutes);
app.use("/api/noc-certificates", nocCertificatesRoutes);
app.use("/api/employment-verification-letters", employmentVerificationLettersRoutes);
app.use("/api/job-duty-certificates", jobDutyCertificatesRoutes);
app.use("/api/certificates", certificatesRoutes);
app.use("/api/appointment-letters", appointmentLettersRoutes);
app.use("/api/promotion-letters", promotionLettersRoutes);
app.use("/api/engagement-letters", engagementLettersRoutes);
app.use("/api/bond-renewals", bondRenewalsRoutes);
app.use("/api/hr-assets", hrAssetsRoutes);
app.use("/api/employees", employeesRoutes);
app.use("/api/companies", companiesRoutes);
app.use("/api/designations", designationsRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/users", usersRoutes);
app.get("/api/stats", requireAuth, getStats);
app.get("/api/sites", requireAuth, requireRole(Role.ADMIN, Role.SUPER_ADMIN), listSites);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// 404
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ error: "Origin not allowed" });
  }
  if (err.name === "PayloadTooLargeError" || (err as { type?: string }).type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large. Try shortening pasted document content." });
  }
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

const PORT = parseInt(process.env.PORT || "5000", 10);
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
