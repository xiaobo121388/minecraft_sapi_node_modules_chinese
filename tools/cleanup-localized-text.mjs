import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const minecraftDir = path.join(rootDir, 'node_modules', '@minecraft');

const replacements = [
  [/脚本API/g, '脚本 API'],
  [/可脚本化的API/g, '可脚本化的 API'],
  [/维度度+/g, '维度'],
  [/块体/g, '方块'],
  [/此功能/g, '此函数'],
  [/该功能/g, '该函数'],
  [/功能无法/g, '函数无法'],
  [/早期执行模式/g, '早执行模式'],
  [/物品堆叠/g, '物品堆'],
  [/库存/g, '物品栏'],
  [/结构体/g, '结构'],
  [/e\s*\.\s*g\s*\.，/g, '例如，'],
  [/投出错误/g, '抛出错误'],
  [/公用事业/g, '工具'],
  [/方块积/g, '方块体积'],
  [/输入AABB/g, '输入的 AABB'],
  [/生成的AABB/g, '生成的 AABB'],
  [/无效AABB/g, '无效 AABB'],
  [/AABB对象/g, 'AABB 对象'],
  [/AABB无效/g, 'AABB 无效'],
  [/（/g, '（'],
  [/）/g, '）'],
  [/([一-龥])Minecraft/g, '$1 Minecraft'],
  [/Minecraft([一-龥])/g, 'Minecraft $1'],
  [/([一-龥])API/g, '$1 API'],
  [/API([一-龥])/g, 'API $1'],
  [/([一-龥])GameTest/g, '$1 GameTest'],
  [/GameTest([一-龥])/g, 'GameTest $1'],
  [/([一-龥])JSON/g, '$1 JSON'],
  [/JSON([一-龥])/g, 'JSON $1'],
];

let changed = 0;
for (const file of listFiles(minecraftDir).filter((file) => file.endsWith('.d.ts') || file.endsWith('README.md'))) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before;
  for (const [pattern, replacement] of replacements) {
    after = after.replace(pattern, replacement);
  }
  if (after !== before) {
    fs.writeFileSync(file, after, 'utf8');
    changed++;
  }
}

console.log(`Cleaned localized text in ${changed} files.`);

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(fullPath));
    else out.push(fullPath);
  }
  return out;
}
