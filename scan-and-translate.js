/**
 * UI 文本扫描和批量翻译脚本
 * 用于扫描 Cursor 核心文件中的 UI 文本并自动翻译
 */

const fs = require('fs');
const path = require('path');
const { batchTranslate, getCacheSize, saveCache, translationCache } = require('./src/translate-api');
const { safeGlobalDict, riskyShortWords } = require('./src/dict');

// 配置
const CONFIG = {
    // 翻译 API 配置 (可选，不填则使用 MyMemory 免费 API)
    baiduAppId: '',
    baiduSecretKey: '',
    youdaoAppKey: '',
    youdaoSecretKey: '',
    deepLApiKey: '',
    
    // 翻译设置
    preferApi: 'auto', // auto, baidu, youdao, deepl, mymemory
    batchSize: 10,      // 并发数提高到 10
    delay: 300,         // 批次间延迟降低到 300ms
    
    // 文本过滤设置
    minTextLength: 3,
    maxTextLength: 200,
};

// 已有字典的词条集合
const existingDictKeys = new Set([
    ...Object.keys(safeGlobalDict),
    ...Object.keys(riskyShortWords)
]);

/**
 * 从 JS 文件中提取 UI 文本
 */
function extractUITexts(filePath) {
    console.log('📖 正在读取文件:', filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    
    const texts = new Set();
    
    // 只匹配真正的 UI 属性（更精确的模式）
    const propPatterns = [
        // 匹配 label:"xxx" 等，但排除代码相关的属性
        /(?:^|[\s,;{])(?:label|title|description|placeholder|tooltip|text|message|header|caption|name|displayName|heading|subheading|summary|detail|content|body|footer|hint|tip|note|info|warning|error|success|status|action|button|menu|tab|panel|section|category|group|item|entry|option|choice|value|text):"([^"]{3,80})"/gm,
    ];
    
    for (const pattern of propPatterns) {
        let match;
        while ((match = pattern.exec(content)) !== null) {
            const text = match[1].trim();
            if (isValidUIText(text)) {
                texts.add(text);
            }
        }
    }
    
    // 匹配模式 2: 引号包裹的英文句子（首字母大写，包含空格，像 UI 文本）
    // 更严格的匹配：必须是完整的句子，包含动词或常见 UI 动词
    const sentencePattern = /"([A-Z][a-z]+(?:\s+[a-z]+){2,})"/g;
    let match;
    while ((match = sentencePattern.exec(content)) !== null) {
        const text = match[1].trim();
        // 必须包含空格，且不像代码
        if (text.includes(' ') && isValidUIText(text)) {
            // 额外检查：必须包含 UI 相关的动词或名词
            const uiVerbs = /\b(are|is|was|were|be|been|being|have|has|had|do|does|did|will|would|shall|should|may|might|can|could|must|need|dare|ought|used|to|of|in|on|at|by|for|with|from|up|about|into|over|after|beneath|under|above)\b/i;
            const uiNouns = /\b(user|file|folder|directory|project|workspace|window|tab|panel|view|page|screen|dialog|modal|popup|menu|button|icon|text|message|error|warning|info|success|status|progress|loading|complete|ready|done|finish|start|stop|pause|resume|restart|reload|refresh|update|upgrade|install|uninstall|download|upload|import|export|save|load|delete|remove|add|edit|create|new|open|close|show|hide|enable|disable|toggle|switch|change|modify|set|get|check|verify|validate|confirm|cancel|abort|retry|skip|ignore|accept|reject|approve|deny|allow|block|permit|forbid|lock|unlock|pin|unpin|expand|collapse|maximize|minimize|restore|zoom|scroll|drag|drop|copy|paste|cut|undo|redo|find|search|replace|select|deselect|mark|unmark|highlight|unhighlight|focus|unfocus|blur|activate|deactivate|connect|disconnect|link|unlink|bind|unbind|register|unregister|login|logout|signin|signout|signup|subscribe|unsubscribe|follow|unfollow|like|unlike|share|unshare|send|receive|accept|decline|reject|approve|deny|allow|block|permit|forbid)\b/i;
            
            if (uiVerbs.test(text) || uiNouns.test(text)) {
                texts.add(text);
            }
        }
    }
    
    console.log(`  ✅ 找到 ${texts.size} 个 UI 文本`);
    return Array.from(texts);
}

/**
 * 验证是否为有效的 UI 文本
 */
