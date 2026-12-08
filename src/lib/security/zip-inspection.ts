import "server-only";
import { inflateRawSync } from "node:zlib";
import { ZIP_LIMITS } from "@/lib/security/zip-validation";

const MAX_CENTRAL_DIRECTORY = 2_000_000;

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function fail(message: string): never { throw new Error(message); }

/** Inspects archive structure and fully decompresses each allowed entry under strict limits. */
export function inspectZipArchive(input: Uint8Array): void {
  const zip = Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  if (zip.length < 22 || zip.length > ZIP_LIMITS.MAX_ARCHIVE_SIZE) fail("Taille ZIP invalide.");
  const first = zip.readUInt32LE(0);
  if (first !== 0x04034b50 && first !== 0x06054b50) fail("Signature ZIP invalide.");

  let eocd = -1;
  const start = Math.max(0, zip.length - 65_557);
  for (let i = zip.length - 22; i >= start; i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0 || eocd + 22 > zip.length) fail("Archive ZIP incomplète.");
  const disk = zip.readUInt16LE(eocd + 4);
  const centralDisk = zip.readUInt16LE(eocd + 6);
  const entriesOnDisk = zip.readUInt16LE(eocd + 8);
  const entries = zip.readUInt16LE(eocd + 10);
  const centralSize = zip.readUInt32LE(eocd + 12);
  const centralOffset = zip.readUInt32LE(eocd + 16);
  const commentLength = zip.readUInt16LE(eocd + 20);
  if (disk || centralDisk || entriesOnDisk !== entries) fail("Archives ZIP multi-disques interdites.");
  if (entries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) fail("ZIP64 non pris en charge.");
  if (!entries || entries > ZIP_LIMITS.MAX_ENTRIES || centralSize > MAX_CENTRAL_DIRECTORY) fail("Nombre ou index d’entrées invalide.");
  if (eocd + 22 + commentLength !== zip.length || centralOffset + centralSize !== eocd) fail("Index ZIP incohérent.");

  let cursor = centralOffset;
  let totalUncompressed = 0;
  for (let index = 0; index < entries; index++) {
    if (cursor + 46 > eocd || zip.readUInt32LE(cursor) !== 0x02014b50) fail("Entrée ZIP invalide.");
    const flags = zip.readUInt16LE(cursor + 8);
    const method = zip.readUInt16LE(cursor + 10);
    const expectedCrc = zip.readUInt32LE(cursor + 16);
    const compressedSize = zip.readUInt32LE(cursor + 20);
    const uncompressedSize = zip.readUInt32LE(cursor + 24);
    const nameLength = zip.readUInt16LE(cursor + 28);
    const extraLength = zip.readUInt16LE(cursor + 30);
    const commentBytes = zip.readUInt16LE(cursor + 32);
    const diskStart = zip.readUInt16LE(cursor + 34);
    const externalAttributes = zip.readUInt32LE(cursor + 38);
    const localOffset = zip.readUInt32LE(cursor + 42);
    const end = cursor + 46 + nameLength + extraLength + commentBytes;
    if (end > eocd || diskStart !== 0 || uncompressedSize === 0xffffffff || compressedSize === 0xffffffff || localOffset === 0xffffffff) fail("Métadonnées ZIP non prises en charge.");
    if (flags & 1 || flags & 0x40) fail("Les archives chiffrées sont interdites.");
    if (flags & ~0x080e) fail("Options ZIP non prises en charge.");

    const name = new TextDecoder("utf-8", { fatal: true }).decode(zip.subarray(cursor + 46, cursor + 46 + nameLength));
    const normalized = name.replace(/\\/g, "/");
    const segments = normalized.split("/");
    if (!name || normalized.startsWith("/") || /^[a-z]:/i.test(normalized) || segments.some((part) => part === ".." || part === ".")) fail("Chemin dangereux dans l’archive.");
    if (segments.length > ZIP_LIMITS.MAX_DEPTH + 1) fail("Dossiers trop imbriqués.");
    const isDirectory = normalized.endsWith("/");
    const mode = externalAttributes >>> 16;
    if ((mode & 0xf000) === 0xa000) fail("Les liens symboliques sont interdits.");
    const extension = normalized.split("/").at(-1)?.toLowerCase().match(/\.[^.]+$/)?.[0] ?? "";
    if (!isDirectory && (ZIP_LIMITS.FORBIDDEN_EXTENSIONS.some((ext) => ext === extension) || extension === ".zip")) fail("Archive contenant un type de fichier interdit.");
    if (!isDirectory && !ZIP_LIMITS.ALLOWED_EXTENSIONS.some((ext) => ext === extension)) fail("Type de fichier non autorisé dans l’archive.");
    if (uncompressedSize > ZIP_LIMITS.MAX_EXTRACTED_PER_FILE) fail("Un fichier dépasse la taille décompressée autorisée.");
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > ZIP_LIMITS.MAX_EXTRACTED_TOTAL) fail("Taille décompressée totale excessive.");

    if (!isDirectory) {
      if (localOffset + 30 > centralOffset || zip.readUInt32LE(localOffset) !== 0x04034b50) fail("En-tête local ZIP invalide.");
      const localNameLength = zip.readUInt16LE(localOffset + 26);
      const localExtraLength = zip.readUInt16LE(localOffset + 28);
      const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
      const dataEnd = dataOffset + compressedSize;
      if (dataEnd > centralOffset || dataEnd < dataOffset) fail("Données ZIP hors limites.");
      const localName = new TextDecoder("utf-8", { fatal: true }).decode(zip.subarray(localOffset + 30, localOffset + 30 + localNameLength));
      if (localName !== name) fail("Nom d’entrée incohérent.");
      const compressed = zip.subarray(dataOffset, dataEnd);
      let contents: Buffer;
      try {
        if (method === 0) contents = Buffer.from(compressed);
        else if (method === 8) contents = inflateRawSync(compressed, { maxOutputLength: ZIP_LIMITS.MAX_EXTRACTED_PER_FILE });
        else fail("Méthode de compression non prise en charge.");
      } catch { fail("Entrée compressée invalide ou dépassement de limite."); }
      if (contents.length !== uncompressedSize || crc32(contents) !== expectedCrc) fail("Taille ou contrôle CRC invalide.");
      if (uncompressedSize > 1_048_576 && uncompressedSize / Math.max(compressedSize, 1) > 100) fail("Ratio de compression excessif.");
      const signature = contents.subarray(0, 4).toString("hex");
      if (contents.subarray(0, 2).toString("ascii") === "MZ" || signature === "7f454c46" || ["feedface", "cefaedfe", "feedfacf", "cffaedfe", "cafebabe"].includes(signature) || contents.subarray(0, 2).toString("ascii") === "#!") fail("Contenu exécutable interdit.");
    }
    cursor = end;
  }
  if (cursor !== centralOffset + centralSize) fail("Répertoire central ZIP incohérent.");
}
