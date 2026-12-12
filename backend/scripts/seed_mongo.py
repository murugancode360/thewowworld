import os
import sys
import json
import subprocess

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_DIR = os.path.dirname(BACKEND_DIR)
sys.path.insert(0, BACKEND_DIR)

from pymongo import UpdateOne
from app.db.mongodb import get_sync_db
from app.models.collections import (
    ATTRACTIONS_COLLECTION,
    GLOBAL_SPOTS_COLLECTION,
    PACKAGES_COLLECTION,
)

NODE_EXTRACTOR = r"""
const fs = require('fs');
const path = require('path');

function extractBracketed(source, marker, openCh, closeCh) {
  const idx = source.indexOf(marker);
  if (idx === -1) throw new Error('Marker not found: ' + marker);
  const slice = source.substring(idx + marker.length);
  let depth = 0, end = 0, inStr = null, escaped = false;
  for (let i = 0; i < slice.length; i++) {
    const ch = slice[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\' && inStr) { escaped = true; continue; }
    if (inStr) { if (ch === inStr) inStr = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  return eval('(' + slice.substring(0, end) + ')');
}

const dubaiSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/dubaiThings.ts'), 'utf8');
const dubai = extractBracketed(dubaiSrc, 'export const DUBAI_99_THINGS: DubaiPlace[] = ', '[', ']');

const planSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/plan-trip/page.tsx'), 'utf8');
const globalSpots = extractBracketed(planSrc, 'const PEAK_TOURISM_SPOTS: PeakTourismSpot[] = ', '[', ']');

const pkgSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/explore/[id]/page.tsx'), 'utf8');
const pkgMap = extractBracketed(pkgSrc, 'const packagesData: Record<string, any> = ', '{', '}');

console.log(JSON.stringify({
  dubai,
  globalSpots,
  packages: Object.values(pkgMap),
}));
"""


def seed():
    proc = subprocess.run(
        ["node", "-e", NODE_EXTRACTOR],
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    payload = json.loads(proc.stdout)

    db = get_sync_db()

    dubai_ops = [UpdateOne({"id": doc["id"]}, {"$set": doc}, upsert=True) for doc in payload["dubai"]]
    global_ops = [UpdateOne({"id": doc["id"]}, {"$set": doc}, upsert=True) for doc in payload["globalSpots"]]
    pkg_ops = [UpdateOne({"id": doc["id"]}, {"$set": doc}, upsert=True) for doc in payload["packages"]]

    if dubai_ops:
        db[ATTRACTIONS_COLLECTION].bulk_write(dubai_ops)
    if global_ops:
        db[GLOBAL_SPOTS_COLLECTION].bulk_write(global_ops)
    if pkg_ops:
        db[PACKAGES_COLLECTION].bulk_write(pkg_ops)

    print(
        f"Seeded wowworld MongoDB: "
        f"{len(dubai_ops)} dubai_attractions, "
        f"{len(global_ops)} global_spots, "
        f"{len(pkg_ops)} packages."
    )


if __name__ == "__main__":
    seed()
