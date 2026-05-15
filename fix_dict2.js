const fs = require('fs');

// 读取字典
const dictContent = fs.readFileSync('./src/dict.js', 'utf8');

// 找到 module.exports 的位置
const moduleExportsIndex = dictContent.indexOf('module.exports = { safeGlobalDict, riskyShortWords');
if (moduleExportsIndex === -1) {
    console.error('找不到 module.exports');
    process.exit(1);
}

// 找到 safeGlobalDict 的结束位置（第一个 };）
const safeDictEnd = dictContent.indexOf('};');
if (safeDictEnd === -1) {
    console.error('找不到 safeGlobalDict 的结束位置');
    process.exit(1);
}

// 提取翻译条目（从 module.exports 到文件末尾）
const translationSection = dictContent.substring(moduleExportsIndex);
const translationLines = translationSection.split('\n');
const entries = [];

for (const line of translationLines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("'") && trimmed.includes(':')) {
        entries.push('    ' + trimmed);
    }
}

console.log('提取到 ' + entries.length + ' 条翻译');

// 重建字典
const beforeSafeDict = dictContent.substring(0, safeDictEnd);
const afterSafeDict = dictContent.substring(safeDictEnd);

// 在 safeGlobalDict 结束前插入翻译
const newDict = beforeSafeDict + '\n\n    // ===== 自动翻译补充 =====\n' + entries.join('\n') + '\n' + afterSafeDict;

// 修复 module.exports（确保完整）
const fixedDict = newDict.replace(
    'module.exports = { safeGlobalDict, riskyShortWords',
    'module.exports = { safeGlobalDict, riskyShortWords };'
);

fs.writeFileSync('./src/dict.js', fixedDict, 'utf8');
console.log('✅ 字典已修复！');

// 验证语法
try {
    require('./src/dict.js');
    console.log('✅ 语法验证通过');
} catch (e) {
    console.error('❌ 语法错误:', e.message);
}
