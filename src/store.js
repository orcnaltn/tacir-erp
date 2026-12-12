'use strict';
// The only part of tacir-erp that touches the disk. Everything else is pure functions on plain objects.
// Data lives as readable JSON files in one folder you choose, so you can back it up, diff it or leave any time.
// Writes go to a temporary file first and are then renamed, so a crash never leaves half a file.

const fs = require('node:fs');
const path = require('node:path');
const { TacirError } = require('./errors');

function openStore(dir) {
  if (!dir) throw new TacirError('STORE_DIR_MISSING', 'Data folder is missing.');
  const file = name => {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new TacirError('STORE_NAME_INVALID', `"${name}" is not a valid store name.`);
    return path.join(dir, `${name}.json`);
  };
  return {
    dir,
    read(name, fallback) {
      let raw;
      try { raw = fs.readFileSync(file(name), 'utf8'); }
      catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
      try { return JSON.parse(raw); }
      catch (e) { throw new TacirError('STORE_CORRUPT', `${file(name)} is not valid JSON: ${e.message}`); }
    },
    write(name, data) {
      fs.mkdirSync(dir, { recursive: true });
      const target = file(name);
      const tmp = `${target}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
      fs.renameSync(tmp, target);
      return target;
    }
  };
}

module.exports = { openStore };
