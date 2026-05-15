$content = Get-Content 'D:\Program Files\cursor\resources\app\out\vs\workbench\workbench.desktop.main.js' -Raw
$patterns = @(
    'label:"([A-Z][^"]{5,80})"',
    'title:"([A-Z][^"]{5,80})"',
    'description:"([A-Z][^"]{10,200})"'
)
$all = New-Object System.Collections.Generic.HashSet[string]
foreach($p in $patterns) {
    $matches = [regex]::Matches($content, $p)
    foreach($m in $matches) {
        [void]$all.Add($m.Groups[1].Value)
    }
}
$all | Sort-Object | Out-File -FilePath 'E:\www_vue\017cursor-i18n-tool\ui_texts.txt' -Encoding UTF8
Write-Host "Found $($all.Count) unique UI texts"
