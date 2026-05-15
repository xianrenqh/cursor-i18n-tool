#!/usr/bin/env node

/**
 * 生成 Linux .deb 包
 * 依赖：dpkg-deb（Debian/Ubuntu 系统）
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const pkg = require('../package.json');
const linuxBinaryName = `cursor-i18n-tool-linux-x64`;
const linuxBinaryPath = path.join(__dirname, '..', 'dist', linuxBinaryName);
const debOutputDir = path.join(__dirname, '..', 'dist');
const debName = `cursor-i18n-tool_${pkg.version}_amd64.deb`;

// 检查 Linux 可执行文件是否存在
if (!fs.existsSync(linuxBinaryPath)) {
  console.error(`❌ Linux 可执行文件未找到: ${linuxBinaryPath}`);
  console.error('请先运行 npm run build:linux 或 npm run build');
  process.exit(1);
}

// 创建临时打包目录
const tmpDir = path.join(__dirname, '..', 'tmp_deb');
const debianDir = path.join(tmpDir, 'DEBIAN');
const usrBinDir = path.join(tmpDir, 'usr', 'local', 'bin');

function clean() {
  if (fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

clean();

fs.mkdirSync(debianDir, { recursive: true });
fs.mkdirSync(usrBinDir, { recursive: true });

// 复制可执行文件
fs.copyFileSync(linuxBinaryPath, path.join(usrBinDir, 'cursor-i18n-tool'));
fs.chmodSync(path.join(usrBinDir, 'cursor-i18n-tool'), 0o755);

// 生成 control 文件
const controlContent = `Package: cursor-i18n-tool
Version: ${pkg.version}
Architecture: amd64
Maintainer: ${pkg.author || 'Unknown'}
Description: ${pkg.description}
Section: utils
Priority: optional
`;

fs.writeFileSync(path.join(debianDir, 'control'), controlContent);

// 生成 postinst 脚本（可选）
const postinstContent = `#!/bin/bash
echo "cursor-i18n-tool ${pkg.version} 安装完成。"
echo "运行命令: cursor-i18n-tool"
`;

fs.writeFileSync(path.join(debianDir, 'postinst'), postinstContent);
fs.chmodSync(path.join(debianDir, 'postinst'), 0o755);

// 生成 prerm 脚本（可选）
const prermContent = `#!/bin/bash
echo "正在卸载 cursor-i18n-tool..."
`;

fs.writeFileSync(path.join(debianDir, 'prerm'), prermContent);
fs.chmodSync(path.join(debianDir, 'prerm'), 0o755);

console.log(`📦 正在生成 .deb 包 ${debName} ...`);

try {
  // 调用 dpkg-deb
  execSync(`dpkg-deb --build "${tmpDir}" "${path.join(debOutputDir, debName)}"`, {
    stdio: 'inherit',
  });
  console.log(`✅ .deb 包已生成: ${path.join(debOutputDir, debName)}`);
} catch (e) {
  console.error('❌ dpkg-deb 命令执行失败。请确认已安装 dpkg-deb (Debian/Ubuntu 系统)');
  console.error('   或者可以手动打包：');
  console.error(`   dpkg-deb --build ${tmpDir} ${path.join(debOutputDir, debName)}`);
  process.exit(1);
} finally {
  // 清理临时目录
  clean();
}