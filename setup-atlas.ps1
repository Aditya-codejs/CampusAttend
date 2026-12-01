$ErrorActionPreference = 'Stop'

$projectRoot = $PSScriptRoot
$envPath = Join-Path $projectRoot 'server\.env'
$ignorePath = Join-Path $projectRoot '.gitignore'
$scriptPath = $PSCommandPath

if (-not (Test-Path -LiteralPath $envPath)) {
  throw 'server/.env was not found. No changes were made.'
}
if (-not (Test-Path -LiteralPath $ignorePath)) {
  throw '.gitignore was not found. No changes were made.'
}
$ignoreText = [System.IO.File]::ReadAllText($ignorePath)
if (-not [regex]::IsMatch($ignoreText, '(?m)^[ \t]*server/\.env[ \t]*$')) {
  throw 'server/.env is not listed in .gitignore. No changes were made.'
}

$secureUri = Read-Host 'Enter the MongoDB Atlas URI (input is hidden)' -AsSecureString
if (-not $secureUri -or $secureUri.Length -eq 0) {
  throw 'No URI was entered. No changes were made.'
}

$bstr = [IntPtr]::Zero
$inputUri = $null
$targetUri = $null
try {
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureUri)
  $inputUri = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
}
finally {
  if ($bstr -ne [IntPtr]::Zero) {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
  $secureUri.Dispose()
}

if (-not $inputUri.StartsWith('mongodb+srv://', [System.StringComparison]::OrdinalIgnoreCase)) {
  $inputUri = $null
  throw 'URI must start with mongodb+srv://. No changes were made.'
}

$uriPattern = '^(?<scheme>mongodb\+srv)://(?<auth>[^@/?#]+@)?(?<host>[^/?#]+)(?:/(?<database>[^?#]*))?(?<query>\?[^#]*)?$'
$parsedUri = [regex]::Match(
  $inputUri,
  $uriPattern,
  [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
)
$inputIsAtlas = $parsedUri.Success -and $parsedUri.Groups['host'].Value.EndsWith(
  '.mongodb.net',
  [System.StringComparison]::OrdinalIgnoreCase
)
if (-not $inputIsAtlas) {
  $inputUri = $null
  throw 'The input was not recognized as a MongoDB Atlas URI. No changes were made.'
}

$targetUri = 'mongodb+srv://' + $parsedUri.Groups['auth'].Value + $parsedUri.Groups['host'].Value + '/campusattend' + $parsedUri.Groups['query'].Value
$content = [System.IO.File]::ReadAllText($envPath)
$linePattern = [regex]::new('(?m)^[ \t]*MONGO_URI[ \t]*=[^\r\n]*(?<ending>\r\n|\n|\r|$)')
$uriMatches = $linePattern.Matches($content)
if ($uriMatches.Count -gt 1) {
  $inputUri = $null
  $targetUri = $null
  throw 'Multiple MONGO_URI entries were found. No changes were made.'
}

if ($uriMatches.Count -eq 1) {
  $uriMatch = $uriMatches[0]
  $replacement = 'MONGO_URI=' + $targetUri + $uriMatch.Groups['ending'].Value
  $updatedContent = $content.Substring(0, $uriMatch.Index) + $replacement + $content.Substring($uriMatch.Index + $uriMatch.Length)
}
else {
  $lineEnding = if ($content.Contains("`r`n")) { "`r`n" } else { "`n" }
  if ($content.Length -gt 0 -and -not $content.EndsWith("`n") -and -not $content.EndsWith("`r")) {
    $content += $lineEnding
  }
  $updatedContent = $content + 'MONGO_URI=' + $targetUri
}

[System.IO.File]::WriteAllText($envPath, $updatedContent, [System.Text.UTF8Encoding]::new($false))

$savedContent = [System.IO.File]::ReadAllText($envPath)
$savedMatches = [regex]::Matches($savedContent, '(?m)^[ \t]*MONGO_URI[ \t]*=(?<value>[^\r\n]*)')
if ($savedMatches.Count -ne 1) {
  $inputUri = $null
  $targetUri = $null
  throw 'Post-write verification failed.'
}

$savedUri = $savedMatches[0].Groups['value'].Value.Trim()
$savedParsed = [regex]::Match(
  $savedUri,
  $uriPattern,
  [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
)
$savedIsAtlas = $savedParsed.Success -and $savedParsed.Groups['host'].Value.EndsWith(
  '.mongodb.net',
  [System.StringComparison]::OrdinalIgnoreCase
)
$savedDatabaseIsCorrect = $savedParsed.Success -and $savedParsed.Groups['database'].Value -eq 'campusattend'
if (-not $savedIsAtlas -or -not $savedDatabaseIsCorrect) {
  $inputUri = $null
  $targetUri = $null
  $savedUri = $null
  throw 'Post-write verification failed.'
}

$inputUri = $null
$targetUri = $null
$savedUri = $null
$updatedContent = $null
$savedContent = $null
Write-Output 'Verified URI scheme: mongodb+srv; database: campusattend. URI withheld.'

try {
  Remove-Item -LiteralPath $scriptPath -Force -ErrorAction Stop
  Write-Output 'Temporary setup script removed.'
}
catch {
  Write-Output 'Configuration succeeded; remove setup-atlas.ps1 manually when finished.'
}
