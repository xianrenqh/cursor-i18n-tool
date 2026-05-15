const fs = require('fs');

// 读取字典
const dictContent = fs.readFileSync('./src/dict.js', 'utf8');

// 找到 "自动翻译补充" 的位置
const autoTranslateIndex = dictContent.indexOf('// ===== 自动翻译补充 =====');
if (autoTranslateIndex === -1) {
    console.log('没有找到自动翻译内容');
    process.exit(0);
}

// 找到 safeGlobalDict 的结束位置（第一个 };）
const safeDictEnd = dictContent.indexOf('};');
if (safeDictEnd === -1) {
    console.error('找不到 safeGlobalDict 的结束位置');
    process.exit(1);
}

// 保留 safeGlobalDict 结束前的内容（删除自动翻译部分）
const beforeAutoTranslate = dictContent.substring(0, autoTranslateIndex);
const afterSafeDictEnd = dictContent.substring(safeDictEnd);

// 重建字典（删除自动翻译内容）
const newDict = beforeAutoTranslate + afterSafeDictEnd;

fs.writeFileSync('./src/dict.js', newDict, 'utf8');
console.log('✅ 已删除自动翻译内容');

// 验证语法
try {
    require('./src/dict.js');
    console.log('✅ 语法验证通过');
} catch (e) {
    console.error('❌ 语法错误:', e.message);
}
