const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const skillsRoot = path.join(repoRoot, '.agents', 'skills');
const readmePath = path.join(skillsRoot, 'README.md');
const rulesPath = path.join(repoRoot, '.agents', 'rules', 'skill.md');
const packagePath = path.join(repoRoot, 'package.json');
const deprecatedSkillIds = new Set(['mod-action-detail', 'mod-whiteboard']);
const junkFileNames = new Set(['.DS_Store']);
const topLevelSkillLineLimit = 500;
const rulesForbiddenSnippets = [
  {
    snippet: 'mod-warehouse`（数据中心）',
    message: 'Profile/DataCenter 归属已迁到 mod-profile-review，不能继续路由到 mod-warehouse',
  },
  {
    snippet: 'resources/time-river',
    message: 'TimeRiver resource 已废弃，规则入口不能继续引用',
  },
];
const rulesRequiredSnippets = [
  '`features/Profile/` | `mod-profile-review` / `sys-data-lifecycle`',
  '回望 / DataCenter / 专注变化 / 实体回望 / 旧物博物馆预览',
];
const criticalPlatformRouting = [
  '.agents/skills/sys-overview/SKILL.md',
  '.agents/skills/eng-whiteboard/SKILL.md',
  '.agents/skills/eng-shared-components/SKILL.md',
  '.agents/skills/eng-thought-template/SKILL.md',
  '.agents/skills/mod-thought-editor/SKILL.md',
];
const criticalHealthAuditRefs = [
  'audit:navigation-shell',
  'audit:tidal-pointer-layout',
];
const criticalHealthScriptRefs = [
  'validate:skills',
];
const healthScriptIds = ['health:all', 'health:android', 'health:ios-release'];

const errors = [];

function walk(dir, predicate = () => true) {
  const results = [];
  for (const name of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, name);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...walk(fullPath, predicate));
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function repoRelative(filePath) {
  return path.relative(repoRoot, filePath) || '.';
}

function addError(filePath, message) {
  errors.push(`${repoRelative(filePath)}: ${message}`);
}

function getSkillDirectories() {
  return fs
    .readdirSync(skillsRoot)
    .map((name) => path.join(skillsRoot, name))
    .filter((fullPath) => fs.existsSync(path.join(fullPath, 'SKILL.md')));
}

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function fileExists(candidate) {
  try {
    return fs.existsSync(candidate);
  } catch {
    return false;
  }
}

function resolveDocRef(currentFile, token) {
  return path.resolve(path.dirname(currentFile), token);
}

function resolveCodeRef(currentFile, token) {
  const candidates = [
    path.resolve(path.dirname(currentFile), token),
    path.join(repoRoot, token),
  ];
  if (!token.startsWith('src/')) {
    candidates.push(path.join(repoRoot, 'src', token));
    candidates.push(path.join(repoRoot, 'src', 'shared', token));
    candidates.push(path.join(repoRoot, 'src', 'features', token));
  }
  return candidates.find(fileExists);
}

function validateReadmeCount(skillIds) {
  const readme = read(readmePath);
  const match = readme.match(/Skill 清单（(\d+) 个）/);
  if (!match) {
    addError(readmePath, '缺少 `Skill 清单（N 个）` 计数行');
    return;
  }
  const declared = Number(match[1]);
  if (declared !== skillIds.length) {
    addError(readmePath, `README 声明 ${declared} 个 skill，但目录实际为 ${skillIds.length} 个`);
  }
}

function validateReadmeCoverage(skillIds) {
  const readme = read(readmePath);
  for (const skillId of skillIds) {
    if (!readme.includes(`\`${skillId}\``)) {
      addError(readmePath, `README 未收录 skill: ${skillId}`);
    }
  }
}

function getResourceFiles(skillDir) {
  const resourceDir = path.join(skillDir, 'resources');
  if (!fileExists(resourceDir)) return [];

  return fs
    .readdirSync(resourceDir)
    .filter((name) => name.endsWith('.md'))
    .sort();
}

function findReadmeSkillRow(readme, skillId) {
  const rows = readme
    .split('\n')
    .filter((line) => line.includes(`\`${skillId}\``) && line.trim().startsWith('|'));

  return rows[rows.length - 1];
}

