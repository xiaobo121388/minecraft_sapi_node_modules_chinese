import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const sourceDir = path.join(process.env.TEMP || process.env.TMP || rootDir, 'sapi-projectxero-translated');
const minecraftDir = path.join(rootDir, 'node_modules', '@minecraft');

const moduleMap = new Map([
  ['common', 'common'],
  ['server', 'server'],
  ['server-admin', 'server-admin'],
  ['server-gametest', 'server-gametest'],
  ['server-graphics', 'server-graphics'],
  ['server-net', 'server-net'],
  ['server-ui', 'server-ui'],
  ['debug-utilities', 'debug-utilities'],
  ['diagnostics', 'diagnostics'],
  ['math', 'math'],
  ['server-editor', 'server-editor'],
]);

const versions = readProjectXeroVersions();
const originalServerGraphics = fs.readFileSync(path.join(minecraftDir, 'server-graphics', 'index.d.ts'), 'utf8');

for (const [sourceName, packageName] of moduleMap) {
  const sourceFile = path.join(sourceDir, `${sourceName}.d.ts`);
  if (!fs.existsSync(sourceFile)) {
    throw new Error(`Missing ProjectXero declaration: ${sourceFile}`);
  }

  const packageDir = path.join(minecraftDir, packageName);
  fs.mkdirSync(packageDir, { recursive: true });

  let content = fs.readFileSync(sourceFile, 'utf8');
  if (sourceName === 'server-graphics') {
    content = `${content.trimEnd()}\n\n${buildServerGraphicsCompatibilityBlock(originalServerGraphics)}\n`;
  }

  fs.writeFileSync(path.join(packageDir, 'index.d.ts'), normalizeLineEndings(content), 'utf8');
  ensurePackageJson(packageDir, `@minecraft/${packageName}`, versions[`@minecraft/${packageName}`]);
}

const nestedServerDir = path.join(minecraftDir, 'server-gametest', 'node_modules', '@minecraft', 'server');
if (fs.existsSync(nestedServerDir)) {
  fs.writeFileSync(
    path.join(nestedServerDir, 'index.d.ts'),
    normalizeLineEndings(fs.readFileSync(path.join(sourceDir, 'server.d.ts'), 'utf8')),
    'utf8',
  );
  ensurePackageJson(nestedServerDir, '@minecraft/server', versions['@minecraft/server']);
}

console.log(`Imported ProjectXero translated declarations from ${sourceDir}`);

function readProjectXeroVersions() {
  const packageJsonPath = path.join(sourceDir, 'package.json');
  if (!fs.existsSync(packageJsonPath)) return {};
  const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  return parsed.dependencies || {};
}

function ensurePackageJson(packageDir, name, version = '0.0.0') {
  const packageJsonPath = path.join(packageDir, 'package.json');
  const existing = fs.existsSync(packageJsonPath)
    ? JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))
    : {};

  const next = {
    ...existing,
    name,
    version: existing.version || version,
    types: existing.types || 'index.d.ts',
  };

  fs.writeFileSync(packageJsonPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
}

function buildServerGraphicsCompatibilityBlock(originalContent) {
  const match = originalContent.match(/\/\*\*\s*\r?\n \* Used to affect atmospheric scattering for Vibrant Visuals[\s\S]*?export const atmosphere: Atmospherics;\s*$/);
  if (!match) {
    throw new Error('Unable to find local server-graphics Atmospherics compatibility block.');
  }

  return match[0]
    .replaceAll('minecraftserver.BiomeType', 'BiomeType')
    .replaceAll('minecraftserver.RGB', 'RGB')
    .replaceAll('minecraftcommon.EngineError', 'EngineError')
    .replaceAll('minecraftcommon.InvalidArgumentError', 'InvalidArgumentError')
    .replace(
      '/**\n * Used to affect atmospheric scattering for Vibrant Visuals\n */',
      '/**\n * 兼容本地 1.0.0-beta 补全：用于影响 Vibrant Visuals 的大气散射。\n */',
    );
}

function normalizeLineEndings(content) {
  return content.replace(/\r\n?/g, '\n');
}
