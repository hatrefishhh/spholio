# Spotify 帳號連結：部署與驗收

## 基準與範圍

本次從 `develop` 的 `47086e5` 開始；遠端沒有 `developer` 分支。README 的部分分支建議較舊，依 CONTRIBUTING.md 採功能分支 → develop PR。既有 Spholio 登入、社群與其他分頁不重建。`src/features/music-api/spotify.ts` 原本為空。

新增 Profile/User 按鈕：`#1ED760`、字體 14、左右 padding 14、最小高度 44。React Native 單位為邏輯像素，不將按鈕總寬限制成 14。App 只拿授權網址與公開狀態，不拿 Spotify token。此版本讀取 Spotify 身分並綁定；歌曲、最近播放、房間解鎖等資料仍未串接，不應宣稱已完成。

## 流程

1. 已登入 App 呼叫 `POST /functions/v1/spotify-connect`，body `{"action":"start"}`。Supabase SDK 附上目前使用者 JWT。
2. Function 透過 `auth.getUser(jwt)` 驗證真正使用者；不接受客戶端 user_id。產生 256-bit state 與 PKCE verifier，以 SHA-256/S256 生成 challenge。
3. DB 只保存 state hash、加密 verifier、Spholio user_id、10 分鐘期限；每使用者最多一筆請求。30 秒內重按被拒絕，新請求使舊請求失效。
4. App 用 Expo Linking 開啟 HTTPS Spotify 授權頁（iPhone 預設瀏覽器）。使用 `user-read-private` 最小身分 scope。這是「綁定既有 Spholio 帳號」，不是 Supabase 的 Spotify 社群登入，因此不用開啟 Supabase Auth Spotify Provider。
5. Spotify 返回 **Supabase HTTPS callback**：`https://PROJECT_REF.supabase.co/functions/v1/spotify-connect/callback`。GitHub Pages 不是 OAuth callback，也不接收 code/token。
6. DB 用單一 UPDATE 原子地消耗尚未過期 state；只有一次可取得 verifier。後端換 token、呼叫 `/v1/me`，再以交易鎖檢查該請求仍是最新且未過期，寫入正確 user_id。不同 Spholio 帳號不能搶用同一 Spotify ID。
7. 只有資料庫寫入成功才 303 轉址到 `https://hatrefishhh.github.io/spholio-connect/?status=success`。拒絕、失效、重複綁定、不在 Spotify 測試名單（`not-allowed`，`/v1/me` 回 403）與服務失敗有各自提示。網址只有固定狀態碼。
8. 使用者手動返回 Expo Go。AppState `active` 或「更新狀態」呼叫 `{"action":"status"}`，更新顯示名稱／連結狀態。App 重開也會重讀。

## Supabase 部署

需要：該 Supabase 專案的部署／migration 權限、專案 ref、資料庫連線認證，以及 Spotify Dashboard App 管理權。不要把憑證貼到聊天、GitHub 或 EXPO_PUBLIC 變數中。

