const fs = require('fs');

// 读取翻译结果
const extContent = fs.readFileSync('./dict_extension.txt', 'utf8');
const lines = extContent.split('\n');
const entries = [];
for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("'") && trimmed.includes(':')) {
        entries.push(trimmed);
    }
}

console.log('提取到 ' + entries.length + ' 条翻译');

// 读取原字典
const dictContent = fs.readFileSync('./src/dict.js', 'utf8');

// 在字典末尾插入翻译（在最后一个 } 之前）
const lastBrace = dictContent.lastIndexOf('}');
const before = dictContent.substring(0, lastBrace);
const after = dictContent.substring(lastBrace);

const newDict = before + '\n\n    // ===== 自动翻译补充 =====\n' + entries.join('\n') + '\n\n' + after;

fs.writeFileSync('./src/dict.js', newDict, 'utf8');
console.log('✅ 字典已更新！共添加 ' + entries.length + ' 条翻译');

// 验证
const verify = fs.readFileSync('./src/dict.js', 'utf8');
console.log('字典大小:', verify.length, '字节');
console.log('包含自动翻译:', verify.includes('自动翻译补充'));
