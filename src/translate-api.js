/**
 * 自动翻译模块
 * 支持多种翻译 API，优先使用免费服务
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// 翻译缓存文件路径
const CACHE_DIR = path.join(__dirname, '..', 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'translations.json');

// 确保缓存目录存在
if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
}

// 加载翻译缓存
let translationCache = {};
try {
    if (fs.existsSync(CACHE_FILE)) {
        translationCache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    }
} catch (e) {
    console.warn('⚠️ 加载翻译缓存失败:', e.message);
}

/**
 * 保存翻译缓存到文件
 */
function saveCache() {
    try {
        fs.writeFileSync(CACHE_FILE, JSON.stringify(translationCache, null, 2), 'utf8');
    } catch (e) {
        console.warn('⚠️ 保存翻译缓存失败:', e.message);
    }
}

/**
 * HTTP 请求封装
 */
function httpGet(url) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https') ? https : http;
        client.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(new Error('解析响应失败: ' + data.substring(0, 100)));
                }
            });
        }).on('error', reject);
    });
}

/**
 * HTTP POST 请求封装
 */
function httpPost(url, body, headers = {}) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const client = urlObj.protocol === 'https:' ? https : http;
        
        const options = {
            hostname: urlObj.hostname,
            port: urlObj.port,
            path: urlObj.pathname + urlObj.search,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                ...headers
            }
        };

        const req = client.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(new Error('解析响应失败: ' + data.substring(0, 100)));
                }
            });
        });

        req.on('error', reject);
        req.write(typeof body === 'string' ? body : JSON.stringify(body));
        req.end();
    });
}

/**
 * 延迟函数
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * MyMemory 翻译 API (免费，无需 API Key)
 * 每日限制 5000 字符
 */
async function translateWithMyMemory(text, from = 'en', to = 'zh-CN') {
    try {
        const encodedText = encodeURIComponent(text);
        const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${from}|${to}`;
        const result = await httpGet(url);
        
        if (result.responseStatus === 200 && result.responseData && result.responseData.translatedText) {
            let translated = result.responseData.translatedText;
            // MyMemory 有时会返回全大写，需要修复
            if (translated === translated.toUpperCase() && text !== text.toUpperCase()) {
                translated = translated.charAt(0).toUpperCase() + translated.slice(1).toLowerCase();
            }
            return translated;
        }
        return null;
    } catch (e) {
        console.warn('MyMemory 翻译失败:', e.message);
        return null;
    }
}

/**
 * 百度翻译 API (需要 API Key)
 * 免费额度：每月 5 万字符
 */
async function translateWithBaidu(text, appid, secretKey) {
    if (!appid || !secretKey) return null;
    
    try {
        const salt = Date.now().toString();
        const sign = require('crypto').createHash('md5')
            .update(appid + text + salt + secretKey)
            .digest('hex');
        
        const url = `https://fanyi-api.baidu.com/api/trans/vip/translate?q=${encodeURIComponent(text)}&from=en&to=zh&appid=${appid}&salt=${salt}&sign=${sign}`;
        const result = await httpGet(url);
        
        if (result.trans_result && result.trans_result.length > 0) {
            return result.trans_result[0].dst;
        }
        return null;
    } catch (e) {
        console.warn('百度翻译失败:', e.message);
        return null;
    }
}

/**
 * 有道翻译 API (需要 API Key)
 * 免费额度：每月 100 万字符
 */
async function translateWithYoudao(text, appKey, secretKey) {
    if (!appKey || !secretKey) return null;
    
    try {
        const salt = Date.now().toString();
        const curtime = Math.round(Date.now() / 1000).toString();
        const input = text.length <= 20 ? text : text.substring(0, 10) + text.length + text.substring(text.length - 10);
        const sign = require('crypto').createHash('sha256')
            .update(appKey + input + salt + curtime + secretKey)
            .digest('hex');
        
        const params = {
            q: text,
            from: 'en',
            to: 'zh-CHS',
            appKey: appKey,
            salt: salt,
            sign: sign,
            signType: 'v3',
            curtime: curtime
        };
        
        const result = await httpPost('https://openapi.youdao.com/api', params);
        
        if (result.errorCode === '0' && result.translation && result.translation.length > 0) {
            return result.translation[0];
        }
        return null;
    } catch (e) {
        console.warn('有道翻译失败:', e.message);
        return null;
    }
}

/**
 * DeepL 翻译 API (需要 API Key)
 * 免费额度：每月 50 万字符
 */
