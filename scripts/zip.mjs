// @ts-check
/**
 * A minimal zip writer (deflate, no dependencies) for the new tab extension download.
 * Workers Builds' image has no `zip` binary, so `pnpm build` zips with Node instead.
 */
import { crc32, deflateRawSync } from "node:zlib";

/** @typedef {{ name: string; data: Uint8Array }} ZipEntry */

/**
 * MS-DOS date/time fields for `date` (zip has no time zone; local time, 2-second steps).
 * @param {Date} date
 */
function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

/**
 * Build a zip archive from `entries` (file paths use "/"; directories are implied).
 * @param {ZipEntry[]} entries
 * @param {Date} [modified] timestamp stored for every entry
 * @returns {Buffer}
 */
export function createZip(entries, modified = new Date()) {
  const { time, day } = dosDateTime(modified);
  const local = [];
  const central = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const fileName = Buffer.from(name, "utf8");
    const compressed = deflateRawSync(data, { level: 9 });
    // Store small files as-is when deflate doesn't help.
    const stored = compressed.length >= data.length;
    const body = stored ? Buffer.from(data) : compressed;
    const method = stored ? 0 : 8;
    const crc = crc32(data);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); // local file header
    header.writeUInt16LE(20, 4); // version needed
    header.writeUInt16LE(0x0800, 6); // UTF-8 names
    header.writeUInt16LE(method, 8);
    header.writeUInt16LE(time, 10);
    header.writeUInt16LE(day, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(body.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(fileName.length, 26);
    header.writeUInt16LE(0, 28); // extra length
    local.push(header, fileName, body);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); // central directory header
    entry.writeUInt16LE(0x031e, 4); // made by: Unix, zip 3.0
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(method, 10);
    entry.writeUInt16LE(time, 12);
    entry.writeUInt16LE(day, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(body.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(fileName.length, 28);
    // extra, comment, disk number, internal attributes: 0
    entry.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attributes: -rw-r--r--
    entry.writeUInt32LE(offset, 42);
    central.push(entry, fileName);

    offset += header.length + fileName.length + body.length;
  }

  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // end of central directory
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}
