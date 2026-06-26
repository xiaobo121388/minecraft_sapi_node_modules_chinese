import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const rootDir = process.cwd();
const minecraftDir = path.join(rootDir, 'node_modules', '@minecraft');
const tempToolsDir = path.join(process.env.TEMP || process.env.TMP || rootDir, 'sapi-translate-tools', 'node_modules');
const require = createRequire(import.meta.url);

const mode = process.argv.includes('--apply') ? 'apply' : 'dry-run';
const cachePath = path.join(rootDir, 'tools', '.translation-cache.json');
const cache = readJson(cachePath, {});
const stats = {
  files: 0,
  changedFiles: 0,
  segments: 0,
  translated: 0,
  batches: 0,
  cached: 0,
  skipped: 0,
};
const pendingTranslations = new Map();
let collectOnly = false;

const termFixes = [
  [/此功能/g, '此函数'],
  [/该功能/g, '该函数'],
  [/功能无法/g, '函数无法'],
  [/功能可以/g, '函数可以'],
  [/功能将/g, '函数将'],
  [/功能会/g, '函数会'],
  [/功能返回/g, '函数返回'],
  [/早期执行模式/g, '早执行模式'],
  [/脚本API/g, '脚本 API'],
  [/可脚本化的API/g, '可脚本化的 API'],
  [/维度度+/g, '维度'],
  [/世界就绪/g, '世界就绪'],
  [/只读模式/g, '只读模式'],
  [/游戏内/g, '游戏内'],
  [/红石/g, '红石'],
  [/方块/g, '方块'],
  [/块体/g, '方块'],
  [/实体/g, '实体'],
  [/物品堆叠/g, '物品堆'],
  [/库存/g, '物品栏'],
  [/维/g, '维度'],
  [/尺寸/g, '维度'],
  [/结构体/g, '结构'],
  [/清单详细信息/g, '清单详细信息'],
  [/脚本 API/g, '脚本 API'],
  [/Tick/g, '刻'],
  [/ticks/g, '刻'],
  [/Ticks/g, '刻'],
  [/tick/g, '刻'],
];

const exactTranslations = new Map([
  ['Type definitions for Minecraft Bedrock Edition script APIs', 'Minecraft 基岩版脚本 API 的类型定义'],
  ['Project: QZX000QZX', '项目：QZX000QZX'],
  ['Definitions by: Jake Shirley QZX000QZX', '定义贡献者：Jake Shirley QZX000QZX'],
  ['Manifest Details', '清单详细信息'],
  ['This function can throw errors.', '此函数可能会抛出错误。'],
  ["This function can't be called in read-only mode.", '此函数无法在只读模式下调用。'],
  ['This function cannot be called in read-only mode.', '此函数无法在只读模式下调用。'],
  ['This property can be read in early-execution mode.', '此属性可在早执行模式下读取。'],
  ['This property can be read in early execution mode.', '此属性可在早执行模式下读取。'],
  ['This function can be called in early-execution mode.', '此函数可在早执行模式下调用。'],
  ['This function can be called in early execution mode.', '此函数可在早执行模式下调用。'],
  ['This property can be read in world-ready mode.', '此属性可在世界就绪后读取。'],
  ['This function can be called in world-ready mode.', '此函数可在世界就绪后调用。'],
  ['Callback function to execute.', '要执行的回调函数。'],
  ['Testing callback function to execute.', '要执行的测试回调函数。'],
  ['Error message summarizing the failure condition.', '概述失败条件的错误消息。'],
  ['Returns true if the action is successful.', '如果操作成功，则返回 true。'],
  ['Returns true if successful.', '如果成功，则返回 true。'],
  ['The x component of this vector.', '此向量的 x 分量。'],
  ['The y component of this vector.', '此向量的 y 分量。'],
  ['The z component of this vector.', '此向量的 z 分量。'],
  ['All possible MinecraftBlockTypes', '所有可能的 MinecraftBlockTypes。'],
  ['All possible MinecraftItemTypes', '所有可能的 MinecraftItemTypes。'],
  ['All possible MinecraftEntityTypes', '所有可能的 MinecraftEntityTypes。'],
  ['All possible MinecraftBiomeTypes', '所有可能的 MinecraftBiomeTypes。'],
  ['All possible MinecraftEffectTypes', '所有可能的 MinecraftEffectTypes。'],
  ['All possible MinecraftEnchantmentTypes', '所有可能的 MinecraftEnchantmentTypes。'],
  ['Union type equivalent of the MinecraftBlockTypes enum.', '等同于 MinecraftBlockTypes 枚举的联合类型。'],
  ['Union type equivalent of the MinecraftItemTypes enum.', '等同于 MinecraftItemTypes 枚举的联合类型。'],
  ['Union type equivalent of the MinecraftEntityTypes enum.', '等同于 MinecraftEntityTypes 枚举的联合类型。'],
  ['Union type equivalent of the MinecraftBiomeTypes enum.', '等同于 MinecraftBiomeTypes 枚举的联合类型。'],
  ['Union type equivalent of the MinecraftEffectTypes enum.', '等同于 MinecraftEffectTypes 枚举的联合类型。'],
  ['Union type equivalent of the MinecraftEnchantmentTypes enum.', '等同于 MinecraftEnchantmentTypes 枚举的联合类型。'],
]);

