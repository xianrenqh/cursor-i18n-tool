const d = require('./src/dict.js');
const fs = require('fs');
const uiTexts = fs.readFileSync('./ui_texts.txt', 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
const dict = d.safeGlobalDict;
const risky = d.riskyShortWords;
const allKeys = new Set([...Object.keys(dict), ...Object.keys(risky)]);

const translated = uiTexts.filter(t => allKeys.has(t));
const untranslated = uiTexts.filter(t => !allKeys.has(t) && t.length > 2);
const shortSkipped = uiTexts.filter(t => !allKeys.has(t) && t.length <= 2);

console.log('=== 字典覆盖统计 ===');
console.log('UI 文本总数:', uiTexts.length);
console.log('已翻译:', translated.length, '(' + (translated.length / uiTexts.length * 100).toFixed(1) + '%)');
console.log('未翻译(>2字符):', untranslated.length);
console.log('短文本跳过(<=2字符):', shortSkipped.length);
console.log('safeGlobalDict 词条:', Object.keys(dict).length);
console.log('riskyShortWords 词条:', Object.keys(risky).length);
console.log('');
console.log('=== 未翻译文本（前150个）===');
untranslated.slice(0, 150).forEach(t => console.log(' ', JSON.stringify(t)));
