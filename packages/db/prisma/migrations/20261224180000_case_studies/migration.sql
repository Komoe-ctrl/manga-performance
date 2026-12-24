-- CreateTable
CREATE TABLE "CaseStudy" (
    "id" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "deliverable" TEXT NOT NULL,
    "results" TEXT NOT NULL,
    "resultsSource" TEXT NOT NULL,
    "anonymized" BOOLEAN NOT NULL DEFAULT false,
    "writtenAuthorization" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),
    CONSTRAINT "CaseStudy_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE INDEX "CaseStudy_published_displayOrder_idx" ON "CaseStudy"("published", "displayOrder");

-- Same rule as references and testimonials: nothing about a client is public without a written permission.
ALTER TABLE "CaseStudy" ADD CONSTRAINT "CaseStudy_published_requires_authorization" CHECK (NOT "published" OR "writtenAuthorization");
-- A result shown to the public must say where it comes from.
ALTER TABLE "CaseStudy" ADD CONSTRAINT "CaseStudy_results_require_source" CHECK (NOT "published" OR btrim("results") = '' OR btrim("resultsSource") <> '');
