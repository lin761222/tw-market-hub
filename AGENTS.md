# AGENTS.md — 台股情報站（Market Hub）跨 AI 更新規範

本文件是本倉庫（GitHub Public Repo）的**唯一共用作業規範**。
無論由哪個 AI 平台（Antigravity、Claude、Codex、ChatGPT、Gemini 或自動化腳本）執行每日排程，皆必須嚴格遵守本規範更新對應的 JSON 資料檔，以確保網頁（GitHub Pages）與所有下游平台（LINE GAS / Notion）讀取一致結構。

---

## 1. 排程分工表（各改各的 JSON，絕不互覆）

| 任務名稱 | 執行時間（Asia/Taipei） | 寫入目標（同步寫一份 `latest.json` ＋ 一份日期存檔） | 對應 Schema |
| :--- | :--- | :--- | :--- |
| **早盤分析** | 週一至週五 **07:15** | `data/morning/latest.json`<br>`data/morning/YYYY-MM-DD.json` | `docs/schemas/morning.schema.json` |
| **盤後解析** | 週一至週五 **15:15** | `data/after-hours/latest.json`<br>`data/after-hours/YYYY-MM-DD.json` | `docs/schemas/after-hours.schema.json` |
| **分析師摘要** | 週一至週五 **18:15** | `data/analysts/latest.json`<br>`data/analysts/YYYY-MM-DD.json` | `docs/schemas/analysts.schema.json` |
| **盤面雷達** | 盤前／盤後同步（選用） | `data/radar/latest.json`<br>`data/radar/YYYY-MM-DD.json` | `docs/schemas/radar.schema.json` |

更新任一區塊後，也請同步更新 `data/manifest.json` 內該區塊的 `dates` 陣列（新日期放前面、去重）與頂層 `generatedAt`（ISO-8601，`+08:00`）。

---

## 2. 數據真實性與隱私鐵則（零編造）

1. **只寫真實查到的數據與公開資訊**：嚴禁憑印象填數字、補漲跌幅、捏造 YouTube 連結或編造分析師言論。
2. **查不到／尚未公布／尚未收盤**：一律填 `"—"`（或註明 `"—（尚未公布）"` / `"—（尚未收盤）"`），絕不拿盤中價冒充收盤價。
3. **月轉折公式**：依《找出飆股穩穩賺》公式固定為 **（前兩個月最高 ＋ 前兩個月最低）÷ 2**；若不計算或未取得前兩月高低點則直接不寫。
4. **三大法人與收盤價官方來源原則**：15:15 排程若三大法人僅有盤後初步數字，必須於 `note` 標註「初步」；**18:15 排程須順便以證交所 `BFI82U` 官方數據覆寫當日 `data/after-hours/latest.json`（及日期封存）**。個股收盤價一律以 **證交所（`STOCK_DAY`）／櫃買官方** 為準，不使用玩股網。
5. **台股代號與公司名稱雙重核對**：寫入 JSON 前必須確認代號與名稱完全一致（例：`6173 信昌電`、`8042 金山電`），絕不憑同音字或印象配對。
6. **公開倉庫隱私鐵則**：本 repo 為 Public，**嚴禁寫入**任何個人 NotebookLM 筆記本連結、API 金鑰／Token、VIP 名單或個人損益（未實現／已實現）。
7. **封存與索引一致**：寫進 `data/manifest.json` 的每個 `dates` 日期，必須在對應 `data/<section>/YYYY-MM-DD.json` 實際存在，避免下游 404；同時保留既有欄位名稱不可改名（供「台股研究室」自動讀取）。
   - `morning`：`headline`、`focusPoints`、`markets`、`usTwLinks`、`omittedStocks`、`news`、`economicCalendar`、`calendarNote`、`disclaimer`
   - `after-hours`：`headline`、`kpis`、`institutional`、`futuresChips`、`sectorRotation`
   - `analysts`：`consensus`、`summary`、`channels`、`consensusStocks`、`commonThemes`、`divergences`
8. **不推薦個股與買賣點**：分析師摘要與台股連動判讀僅作資訊整理與風險控管，禁止給出買賣推薦或目標價。
9. **必須保留免責聲明**：早盤 `disclaimer` 固定包含「連動僅為參考非保證，開盤仍須觀察台股同族群是否齊漲齊跌。」
10. **休市日處理**：若當日為台股休市日（國定假日／颱風假），盤後與分析師排程可直接簡短回報休市，不需覆蓋既有 `latest.json`。

---

## 3. 各排程內容重點

