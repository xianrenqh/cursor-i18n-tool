/**
 * 跨平台路径探测与智能提权模块
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');
const sudo = require('sudo-prompt');

const PLATFORM = os.platform(); // 'win32' | 'darwin'

/**
 * 从 Windows 注册表读取 Cursor 安装路径
 * @returns {string | null} 安装根目录（如 D:\Program Files\cursor）
 */
function getCursorPathFromRegistry() {
    if (PLATFORM !== 'win32') return null;

    const registryKeys = [
        'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
        'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
        'HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
    ];

    for (const regKey of registryKeys) {
        try {
            const output = execSync(`reg query "${regKey}" /s /f "Cursor"`, {
                encoding: 'utf8',
                timeout: 5000,
                stdio: ['pipe', 'pipe', 'pipe'],
            });

            // 解析 InstallLocation 或 Inno Setup: App Path
            const installMatch = output.match(/InstallLocation\s+REG_SZ\s+(.+)/i);
            const appPathMatch = output.match(/Inno Setup: App Path\s+REG_SZ\s+(.+)/i);
            const rawPath = (installMatch && installMatch[1].trim()) || (appPathMatch && appPathMatch[1].trim());

            if (rawPath) {
                // 去除末尾反斜杠
                const installDir = rawPath.replace(/\\+$/, '');
                const appDir = path.join(installDir, 'resources', 'app');
                if (fs.existsSync(appDir)) return appDir;
            }
        } catch {
            // 注册表查询失败，继续下一个
        }
    }
    return null;
}

/**
 * 探测 Cursor 安装路径，返回 app 目录
 * @returns {{ appPath: string, mainJsPath: string, htmlPath: string, productJsonPath: string } | null}
 */
function detectCursorPath() {
    let candidates = [];

    if (PLATFORM === 'win32') {
        const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
        const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
        const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
        candidates = [
            path.join(localAppData, 'Programs', 'cursor', 'resources', 'app'),
            path.join(localAppData, 'Programs', 'Cursor', 'resources', 'app'),
            path.join(programFiles, 'cursor', 'resources', 'app'),
            path.join(programFiles, 'Cursor', 'resources', 'app'),
            path.join(programFilesX86, 'cursor', 'resources', 'app'),
            path.join(programFilesX86, 'Cursor', 'resources', 'app'),
        ];

        // 如果常见路径都没找到，尝试从注册表读取
        const registryPath = getCursorPathFromRegistry();
        if (registryPath) {
            candidates.unshift(registryPath);
        }
    } else if (PLATFORM === 'darwin') {
        candidates = [
            '/Applications/Cursor.app/Contents/Resources/app',
            path.join(os.homedir(), 'Applications', 'Cursor.app', 'Contents', 'Resources', 'app'),
        ];
    } else {
        return null;
    }

    // 去重
    candidates = [...new Set(candidates)];

    const appPath = candidates.find(p => fs.existsSync(p));
    if (!appPath) return null;

    return {
        appPath,
        mainJsPath: path.join(appPath, 'out', 'vs', 'workbench', 'workbench.desktop.main.js'),
        htmlPath: path.join(appPath, 'out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'),
        productJsonPath: path.join(appPath, 'product.json'),
    };
}

/**
 * 检测目标文件是否有写入权限
 * @param {string} filePath
 * @returns {boolean}
 */
function hasWritePermission(filePath) {
    try {
        fs.accessSync(filePath, fs.constants.W_OK);
        return true;
    } catch {
        return false;
    }
}

/**
 * 以管理员权限重新拉起自身进程（静默模式，不再启动 inquirer）
 * 
 * 核心设计：追加 --action 参数，让提权后的子进程直接执行对应操作，
 * 绝不渲染 inquirer 菜单，避免无 TTY 环境下的进程死锁。
 * 
 * @param {'translate' | 'restore'} action
 * @returns {Promise<void>}
 */
function elevateAndRun(action) {
    return new Promise((resolve, reject) => {
        // 判断当前是 pkg 打包后的可执行文件 还是 node 源码运行
        const isPkg = typeof process.pkg !== 'undefined';
        let command;

        if (isPkg) {
            // pkg 打包后：process.execPath 就是可执行文件本身
            command = `"${process.execPath}" --action=${action}`;
        } else {
            // 源码运行：node index.js --action=translate
            const entryScript = path.resolve(__dirname, '..', 'index.js');
            command = `"${process.execPath}" "${entryScript}" --action=${action}`;
        }

        const options = {
            name: 'Cursor 汉化工具',
        };

        sudo.exec(command, options, (error, stdout, stderr) => {
            if (error) {
                reject(error);
                return;
            }
            // 将子进程的输出透传到当前控制台
            if (stdout) process.stdout.write(stdout);
            if (stderr) process.stderr.write(stderr);
            resolve();
        });
    });
}

module.exports = {
    PLATFORM,
    detectCursorPath,
    hasWritePermission,
    elevateAndRun,
};