async function translateWithDeepL(text, apiKey) {
    if (!apiKey) return null;
    
    try {
        const isFree = apiKey.endsWith(':fx');
        const baseUrl = isFree ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
        
        const result = await httpPost(`${baseUrl}/v2/translate`, {
            text: [text],
            source_lang: 'EN',
            target_lang: 'ZH'
        }, {
            'Authorization': `DeepL-Auth-Key ${apiKey}`
        });
        
        if (result.translations && result.translations.length > 0) {
            return result.translations[0].text;
        }
        return null;
    } catch (e) {
        console.warn('DeepL 翻译失败:', e.message);
        return null;
    }
}

/**
 * 智能翻译函数
 * 优先使用缓存，然后尝试各种翻译 API
 */
async function translate(text, options = {}) {
    if (!text || text.trim().length === 0) return null;
    
    // 跳过纯数字、纯标点、代码相关文本
    if (/^[\d\s\.\,\;\:\!\?\-\+\=\*\/\\\|\[\]\{\}\(\)\@\#\$\%\^\&\~\`\"\']+$/.test(text)) return null;
    if (/^(true|false|null|undefined|NaN|Infinity|\d+)$/.test(text)) return null;
    
    const cacheKey = text.trim();
    
    // 检查缓存
    if (translationCache[cacheKey]) {
        return translationCache[cacheKey];
    }
    
    // 检查是否已包含中文
    if (/[\u4e00-\u9fa5]/.test(text)) {
        return text;
    }
    
    const {
        baiduAppId,
        baiduSecretKey,
        youdaoAppKey,
        youdaoSecretKey,
        deepLApiKey,
        preferApi = 'auto'
    } = options;
    
    let translated = null;

    // 根据优先级尝试翻译
    const apis = preferApi === 'auto' ? ['baidu', 'youdao', 'deepl', 'mymemory'] : [preferApi];
    
    for (const api of apis) {
        try {
            switch (api) {
                case 'baidu':
                    if (baiduAppId && baiduSecretKey) {
                        translated = await translateWithBaidu(text, baiduAppId, baiduSecretKey);
                    }
                    break;
                case 'youdao':
                    if (youdaoAppKey && youdaoSecretKey) {
                        translated = await translateWithYoudao(text, youdaoAppKey, youdaoSecretKey);
                    }
                    break;
                case 'deepl':
                    if (deepLApiKey) {
                        translated = await translateWithDeepL(text, deepLApiKey);
                    }
                    break;
                case 'mymemory':
                    translated = await translateWithMyMemory(text);
                    break;
            }
            
            if (translated) break;
            
            // 避免请求过快
            await sleep(200);
        } catch (e) {
            console.warn(`${api} 翻译失败:`, e.message);
        }
    }
    
    // 缓存结果
    if (translated) {
        translationCache[cacheKey] = translated;
        // 每 10 条保存一次缓存
        if (Object.keys(translationCache).length % 10 === 0) {
            saveCache();
        }
    }
    
    return translated;
}

/**
 * 批量翻译
 */
async function batchTranslate(texts, options = {}) {
    const results = {};
    const { batchSize = 10, delay = 300 } = options;
    const startTime = Date.now();
    
    for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        const promises = batch.map(async (text) => {
            const translated = await translate(text, options);
            if (translated) {
                results[text] = translated;
            }
        });
        
        await Promise.all(promises);
        
        // 批次间延迟
        if (i + batchSize < texts.length) {
            await sleep(delay);
        }
        
        // 显示进度
        const progress = Math.min(100, Math.round((i + batchSize) / texts.length * 100));
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        const remaining = Math.round((texts.length - i - batchSize) / batchSize * (delay + 500) / 1000);
        process.stdout.write(`\r  🔄 翻译进度: ${progress}% (${Math.min(i + batchSize, texts.length)}/${texts.length}) | 已用时: ${elapsed}s | 预计剩余: ${remaining}s`);
    }
    
    console.log(''); // 换行
    
    // 保存缓存
    saveCache();
    
    return results;
}

/**
 * 获取缓存的翻译数量
 */
function getCacheSize() {
    return Object.keys(translationCache).length;
}

/**
 * 清除翻译缓存
 */
function clearCache() {
    translationCache = {};
    saveCache();
}

module.exports = {
    translate,
    batchTranslate,
    getCacheSize,
    clearCache,
    saveCache,
    translationCache
};
