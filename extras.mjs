import { readFileSync as read } from "node:fs";
const get = (k) => JSON.parse(read("datasets/" + k + ".json", "utf8"));
export function extras({ t, nav, script, addPage, regions, root, store }) {
  const title = (z, e) => t(z, e);
  const input = (id, z, e, value) =>
    `<label>${t(z, e)}<input type="number" step="any" id="${id}" value="${value}" required></label>`;
  const select = (id, z, e) =>
    `<label>${t(z, e)}<select id="${id}"></select></label>`;
  const controls = `<div class="labhead">${select("locationLab", "選擇縣市", "Select region")}${select("whenLab", "統計期", "Period")}<button class="pill" id="playLab">${t("播放年份", "Play years")}</button></div>`;
  addPage(
    "map",
    t("台灣縣市人口地圖與人口金字塔", "Taiwan population map and age pyramids"),
    t(
      "點地圖看年齡結構、戶籍遷移和縣市排名。",
      "Explore registered population, age structure and regional rankings.",
    ),
    nav("map") +
      `<div class="lab"><div class="choices" id="mapChoices"></div>${controls}
 <div class="splitLab">
 <div><svg viewBox="0 0 390 480" id="island" role="group" aria-label="${t("台灣縣市", "Taiwan regions")}">${get(
   "map",
 )
   .map(
     (d, i) =>
       `<path data-area="${i + 1}" d="${d}" role="button" tabindex="0" fill-rule="evenodd" aria-label="${regions[i + 1]}"><title>${regions[i + 1]}</title></path>`,
   )
   .join("")}${[
   ["澎湖", "Penghu", 149],
   ["金門", "Kinmen", 255],
   ["連江", "Lienchiang", 345],
 ]
   .map(
     ([z, e, y]) =>
       `<text x="45" y="${y}" text-anchor="middle">${t(z, e)}</text>`,
   )
   .join("")}</svg>
 <div id="scaleLab"></div></div>
 <div><h2 id="regionLab"></h2><p class="readingLab" id="mapFact" aria-live="polite"></p>
 <h3>${t("各項指標在 22 縣市中的相對位置", "Relative position among 22 regions")}</h3><div id="radarLab"></div>
 <small>${t("越靠外圈代表該項數值在縣市中越高，並不代表表現越好。", "Further out means a higher value, not necessarily a better outcome.")}</small></div></div>
 <h2>${t("人口金字塔", "Population pyramid")} <span id="pyramidPlace"></span></h2>
 <div id="pyramidLab"></div>
 <h2>${t("名次怎麼變？", "Rank over time")}</h2><div id="rankPath"></div><div class="labscroll"><table id="rankingLab"></table></div>
 <p>${t("期末人口和年齡按戶籍計。出生與遷移採當年一月至標示月份的累計值，跨年比較時請留意月份是否相同。全台比率以全台人數計算。離島另圖放大。", "Population is measured at period end. Births and migration are year-to-date. Only compare like periods. National rates use national totals. Islands are shown as insets.")}</p>
 <div class="choices"><a href="https://statis.moi.gov.tw/micst/report/321060.xlsx">${t("內政部年齡統計", "MOI ages")}</a><a href="https://statis.moi.gov.tw/micst/report/321020.xlsx">${t("出生與遷移", "Vital events")}</a><a href="https://github.com/g0v/twgeojson">g0v twgeojson · CC0</a></div></div>` +
      script({ regions, records: get("regions") }, "regional"),
  );
  addPage(
    "monitor",
    t(
      "台灣發電結構與水庫蓄水率",
      "Taiwan electricity mix and reservoir levels",
    ),
    t(
      "查看發電功率和各水庫最近的觀測時間。",
      "Read the power mix and see when each reservoir was measured.",
    ),
    nav("monitor") +
      `<section class="lab"><h2>${t("最近一次發電結構", "Power generation snapshot")}</h2><p id="feedTime"></p><div id="generationLab"></div><p>${t("取台電分類小計，民營燃料併入同類。顯示瞬時功率，並非一天的發電量。本站每小時排程檢查，實際時間見上方。", "Taipower fuel subtotals include private producers. Values are instantaneous power, not daily energy. Scheduled hourly. Check the timestamp above.")}</p><div class="choices"><a target="_blank" rel="noopener" href="https://service.taipower.com.tw/data/opendata/apply/file/d006001/001.json">${t("開啟台電即時資料", "Live Taipower feed")}</a><a href="https://data.gov.tw/dataset/8931">${t("台電資料說明", "Taipower metadata")}</a><a href="data/taiwan/renewables.html">${t("歷年再生能源占比", "Renewable share by year")}</a></div><h2>${t("水庫有效蓄水率", "Reservoir storage")}</h2>
 <p>${t("有效蓄水量除以有效容量。單位是萬立方公尺，逐站列出台灣時間，缺測不補零。", "Water stored divided by effective capacity. Figures in 10,000 m³. Times are local to Taiwan. Missing readings are omitted.")}</p><p id="waterStatus" role="status"></p><div id="waterLab"></div><div class="choices"><a href="https://data.gov.tw/dataset/45501">${t("水利署水情", "WRA water storage")}</a><a href="https://data.gov.tw/dataset/41568">${t("水庫容量", "Reservoir capacity")}</a></div></section>
 <script src="${root}datasets/feeds.js"></script>` +
      script({ page: "feeds" }, "utility"),
  );
  addPage(
    "verify",
    t("數字查證與通膨換算器", "Check numbers and adjust for inflation"),
    t(
      "把百分比換回人數，試算人均數字和不同年份的購買力。",
      "Recover counts, calculate per-capita rates and compare purchasing power.",
    ),
    nav("verify") +
      `<div class="lab"><div class="mathCards">
 <section><h2>${t("增加幾個人？", "What is the actual change?")}</h2>${input("baseN", "原本人數", "Starting count", 5000)}${input("rateN", "增減率 (%)", "Change (%)", -8)}<output id="afterN"></output></section>
 <section><h2>${t("百分比背後的人數", "From a share to a count")}</h2>${input("poolN", "總人數", "Total", 2400)}${input("shareN", "占比 (%)", "Share (%)", 12.5)}<output id="countN"></output></section>
 <section><h2>${t("換算每人或每十萬人", "Per-capita comparison")}</h2>${input("valueN", "總額或件數", "Total or events", 320)}${input("popN", "人口", "Population", 800000)}<output id="perN"></output></section>
 <section><h2>${t("相當於當時多少錢？", "Equivalent purchasing power")}</h2>${input("moneyN", "金額（新台幣）", "Amount (NT$)", 1000)}<div class="pair">${select("date1", "原始月份", "From")}${select("date2", "換算月份", "To")}</div><output id="adjustN"></output><a href="data/taiwan/cpi.html">${t("主計總處物價指數", "DGBAS consumer prices")}</a></section>
 </div><h2>${t("同一組數字，為什麼看起來不同？", "How scales change the story")}</h2><p>${t("輸入兩個數字，比較從零開始與截短的長條。試著再到交叉分析改變期間和座標軸。", "Compare bars starting from zero with truncated ones. Try changing the period and axes in Compare.")}</p><div class="pair">${input("smallN", "第一期", "Period A", 97)}${input("largeN", "第二期", "Period B", 100)}</div><div id="mislead"></div><a href="compare.html">${t("用公開資料試試", "Try public data")} →</a></div>` +
      script({ cpi: store["tw-cpi"].TWN }, "utility"),
  );
  addPage(
    "workbench",
    t(
      "查證工具箱｜網頁比對、EXIF、PDF 表格",
      "Research tools · Compare pages, inspect EXIF and extract PDF tables",
    ),
    t(
      "比較文件、檢查照片、把 PDF 表格轉成試算表。",
      "Compare versions, inspect photos and turn PDF tables into CSV files.",
    ),
    nav("workbench") +
      `<div class="lab"><div class="choices"><a href="#archives">${t("歷史網頁", "Archives")}</a><a href="#diff">${t("文件比對", "Compare text")}</a><a href="#exif">EXIF</a><a href="#pdf">PDF</a><a href="desk.html">${t("時間軸與報告", "Timeline & reports")}</a></div>
 <p>${t("檔案和貼上的文字都留在這個分頁。只有查網頁存檔會把你輸入的公開網址送到 Internet Archive。", "Files and pasted text stay in this tab. Archive lookups send the public URL to Internet Archive.")}</p>
 <section id="archives"><h2>${t("查同一頁在兩個日期的版本", "Find two archived versions")}</h2><label>${t("公開網址，請移除私人參數", "Public URL without private parameters")}<input id="archiveURL" type="url" placeholder="https://example.org/"></label>
 <div class="pair"><label>A<input id="dateA" type="date" value="2020-01-01"></label><label>B<input id="dateB" type="date" value="2024-01-01"></label></div>
 <button class="pill" id="lookup">${t("查詢兩個日期", "Find snapshots")}</button><p id="archiveResults" role="status"></p></section>
 <section id="diff"><h2>${t("哪些句子改了？", "What changed?")}</h2><p>${t("貼上兩份原文，或各選一個文字檔、HTML 或文字型 PDF。按段落與句子比對。", "Paste both versions or select text, HTML or text-based PDF files. Compare paragraphs and sentences.")}</p><div class="pair">${["A", "B"].map((c) => `<label>${c}<input type="file" id="doc${c}" accept=".txt,.csv,.md,.html,.htm,.pdf"><textarea id="text${c}" rows="6"></textarea></label>`).join("")}</div><div class="choices"><button id="runDiff">${t("比對文字", "Compare text")}</button><button id="demoDiff">${t("試用範例", "Load example")}</button></div><div id="differences" role="status"></div></section>
 <section id="exif"><h2>${t("照片的拍攝資訊", "Photo metadata")} · EXIF</h2><p>${t("相機日期和座標可能被修改或移除。分享結果前請遮蔽私人位置。", "Camera times and coordinates can be modified or removed. Hide private locations before sharing.")}</p><input id="photoLab" aria-label="EXIF" type="file" accept="image/jpeg,image/png,image/heic,image/webp"><div id="photoInfo" role="status"></div></section>
 <section id="pdf"><h2>${t("把 PDF 表格轉成試算表", "Extract a PDF table")}</h2><p>${t("適用於可選取文字的 PDF，掃描圖檔需先做文字辨識。可調整欄位間距，匯出前請核對欄位和總數。", "Use a PDF with selectable text. Scans need OCR first. Adjust column gaps and check totals before exporting.")}</p><input type="file" id="pdfLab" aria-label="PDF" accept=".pdf"><div class="pair">${input("pdfPage", "頁碼", "Page", 1)}${input("pdfGap", "分欄間距（點）", "Column gap (pt)", 12)}</div><div class="choices"><button id="extractLab">${t("預覽表格", "Preview table")}</button><button id="exportLab" disabled>CSV ↓</button></div><p id="pdfStatus" role="status"></p><div class="labscroll"><table id="pdfTable"></table></div></section>
 <small>PDF.js · <a href="${root}vendor/pdfjs-LICENSE.txt">Apache 2.0</a>　exifr · <a href="${root}vendor/exifr-LICENSE.txt">MIT</a></small></div>` +
      script({ page: "files" }, "files"),
  );
}