function isValidUIText(text) {
    if (!text || text.length < CONFIG.minTextLength || text.length > CONFIG.maxTextLength) {
        return false;
    }
    
    // 跳过已翻译的文本
    if (/[\u4e00-\u9fa5]/.test(text)) {
        return false;
    }
    
    // 跳过代码关键字
    const codeKeywords = /^(function|class|const|var|let|return|import|export|if|else|for|while|switch|case|break|continue|throw|try|catch|finally|new|this|super|extends|implements|interface|enum|type|module|namespace|declare|abstract|static|public|private|protected|readonly|override|async|await|yield|typeof|instanceof|void|null|undefined|true|false|NaN|Infinity|default|from|as|of|in|do|delete|with|debugger|label|goto)$/;
    if (codeKeywords.test(text)) {
        return false;
    }
    
    // 跳过路径、URL、邮箱
    if (/^(\/|\\|https?:\/\/|ftp:\/\/|mailto:|[a-zA-Z]:\\|\.\/|\.\.\/)/.test(text)) {
        return false;
    }
    
    // 跳过纯数字、代码片段、符号
    if (/^[\d\.\,\;\:\!\?\-\+\=\*\/\\\|\[\]\{\}\(\)\@\#\$\%\^\&\~\`\"\'\s]+$/.test(text)) {
        return false;
    }
    
    // 跳过已有翻译的文本
    if (existingDictKeys.has(text)) {
        return false;
    }
    
    // 跳过包含特殊代码标记的文本
    if (/\$\{[^}]+\}|\\[nrt]|\\u[0-9a-fA-F]{4}|\.\.\.|=>|->|\|/.test(text)) {
        return false;
    }
    
    // 跳过看起来像变量名或代码的文本
    if (/^[a-z][a-zA-Z0-9]*$/.test(text) && text.length < 20) {
        return false;
    }
    
    // 跳过包含下划线的文本（通常是代码标识符）
    if (/^[a-zA-Z][a-zA-Z0-9_]*$/.test(text) && text.includes('_')) {
        return false;
    }
    
    // 跳过 camelCase 或 PascalCase 的单个词（代码标识符）
    if (/^[a-z][a-zA-Z0-9]{5,}$/.test(text) || /^[A-Z][a-zA-Z0-9]{5,}$/.test(text)) {
        // 但保留看起来像 UI 文本的词
        const uiWords = /^(Settings|Preferences|Options|Configuration|General|Advanced|Display|Appearance|Language|Network|Security|Privacy|Editor|Terminal|Extensions|Plugins|Themes|Keybindings|Shortcuts|Update|Install|Download|Upload|Export|Import|Backup|Restore|Reset|Clear|Delete|Remove|Add|Edit|Save|Cancel|Confirm|Apply|Submit|Search|Find|Replace|View|Show|Hide|Enable|Disable|Toggle|Open|Close|New|Create|Start|Stop|Pause|Resume|Restart|Reload|Refresh|Sync|Connect|Disconnect|Login|Logout|SignIn|SignOut|SignUp|Register|Profile|Account|Billing|Subscription|Plan|Usage|Limit|Quota|Status|Progress|Loading|Waiting|Processing|Complete|Success|Error|Warning|Info|Debug|Log|Report|Help|About|Version|License|Terms|Privacy|Policy|Support|Feedback|Contact|Documentation|Guide|Tutorial|Examples|Samples|Demos|Blog|Forum|Community|GitHub|Twitter|Discord|Slack)$/;
        if (!uiWords.test(text)) {
            return false;
        }
    }

    // 跳过太长的无空格文本（可能是代码或路径）
    if (!text.includes(' ') && text.length > 30) {
        return false;
    }

    return true;
}

/**
 * 主函数
 */
async function main() {
    console.log('');
    console.log('🔍 Cursor UI 文本扫描和自动翻译工具');
    console.log('=====================================');
    console.log('');
    
    // 查找 Cursor 安装路径
    const { detectCursorPath } = require('./src/platform');
    const paths = detectCursorPath();
    
    if (!paths) {
        console.error('❌ 找不到 Cursor 安装目录！');
        process.exit(1);
    }
    
    console.log(`📂 Cursor 路径: ${paths.appPath}`);
    console.log('');
    
    // 提取 UI 文本
    const uiTexts = extractUITexts(paths.mainJsPath);
    
    // 过滤已有翻译的文本
    const untranslatedTexts = uiTexts.filter(text => !existingDictKeys.has(text));
    console.log(`\n📊 统计:`);
    console.log(`  - 总 UI 文本: ${uiTexts.length}`);
    console.log(`  - 已有翻译: ${uiTexts.length - untranslatedTexts.length}`);
    console.log(`  - 待翻译: ${untranslatedTexts.length}`);
    console.log(`  - 翻译缓存: ${getCacheSize()} 条`);
    console.log('');
    
    if (untranslatedTexts.length === 0) {
        console.log('✅ 所有 UI 文本都已有翻译！');
        return;
    }
    
    // 询问是否继续
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    const answer = await new Promise(resolve => {
        rl.question('是否开始自动翻译？(y/n): ', resolve);
    });
    rl.close();
    
    if (answer.toLowerCase() !== 'y') {
        console.log('已取消。');
        return;
    }
    
    console.log('\n🚀 开始自动翻译...\n');
    
    // 批量翻译
    const translations = await batchTranslate(untranslatedTexts, {
        ...CONFIG,
        batchSize: CONFIG.batchSize,
        delay: CONFIG.delay
    });
    
    // 保存翻译结果
    const outputFile = path.join(__dirname, 'cache', 'auto_translations.json');
    fs.writeFileSync(outputFile, JSON.stringify(translations, null, 2), 'utf8');
    
    console.log(`\n✅ 翻译完成！`);
    console.log(`  - 成功翻译: ${Object.keys(translations).length} 条`);
    console.log(`  - 翻译缓存: ${getCacheSize()} 条`);
    console.log(`  - 结果已保存到: ${outputFile}`);
    console.log('');
    console.log('💡 提示: 下次运行汉化工具时，会自动使用这些翻译。');
}

// 运行主函数
main().catch(err => {
    console.error('❌ 发生错误:', err.message);
    process.exit(1);
});
