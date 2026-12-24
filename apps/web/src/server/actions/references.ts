"use server";

import { caseStudyInputSchema, referenceInputSchema, testimonialInputSchema, uploadRequestSchema } from "@manga/validation";
import { z } from "zod";
import { getReferences } from "../references/instance";
import { parseInput, runAdmin, runAdminRead, runPublic } from "./result";

const idSchema = z.string().min(1).max(64);
const optionalId = (id: unknown) => (id === null || id === undefined ? undefined : parseInput(idSchema, id));

// ---- back-office (every action starts with `requireAdmin()` through `runAdmin`) -------

export async function listReferencesAction() {
  return runAdminRead("listReferences", () => getReferences().listReferences());
}

export async function saveReferenceAction(id: unknown, input: unknown) {
  return runAdmin((admin) => getReferences().saveReference(parseInput(referenceInputSchema, input), admin.userId, optionalId(id)));
}

export async function deleteReferenceAction(id: unknown) {
  return runAdmin(async (admin) => {
    await getReferences().removeReference(parseInput(idSchema, id), admin.userId);
    return { deleted: true };
  });
}

export async function requestReferenceLogoUploadAction(input: unknown) {
  return runAdmin(() => getReferences().requestLogoUpload(parseInput(uploadRequestSchema, input)));
}

export async function listTestimonialsAction() {
  return runAdminRead("listTestimonials", () => getReferences().listTestimonials());
}

export async function saveTestimonialAction(id: unknown, input: unknown) {
  return runAdmin((admin) => getReferences().saveTestimonial(parseInput(testimonialInputSchema, input), admin.userId, optionalId(id)));
}

export async function deleteTestimonialAction(id: unknown) {
  return runAdmin(async (admin) => {
    await getReferences().removeTestimonial(parseInput(idSchema, id), admin.userId);
    return { deleted: true };
  });
}

export async function listCaseStudiesAction() {
  return runAdminRead("listCaseStudies", () => getReferences().listCaseStudies());
}

export async function saveCaseStudyAction(id: unknown, input: unknown) {
  return runAdmin((admin) => getReferences().saveCaseStudy(parseInput(caseStudyInputSchema, input), admin.userId, optionalId(id)));
}

export async function deleteCaseStudyAction(id: unknown) {
  return runAdmin(async (admin) => {
    await getReferences().removeCaseStudy(parseInput(idSchema, id), admin.userId);
    return { deleted: true };
  });
}

// ---- public site: published and authorized content only, no session needed ----------

export async function listPublicReferencesAction() {
  return runPublic(() => getReferences().listPublicReferences());
}

export async function listPublicCaseStudiesAction() {
  return runPublic(() => getReferences().listPublicCaseStudies());
}

export async function listPublicTestimonialsAction() {
  return runPublic(() => getReferences().listPublicTestimonials());
}
