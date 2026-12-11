-- New Pratham International "Employment Offer Letter / Appointment Letter" fields.
-- AlterTable
ALTER TABLE "OfferLetter" ADD COLUMN     "employerName" TEXT,
ADD COLUMN     "reportingManager" TEXT,
ADD COLUMN     "salutation" TEXT;
