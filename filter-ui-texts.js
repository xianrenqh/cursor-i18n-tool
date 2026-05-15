const fs = require('fs');

// 读取现有字典
const dict = require('./src/dict.js');
const existingKeys = new Set([
  ...Object.keys(dict.safeGlobalDict),
  ...Object.keys(dict.riskyShortWords)
]);

// 读取 ui_texts.txt
const uiTexts = fs.readFileSync('./ui_texts.txt', 'utf8').split('\n').map(line => line.trim());

// 过滤规则
const technicalPatterns = [
  /^[A-Z][a-z]+Error$/,
  /^[A-Z][a-z]+Exception$/,
  /^[A-Z][a-z]+Warning$/,
  /^[A-Z][a-z]+Failed$/,
  /^Failed to /,
  /^Error: /,
  /^Warning: /,
  /^Exception: /,
  /^\d+$/,
  /^[a-z]+$/,
  /^[A-Z]+$/,
  /^[A-Z][a-z]+[A-Z][a-zA-Z]+$/, // CamelCase
  /^[a-z_]+$/,
  /^[A-Z_]+$/,
  /^\./,
  /\\u/,
  /&#/,
  /&[a-z]+;/,
  /^[^A-Za-z]/,
  /monaco/i,
  /vscode/i,
  /electron/i,
  /typescript/i,
  /javascript/i,
  /react/i,
  /node\.js/i,
  /extension/i,
  /workspace/i,
  /provider/i,
  /registry/i,
  /renderer/i,
  /descriptor/i,
  /diagnostic/i,
  /telemetry/i,
  /metadata/i,
  /protocol/i,
  /parameter/i,
  /argument/i,
  /callback/i,
  /promise/i,
  /observable/i,
  /disposable/i,
  /contributor/i,
  /notebook/i,
  /workspace/i,
  /terminal/i,
  /editor/i,
  /suggestion/i,
  /completion/i,
  /diagnostic/i,
  /decorator/i,
];

// UI相关的关键词（保留这些）
const uiKeywords = [
  'open', 'close', 'save', 'edit', 'delete', 'create', 'new',
  'add', 'remove', 'copy', 'paste', 'cut', 'undo', 'redo',
  'search', 'find', 'replace', 'view', 'show', 'hide',
  'toggle', 'enable', 'disable', 'settings', 'preferences',
  'options', 'configure', 'import', 'export', 'share',
  'help', 'about', 'feedback', 'report', 'bug', 'issue',
  'menu', 'toolbar', 'sidebar', 'panel', 'window', 'dialog',
  'button', 'checkbox', 'radio', 'input', 'select', 'dropdown',
  'tab', 'pane', 'section', 'group', 'category', 'page',
  'preview', 'zoom', 'refresh', 'reload', 'reset', 'clear',
  'filter', 'sort', 'order', 'arrange', 'align', 'format',
  'style', 'theme', 'color', 'font', 'size', 'weight',
  'margin', 'padding', 'border', 'shadow', 'background',
  'foreground', 'highlight', 'select', 'deselect', 'check',
  'uncheck', 'expand', 'collapse', 'maximize', 'minimize',
  'restore', 'pin', 'unpin', 'lock', 'unlock', 'mute',
  'unmute', 'star', 'unstar', 'favorite', 'bookmark',
  'download', 'upload', 'install', 'uninstall', 'update',
  'upgrade', 'downgrade', 'rollback', 'commit', 'push',
  'pull', 'merge', 'rebase', 'stash', 'branch', 'tag',
  'release', 'deploy', 'publish', 'submit', 'approve',
  'reject', 'accept', 'decline', 'confirm', 'cancel',
  'ok', 'yes', 'no', 'apply', 'discard', 'ignore',
  'retry', 'skip', 'continue', 'back', 'forward', 'next',
  'previous', 'first', 'last', 'home', 'end', 'page',
  'size', 'width', 'height', 'position', 'location',
  'status', 'progress', 'loading', 'waiting', 'processing',
  'complete', 'finished', 'success', 'error', 'warning',
  'info', 'debug', 'trace', 'log', 'history', 'recent',
  'frequent', 'popular', 'recommended', 'suggested',
  'default', 'custom', 'preset', 'template', 'example',
  'sample', 'demo', 'test', 'trial', 'preview', 'beta',
  'alpha', 'stable', 'release', 'nightly', 'canary',
  'development', 'production', 'staging', 'testing'
];

