# OSINT Lab 開源情報實驗室

[全球情報](https://osint.sectools.tw/) · [台灣公開資料](https://osint.sectools.tw/taiwan.html) · [實戰手冊](https://osint.sectools.tw/learn.html) · [每日挑戰](https://osint.sectools.tw/cases.html) · [分析工作臺](https://osint.sectools.tw/desk.html) · [AI 查證](https://osint.sectools.tw/ai.html) · [請我喝咖啡](https://buymeacoffee.com/stwater20)

繁體中文的公開來源調查練習站。全球情報與台灣公開資料共用一套資源索引。按色票切換分類與主題色，可直接搜尋、收藏或從目前的篩選結果抽一顆扭蛋。點開彩球即可查看來源、使用方式與官方連結。每日挑戰依裝置日期從七題中輪替。收藏、答題進度和筆記由瀏覽器 localStorage 保存，清除網站資料後無法復原。工作臺可匯出 Markdown。

AI 查證頁只在使用者點擊後嘗試呼叫已就緒的瀏覽器 LanguageModel。若裝置或語言不支援，可以手動複製提示詞。請勿輸入敏感資料，輸出應回到原始來源複核。

## 本機維護

- resources.txt（全球）和 taiwan.txt（台灣）每列以 | 分隔，依序為分類、用途、名稱、網址（省略 https://）、說明、關鍵字。
- sections.mjs 包含手冊、題庫及互動頁面，app.js 負責互動。
- 使用 `node build.mjs` 重新產生靜態 HTML、robots.txt 和 sitemap.xml。以 `python3 -m http.server 8080 --bind 127.0.0.1` 預覽。原始碼及輸出一併提交，GitHub Pages 從 main 根目錄部署。

- machine.svg 與 machine.js 提供原創扭蛋機和球體碰撞動畫，支援減少動態效果。assets/serif.woff2 為 Noto Serif TC 的標題字型子集，授權位於 assets/OFL.txt。
- 舊的 data.sectools.tw 只用於轉址。有本機收藏時，使用者可選擇透過網址片段帶入對應的公開站點，匯入後移除片段。兩份目錄與所有網站功能均在本專案維護。
