import { describe, expect, it } from "vitest";
import { validateTimetableImage } from "@/features/timetable/image-validation";

function pngHeader(width: number, height: number) {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  new DataView(bytes.buffer).setUint32(16, width);
  new DataView(bytes.buffer).setUint32(20, height);
  return bytes;
}

describe("validateTimetableImage", () => {
  it("accepts a real PNG signature with A4-landscape dimensions", () => {
    expect(validateTimetableImage(pngHeader(2970, 2100))).toMatchObject({
      mimeType: "image/png",
      width: 2970,
      height: 2100,
      extension: "png",
    });
  });

  it("accepts JPEG dimensions and rejects portrait, low-resolution, or spoofed images", () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
      0xff, 0xc0, 0x00, 0x0b, 0x08, 0x08, 0x34, 0x0b, 0xa8, 0x03, 0x01, 0x11, 0x00,
    ]);

    expect(validateTimetableImage(jpeg)).toMatchObject({
      mimeType: "image/jpeg",
      width: 2984,
      height: 2100,
      extension: "jpg",
    });
    expect(validateTimetableImage(pngHeader(2100, 2970))).toBeNull();
    expect(validateTimetableImage(pngHeader(900, 636))).toBeNull();
    expect(validateTimetableImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
  });
});
