// Headlessly repair an Axure .rp into a clean one-page blank template by pruning
// orphan sitemap nodes from the DesignDocument record (no GUI, no Axure process).
// Usage: node tools/clean-blank.mjs <in.rp> <out.rp> [keepPageName]
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { readRecords, encodeRecord, replaceRecord } from '../engine/scripts/rp-records.mjs';
import { parsePayload, encodePayload, field } from '../engine/scripts/parse-payload.mjs';
import { readRp } from '../engine/scripts/rp-read.mjs';

const [,, inPath, outPath, keepName = 'Page 1'] = process.argv;
const file = readFileSync(inPath);
const records = readRecords(file);
const doc = records.find(r => r.className === 'Axure:DesignDocument');
if (!doc) throw new Error('No Axure:DesignDocument record');
const g = parsePayload(doc);
const docRoot = g.objects.get(g.roots.find(n => n.tag === 0xf)?.value);
if (!docRoot) throw new Error('DesignDocument root missing');

// guidIndex -> package name (from PackageInfos table)
const guidName = new Map();
for (const item of field(docRoot.body, 'PackageInfos')?.items ?? []) {
  const info = g.objects.get(item.value);
  const pid = field(info?.body ?? {}, 'package-id');
  if (pid?.tag !== 0x13) continue;
  const name = field(info.body, 'package-name')?.text;
  guidName.set(pid.values[1], name);
}

const mapNode = g.objects.get(field(docRoot.body, 'sitemap')?.value);
const nodeTable = field(mapNode?.body ?? {}, 'node-table');
const tree = g.objects.get(field(mapNode?.body ?? {}, 'tree')?.value);
const children = field(tree?.body ?? {}, 'children');
if (!children?.items) throw new Error('sitemap tree children missing');

const nameOfChild = (childId) => {
  const entry = nodeTable?.entries?.find(([k]) => k.value === childId);
  const v = entry?.[1];
  if (v?.tag === 0x13) return guidName.get(v.values[1]);
  return null; // folder or unknown
};

const before = children.items.length;
const kept = children.items.filter(item => nameOfChild(item.value) === keepName);
if (kept.length !== 1) throw new Error(`Expected exactly one "${keepName}" top-level page, found ${kept.length} (top-level children=${before})`);
children.items = kept;

// Also prune orphan Axure:Page PackageInfos (keep the kept page + all non-page configs),
// so the native builder's first-page GUID allocation is not confused by leftover metadata.
const pkgInfos = field(docRoot.body, 'PackageInfos');
if (pkgInfos?.items) {
  const beforePI = pkgInfos.items.length;
  pkgInfos.items = pkgInfos.items.filter(item => {
    const info = g.objects.get(item.value);
    const pid = field(info?.body ?? {}, 'package-id');
    if (pid?.tag !== 0x13) return true;
    const kind = doc.strings[pid.values[0] - 1];
    const name = field(info.body, 'package-name')?.text;
    return kind !== 'Axure:Page' || name === keepName;
  });
  console.error(`PackageInfos pruned ${beforePI} -> ${pkgInfos.items.length}`);
}

const newPayload = encodePayload(g.roots);
const newRaw = encodeRecord(doc, doc.strings, newPayload);
const newFile = replaceRecord(file, doc, newRaw);
copyFileSync(inPath, inPath + '.bak');
writeFileSync(outPath, newFile);

const rp = readRp(newFile, { path: outPath });
console.log(JSON.stringify({
  out: outPath,
  topLevelChildrenBefore: before,
  kept: kept.length,
  pages: rp.sitemap.pages.map(p => p.name),
  counts: rp.counts,
  problems: rp.problems?.length ?? rp.counts?.problems ?? 0,
}, null, 2));
