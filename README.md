# 台股情報站 · Market Hub

以 **GitHub Public Repo + GitHub Pages** 打造的單一資料源（Single Source of Truth）台股早盤／盤後／分析師摘要整合儀表板。

## 跨 AI 共用規範
> 任何 AI 平台（Antigravity、Claude、Codex、ChatGPT、Gemini）執行每日排程前，**請先閱讀 [`AGENTS.md`](AGENTS.md)**，並於寫入 JSON 後執行 `python scripts/validate_data.py` 驗證。

## 架構說明
- `index.html` / `styles.css` / `app.js`：零建置步驟（Zero Build），支援 **深色看盤風（Dark）與淺色清爽日報風（Light）即時切換**，自動記憶偏好。
- `AGENTS.md`：跨 AI 排程唯一作業規範。
- `docs/schemas/*.schema.json`：三份 JSON 的標準 Schema。
- `scripts/validate_data.py`：零依賴 JSON 格式驗證腳本。
- `data/manifest.json`：總索引（所有平台可先讀這份確認最新日期）。
- `data/morning/latest.json`：早盤分析（週一至週五 07:15 更新）。
- `data/after-hours/latest.json`：盤後解析（週一至週五 15:15 更新）。
- `data/analysts/latest.json`：分析師摘要（週一至週五 18:15 更新）。

## 本機預覽
因為瀏覽器安全限制不允許 `file://` 直接 `fetch()` JSON，請在本機資料夾執行：

```powershell
python -m http.server 8080
```

再打開 `http://localhost:8080`。

## 部署到 GitHub Pages（Public Repo）
1. 在 GitHub 建立新的 Public Repo（例如 `tw-market-hub`），將本資料夾檔案 push 上去。
2. 進入 Repo 的 **Settings → Pages → Build and deployment**：
   - Source 選 `Deploy from a branch`
   - Branch 選 `main`、資料夾選 `/ (root)` → Save
3. 完成後即可在 `https://<你的帳號>.github.io/tw-market-hub/` 瀏覽，其他平台（LINE GAS、Notion、其他 AI 專案）統一抓：
   - `https://raw.githubusercontent.com/<你的帳號>/tw-market-hub/main/data/morning/latest.json`
   - `https://raw.githubusercontent.com/<你的帳號>/tw-market-hub/main/data/after-hours/latest.json`
   - `https://raw.githubusercontent.com/<你的帳號>/tw-market-hub/main/data/analysts/latest.json`