let translate = null;
if (mode === 'apply') {
  try {
    ({ translate } = require(path.join(tempToolsDir, 'bing-translate-api')));
  } catch (error) {
    console.error(`Unable to load bing-translate-api from ${tempToolsDir}.`);
    console.error('Install it with: npm install --prefix "%TEMP%\\sapi-translate-tools" bing-translate-api');
    throw error;
  }
}

const files = listFiles(minecraftDir).filter((file) => file.endsWith('.d.ts') || file.endsWith('README.md'));

if (mode === 'apply') {
  collectOnly = true;
  for (const file of files) {
    const before = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.d.ts')) {
      await processDtsFile(before);
    } else {
      await processMarkdownFile(before);
    }
  }
  collectOnly = false;
  await batchTranslatePending();
}

for (const file of files) {
  stats.files++;
  const before = fs.readFileSync(file, 'utf8');
  const after = file.endsWith('.d.ts') ? await processDtsFile(before) : await processMarkdownFile(before);
  if (after !== before) {
    stats.changedFiles++;
    if (mode === 'apply') {
      fs.writeFileSync(file, after, 'utf8');
    }
  }
}

if (mode === 'apply') {
  fs.writeFileSync(cachePath, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
}

console.log(JSON.stringify(stats, null, 2));
console.log(mode === 'apply' ? 'Applied translations.' : 'Dry run only. Use --apply to write files.');

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFiles(fullPath));
    } else {
      out.push(fullPath);
    }
  }
  return out;
}

