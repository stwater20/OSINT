# OSINT Lab 開源情報實驗室

[全球情報](https://osint.sectools.tw/) · [台灣公開資料](https://osint.sectools.tw/taiwan.html) · [實戰手冊](https://osint.sectools.tw/learn.html) · [每日挑戰](https://osint.sectools.tw/cases.html) · [分析工作臺](https://osint.sectools.tw/desk.html) · [AI 查證](https://osint.sectools.tw/ai.html) · [請我喝咖啡](https://buymeacoffee.com/stwater20)

繁體中文的公開來源調查練習站。全球情報與台灣公開資料共用一套資源索引。按 / 聚焦搜尋框，輸入關鍵字可跨區搜尋。點名稱直接開啟來源，點用途或圖譜節點看使用方式和相關來源。不同來源之間的連線表示可一起查證的問題，仍需使用者逐項核對。每日挑戰依裝置日期從七題中輪替。收藏、答題進度和筆記由瀏覽器 localStorage 保存，清除網站資料後無法復原。工作臺可匯出 Markdown。

AI 查證頁只在使用者點擊後嘗試呼叫已就緒的瀏覽器 LanguageModel。若裝置或語言不支援，可以手動複製提示詞。請勿輸入敏感資料，輸出應回到原始來源複核。

## 本機維護

- resources.txt（全球）和 taiwan.txt（台灣）每列以 | 分隔，依序為分類、用途、名稱、網址（省略 https://）、說明、關鍵字、唯一 ID、圖譜短名和圖示。
- sections.mjs 包含手冊、題庫及互動頁面，app.js 負責互動。
- 使用 `node build.mjs` 重新產生靜態 HTML、robots.txt 和 sitemap.xml。以 `python3 -m http.server 8080 --bind 127.0.0.1` 預覽。原始碼及輸出一併提交，GitHub Pages 從 main 根目錄部署。

- catalog.mjs 定義分類和可交叉查證的來源配對。每筆至少需要兩個相關來源。explore.js 管理搜尋、書籤和互動圖譜，icons.js 提供圖示。
- assets/summer.webp 是為本站生成的原創情境插畫。導覽列的暫停按鈕可以切換動效，初次造訪會採用裝置的減少動態偏好。
- 舊的 data.sectools.tw 只用於轉址。有本機收藏時，使用者可選擇透過網址片段帶入對應的公開站點，匯入後移除片段。兩份目錄與所有網站功能均在本專案維護。
