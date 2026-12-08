-- Half-day leave: leaves, LOP/LWP days and paid days can be 0.5 steps (e.g. 1.5).
-- Existing whole-number values convert as-is.
ALTER TABLE "SalarySlip" ALTER COLUMN "leaves" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "lopDays" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "paidDays" SET DATA TYPE DOUBLE PRECISION;