async function processDtsFile(text) {
  text = await replaceAsync(text, /\/\*\*[\s\S]*?\*\//g, async (comment) => translateJSDoc(comment));
  text = await replaceAsync(text, /^([ \t]*)\/\/(.*)$/gm, async (line, indent, body) => {
    const trimmed = body.trim();
    if (!trimmed || trimmed.startsWith('@ts-') || trimmed.startsWith('tslint:') || trimmed.startsWith('eslint')) {
      return line;
    }
    const translated = await translateNaturalText(trimmed);
    return `${indent}// ${translated}`;
  });
  return text;
}

async function processMarkdownFile(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let inFence = false;
  let paragraph = [];

  async function flushParagraph() {
    if (paragraph.length === 0) return;
    const text = paragraph.map((line) => line.trim()).join(' ');
    const translated = await translateNaturalText(text);
    out.push(translated);
    paragraph = [];
  }

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      await flushParagraph();
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence || !line.trim()) {
      await flushParagraph();
      out.push(line);
      continue;
    }
    if (/^\s*#/.test(line)) {
      await flushParagraph();
      const match = line.match(/^(\s*#+\s*)(.*)$/);
      if (match) {
        out.push(`${match[1]}${await translateNaturalText(match[2])}`);
      } else {
        out.push(line);
      }
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      await flushParagraph();
      const match = line.match(/^(\s*[-*]\s+)(.*)$/);
      out.push(`${match[1]}${await translateNaturalText(match[2])}`);
      continue;
    }
    paragraph.push(line);
  }
  await flushParagraph();
  return out.join('\n');
}

async function translateJSDoc(comment) {
  const lines = comment.split(/\r?\n/);
  if (lines.length <= 2) return comment;

  const out = [lines[0]];
  let paragraph = [];
  let inFence = false;

  async function flushParagraph() {
    if (paragraph.length === 0) return;
    const basePrefix = paragraph[0].prefix;
    const rawBodies = paragraph.map((item) => item.body);
    const translatedLines = await translateParagraphBodies(rawBodies);
    for (const translatedLine of translatedLines) {
      out.push(`${basePrefix}${translatedLine}`);
    }
    paragraph = [];
  }

  for (let i = 1; i < lines.length - 1; i++) {
    const line = lines[i];
    const parsed = parseJSDocLine(line);
    if (!parsed) {
      await flushParagraph();
      out.push(line);
      continue;
    }

    const { prefix, body } = parsed;
    if (/^```/.test(body.trim())) {
      await flushParagraph();
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence || !body.trim()) {
      await flushParagraph();
      out.push(line);
      continue;
    }
    if (body.trim().startsWith('@')) {
      await flushParagraph();
      out.push(`${prefix}${await translateTagLine(body)}`);
      continue;
    }

    paragraph.push({ prefix, body });
  }

  await flushParagraph();
  out.push(lines[lines.length - 1]);
  return out.join('\n');
}

function parseJSDocLine(line) {
  const match = line.match(/^(\s*\*\s?)(.*)$/);
  if (!match) return null;
  return { prefix: match[1], body: match[2] };
}

async function translateTagLine(body) {
  const trimmed = body.trim();
  const match = trimmed.match(/^(@[A-Za-z][\w-]*)(.*)$/);
  if (!match) return body;

  const tag = match[1];
  const rest = match[2] || '';
  if (!rest.trim()) return body;

  if (tag === '@param') {
    const paramMatch = rest.match(/^(\s+\S+)(\s+.+)$/);
    if (!paramMatch) return body;
    return `${tag}${paramMatch[1]} ${await translateNaturalText(paramMatch[2].trim())}`;
  }
  if (tag === '@example') {
    return body;
  }

  return `${tag} ${await translateNaturalText(rest.trim())}`;
}

async function translateParagraphBodies(bodies) {
  const first = bodies[0];
  const bulletMatch = first.match(/^(\s*(?:[-*]|\d+\.)\s+)(.*)$/);
  if (bulletMatch) {
    const continuation = bodies.slice(1).map((line) => line.trim()).join(' ');
    const text = [bulletMatch[2].trim(), continuation].filter(Boolean).join(' ');
    return [`${bulletMatch[1]}${await translateNaturalText(text)}`];
  }

  const leading = first.match(/^(\s*)/)[1] || '';
  const text = bodies.map((line) => line.trim()).join(' ');
  return [`${leading}${await translateNaturalText(text)}`];
}

async function translateNaturalText(source) {
  const normalized = source.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    stats.skipped++;
    return source;
  }
  if (/[一-龥]/.test(normalized)) {
    stats.skipped++;
    return source;
  }
  if (!/[A-Za-z]/.test(normalized)) {
    stats.skipped++;
    return source;
  }

  stats.segments++;
  const { protectedText, placeholders } = protectText(normalized);
  const exact = exactTranslations.get(protectedText);
  if (exact) {
    return restoreText(applyTermFixes(exact), placeholders);
  }

  const key = sha1(protectedText);
  if (cache[key]?.source === protectedText) {
    stats.cached++;
    return restoreText(applyTermFixes(cache[key].target), placeholders);
  }

  if (collectOnly) {
    pendingTranslations.set(key, protectedText);
    return source;
  }

  if (mode !== 'apply') {
    return source;
  }

  const translated = await translateWithRetry(protectedText);
  const cleaned = applyTermFixes(cleanTranslation(translated));
  cache[key] = { source: protectedText, target: cleaned };
  stats.translated++;
  return restoreText(cleaned, placeholders);
}

async function batchTranslatePending() {
  const entries = [...pendingTranslations.entries()].filter(([key, source]) => cache[key]?.source !== source);
  const groups = [];
  let current = [];
  let currentLength = 0;

  for (const entry of entries) {
    const length = entry[1].length + 24;
    if (current.length > 0 && (current.length >= 25 || currentLength + length > 4500)) {
      groups.push(current);
      current = [];
      currentLength = 0;
    }
    current.push(entry);
    currentLength += length;
  }
  if (current.length > 0) groups.push(current);

  for (const group of groups) {
    await translateBatch(group);
    stats.batches++;
    await delay(220);
    if (stats.batches % 5 === 0) {
      fs.writeFileSync(cachePath, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
      console.log(`Translated ${stats.translated}/${entries.length} segments in ${stats.batches}/${groups.length} batches...`);
    }
  }
}

async function translateBatch(group) {
  const marker = (index) => `QZXSEG${String(index).padStart(4, '0')}QZX`;
  const request = group.map(([, source], index) => `${marker(index)} ${source}`).join('\n');
  const translated = normalizeBatchMarkers(cleanTranslation(await translateSingleWithRetry(request)));
  const parts = new Map();
  const regex = /QZXSEG(\d{4})QZX\s*([\s\S]*?)(?=QZXSEG\d{4}QZX|$)/g;
  let match;
  while ((match = regex.exec(translated))) {
    parts.set(Number(match[1]), match[2].trim());
  }

  if (parts.size !== group.length) {
    for (let i = 0; i < group.length; i++) {
      const [key, source] = group[i];
      const cleaned = applyTermFixes(cleanTranslation(await translateWithRetry(source)));
      cache[key] = { source, target: cleaned };
      stats.translated++;
    }
    return;
  }

  for (let i = 0; i < group.length; i++) {
    const [key, source] = group[i];
    const cleaned = applyTermFixes(cleanTranslation(parts.get(i)));
    cache[key] = { source, target: cleaned };
    stats.translated++;
  }
}

function protectText(text) {
  const placeholders = [];
  let protectedText = text;

  function protect(regex) {
    protectedText = protectedText.replace(regex, (match) => {
      const token = `QZX${String(placeholders.length).padStart(4, '0')}QZX`;
      placeholders.push(match);
      return token;
    });
  }

  protect(/```[\s\S]*?```/g);
  protect(/`[^`]+`/g);
  protect(/\{@link[^}]+\}/g);
  protect(/https?:\/\/\S+/g);
  protect(/@[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_.-]+)+/g);
  protect(/\bminecraft:[a-z0-9_.:-]+\b/gi);
  protect(/\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+\b/g);
  protect(/\b[A-Za-z0-9_$]*[a-z][A-Za-z0-9_$]*[A-Z][A-Za-z0-9_$]*\b/g);
  protect(/\b[A-Za-z0-9_$]*[A-Z][A-Za-z0-9_$]*[a-z][A-Za-z0-9_$]*[A-Z][A-Za-z0-9_$]*\b/g);

  return { protectedText, placeholders };
}

function restoreText(text, placeholders) {
  let out = text;
  placeholders.forEach((value, index) => {
    const token = `QZX${String(index).padStart(4, '0')}QZX`;
    out = out.replaceAll(token, value);
  });
  out = out.replace(/\s+([,.;:!?，。；：！？])/g, '$1');
  out = out.replace(/([（(])\s+/g, '$1').replace(/\s+([）)])/g, '$1');
  return out;
}

function cleanTranslation(text) {
  return text
    .replace(/\s+/g, ' ')
    .replace(/QZX\s*(\d{4})\s*QZX/g, 'QZX$1QZX')
    .replace(/QZX(\d{4})QZX/g, (match) => match)
    .trim();
}

function applyTermFixes(text) {
  let out = text;
  for (const [pattern, replacement] of termFixes) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

async function translateWithRetry(text) {
  const chunks = splitLongText(text, 900);
  const translatedChunks = [];
  for (const chunk of chunks) {
    translatedChunks.push(await translateSingleWithRetry(chunk));
    await delay(80);
  }
  return translatedChunks.join(' ');
}

async function translateSingleWithRetry(text) {
  let lastError = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await translate(text, null, 'zh-Hans');
      const translated = result?.translation || result?.text;
      if (!translated) throw new Error(`Empty translation result for: ${text}`);
      return translated;
    } catch (error) {
      lastError = error;
      await delay(600 * (attempt + 1));
    }
  }
  throw lastError;
}

