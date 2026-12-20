import { readFileSync } from "node:fs";
const get = (name) => JSON.parse(readFileSync("datasets/" + name + ".json"));
export function explorer(slug, { store: D, names, t, root }) {
  if (!["transactions", "procurement"].includes(slug)) return "";
  const fmt = (n) => n.toLocaleString("en-US");
  const choices = (labels) =>
    labels.map((v, i) => `<option value="${i}">${v}</option>`).join("");
  let body = "";
  if (slug === "transactions") {
    const releases = get("deeds"),
      periods = Object.keys(releases).reverse(),
      places = Object.keys(D["tw-deeds-sale-count"]);
    const series = ["sale", "presale", "lease"].map((kind) => [
      t(
        ...{
          sale: ["住家買賣", "Home sales"],
          presale: ["預售屋", "Pre-sales"],
          lease: ["租賃", "Rentals"],
        }[kind],
      ),
      periods.map((period) => {
        const date = releases[period],
          basis =
            kind === "sale"
              ? t("登記", "Registered")
              : kind === "presale"
                ? t("交易", "Transacted")
                : date.leaseBasis === "signed"
                  ? t("訂約", "Signed")
                  : t("申報", "Reported");
        return [
          basis + " · " + date[kind].join(" – "),
          places.map((place) =>
            ["count", "median", "ping"].map(
              (field) =>
                D["tw-deeds-" + kind + "-" + field]?.[place]?.[period] ?? null,
            ),
          ),
        ];
      }),
    ]);
    body = `<section class="lab records"><h2>${t("查一個縣市的成交行情", "Local housing figures")}</h2>
  <div class="pair"><label>${t("地區", "Location")}<select id="saleCity">${choices(places.map((p) => names[p]))}</select></label>
  <label>${t("季檔編號", "MOI release")}<select id="salePeriod">${choices(periods)}</select></label></div>
  <div class="recordCards" id="saleFigures" aria-live="polite"></div>
  <p>${t("全台中位數用所有符合條件的樣本一起計算。空白代表缺資料或樣本不足。各季僅收錄完整季檔，尚未併入最新旬檔。", "The national median pools eligible records. Dashes indicate missing or small samples. Only published seasonal files are included, excluding interim releases.")}</p>
  <a class="more" href="https://plvr.land.moi.gov.tw/DownloadOpenData">${t("下載內政部原始季檔", "MOI release archives")}</a>
  <script id="deedData" type="application/json">${JSON.stringify(series).replaceAll("<", "\\u003c")}</script></section>`;
  } else {
    const reports = Object.entries(get("procurement")).reverse();
    const labels = [
      t("工程", "Works"),
      t("財物", "Goods"),
      t("勞務", "Services"),
    ];
    body = `<section class="lab records"><h2>${t("查一筆標案", "Find a tender")}</h2>
 <form id="noticeFind"><div class="pair"><label>${t("查詢方式", "Search by")}<select id="noticeType"><option value="title">${t("標案名稱", "Tender title")}</option><option value="companyname">${t("廠商名稱", "Company name")}</option></select></label>
 <label>${t("關鍵字", "Keyword")}<input required maxlength="80" id="noticeText" type="search" placeholder="${t("例如校舍補強", "Try 校舍補強")}"></label></div>
 <div class="choices"><button class="pill" type="submit">${t("搜尋公告", "Find notices")}</button><a href="https://web.pcc.gov.tw/">${t("政府電子採購網", "Official portal")}</a></div></form>
 <small>${t("按搜尋後，關鍵字會送到民間整理的 OpenFun 採購資料庫。廠商出現在公告中不一定代表得標。", "Search sends your term to the independent OpenFun procurement index. Try Chinese keywords. A company mentioned in a notice may have been a bidder only.")}</small>
 <p id="noticeStatus" role="status"></p><div id="noticeResults"></div><div id="noticePages" class="choices"></div></section>
 <section class="lab records"><h2>${t("各類採購決標金額", "Award value by category")}</h2>
 <label>${t("選擇年度", "Report year")}<select id="awardYear">${choices(reports.map(([y]) => y))}</select></label>
 ${reports
   .map(
     (
       [y, { rows, page, url }],
       i,
     ) => `<div data-report="${i}" ${i ? "hidden" : ""}><div class="recordCards">${labels.map((label, j) => `<div><b>${label}</b><strong>${fmt(rows[4][j])} ${t("件", "awards")}</strong><small>NT$ ${fmt(rows[5][j])}</small><meter min="0" max="1" value="${rows[5][j] / rows[5][3]}" aria-label="${label}"></meter>${((rows[5][j] * 100) / rows[5][3]).toFixed(2)}%</div>`).join("")}</div>
 <p>${y} · ${fmt(rows[4][3])} ${t("件", "awards")} · NT$ ${fmt(rows[5][3])}</p><a class="more" href="${url}">${t("工程會年度報告", "PCC annual report")} · PDF ${t("第 " + page + " 頁", "page " + page)}</a></div>`,
   )
   .join("")}</section>`;
  }
  return body + `<script src="../${root}records.js?v=1" defer></script>`;
}
