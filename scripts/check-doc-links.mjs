import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const rootDocuments = ['README.md', 'PRODUCT.md', 'DESIGN.md'].map((file) => resolve(root, file));
const requiredMetadata = [
  /^Specification status:/m,
  /^Implementation status:/m,
  /^Last reviewed:/m,
  /^Release authority:/m,
  /^## Delivery Traceability$/m
];

/** @param {string} directory */
function findMarkdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);

    if (entry.isDirectory()) {
      return entry.name === 'history' ? [] : findMarkdownFiles(path);
    }

    return extname(entry.name) === '.md' ? [path] : [];
  });
}

/** @param {string} value */
function toAnchor(value) {
  return value
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/** @param {string} file */
function anchorsFor(file) {
  return new Set(
    readFileSync(file, 'utf8')
      .match(/^#{1,6}\s+(.+)$/gm)
      ?.map((heading) => toAnchor(heading.replace(/^#{1,6}\s+/, ''))) ?? []
  );
}

const documents = [...rootDocuments, ...findMarkdownFiles(resolve(root, 'docs'))];
const errors = [];
let linksChecked = 0;

for (const file of documents) {
  const content = readFileSync(file, 'utf8');
  const displayPath = relative(root, file);

  for (const metadata of requiredMetadata) {
    if (!metadata.test(content)) {
      errors.push(`${displayPath}: missing required document metadata`);
      break;
    }
  }

  for (const match of content.matchAll(/!?\[[^\]]*\]\(([^)\n]+)\)/g)) {
    const destination = match[1].trim().replace(/^<|>$/g, '').split(/\s+/, 1)[0];

    if (!destination || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(destination)) {
      continue;
    }

    const [encodedPath, encodedAnchor = ''] = destination.split('#', 2);
    const target = resolve(dirname(file), decodeURIComponent(encodedPath || '.'));
    linksChecked += 1;

    if (!existsSync(target)) {
      errors.push(`${displayPath}: missing local link target ${destination}`);
      continue;
    }

    if (encodedAnchor) {
      const anchor = decodeURIComponent(encodedAnchor);
      if (!statSync(target).isFile() || !anchorsFor(target).has(anchor)) {
        errors.push(`${displayPath}: missing anchor #${anchor} in ${relative(root, target)}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `Validated ${documents.length} active documents and ${linksChecked} local Markdown links; docs/history is intentionally excluded.`
  );
}