function normalizeBatchMarkers(text) {
  return text.replace(/QZXSEG\s*(\d{4})\s*QZX/g, 'QZXSEG$1QZX');
}

function splitLongText(text, maxLength) {
  if (text.length <= maxLength) return [text];
  const chunks = [];
  let remaining = text;
  while (remaining.length > maxLength) {
    let splitAt = remaining.lastIndexOf('. ', maxLength);
    if (splitAt < maxLength * 0.5) splitAt = remaining.lastIndexOf('; ', maxLength);
    if (splitAt < maxLength * 0.5) splitAt = remaining.lastIndexOf(', ', maxLength);
    if (splitAt < maxLength * 0.5) splitAt = remaining.lastIndexOf(' ', maxLength);
    if (splitAt < maxLength * 0.5) splitAt = maxLength;
    chunks.push(remaining.slice(0, splitAt + 1).trim());
    remaining = remaining.slice(splitAt + 1).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function replaceAsync(text, regex, replacer) {
  const replacements = [];
  text.replace(regex, (...args) => {
    replacements.push(Promise.resolve(replacer(...args)));
    return args[0];
  });
  const resolved = await Promise.all(replacements);
  let index = 0;
  return text.replace(regex, () => resolved[index++]);
}

function sha1(text) {
  return crypto.createHash('sha1').update(text).digest('hex');
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
