$ErrorActionPreference = 'Stop'
# Requires GitHub CLI authenticated as hatrefishhh with repo creation / Contents / Pages / Administration access.
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'Install GitHub CLI, then run gh auth login.' }
function Invoke-Gh { & gh @args; if ($LASTEXITCODE -ne 0) { throw 'GitHub CLI operation failed.' } }
$repo = 'hatrefishhh/spholio-connect'
$account = Invoke-Gh api user --jq .login
if ($account -ne 'hatrefishhh') { throw 'Sign in as hatrefishhh before deploying.' }
& gh repo view $repo --json name 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { Invoke-Gh repo create $repo --public --description 'Spholio Spotify connection return page' }
$source = Join-Path $PSScriptRoot '../sites/spholio-connect'
foreach ($name in @('index.html','style.css','status.js','.nojekyll')) {
  $bytes = [IO.File]::ReadAllBytes((Join-Path $source $name))
  $existingSha = & gh api "repos/$repo/contents/$name" --jq .sha 2>$null
  $body = @{ message = "Deploy Spotify return page: $name"; content = [Convert]::ToBase64String($bytes) }
  if ($LASTEXITCODE -eq 0) { $body.sha = $existingSha }
  $body | ConvertTo-Json -Compress | & gh api --method PUT "repos/$repo/contents/$name" --input - | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Failed uploading $name" }
}
$branch = Invoke-Gh api "repos/$repo" --jq .default_branch
& gh api "repos/$repo/pages" 2>$null | Out-Null
$method = if ($LASTEXITCODE -eq 0) { 'PUT' } else { 'POST' }
@{ build_type='legacy'; source=@{ branch=$branch; path='/' } } | ConvertTo-Json -Compress | & gh api --method $method "repos/$repo/pages" --input -
if ($LASTEXITCODE -ne 0) { throw 'Could not enable GitHub Pages. Check Pages and Administration permissions.' }
Write-Output 'Deployment requested. Verify https://hatrefishhh.github.io/spholio-connect/ after GitHub finishes building.'
