const fs = require('fs');
let c = fs.readFileSync('./src/dict.js', 'utf8');

// 找到 safeGlobalDict 结束位置
const safeEndMatch = /\};\s*\n\s*\n\s*const riskyShortWords/.exec(c);
if (!safeEndMatch) { console.log('未找到分隔点'); process.exit(1); }
const safeEndIdx = safeEndMatch.index;

// 找到 riskyShortWords 开始
const riskyStartIdx = c.indexOf('const riskyShortWords', safeEndIdx);

// 找到 riskyShortWords 结束
const moduleExportsIdx = c.indexOf('module.exports');
const riskyEndIdx = c.lastIndexOf('};', moduleExportsIdx);

// 提取三部分
const safePart = c.slice(0, safeEndIdx + 2);  // safeGlobalDict 内容 + };
const riskyBody = c.slice(riskyStartIdx, riskyEndIdx);  // riskyShortWords 声明 + 内容
const exportsPart = c.slice(moduleExportsIdx);  // module.exports

// 检查第6批是否在 riskyShortWords 中
const batch6Marker = '// ===== 第6批';
const batch6InRisky = riskyBody.indexOf(batch6Marker);

if (batch6InRisky < 0) {
    console.log('未在 riskyShortWords 中找到第6批条目，无需修复');
    process.exit(0);
}

// 找到第6批之前的 riskyShortWords 最后一个条目
// 第6批之前的部分
const riskyBeforeBatch6 = riskyBody.slice(0, batch6InRisky);
// 第6批内容到 riskyShortWords 结束
const batch6AndRest = riskyBody.slice(batch6InRisky);

// 从 batch6AndRest 中分离第6批条目和 riskyShortWords 的结束大括号
// riskyShortWords 的内容结束于最后的 };
const lastCloseBrace = batch6AndRest.lastIndexOf('};');
const batch6Entries = batch6AndRest.slice(0, lastCloseBrace);
const riskyClosing = batch6AndRest.slice(lastCloseBrace);  // };

// 构建新的 riskyShortWords（不含第6批）
const newRisky = riskyBeforeBatch6 + riskyClosing;

// 将第6批添加到 safeGlobalDict 末尾
const newSafe = safePart.replace(/\};\s*$/, ',\n\n' + batch6Entries + '\n};');

// 组装最终文件
const result = newSafe + '\n\n' + 'const riskyShortWords = {\n' + newRisky.slice(newRisky.indexOf('{') + 1) + '\n' + exportsPart;

fs.writeFileSync('./src/dict.js', result, 'utf8');
console.log('已将第6批条目从 riskyShortWords 移到 safeGlobalDict');

// 验证
delete require.cache[require.resolve('./src/dict.js')];
const d = require('./src/dict.js');
const sk = Object.keys(d.safeGlobalDict).length;
const rk = Object.keys(d.riskyShortWords).length;
console.log('safeGlobalDict:', sk);
console.log('riskyShortWords:', rk);
console.log('总计:', sk + rk);
