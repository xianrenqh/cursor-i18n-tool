const fs = require('fs');
const path = require('path');

// 读取现有字典
const dict = require('./src/dict.js');
const existingSafeKeys = new Set(Object.keys(dict.safeGlobalDict));
const existingRiskyKeys = new Set(Object.keys(dict.riskyShortWords));
const allExistingKeys = new Set([...existingSafeKeys, ...existingRiskyKeys]);

// 读取 ui_texts.txt
const uiTexts = fs.readFileSync('./ui_texts.txt', 'utf8').split('\n');

// 过滤和清理文本
const cleanTexts = uiTexts
  .map(line => line.trim())
  .filter(line => line.length > 0)
  .filter(line => !line.startsWith('//') && !line.startsWith('#') && !line.startsWith('/*'))
  .filter(line => !line.includes('\\u')) // 过滤 Unicode 转义序列
  .filter(line => !line.match(/^[0-9]+$/)) // 过滤纯数字
  .filter(line => line.length > 2) // 过滤过短的文本
  .filter(line => /^[A-Za-z]/.test(line)); // 以字母开头

console.log(`Total UI texts: ${cleanTexts.length}`);
console.log(`Existing dictionary keys: ${allExistingKeys.size}`);

// 找出缺失的文本
const missingTexts = cleanTexts.filter(text => !allExistingKeys.has(text));

console.log(`\nMissing translations: ${missingTexts.length}`);

// 按长度分类
const shortTexts = missingTexts.filter(text => {
  const wordCount = text.split(/\s+/).length;
  return wordCount <= 2 && text.length <= 30;
});

const longTexts = missingTexts.filter(text => {
  const wordCount = text.split(/\s+/).length;
  return wordCount > 2 || text.length > 30;
});

console.log(`Short texts (1-2 words): ${shortTexts.length}`);
console.log(`Long texts (3+ words): ${longTexts.length}`);

// 输出一些样本
console.log('\n=== Sample Missing Short Texts ===');
shortTexts.slice(0, 20).forEach(text => {
  console.log(`  "${text}"`);
});

console.log('\n=== Sample Missing Long Texts ===');
longTexts.slice(0, 20).forEach(text => {
  console.log(`  "${text}"`);
});

// 分析常见前缀模式
const prefixPatterns = {};
missingTexts.forEach(text => {
  const firstTwoWords = text.split(/\s+/).slice(0, 2).join(' ');
  prefixPatterns[firstTwoWords] = (prefixPatterns[firstTwoWords] || 0) + 1;
});

const sortedPatterns = Object.entries(prefixPatterns)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10);

console.log('\n=== Most Common Prefix Patterns ===');
sortedPatterns.forEach(([prefix, count]) => {
  console.log(`  "${prefix}..." (${count} occurrences)`);
});

// 保存缺失文本到文件供进一步处理
fs.writeFileSync(
  './missing-texts.json',
  JSON.stringify({
    total: missingTexts.length,
    short: shortTexts,
    long: longTexts
  }, null, 2)
);

console.log(`\nMissing texts saved to missing-texts.json`);

// 建议添加的翻译数量
const suggestedAddCount = Math.min(200, missingTexts.length);
console.log(`\n建议翻译 ${suggestedAddCount} 个高频 UI 文本`);
console.log(`建议分配: ${Math.floor(shortTexts.length * 0.6)} 短词, ${Math.floor(longTexts.length * 0.4)} 长句`);