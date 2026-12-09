import { describe, expect, it } from "vitest";
import { createPromotionSchema, createSubjectSchema } from "@/features/courses/subject-admin";

describe("admin catalogue schemas", () => {
  it("normalizes the subject code and validates its promotion", () => {
    expect(createSubjectSchema.parse({
      name: "  Algorithmique ", code: "info-201", promotionId: "20000000-0000-4000-8000-000000000001",
    })).toEqual({ name: "Algorithmique", code: "INFO-201", promotionId: "20000000-0000-4000-8000-000000000001" });
    expect(createSubjectSchema.safeParse({ name: "A", code: "!", promotionId: "invalid" }).success).toBe(false);
  });

  it("normalizes promotion codes and restricts their level length", () => {
    expect(createPromotionSchema.parse({ name: "Informatique L1", code: "info-l1", level: "L1" }).code).toBe("INFO-L1");
    expect(createPromotionSchema.safeParse({ name: "A", code: "INFO", level: "12345678901" }).success).toBe(false);
  });
});
