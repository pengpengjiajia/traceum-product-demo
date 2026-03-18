---
description: 代码审查与死代码清理 — 分层穷举扫描 + 构建验证
---

# 代码审查与清理工作流

> 核心原则：死代码是认知债务，不是备用零件。`git log` 是仓库，代码库是工作台面，台面要干净。

## 第一步：穷举扫描死函数

在项目 `src/` 目录下运行以下 Python 脚本，扫描所有 `export` 函数并逐一核对全量引用：

```bash
cd /Users/luopengjia/Downloads/APP/src && python3 -c "
import re, glob

# ← 按需调整扫描范围
dirs = ['shared/database', 'shared/utils', 'shared/services', 'shared/hooks']
exports = []

for d in dirs:
    for fpath in glob.glob(d + '/**/*.js', recursive=True):
        with open(fpath) as f:
            for i, line in enumerate(f, 1):
                m = re.match(r'export\s+(?:const|let|var|function|async\s+function)\s+(\w+)', line)
                if m:
                    exports.append((m.group(1), fpath, i))

dead = []
for funcName, fpath, lineNum in exports:
    count = 0
    for sf in glob.glob('**/*.js', recursive=True):
        if 'node_modules' in sf: continue
        try:
            with open(sf) as f: content = f.read()
        except: continue
        if sf == fpath:
            for li, l in enumerate(content.split('\n'), 1):
                if li == lineNum: continue
                if re.search(r'\b' + re.escape(funcName) + r'\b', l): count += 1
        else:
            count += len(re.findall(r'\b' + re.escape(funcName) + r'\b', content))
    if count == 0: dead.append(f'{funcName} in {fpath}:{lineNum}')
    elif count == 1: dead.append(f'[LOW-1] {funcName} in {fpath}:{lineNum}')

if dead:
    for d in dead: print(d)
else:
    print('✅ ZERO DEAD FUNCTIONS')
print(f'Scanned: {len(exports)} exports')
" 2>/dev/null
```

**判定规则**：
- `DEAD(0)`：零外部引用 → 直接删除
- `LOW(1)`：仅 1 处引用 → 用 `grep -rn` 验证是真调用还是仅 import 未使用

## 第二步：扫描未使用 import

```bash
cd /Users/luopengjia/Downloads/APP/src && python3 -c "
import re, glob

for fpath in glob.glob('features/**/*.js', recursive=True):
    with open(fpath) as f:
        content = f.read()
    lines = content.split('\n')
    for i, line in enumerate(lines, 1):
        # 匹配 import { A, B, C } from '...'
        m = re.findall(r'import\s*\{([^}]+)\}', line)
        for match in m:
            for sym in match.split(','):
                sym = sym.strip().split(' as ')[-1].strip()
                if not sym: continue
                # 统计在文件其余部分的出现次数
                rest = '\n'.join(lines[:i-1] + lines[i:])
                if not re.search(r'\b' + re.escape(sym) + r'\b', rest):
                    print(f'{fpath}:{i} → unused: {sym}')
" 2>/dev/null | head -50
```

## 第三步：分层执行删除

按以下优先级删除，**每层删完立刻构建验证**：

| 优先级 | 类型 | 风险 | 做法 |
|--------|------|------|------|
| L1 | 死文件（零 import） | 极低 | `rm` 整个文件 |
| L2 | 死函数（DEAD(0)） | 低 | 删除函数体 |
| L3 | 死导出（re-export 无消费者） | 低 | 删除 re-export 行 |
| L4 | 未使用 import | 极低 | 清理 import 行 |

## 第四步：构建验证

// turbo
```bash
cd /Users/luopengjia/Downloads/APP && npx expo export --platform ios 2>&1 && echo "EXIT_CODE=0" || echo "EXIT_CODE=FAIL"
```

**必须 `EXIT_CODE=0` 才可继续下一层。**

## 第五步：确认零死函数

重新运行第一步的穷举扫描脚本，确认输出：

```
✅ ZERO DEAD FUNCTIONS
Scanned: N exports
```

## 关键注意事项

1. **LOW(1) 函数必须 grep 验证**：1 次引用可能是 import 了却没用，也可能是唯一真实调用者
2. **内部互调函数不算死**：A 调 B、B 只在 A 里被调 → B 是活的（只要 A 是活的）
3. **不要删 `db` 变量**等模块级共享实例，它们的引用模式特殊
4. **删完后检查 dangling import**：`grep -rn '被删函数名' src/` 确认无残留引用
5. **发版前夕不做大规模清理**：在功能迭代间隙执行最安全
