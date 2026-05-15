const fs = require('fs');

// 读取翻译结果
const extContent = fs.readFileSync('./dict_extension.txt', 'utf8');
const lines = extContent.split('\n');
const entries = [];
for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("'") && trimmed.includes(':')) {
        entries.push('    ' + trimmed); // 添加缩进
    }
}

console.log('提取到 ' + entries.length + ' 条翻译');

// 读取原字典（使用备份或重新生成）
const dictContent = fs.readFileSync('./src/dict.js', 'utf8');

// 找到 safeGlobalDict 的结束位置（第一个 };）
const safeDictEnd = dictContent.indexOf('};');
if (safeDictEnd === -1) {
    console.error('找不到 safeGlobalDict 的结束位置');
    process.exit(1);
}

// 在 safeGlobalDict 结束前插入翻译
const before = dictContent.substring(0, safeDictEnd);
const after = dictContent.substring(safeDictEnd);

const newDict = before + '\n\n    // ===== 自动翻译补充 =====\n' + entries.join('\n') + '\n' + after;

fs.writeFileSync('./src/dict.js', newDict, 'utf8');
console.log('✅ 字典已更新！共添加 ' + entries.length + ' 条翻译');

// 验证语法
try {
    require('./src/dict.js');
    console.log('✅ 语法验证通过');
} catch (e) {
    console.error('❌ 语法错误:', e.message);
}
