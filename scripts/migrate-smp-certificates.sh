#!/usr/bin/env bash
# Apply SMP certificate + contact DB updates for Pratham Venture Backend.
# Safe for local + production (uses prisma migrate deploy).
#
# Usage:
#   cd Pratham-Venture-Backend
#   chmod +x scripts/migrate-smp-certificates.sh
#   ./scripts/migrate-smp-certificates.sh
#
# Requires: .env with DATABASE_URL, Node/npm installed.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "ERROR: .env not found in $ROOT (DATABASE_URL required)."
  exit 1
fi

echo "==> Installing deps (if needed)"
npm install

echo "==> Applying Prisma migrations (deploy)"
# Applies any pending migrations under src/prisma/migrations, including:
#   20261201174500_add_certificate
#   20261201180000_fix_certificate_schema
#   20261201184500_certificate_course_fields
#   20261202043000_certificate_verification_code
#   20261203100000_certificate_verification_logs
npx prisma migrate deploy --schema=src/prisma/schema.prisma

echo "==> Regenerating Prisma client"
npx prisma generate --schema=src/prisma

echo "==> Ensuring School of Maintenance Practices site exists (contact inbox)"
node <<'NODE'
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const site = await prisma.site.upsert({
    where: { slug: 'school-of-maintenance-practices' },
    update: {
      name: 'School of Maintenance Practices',
      domain: 'sompindia.org',
    },
    create: {
      name: 'School of Maintenance Practices',
      slug: 'school-of-maintenance-practices',
      domain: 'sompindia.org',
    },
  });
  console.log('Site ready:', { id: site.id, slug: site.slug, domain: site.domain });
  await prisma.$disconnect();
})().catch(async (err) => {
  console.error(err);
  try { await prisma.$disconnect(); } catch (_) {}
  process.exit(1);
});
NODE

echo ""
echo "Done."
echo "New Certificate table fields used by this update:"
echo "  - certificateNumber  (required for school Verify)"
echo "  - courseName, courseDescription, trainingPeriod, duration"
echo "  - curriculumTitle, curriculumIntro, modules"
echo "  - verificationCode   (legacy column; verify now uses certificateNumber)"
echo ""
echo "Restart backend after migrate: npm run dev   (or your process manager)"