### A. 早盤分析（07:15）→ `data/morning/latest.json`
- **全球與隔夜美股（13 項）**：`NQ=F`、`^SOX`、`ES=F`、`YM=F`、`^VIX`（警戒分級：`<15 平穩 / 15–20 注意 / 20–30 警戒 / >30 恐慌`）、`^TNX`、`DXY`、`TWD=X`、`GC=F`、`TSM`、日經 225、KOSPI、台指期夜盤（05:00 收盤）。
- **重點 15 檔美股—台股連動**：`MU、LITE、MRVL、AMD、AVGO、INTC、ASML、GOOG、AMZN、MSFT、TSLA、AAPL、NVDA、META、SPCX`
  - `|漲跌%| >= 1%` 全數放入 `usTwLinks`（依 `|漲跌%|` 由大到小排序）；
  - `< 1%` 若有重大財報或突發消息放入 `usTwLinks` 並設 `"majorNewsOnly": true`，否則放入 `omittedStocks`。
- **新聞 5–8 則**（含來源媒體或連結）＋ **重要經濟數據**（FOMC/CPI/非農/PCE = 5 星，零售/PMI/失業金 = 3 星；含台灣時間、預測／前值／實際）。
- **三大早盤焦點**：族群方向、權值觀察、風險變數。

### B. 盤後解析（15:15）→ `data/after-hours/latest.json`
- **核心指標**：加權指數、櫃買指數、成交金額、新台幣收盤（可含台指期日盤）。
- **三大法人買賣超**：外資／投信／自營商／合計（15:15 尚未公告則標 `"amount": null` 或 `"note": "尚未公告"`，絕不編造）。
- **外資期貨與強弱族群**＋ **重點觀察股（8 檔）**：`2330 台積電、3665 貿聯-KY、2059 川湖、3533 嘉澤、2345 智邦、7769 鴻勁、6442 光聖、2308 台達電`。
- 若該執行環境有授權 Notion，可同步依 `stock-notion-update` 規則更新 Notion「📈 股票紀錄」。

### C. 分析師摘要（18:15）→ `data/analysts/latest.json`
- 固定追蹤清單以 [`data/analysts/channels.json`](data/analysts/channels.json) 為準（共 9 位啟用頻道：**藍登耀、紀緯明、艾綸說、李忠興、老王愛說笑、李蜀芳、林鈺凱、阮蕙慈、鄭瑞宗**；若有查無新片之頻道請標註 `"—"`，絕不編造）。
- **逐位追問個股（必做，防漏抓同音字）**：當影片全部匯入 NotebookLM（或整理工具）後，除了做整體總結外，**必須針對每位分析師各別再追問一次**「列出該影片提到的所有個股名稱與簡短觀點」，並留意 YouTube 語音辨識同音校正（例：`支通→資通`、`林群→凌群`、`官帽→關貿`、`01→零壹`）。
- **頂部共識個股統計（`consensusStocks`）**：彙整所有分析師的 `mentionedStocks`，找出 **至少 2 位提及** 的個股，依提及人數由多到少寫入 `consensusStocks`（欄位：`stock`、`count`、`analysts`），並明確標註「僅統計提及次數，不把提及等同推薦」。
- 每位頻道記錄：
  - `channel`（頻道名稱）、`videoTitle`（影片標題）、`publishedAt`（`YYYY-MM-DD`）、`url`（查到的真實連結或 `"—"`）
  - `stance`（`"bullish"` / `"neutral"` / `"bearish"`）
  - `keyPoints`（大盤多空、主流族群重點陣列）
  - `mentionedStocks`（點名個股，如 `["2330 台積電"]`）
  - `sopNote`（風險控管與 SOP 檢核，不給推薦指數；與分析師觀點衝突時以 SOP 為準）
- 另將所有查到的 YouTube 連結彙整到 `notebookLmLinks` 陣列，方便一鍵複製做深度整理。

---

## 4. 寫入後必跑驗證與 Git 同步流程

1. 確認本機 JSON 通過驗證（無格式錯誤、無缺漏必填欄位）：
   ```bash
   python scripts/validate_data.py
   ```
2. 若本倉庫已綁定 Git remote，依序同步並推送（避免多個排程互相衝突）：
   ```bash
   git pull --rebase
   git add data/
   git commit -m "data(<section>): update YYYY-MM-DD"
   git push
   ```
   *(其中 `<section>` 為 `morning`、`after-hours` 或 `analysts`；推送前若沒有任何變更則跳過 commit。)*
