# 第七批知识稿繁转简（Windows 自带 LCMapString，经 VisualBasic.StrConv 调用）。
# 用法：powershell -File 第七批-繁转简.ps1 <md 文件> [...]   （就地改写，UTF-8 无 BOM）
# 「著」「乾」保留原字：系统表把「著」一律转「着」、在部分系统上把「乾」转「干」，风水书里会出错。
# GBK 里没有的字（¶、扩展区汉字等）系统会转成「?」，这类字保留原字。
# shortcut: 字表是系统自带的一对一表，词语级转换（如「乾隆」「著作」以外的多义字）不处理，发现错转再加入 $keep。
param([Parameter(Mandatory = $true, ValueFromRemainingArguments = $true)][string[]]$Paths)
Add-Type -AssemblyName Microsoft.VisualBasic
$keep = [string][char]0x8457 + [char]0x4E7E  # 著 乾（PowerShell 5.1 按 ANSI 读无 BOM 脚本，故用字符码）
$utf8 = New-Object Text.UTF8Encoding $false
foreach ($p in $Paths) {
    $s = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)
    $t = [Microsoft.VisualBasic.Strings]::StrConv($s, [Microsoft.VisualBasic.VbStrConv]::SimplifiedChinese, 2052)
    if ($t.Length -ne $s.Length) { throw "length mismatch, not written: $p" }
    $sb = New-Object Text.StringBuilder $s.Length
    for ($i = 0; $i -lt $s.Length; $i++) {
        if ($keep.IndexOf($s[$i]) -ge 0 -or ($t[$i] -eq '?' -and $s[$i] -ne '?')) { [void]$sb.Append($s[$i]) } else { [void]$sb.Append($t[$i]) }
    }
    [IO.File]::WriteAllText($p, $sb.ToString(), $utf8)
    "converted: $p ($($s.Length) chars)"
}
