const fs = require('fs');

// 读取字典
const dictContent = fs.readFileSync('./src/dict.js', 'utf8');

// 找到 module.exports 的位置
const moduleExportsIndex = dictContent.indexOf('module.exports = { safeGlobalDict, riskyShortWords };');
if (moduleExportsIndex === -1) {
    console.error('找不到 module.exports');
    process.exit(1);
}

// 保留 module.exports 之前的内容
const beforeModuleExports = dictContent.substring(0, moduleExportsIndex);

// 保留 module.exports 语句
const moduleExportsLine = 'module.exports = { safeGlobalDict, riskyShortWords };';

// 重建字典（删除 module.exports 之后的多余内容）
const newDict = beforeModuleExports + moduleExportsLine + '\n';

fs.writeFileSync('./src/dict.js', newDict, 'utf8');
console.log('✅ 字典已修复！删除了 module.exports 之后的多余内容');

// 验证语法
try {
    require('./src/dict.js');
    console.log('✅ 语法验证通过');
} catch (e) {
    console.error('❌ 语法错误:', e.message);
}
