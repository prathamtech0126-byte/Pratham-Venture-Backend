-- Employees who left the company (Pratham International / HR).
-- Distinct from soft-delete: deletedAt stays null so their documents remain viewable.
ALTER TABLE "Employee" ADD COLUMN "relievingDate" TIMESTAMP(3);

CREATE INDEX "Employee_relievingDate_idx" ON "Employee"("relievingDate");

CREATE INDEX "Employee_workspace_relievingDate_idx" ON "Employee"("workspace", "relievingDate");
