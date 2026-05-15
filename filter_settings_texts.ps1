$content = Get-Content 'E:\www_vue\017cursor-i18n-tool\ui_texts.txt' -Raw
$settingsKeywords = @(
    'Settings', 'Preferences', 'Configuration', 'Configure', 'Options',
    'Privacy', 'Network', 'Editor', 'Keyboard', 'Shortcut',
    'Agent', 'Model', 'Tab', 'Theme', 'Font', 'Display',
    'Extension', 'Plugin', 'MCP', 'Tool', 'Browser',
    'Account', 'Billing', 'Usage', 'Plan', 'Limit',
    'Git', 'Branch', 'Commit', 'Merge', 'Pull Request',
    'Terminal', 'Console', 'Debug', 'Log',
    'Search', 'Find', 'Replace', 'Index',
    'File', 'Folder', 'Workspace', 'Project',
    'Language', 'Format', 'Style', 'Color', 'Theme',
    'Auto', 'Enable', 'Disable', 'Toggle',
    'Cloud', 'Remote', 'Local', 'Sync',
    'Rule', 'Skill', 'Command', 'Hook', 'Automation',
    'Voice', 'Sound', 'Notification', 'Alert',
    'Security', 'Protection', 'Permission', 'Access',
    'Update', 'Version', 'Install', 'Download',
    'Import', 'Export', 'Backup', 'Restore'
)

$lines = $content -split "`n"
$settingsTexts = @()

foreach ($line in $lines) {
    $line = $line.Trim()
    if ($line -eq '' -or $line -eq '---') { continue }
    
    foreach ($keyword in $settingsKeywords) {
        if ($line -match $keyword) {
            $settingsTexts += $line
            break
        }
    }
}

$settingsTexts | Sort-Object -Unique | Out-File -FilePath 'E:\www_vue\017cursor-i18n-tool\settings_texts.txt' -Encoding UTF8
Write-Host "Found $($settingsTexts.Count) settings-related UI texts"
