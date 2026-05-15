$content = Get-Content 'E:\www_vue\017cursor-i18n-tool\ui_texts.txt' -Raw
$lines = $content -split "`n"

# 筛选适合加入字典的 UI 文本
$goodTexts = @()

foreach ($line in $lines) {
    $line = $line.Trim()
    if ($line -eq '' -or $line -eq '---') { continue }
    
    # 只保留有意义的 UI 文本
    # 1. 包含空格的句子（描述、提示等）
    # 2. 常见的 UI 单词/短语
    if ($line -match ' ' -or $line -match '^(Settings|Preferences|General|Advanced|Network|Privacy|Editor|Terminal|Extensions|Themes|Update|Save|Cancel|Delete|Remove|Add|Edit|Search|Find|Replace|View|Show|Hide|Enable|Disable|Open|Close|New|Create|Start|Stop|Restart|Reload|Sync|Connect|Login|Logout|Profile|Account|Help|About|Warning|Error|Success|Info|Loading|Complete|Confirm|Apply|Submit|Reset|Clear|Copy|Paste|Cut|Undo|Redo|Back|Forward|Next|Previous|Done|OK|Yes|No|Continue|Retry|Abort|Ignore|Skip|Finish|Close|Minimize|Maximize|Restore|Expand|Collapse|Pin|Unpin|Lock|Unlock|Archive|Unarchive|Download|Upload|Import|Export|Backup|Restore|Refresh|Reload|Retry|Report|Feedback|Support|Documentation|Guide|Tutorial|Examples|Settings|Options|Configuration|Preferences|Advanced|Basic|Simple|Complex|Custom|Default|Standard|Premium|Pro|Free|Trial|Demo|Beta|Alpha|Stable|Nightly|Canary|Insider|Preview|Release|Version|Update|Upgrade|Downgrade|Install|Uninstall|Reinstall|Repair|Fix|Patch|Hotfix|Update|Upgrade|Migration|Import|Export|Backup|Restore|Sync|Share|Publish|Deploy|Build|Run|Test|Debug|Profile|Analyze|Inspect|Monitor|Watch|Listen|Observe|Track|Trace|Log|Report|Alert|Notify|Warn|Error|Fatal|Critical|Major|Minor|Trivial|Info|Debug|Trace|Verbose|Silent|Quiet|Normal|High|Low|Medium|Top|Bottom|Left|Right|Center|Middle|Start|End|Begin|Finish|Complete|Done|Ready|Pending|InProgress|Running|Stopped|Paused|Resumed|Failed|Success|Error|Warning|Info|Debug)$') {
        $goodTexts += $line
    }
}

$goodTexts | Sort-Object -Unique | Out-File -FilePath 'E:\www_vue\017cursor-i18n-tool\good_texts.txt' -Encoding UTF8
Write-Host "Found $($goodTexts.Count) good UI texts for dictionary"