// 筛选函数
function isUIText(text) {
  // 过滤太短或太长的文本
  if (text.length < 2 || text.length > 200) return false;
  
  // 过滤纯技术文本
  for (const pattern of technicalPatterns) {
    if (pattern.test(text)) return false;
  }
  
  // 检查是否包含UI关键词（不区分大小写）
  const lowerText = text.toLowerCase();
  const hasUIKeyword = uiKeywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
  
  // 或者是常见的UI模式
  const uiPatterns = [
    /^[A-Z][a-z]+ [A-Z][a-z]+$/, // 两个单词
    /^[A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+$/, // 三个单词
    /^[A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+$/, // 四个单词
    /^[A-Z]/,
    /\.\.\.$/, // 以...结尾（菜单项）
    /:$/, // 以:结尾（标签）
    /^[A-Z][a-z]+$/, // 单个单词，首字母大写
    /^[A-Z][a-z]+ [a-z]+$/, // 两个单词，第二个小写（如"Open file"）
  ];
  
  const matchesUIPattern = uiPatterns.some(pattern => pattern.test(text));
  
  // 排除看起来像代码、路径、URL的文本
  const codePatterns = [
    /^[a-z]+\.[a-z]+$/,
    /^[A-Z][a-zA-Z]*\.[A-Z][a-zA-Z]*$/,
    /^[a-z]+_[a-z_]+$/,
    /^[A-Z]+_[A-Z_]+$/,
    /^https?:\/\//,
    /^\/[a-zA-Z]/,
    /^[a-zA-Z]:\\/,
    /^[a-zA-Z]+\/[a-zA-Z]+/,
    /^[a-z]+\.[a-z]+\.[a-z]+/,
    /^[A-Z][a-z]+[A-Z][a-zA-Z]+/,
  ];
  
  const isCodeLike = codePatterns.some(pattern => pattern.test(text));
  
  // 返回结果：是UI文本，不是技术/代码文本
  return (hasUIKeyword || matchesUIPattern) && !isCodeLike && !text.includes('\\u');
}

// 应用筛选
const uiTextsFiltered = uiTexts
  .filter(text => text.length > 0)
  .filter(text => !existingKeys.has(text))
  .filter(isUIText);

console.log(`Total UI texts: ${uiTexts.length}`);
console.log(`Existing dictionary keys: ${existingKeys.size}`);
console.log(`Filtered UI texts (not in dict): ${uiTextsFiltered.length}`);

// 按长度分类
const shortUITexts = uiTextsFiltered.filter(text => {
  const words = text.split(/\s+/).length;
  return words <= 2 && text.length <= 30;
});

const longUITexts = uiTextsFiltered.filter(text => {
  const words = text.split(/\s+/).length;
  return words > 2 || text.length > 30;
});

console.log(`Short UI texts (1-2 words): ${shortUITexts.length}`);
console.log(`Long UI texts (3+ words): ${longUITexts.length}`);

// 输出样本
console.log('\n=== Top 30 Short UI Texts ===');
shortUITexts.slice(0, 30).forEach((text, i) => {
  console.log(`  ${i+1}. "${text}"`);
});

console.log('\n=== Top 30 Long UI Texts ===');
longUITexts.slice(0, 30).forEach((text, i) => {
  console.log(`  ${i+1}. "${text}"`);
});

// 保存结果
fs.writeFileSync(
  './filtered-ui-texts.json',
  JSON.stringify({
    total: uiTextsFiltered.length,
    short: shortUITexts,
    long: longUITexts
  }, null, 2)
);

console.log(`\nFiltered UI texts saved to filtered-ui-texts.json`);

// 建议翻译优先级最高的文本
const priorityShort = shortUITexts.slice(0, 100);
const priorityLong = longUITexts.slice(0, 100);

console.log(`\n建议优先翻译 100 个短文本和 100 个长文本`);
console.log(`共计 200 个高频 UI 文本`);