function validateReadmeResourceCoverage(skillDirs) {
  const readme = read(readmePath);

  for (const skillDir of skillDirs) {
    const skillId = path.basename(skillDir);
    if (!/^(eng|mod)-/.test(skillId)) continue;

    const resourceFiles = getResourceFiles(skillDir);
    if (resourceFiles.length === 0) continue;

    const row = findReadmeSkillRow(readme, skillId);
    if (!row) {
      addError(readmePath, `README 未找到 skill 资源行: ${skillId}`);
      continue;
    }

    for (const resourceFile of resourceFiles) {
      const token = resourceFile.replace(/\.md$/, '');
      if (!row.includes(token)) {
        addError(readmePath, `README 的 ${skillId} resources/ 清单缺少: ${token}`);
      }
    }
  }
}

function validateSkillResourceRoutes(skillDirs) {
  for (const skillDir of skillDirs) {
    const skillPath = path.join(skillDir, 'SKILL.md');
    const text = read(skillPath);

    for (const resourceFile of getResourceFiles(skillDir)) {
      const token = `resources/${resourceFile}`;
      if (!text.includes(token)) {
        addError(skillPath, `resources 子文件缺少 SKILL.md 路由: ${token}`);
      }
    }
  }
}

function validateTopLevelSkillSize(skillDirs) {
  for (const skillDir of skillDirs) {
    const skillPath = path.join(skillDir, 'SKILL.md');
    const lines = read(skillPath).split('\n').length;
    if (lines > topLevelSkillLineLimit) {
      addError(
        skillPath,
        `顶层 SKILL.md 超过 ${topLevelSkillLineLimit} 行，应拆入 resources/（当前 ${lines} 行）`,
      );
    }
  }
}

function validateJunkFiles() {
  const allFiles = walk(skillsRoot);
  for (const filePath of allFiles) {
    if (junkFileNames.has(path.basename(filePath))) {
      addError(filePath, 'skill 目录包含垃圾文件');
    }
  }
}

function validateFrontmatterName(skillDirs) {
  for (const skillDir of skillDirs) {
    const skillId = path.basename(skillDir);
    const skillPath = path.join(skillDir, 'SKILL.md');
    const text = read(skillPath);
    const match = text.match(/^---[\s\S]*?^name:\s*([a-z0-9-]+)\s*$/m);
    if (!match) {
      addError(skillPath, '缺少 frontmatter name');
      continue;
    }
    if (match[1] !== skillId) {
      addError(skillPath, `frontmatter name 为 ${match[1]}，但目录名为 ${skillId}`);
    }
  }
}

function validateFrontmatterDescription(skillDirs) {
  for (const skillDir of skillDirs) {
    const skillPath = path.join(skillDir, 'SKILL.md');
    const text = read(skillPath);
    const match = text.match(/^---[\s\S]*?^description:\s*(.+)\s*$/m);
    if (!match || !match[1].trim()) {
      addError(skillPath, '缺少 frontmatter description');
    }
  }
}

function validateSkillIds(markdownFiles, knownSkillIds) {
  const skillIdRegex = /\b(?:sys|eng|mod)-[a-z0-9-]+\b/g;
  for (const filePath of markdownFiles) {
    const text = read(filePath);
    const matches = text.match(skillIdRegex) || [];
    for (const token of matches) {
      if (deprecatedSkillIds.has(token)) {
        addError(filePath, `引用了已废弃 skill id: ${token}`);
        continue;
      }
      if (!knownSkillIds.has(token)) {
        addError(filePath, `引用了不存在的 skill id: ${token}`);
      }
    }
  }
}

function validateMarkdownRefs(markdownFiles) {
  const refRegex =
    /(?:\.\.?\/[A-Za-z0-9_./-]+\.md|resources\/[A-Za-z0-9_./-]+\.md|[A-Za-z0-9_-]+\/SKILL\.md|[A-Za-z0-9_-]+\/resources\/[A-Za-z0-9_./-]+\.md)/g;

  for (const filePath of markdownFiles) {
    const text = read(filePath);
    const matches = text.match(refRegex) || [];
    for (const token of matches) {
      const resolved = resolveDocRef(filePath, token);
      if (!fileExists(resolved)) {
        addError(filePath, `markdown 引用无法解析: ${token}`);
      }
    }
  }
}

function validateCodeRefs(markdownFiles) {
  const codeRefRegex = /`([^`\n]*\/[^`\n]*\.(?:js|ts|tsx))`/g;

  for (const filePath of markdownFiles) {
    const text = read(filePath);
    const matches = [...text.matchAll(codeRefRegex)];
    for (const match of matches) {
      const token = match[1];
      if (!resolveCodeRef(filePath, token)) {
        addError(filePath, `关键源码路径无法命中真实文件: ${token}`);
      }
    }
  }
}

