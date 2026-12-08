import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createZip } from "../scripts/zip.mjs";

/** Read a zip back through its central directory (enough to check what createZip writes). */
function readZip(zip: Buffer): Map<string, Buffer> {
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  const out = new Map<string, Buffer>();
  for (let i = 0; i < count; i++) {
    expect(zip.readUInt32LE(at)).toBe(0x02014b50);
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const offset = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    const dataStart = offset + 30 + zip.readUInt16LE(offset + 26) + zip.readUInt16LE(offset + 28);
    const body = zip.subarray(dataStart, dataStart + size);
    out.set(name, method === 8 ? inflateRawSync(body) : Buffer.from(body));
    at += 46 + nameLength;
  }
  return out;
}

describe("createZip", () => {
  it("round-trips files, deflated or stored", () => {
    const big = Buffer.from("new tab ".repeat(500));
    const tiny = Buffer.from("x");
    const files = readZip(createZip([
      { name: "manifest.json", data: big },
      { name: "icons/icon-16.png", data: tiny },
    ]));
    expect([...files.keys()]).toEqual(["manifest.json", "icons/icon-16.png"]);
    expect(files.get("manifest.json")?.equals(big)).toBe(true);
    expect(files.get("icons/icon-16.png")?.equals(tiny)).toBe(true);
  });

  it("writes an empty archive", () => {
    expect(readZip(createZip([])).size).toBe(0);
  });
});
