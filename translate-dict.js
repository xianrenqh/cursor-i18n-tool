/**
 * 批量翻译 UI 文本并生成字典扩展
 */
const fs = require('fs');
const { batchTranslate } = require('./src/translate-api');

// 配置翻译 API
const CONFIG = {
    baiduAppId: '',
    baiduSecretKey: '',
    youdaoAppKey: '',
    youdaoSecretKey: '',
    deepLApiKey: '',
    preferApi: 'auto',
    batchSize: 10,
    delay: 300,
};

async function main() {
    console.log('📖 读取待翻译文本...');
    const content = fs.readFileSync('./good_texts.txt', 'utf8');
    const texts = content.split('\n').map(t => t.trim()).filter(t => t && t !== '---');
    
    console.log(`  ✅ 共 ${texts.length} 个文本需要翻译\n`);
    
    console.log('🚀 开始批量翻译...');
    const startTime = Date.now();
    
    const results = await batchTranslate(texts, CONFIG);
    
    const elapsed = Math.round((Date.now() - startTime) / 1000);
    console.log(`\n✅ 翻译完成！用时 ${elapsed}s`);
    console.log(`  成功翻译: ${Object.keys(results).length} 条`);
    console.log(`  翻译缓存已保存\n`);
    
    // 生成字典扩展内容
    console.log('📝 生成字典扩展内容...');
    const dictEntries = [];
    
    for (const [en, zh] of Object.entries(results)) {
        // 转义引号
        const enEscaped = en.replace(/'/g, "\\'");
        const zhEscaped = zh.replace(/'/g, "\\'");
        dictEntries.push(`    '${enEscaped}': '${zhEscaped}',`);
    }
    
    const output = `// 翻译结果 (${new Date().toISOString()})
// 共 ${dictEntries.length} 条翻译

${dictEntries.join('\n')}
`;
    
    fs.writeFileSync('./dict_extension.txt', output, 'utf8');
    console.log('  ✅ 已保存到 dict_extension.txt');
    console.log('\n📋 下一步：');
    console.log('  1. 检查 dict_extension.txt 中的翻译质量');
    console.log('  2. 将翻译添加到 dict.js 中');
    console.log('  3. 重新运行 node index.js 应用翻译');
}

main().catch(e => {
    console.error('❌ 错误:', e.message);
    process.exit(1);
});
