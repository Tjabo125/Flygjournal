param([switch]$Test)

$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node) {
    $framework = Join-Path $HOME '.cache\codex-runtimes\codex-primary-runtime\selected-framework'
    if (Test-Path -LiteralPath $framework) {
        $node = Join-Path (Get-Content -LiteralPath $framework -First 1) 'dependencies\node\bin\node.exe'
    }
}
if (-not $node -or -not (Test-Path -LiteralPath $node)) {
    throw 'Installera Node.js 24 eller senare.'
}
if ($Test) {
    & $node --test (Join-Path $PSScriptRoot 'api.test.js') (Join-Path $PSScriptRoot 'journal.test.js') (Join-Path $PSScriptRoot 'access.test.js')
} else {
    & $node --watch (Join-Path $PSScriptRoot 'scripts\dev.mjs')
}
exit $LASTEXITCODE