function validateNpmScriptRefs(markdownFiles) {
  const scripts = JSON.parse(read(packagePath)).scripts || {};
  const scriptRefRegex = /npm run ([a-zA-Z0-9:_-]+)/g;

  for (const filePath of markdownFiles) {
    const text = read(filePath);
    const matches = [...text.matchAll(scriptRefRegex)];
    for (const match of matches) {
      const scriptId = match[1];
      if (!scripts[scriptId]) {
        addError(filePath, `引用了不存在的 npm script: ${scriptId}`);
      }
    }
  }
}

function validateCriticalHealthAuditRefs() {
  const scripts = JSON.parse(read(packagePath)).scripts || {};

  for (const healthScriptId of healthScriptIds) {
    const command = scripts[healthScriptId];
    if (!command) {
      addError(packagePath, `缺少健康门禁脚本: ${healthScriptId}`);
      continue;
    }

    for (const auditId of criticalHealthAuditRefs) {
      if (!command.includes(`npm run ${auditId}`)) {
        addError(
          packagePath,
          `${healthScriptId} 未纳入关键 skill 审计: ${auditId}`,
        );
      }
    }

    for (const scriptId of criticalHealthScriptRefs) {
      if (!command.includes(`npm run ${scriptId}`)) {
        addError(
          packagePath,
          `${healthScriptId} 未纳入关键 skill 脚本: ${scriptId}`,
        );
      }
    }
  }
}

function validateCriticalPlatformRouting(skillIds) {
  if (!skillIds.includes('sys-platform-layering')) {
    addError(readmePath, '缺少关键 skill: sys-platform-layering');
    return;
  }

  for (const relativePath of criticalPlatformRouting) {
    const fullPath = path.join(repoRoot, relativePath);
    if (!fileExists(fullPath)) {
      addError(readmePath, `关键平台路由文件不存在: ${relativePath}`);
      continue;
    }
    const text = read(fullPath);
    if (!text.includes('sys-platform-layering')) {
      addError(fullPath, '缺少对 sys-platform-layering 的显式路由');
    }
  }
}

function validateRulesRouting(knownSkillIds) {
  if (!fileExists(rulesPath)) {
    addError(readmePath, '缺少协作规则文件: .agents/rules/skill.md');
    return;
  }

  const rules = read(rulesPath);
  const skillIdRegex = /\b(?:sys|eng|mod)-[a-z0-9-]+\b/g;
  const matches = rules.match(skillIdRegex) || [];
  for (const token of matches) {
    if (deprecatedSkillIds.has(token)) {
      addError(rulesPath, `引用了已废弃 skill id: ${token}`);
      continue;
    }
    if (!knownSkillIds.has(token)) {
      addError(rulesPath, `引用了不存在的 skill id: ${token}`);
    }
  }

  for (const { snippet, message } of rulesForbiddenSnippets) {
    if (rules.includes(snippet)) {
      addError(rulesPath, message);
    }
  }

  for (const snippet of rulesRequiredSnippets) {
    if (!rules.includes(snippet)) {
      addError(rulesPath, `缺少关键路由: ${snippet}`);
    }
  }
}

function main() {
  const skillDirs = getSkillDirectories();
  const skillIds = skillDirs.map((dir) => path.basename(dir)).sort();
  const knownSkillIds = new Set(skillIds);
  const markdownFiles = walk(skillsRoot, (filePath) => filePath.endsWith('.md'));

  validateReadmeCount(skillIds);
  validateReadmeCoverage(skillIds);
  validateReadmeResourceCoverage(skillDirs);
  validateSkillResourceRoutes(skillDirs);
  validateTopLevelSkillSize(skillDirs);
  validateJunkFiles();
  validateFrontmatterName(skillDirs);
  validateFrontmatterDescription(skillDirs);
  validateSkillIds(markdownFiles, knownSkillIds);
  validateMarkdownRefs(markdownFiles);
  validateCodeRefs(markdownFiles);
  validateNpmScriptRefs(markdownFiles);
  validateCriticalPlatformRouting(skillIds);
  validateCriticalHealthAuditRefs();
  validateRulesRouting(knownSkillIds);

  if (errors.length) {
    console.error('Skill validation failed:\n');
    for (const error of errors) {
      console.error(`- ${error}`);
    }
    process.exit(1);
  }

  console.log(`Skill validation passed for ${skillIds.length} skills.`);
}

main();