先在 Spotify Dashboard 建立或選擇應用程式，將下列網址**逐字**填入 Redirect URI：

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/spotify-connect/callback
```

取得 Client ID。此實作使用 PKCE，不需要 Spotify Client Secret。確認測試者已符合該 Spotify App 當下的開發模式與使用者存取條件。

在 spholio repository 根目錄執行（先用測試 Supabase 專案驗收）：

```powershell
npx supabase login
$projectRef = 'YOUR_PROJECT_REF'
npx supabase link --project-ref $projectRef
npx supabase migration list
npx supabase db push --dry-run
# 確認 migration 清單只有預期新增項目後執行；禁止用 db reset 清空遠端。
npx supabase db push
```

既有專案若已有遠端 migration 歷史，而 repo 缺少那些檔案，先由整合者同步 baseline／歷史；不要直接 repair 成已套用。此 migration 只新增 Spotify 資料表及 RPC，不改現有社群表。

產生 secrets 檔案（`.env*.local` 已被 gitignore 排除）。以下只將隨機 key 寫入本地檔案，不輸出到終端：

```powershell
$spotifyClientId = Read-Host 'Spotify Client ID'
$tokenKey = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64'))"
@(
  "SPOTIFY_CLIENT_ID=$spotifyClientId"
  "SPOTIFY_REDIRECT_URI=https://$projectRef.supabase.co/functions/v1/spotify-connect/callback"
  "SPOTIFY_TOKEN_KEY=$tokenKey"
) | Set-Content -Encoding utf8 .env.spotify.local
npx supabase secrets set --env-file .env.spotify.local --project-ref $projectRef
npx supabase functions deploy spotify-connect --project-ref $projectRef
```

`SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY` 由 hosted Edge Functions 提供。`config.toml` 關閉 gateway JWT 檢查，因瀏覽器 callback 不帶 JWT；start/status **仍在程式內用 getUser 驗證 JWT**，不能移除。App 沿用 `.env.local` 中的 `EXPO_PUBLIC_SUPABASE_URL` 與 `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`，不得放入 service role 或加密 key。

## Token 保護與刷新

- `spotify_link_requests`、`spotify_connections` 開啟 RLS，撤銷 PUBLIC/anon/authenticated 所有 table 與 RPC 權限；僅 service_role 能使用。不建立客戶端可讀 token view。
- AES-256-GCM、每次隨機 nonce，以 user_id 和 access/refresh/verifier 用途作為 authenticated additional data，防止把密文搬到另一使用者或欄位。key 與資料庫分開存於 Edge secrets。備份 key 到團隊受控秘密管理工具；直接換 key 會使舊資料無法解密，輪替必須另做解密再加密 migration 或要求使用者重新連結。
- status 發現 token 在 60 秒內過期時，由後端使用 refresh token 換新 token；有新 refresh token 就替換，沒有則保留原值。短期資料庫 lease 避免同時刷新；重新綁定會取消舊 lease，舊刷新不能覆蓋新 token。
- `invalid_grant` 標記需重新連結；網路錯誤／Spotify 限流保留既有綁定，讓使用者稍後重試。App 不接觸 token。status 回傳保存的 profile，不會每次呼叫 `/me`；撤銷授權可能到下一次 token refresh 才反映。
- 所有回應 no-store；callback 無任意 redirect；不記錄授權網址、JWT、code、state、token 或 Spotify 原始錯誤回應。部署平台自身的 HTTP request logging 也應確認不保留 callback query。
- 已取消或失敗的請求保持消耗狀態直到重試覆蓋，防止重播。每使用者最多一筆；可在受控維護工作中清除 `expires_at < now()` 的 request，不刪除有效綁定。既有登入帳號刪除會 cascade 清除 Spotify 資料。

## GitHub Pages 部署

頁面原始檔在 `sites/spholio-connect/`：純靜態、無第三方 script、無追蹤、不接收 token、不使用 Expo Go 深層連結。成功提示是導覽訊息，任何人可手動更改 query，所以**以 App 查 DB 結果為準**。

指定 URL 需要獨立的 `hatrefishhh/spholio-connect` repository。只在 spholio 下開 Pages 會得到 `/spholio/`，不是要求的 URL。

已建立 [spholio-connect repository](https://github.com/hatrefishhh/spholio-connect)，啟用 Pages 並驗證 [公開頁面](https://hatrefishhh.github.io/spholio-connect/) 回傳 HTTP 200 與預期內容。GitHub connector 寫入回傳 403，改用本機既有 GitHub 登入完成部署；憑證未寫入程式或輸出。App/後端變更在 [Draft PR #1](https://github.com/hatrefishhh/spholio/pull/1)，尚未合併 develop。Supabase 尚未部署，公開頁面不代表 OAuth 已能完整使用。

安裝官方 GitHub CLI 並由使用者登入後，在 spholio 根目錄執行：

```powershell
winget install --id GitHub.cli --exact
# 安裝後開新終端
gh auth login
powershell -ExecutionPolicy Bypass -File scripts/deploy-spotify-pages.ps1
gh api repos/hatrefishhh/spholio-connect/pages --jq .status
```

腳本會建立 public repository（若不存在）、上傳四個靜態檔案，並將 Pages 指向預設分支根目錄。若已有同名頁面，會更新這四個檔案，其他檔案不變。所需權限：repository 建立、Contents write、Pages write、Administration write；登入帳號須為 hatrefishhh。不需要擴大 spholio 的 public/private 設定。

也可手動建立 public `spholio-connect` repo，將四個檔案置於根目錄，再於 Settings → Pages 選 Deploy from a branch、main、/ (root)。等待部署完成後驗證根網址與 `?status=success`、`cancelled`、`invalid`、`failed`、`already-linked`。不需要 GitHub Actions secret。

## 已執行與待實機驗收

已通過 App `npx tsc --noEmit`、`npm run lint`；原先 CSS 型別缺失由 `src/types/styles.d.ts` 補齊。Edge Functions 另用 Deno 檢查，不交給 App 的 TypeScript/ESLint。

```powershell
deno check --no-config supabase/functions/spotify-connect/index.ts
deno test --no-config supabase/functions/spotify-connect/crypto_test.ts
# SQL 測試不需連線正式資料庫；將測試套件裝到獨立目錄。
npm install --prefix ../spotify-validation --no-save --package-lock=false @electric-sql/pglite
node scripts/test-spotify-db.mjs ../spotify-validation/node_modules/@electric-sql/pglite/dist/index.js
node scripts/test-spotify-page.mjs
```

已測：RFC 7636 challenge、隨機 state、加密往返／防竄改／跨使用者不可解密；真實 PostgreSQL 引擎（PGlite）執行 migration、anon/authenticated 拒絕讀表／呼叫 RPC、30 秒限制、錯誤 state、重播、過期、新舊請求交錯、Spotify ID 唯一性；返回頁全部狀態與任意 query 輸入處理、部署腳本 PowerShell 語法。PGlite 是單一程序測試，非遠端多連線壓力測試。尚未完成頁面視覺截圖與 iPhone 實機驗收。

尚需部署後用 iPhone + Expo Go 與兩個測試帳號驗收：

1. 未登入不能 start/status（401）；假 JWT、其他 user_id 不可綁定。
2. A 在 App 建立請求 → Spotify 授權 → 頁面成功 → 手動回 App，顯示正確 Spotify 名稱。檢查 App/Pages/network 中沒有 Spotify token。
3. 取消授權、過期 10 分鐘、重播 callback、快速重按、服務中斷皆不能誤顯示實際綁定成功。
4. A/B 同時連結，不能讀到彼此狀態；同一 Spotify ID 不可被另一 Spholio 帳號占用。
5. token 過期時成功刷新；無新 refresh token 時保留原值；撤銷授權後需重新連結；兩個 status 並發及 re-link 與 refresh 並發不覆蓋新資料。
6. 切換 Spholio 登入帳號、App 被關閉重開、Safari/Expo Go 來回切換與手動更新均正常。

官方依據：[Spotify PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow)、[Supabase Function auth](https://supabase.com/docs/guides/functions/auth)、[Expo 58 Linking](https://docs.expo.dev/versions/v58.0.0/sdk/linking/)、[React Native AppState](https://reactnative.dev/docs/appstate)、[GitHub Pages API](https://docs.github.com/en/rest/pages/pages)。
