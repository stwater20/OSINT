import {scenarios as enscenarios, modelCopy as enmodelCopy} from "./i18n/course.mjs";
// First-party guidance is linked from each choice. No SDK or external requests.
const models = [
  [
    "ChatGPT",
    "https://chatgpt.com/",
    "如果有搜尋功能，請開啟搜尋。點開答案附的連結，比對原文與日期。",
    "先寫出查證範圍與日期，再用表格對應每個主張、依據和限制。分開列出原始來源與轉載。",
    "https://help.openai.com/en/articles/10032626-prompt-engineering-best-practices-for-chatgpt",
  ],
  [
    "Claude",
    "https://claude.ai/new",
    "比對長文時可附原始文件，要求先列引文再做判斷。",
    "將每份資料當作獨立文件。先摘錄與問題直接相關的短句，附文件編號、頁碼或段落，再逐一檢查結論是否受到引文支持。",
    "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations",
  ],
  [
    "Gemini",
    "https://gemini.google.com/app",
    "可用時點選「再次確認回覆」。相關連結還要親自打開核對。",
    "分開整理每份素材。用「可直接觀察、推測、還需查證」三欄整理發現，逐項對照來源和相反證據。",
    "https://support.google.com/gemini/answer/14143489",
  ],
  [
    "Perplexity",
    "https://www.perplexity.ai/",
    "把地區和日期寫清楚，展開來源列表查看原始報告。",
    "以來源清單開頭，註明發布機構、年份和資料涵蓋期間。優先核對第一手資料，標示互相轉載、無法開啟或只有搜尋摘要的結果。",
    "https://www.perplexity.ai/help-center/en/articles/10352971-practical-tips-for-using-perplexity",
  ],
  [
    "Copilot",
    "https://copilot.microsoft.com/",
    "說明你想做的決定和可用證據，貼上關鍵段落或附檔。",
    "以供一般讀者核對的簡報格式作答。先列目標、背景、可用來源，再列事實對照與尚缺的資料。",
    "https://support.microsoft.com/en-us/topic/learn-about-copilot-prompts-f6c3b467-f07c-4db1-ae54-ffac96184dd5",
  ],
];
const scenarios = [
  [
    "新聞與傳言",
    "book",
    "把轉傳的原句貼上來，附上地點、日期或報導連結。",
    "這篇貼文說市立圖書館從下週起週末停開，整個城市都適用嗎？",
    "社群貼文只提到『總館下週六閉館維修』，沒有附完整公告。",
    "分開列出事件日期與發布日期，辨別發文者、引述對象和轉載鏈。核對公告適用對象與有效期間，找出是否以偏概全。",
    "事實查核",
  ],
  [
    "圖片與截圖",
    "camera",
    "遮住姓名和帳號，再到模型網站附上原圖。無法上傳時可描述招牌、文字和畫面。",
    "這張標成今年颱風災情的照片，有可能是舊照嗎？",
    "畫面是一座淹水的紅橋，右上角印有 2019 年的活動名稱。",
    "分列可見文字、地標、季節與不確定細節。看不到圖片就說明限制。提供三組反向搜圖關鍵字，核對最早可證實的版本，不可憑畫風斷定真假。",
    "以圖搜圖",
  ],
  [
    "影片與聲音",
    "motion",
    "附上影片截圖或對話原文，寫下是第幾分幾秒。如果 AI 看不到影片，就貼出前後幾句話。",
    "這段演講是否真的宣布取消活動？",
    "00:14 主持人說『如果持續下雨』。\n00:18 短片只留下『我們將取消活動』。",
    "用時間碼整理畫面、字幕、聲音與剪輯缺口，檢查條件句和省略語境。未取得原始音軌或畫面時請註明，不判定是否合成。",
    "影音比對",
  ],
  [
    "網頁與公告",
    "history",
    "貼原始網址和存檔日期。請勿貼上私人分享連結或登入用網址。",
    "活動報名截止日有改過嗎？",
    "3 月 2 日舊版寫 3 月 10 日截止。\n3 月 8 日新版寫延至 3 月 17 日。",
    "逐版比較日期、發布者、欄位與條款。區分生效日、修訂日和被存檔的時間，標出缺失的版本。",
    "網頁存檔",
  ],
  [
    "文件與研究",
    "file",
    "附公開 PDF 或貼上相關段落，保留頁碼、標題和版本。",
    "研究有證明每天多走路能提高考試分數嗎？",
    "第 4 頁寫兩者呈正相關。\n第 9 頁限制提到未控制睡眠和年齡。",
    "先核對頁碼及原句，再比較研究問題、樣本、方法、限制和結論。區分相關與因果，讀不到的圖表請要求補附。",
    "研究文獻",
  ],
  [
    "數字與圖表",
    "chart",
    "附原始表格或貼幾列資料，保留欄名、單位和計算方法。",
    "失業率從 4% 變成 5%，算是增加 1% 嗎？",
    "去年 4%，今年 5%。兩年都使用同一調查方法。",
    "列出原值、分母、單位、算式和結果，區分百分比與百分點。核對期間與樣本變化，不用無來源的數字填補缺漏。",
    "跨國指標",
  ],
  [
    "地點與時間",
    "map",
    "描述公開場所、可見地標、方位與時間，不提供私人行蹤。",
    "照片拍攝地的當地時間，和新聞標示的日期一致嗎？",
    "公開活動照片標註 4 月 1 日 18:00 UTC，新聞寫台北 4 月 2 日。",
    "將時間換算到同一時區，說明跨日和夏令時間。列出可比對的公開地標和可排除的假設，禁止辨識或追蹤私人個體。",
    "街景定位",
  ],
  [
    "商家與防詐",
    "shield",
    "只寫網站名稱或廣告原句。刪掉帳密、電話、訂單和付款資料。",
    "店家聲稱是政府合作廠商，這樣就能放心轉帳嗎？",
    "廣告寫『官方指定合作夥伴』，沒有機關名稱或採購案號。",
    "分開核對公司登記、網站歸屬、政府合作與付款要求。提出獨立查詢管道，不點可疑連結。公司存在不能證明聯絡人有權收款。",
    "公司登記",
  ],
];
if (process.argv.includes("--english")) {
scenarios.splice(0,scenarios.length,...enscenarios);
models.forEach((m,i)=>m.splice(2,2,...enmodelCopy[i]));
}
export function reviewForm(icon) {
  return `<div id="review" class="reviewLayout">
 <section><h2>1　你手上有什麼？</h2><div class="scenarioGrid">${scenarios.map(([name, img], i) => `<button type="button" data-case="${i}" aria-pressed="${!i}">${icon(img)}${name}</button>`).join("")}</div>
 <p id="caseHelp"></p><button type="button" id="sample">先看範例</button>
 <label>你想確認什麼？<textarea id="claim" name="claim" rows="3" maxlength="1800"></textarea></label>
 <label>原文或連結（選填）<textarea id="evidence" name="sources" rows="5" maxlength="12000" placeholder="貼上公開網址或引文，每行一筆。請先移除個資。"></textarea></label>
 <label class="only"><input type="checkbox" id="only"> 請 AI 只看我提供的資料，不上網搜尋</label>
 <a id="findTools">查詢相關工具</a></section>
 <section><h2>2　想問哪個 AI？</h2><div class="modelTabs">${models.map(([name], i) => `<button data-model="${i}" type="button" aria-pressed="${!i}">${name}</button>`).join("")}</div>
 <p id="modelTip"></p><a id="modelGuide" target="_blank" rel="noopener noreferrer">閱讀官方指南</a>
 <h2>3　複製這段話，貼給 AI</h2>
 <textarea id="promptText" aria-label="查證提問預覽" rows="11" readonly></textarea>
 <div class="reviewActions"><button class="primary" id="copyPrompt">複製提問</button><a id="launch" target="_blank" rel="noopener noreferrer"></a></div><p id="copyStatus" role="status"></p>
 <p>這裡只幫你整理文字。按「開啟」後，自己貼上問題和需要的附件。送出前再檢查一次有沒有私人資料。</p></section>
 </div>
 <section class="box reviewNotes"><h2>AI 回答後，點開一個來源看看</h2><p>打開來源，搜尋 AI 引用的原句。核對原文的日期、地區和例外條件。若找不到原句，先把這句話標成「還不能確定」。兩篇報導若都引用同一份新聞稿，只算一個來源。</p>
 <p>可接著問「哪一條結論最缺乏直接證據？請列出原文位置和一個能推翻它的可能情況。」</p>
 <p>延伸閱讀　<a href="https://help.openai.com/en/articles/9237897-chatgpt-search">ChatGPT 搜尋</a> · <a href="https://help.openai.com/en/articles/8400551-chatgpt-image-inputs-faq">圖片辨識限制</a> · <a href="https://help.openai.com/en/articles/8555545-file-uploads-faq">檔案分析</a> · <a href="https://support.claude.com/en/articles/10684626-enabling-and-using-web-search">Claude 搜尋</a> · <a href="https://ai.google.dev/gemini-api/docs/prompting-strategies">Gemini 提問指南</a></p></section>
 <script type="application/json" id="recipes">${JSON.stringify({ models, scenarios }).replaceAll("<", "\\u003c")}</script>`;
}
