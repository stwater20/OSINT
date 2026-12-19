import population from "./population.json" with { type: "json" };
const { years, counts } = population;
const options = (values, current) =>
  values
    .map((v) => `<option ${v === current ? "selected" : ""}>${v}</option>`)
    .join("");
const cities = Object.keys(counts);
export const chartTitle = "台灣人口變化｜各縣市人口趨勢與增減排名";
export const chartIntro = "選兩個地方，比比看人口變化。";
export const charts = `<div id="population">
<div class="chartHead"><div><small>內政部戶籍資料　·　每年 12 月底</small><h2>各縣市人口變化</h2></div>
<div class="metric" role="group" aria-label="折線圖與排名的單位"><button data-unit="rate" aria-pressed="true">增減率</button><button data-unit="change" aria-pressed="false">增減人數</button><button data-unit="count" aria-pressed="false">總人數</button></div></div>
<div class="chartFilters"><label><i></i>地區<select id="region">${options(cities, "臺北市")}</select></label><label><i></i>比較<select id="against">${options([...cities, "不比較"], "桃園市")}</select></label><label>從<select id="since">${options(years.slice(0, -1), years[0])}</select></label><label>到<select id="until">${options(years.slice(1), years.at(-1))}</select></label></div>
<p id="takeaway" role="status"></p>
<div id="trend" tabindex="0" role="group" aria-label="人口折線圖，用左右鍵選年份，完整數字在頁尾表格"></div>
<div id="readout" aria-live="polite"></div>
<p class="chartNote" id="readHelp"></p>
<div class="chartHead"><h2 id="rankTitle">22 縣市排名</h2><button id="saveStats">下載表格 CSV</button></div>
<p class="chartNote">點縣市名稱，把它放進上方折線圖。長條越長，數值離零越遠。</p>
<div id="ranks"></div><button id="moreRanks" aria-expanded="false">看全部 22 個縣市</button>
<details class="box" id="chartTable"><summary>查看各年原始人數</summary><div tabindex="0"><table><caption>每年 12 月底戶籍人口，單位為人</caption><thead><tr><th>地區</th>${years.map((y) => `<th>${y}</th>`).join("")}</tr></thead><tbody>${cities.map((c) => `<tr><th scope="row">${c}</th>${counts[c].map((n) => `<td>${n.toLocaleString("en-US")}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
<section class="chartSource"><h3>這些數字怎麼來的？</h3>
<p>取自<a href="https://statis.moi.gov.tw/micst/webMain.aspx?k=menum" target="_blank" rel="noopener noreferrer">內政統計月報</a>表 1.9「縣市各月現住人口」。打開<a href="https://statis.moi.gov.tw/micst/report/321090.xlsx">原始試算表</a>，選各年度分頁，看 12 月底那一欄。本站收錄 ${years[0]} 至 ${years.at(-1)} 年。</p>
<p>這裡算的是戶籍登記在當地的人。有人在外地工作，戶籍仍留在家鄉。光看這張圖，無法知道實際住在當地的人有多少，也無法判斷人口變化的原因。</p>
<a href="taiwan.html#tool=population">自己查鄉鎮人口</a>　<a href="guides/16.html">練習看懂百分比</a></section></div>
<script id="series" type="application/json">${JSON.stringify(population)}</script><script src="charts.js?v=16" defer></script>`;
