(() => {
  const {
    S,
    N,
    t,
    el,
    qa,
    esc,
    fmt,
    compact,
    params,
    sync,
    select,
    opts,
    read,
    dataOptions,
    spend,
    source,
    fail,
    placeLinks,
    en,
  } = window.instruments;
  const modes = [
    ["world", "世界地圖", "World map"],
    ["race", "動態排名", "Rank race"],
    ["flow", "支出流向", "Spending flows"],
    ["tree", "支出樹圖", "Treemap"],
    ["heat", "月曆熱圖", "Heatmap"],
    ["bubble", "氣泡圖", "Bubbles"],
    ["box", "箱型圖", "Box plot"],
    ["events", "歷史事件", "Timeline"],
  ];
  const panel = el("visuals"),
    world = dataOptions.filter(([k]) => k.startsWith("global-")),
    month = dataOptions.filter(([k]) => S[k].freq === 12);
  let v = modes.some((m) => m[0] === params.get("v"))
      ? params.get("v")
      : "world",
    key = params.get("key") || "global-life",
    area = params.get("area") || "JPN",
    selected = params.get("date"),
    timer,
    req = 0;
  const palette = [
    "#17749f",
    "#09867a",
    "#ce732e",
    "#5769b3",
    "#218bab",
    "#d45469",
    "#568969",
    "#9c603a",
    "#60778f",
  ];
  const tag = (x, y, c, anchor = "start", size = 14) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="#214663">${esc(c)}</text>`;
  const svg = (h, body, w = 850) =>
    `<div class="chartWindow"><svg viewBox="0 0 ${w} ${h}">${body}</svg></div>`;
  const marks = (arr) => arr.map((d, i) => [d, d]);
  const measureKeys = {
    flow: spend,
    tree: spend,
    bubble: ["global-gdp-per-capita", "global-life", "global-population"],
  };
  const shade = (f) => `hsl(${176 + 30 * f} 62% ${94 - 61 * f}%)`;
  function stop() {
    clearInterval(timer);
    timer = null;
    if (el("anim")) el("anim").textContent = t("播放", "Play");
  }
  async function init() {
    stop();
    const job = ++req;
    const options = v === "heat" || v === "events" ? month : world;
    if (!options.some(([id]) => id === key))
      key =
        v === "heat"
          ? "tw-births"
          : v === "events"
            ? "tw-unemployment"
            : "global-life";
    const keys = measureKeys[v] || [key];
    panel.innerHTML = `<div class="choices">${modes.map(([id, z, e]) => `<button data-v="${id}" aria-pressed="${v === id}">${t(z, e)}</button>`).join("")}</div><div class="labhead">${!measureKeys[v] ? select("vKey", t("選指標", "Measure"), options, key) : ""}<div class="choices" id="clock"></div></div>
 <div id="canvasLab" aria-live="off">${t("載入中…", "Loading…")}</div><p class="readingLab" id="readViz" aria-live="polite"></p><div id="vizSources"></div><details><summary>${t("查看數字", "View figures")}</summary><div class="labscroll"><table id="vizTable"></table></div></details>`;
    const rerun = () => init().catch(() => fail(el("canvasLab")));
    qa("[data-v]").forEach(
      (b) =>
        (b.onclick = () => {
          v = b.dataset.v;
          selected = null;
          rerun();
        }),
    );
    if (el("vKey"))
      el("vKey").onchange = (e) => {
        key = e.target.value;
        selected = null;
        rerun();
      };
    const all = await Promise.all(keys.map(read));
    if (job !== req) return;
    const data = all[0],
      chart = el("canvasLab"),
      desc = el("readViz"),
      clock = el("clock"),
      facts = el("vizTable");
    el("vizSources").innerHTML =
      `<small>${t("資料來源", "Sources")}</small> ` +
      keys.map(source).join("　");
    let dates = [
      ...new Set(Object.values(data).flatMap((d) => Object.keys(d))),
    ].sort();
    const usable = (year) =>
      Object.keys(data).filter(
        (k) => placeLinks[k] && all.every((x) => x[k]?.[year] != null),
      );
    if (!measureKeys[v] || v === "bubble")
      dates = dates.filter((d) => usable(d).length >= 5);
    if (v === "heat" || v === "events") dates = [];
    if (v === "tree" || v === "flow")
      dates = Object.keys(data.TWN).filter((d) =>
        all.every((x) => x.TWN[d] != null),
      );
    const latest =
      dates.filter((d) => usable(d).length >= 60).at(-1) || dates.at(-1);
    if (dates.length) {
      selected = dates.includes(selected) ? selected : latest;
      clock.innerHTML =
        select("periodViz", t("統計期", "Period"), marks(dates), selected) +
        `<button id="anim">${t("播放", "Play")}</button>`;
      const picker = el("periodViz");
      picker.onchange = () => {
        stop();
        selected = picker.value;
        draw();
      };
      el("anim").onclick = () => {
        if (timer) {
          stop();
          return;
        }
        el("anim").textContent = t("暫停", "Pause");
        function next() {
          picker.selectedIndex = (picker.selectedIndex + 1) % dates.length;
          selected = picker.value;
          draw();
          if (selected === dates.at(-1)) stop();
        }
        timer = setInterval(next, 1250);
        next();
      };
    }
    function table(head, rows) {
      facts.innerHTML = `<thead><tr>${head.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody>`;
    }
    const region = t("地區", "Place"),
      unit = S[key].unit;
    function draw() {
      const d = selected,
        sorted = usable(d)
          .map((c) => [c, data[c][d]])
          .sort((a, b) => b[1] - a[1]),
        nums = sorted.map((x) => x[1]).reverse();
      const hi = nums.at(-1),
        lo = nums[0],
        span = hi - lo || 1;
      const state = () => sync({ v, key, ...(d ? { date: d } : {}), area });
      state();
      if (sorted.length)
        table(
          [region, ...keys.map((k) => S[k].title + " · " + S[k].unit)],
          sorted.map(([c]) => [N[c], ...all.map((x) => fmt(x[c][d]))]),
        );
      const hover = () => {
        function show(id) {
          if (!id || (!data[id]?.[d] && data[id]?.[d] !== 0) || !placeLinks[id])
            return;
          area = id;
          desc.innerHTML = `<a href="${placeLinks[id]}">${N[id]}</a> · ${d}　${keys.map((k, i) => esc(S[k].title) + " " + fmt(all[i][id][d]) + " " + S[k].unit).join(" · ")}`;
          if (el("pickArea")) el("pickArea").value = id;
          qa(".selectedPlace", chart).forEach((x) =>
            x.classList.remove("selectedPlace"),
          );
          chart
            .querySelector('[data-geo="' + id + '"]')
            ?.classList.add("selectedPlace");
          state();
        }
        chart.onpointerover = (e) => show(e.target.dataset.geo);
        chart.onclick = (e) => show(e.target.dataset.geo);
        el("pickArea").onchange = (e) => show(e.target.value);
        show(sorted.some((x) => x[0] === area) ? area : sorted[0][0]);
      };
      chart.onpointerover = chart.onclick = null;
      const picker = select(
        "pickArea",
        region,
        sorted.map(([c]) => [c, N[c]]).sort((a, b) => a[1].localeCompare(b[1])),
        area,
      );
      if (v === "world") {
        chart.innerHTML =
          svg(
            450,
            Object.entries(window.worldOutline)
              .map(([c, path]) => {
                const n = data[c]?.[d];
                return `<path d="${path}" ${n == null ? "" : 'data-geo="' + c + '"'} fill="${n == null ? "#dce5eb" : shade((n - lo) / span)}" stroke="#fff" stroke-width=".7" fill-rule="evenodd"/>`;
              })
              .join(""),
            1080,
          ) +
          `<div class="labhead">${picker}<span>${compact(lo)} <i class="ramp"></i> ${compact(hi)} ${unit}</span></div><small>${t("灰色代表無資料。小型地區可用選單查詢。", "Gray indicates missing data. Small territories are listed in the selector.")} · <a href="https://www.naturalearthdata.com/">Natural Earth</a></small>`;
        hover();
      } else if (v === "race") {
        const base = Math.min(0, lo),
          scale = Math.max(0, hi) - base || 1;
        if (!chart.querySelector(".race"))
          chart.innerHTML = '<div class="race"></div>';
        const race = chart.firstElementChild;
        qa("[data-rank]", race).forEach((node) => {
          if (!sorted.slice(0, 12).some(([c]) => c === node.dataset.rank))
            node.remove();
        });
        sorted.slice(0, 12).forEach(([id, n], i) => {
          let node = race.querySelector('[data-rank="' + id + '"]');
          if (!node) {
            node = document.createElement("a");
            node.dataset.rank = id;
            node.href = placeLinks[id];
            node.innerHTML = "<span></span><i><b></b></i><strong></strong>";
            race.append(node);
          }
          node.style.transform = `translateY(${i * 39}px)`;
          node.firstChild.textContent = i + 1 + " " + N[id];
          node.lastChild.textContent = compact(n);
          const fill = node.querySelector("b");
          fill.style.width = (100 * Math.abs(n)) / scale + "%";
          fill.style.left = (100 * (Math.min(0, n) - base)) / scale + "%";
          fill.style.background = n < 0 ? "#cf6373" : "#1089a4";
        });
        desc.textContent =
          d +
          " · " +
          unit +
          " · " +
          sorted.length +
          t(
            " 個地區中數值最高的 12 個。缺值不列入排名。",
            " reporting economies. Twelve highest values shown. Missing observations are excluded.",
          );
      } else if (v === "box") {
        const quant = (p) => {
          const n = p * (nums.length - 1),
            i = Math.floor(n);
          return nums[i] + (nums[Math.ceil(n)] - nums[i]) * (n - i);
        };
        const values = [lo, quant(0.25), quant(0.5), quant(0.75), hi],
          x = (n) => 50 + (750 * (n - lo)) / span,
          [a, b, c, e, f] = values.map(x);
        chart.innerHTML = svg(
          215,
          `<path d="M${a} 90H${f} M${a} 72V108 M${f} 72V108" stroke="#227699" stroke-width="2"/><rect x="${b}" width="${e - b}" y="52" height="76" rx="7" fill="#86d8dd"/><path d="M${c} 49V131" stroke="#035c7c" stroke-width="4"/>` +
            values
              .map(
                (n, i) =>
                  tag(
                    85 + i * 167,
                    169,
                    ["Min", "Q1", "Median", "Q3", "Max"][i],
                    "middle",
                  ) + tag(85 + i * 167, 194, compact(n), "middle"),
              )
              .join(""),
        );
        desc.textContent =
          t(
            "各經濟體各算一次，不按人口加權。鬚線為最小值與最大值，盒子涵蓋中間 50%。",
            "One observation per economy without population weighting. Whiskers show the range. The box contains the middle 50%.",
          ) +
          " · " +
          unit;
      } else if (v === "bubble") {
        const pop = Math.max(...sorted.map(([c]) => all[2][c][d])),
          x = (n) => 70 + (720 * Math.log(1 + n)) / Math.log(1 + hi),
          y = (n) => 370 - (n - 40) * 6.5;
        chart.innerHTML =
          svg(
            440,
            [40, 50, 60, 70, 80, 90]
              .map(
                (n) =>
                  tag(48, y(n) + 4, n, "end") +
                  `<path d="M55 ${y(n)}H823" stroke="#daeaf0"/>`,
              )
              .join("") +
              [100, 1000, 10000, 100000]
                .map((n) => tag(x(n), 397, compact(n), "middle"))
                .join("") +
              tag(
                430,
                425,
                t(
                  "人均 GDP（美元，對數軸）",
                  "GDP per person (USD, log scale)",
                ),
                "middle",
              ) +
              sorted
                .sort((a, b) => all[2][b[0]][d] - all[2][a[0]][d])
                .map(
                  ([id, n]) =>
                    `<circle data-geo="${id}" cx="${x(n)}" cy="${y(all[1][id][d])}" r="${Math.max(2, 34 * Math.sqrt(all[2][id][d] / pop))}" fill="#128daea6" stroke="#0b7a93"/>`,
                )
                .join(""),
          ) +
          picker +
          `<small>${t("縱軸是預期壽命，圓面積代表人口。小圓設有最小顯示尺寸。", "Y shows life expectancy. Circle area represents population with a minimum visible size.")}</small>`;
        hover();
      } else if (v === "flow" || v === "tree") {
        const rows = all
            .map((x, i) => [S[keys[i]].title, x.TWN[d]])
            .sort((a, b) => b[1] - a[1]),
          sum = rows.reduce((s, r) => s + r[1], 0);
        table(
          [t("用途", "Function"), S[keys[0]].unit, "%"],
          rows.map(([n, x]) => [n, fmt(x), fmt((100 * x) / sum)]),
        );
        if (v === "flow") {
          let offset = 0;
          chart.innerHTML = svg(
            505,
            tag(18, 186, t("各級政府歲出", "Public spending")) +
              tag(
                18,
                209,
                en ? "NT$ " + compact(sum * 1e6) : compact(sum * 1e6) + " 元",
              ) +
              `<rect x="164" y="53" width="14" height="360" rx="6" fill="#176782"/>` +
              rows
                .map(([name, n], i) => {
                  let h = (n * 360) / sum,
                    start = 53 + offset + h / 2,
                    end = 26 + offset + h / 2 + 12 * i;
                  offset += h;
                  return (
                    `<path d="M178 ${start} C360 ${start} 360 ${end} 515 ${end}" stroke="${palette[i]}" stroke-width="${h}" opacity=".76" fill="none"/>` +
                    tag(
                      525,
                      end + 4,
                      name + " · " + ((100 * n) / sum).toFixed(1) + "%",
                      "start",
                      13,
                    )
                  );
                })
                .join(""),
          );
        } else {
          function boxes(rows, x, y, w, h) {
            if (rows.length === 1) {
              const [name, n] = rows[0];
              return (
                `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${palette[keys.findIndex((k) => S[k].title === name)]}" stroke="white" stroke-width="3"/>` +
                (w > 84 && h > 44
                  ? `<text x="${x + 9}" y="${y + 22}" fill="#fff" font-size="13">${esc(name.slice(0, Math.floor(w / (en ? 8 : 14))))}</text><text x="${x + 9}" y="${y + 41}" fill="white">${((100 * n) / sum).toFixed(1)}%</text>`
                  : "")
              );
            }
            const total = (r) => r.reduce((a, b) => a + b[1], 0);
            let i = 1;
            while (
              i < rows.length - 1 &&
              total(rows.slice(0, i)) < total(rows) * 0.42
            )
              i++;
            const a = rows.slice(0, i),
              b = rows.slice(i),
              p = total(a) / total(rows);
            return w >= h
              ? boxes(a, x, y, w * p, h) +
                  boxes(b, x + w * p, y, w * (1 - p), h)
              : boxes(a, x, y, w, h * p) +
                  boxes(b, x, y + h * p, w, h * (1 - p));
          }
          chart.innerHTML = svg(380, boxes(rows, 0, 0, 850, 380));
        }
        desc.textContent =
          d +
          " · " +
          fmt(sum) +
          " " +
          S[keys[0]].unit +
          t(
            "。九項為各級政府歲出淨額的用途，未追蹤特定稅款流向。",
            " across nine spending functions. These figures do not trace individual tax payments.",
          );
      } else {
        const entries = Object.entries(data[S[key].place]),
          arr = entries.map((x) => x[1]),
          min = Math.min(...arr),
          max = Math.max(...arr),
          dates = entries.map((x) => x[0]);
        table(
          [t("月份", "Month"), unit],
          entries
            .slice()
            .reverse()
            .map(([d, n]) => [d, fmt(n)]),
        );
        if (v === "heat") {
          const years = [...new Set(dates.map((d) => d.slice(0, 4)))].reverse();
          chart.innerHTML = `<div class="chartWindow"><div class="heat"><b></b>${Array.from({ length: 12 }, (_, i) => `<b>${i + 1}</b>`).join("")}${years
            .map(
              (y) =>
                `<b>${y}</b>` +
                Array.from({ length: 12 }, (_, i) => {
                  const date = y + "-" + String(i + 1).padStart(2, "0"),
                    num = data[S[key].place][date];
                  return num == null
                    ? "<span></span>"
                    : `<button data-cell="${date}" aria-label="${date} · ${fmt(num)}" style="background:${shade((num - min) / (max - min || 1))}"></button>`;
                }).join(""),
            )
            .join(
              "",
            )}</div></div><small>${fmt(min)} <i class="ramp"></i> ${fmt(max)} ${unit}</small>`;
          const show = (node) =>
            (desc.textContent = node.getAttribute("aria-label") + " " + unit);
          qa("[data-cell]").forEach(
            (b) => (b.onclick = b.onfocus = b.onpointerenter = () => show(b)),
          );
          show(qa("[data-cell]")[0]);
        } else {
          const x = (i) => 66 + (745 * i) / (arr.length - 1 || 1),
            y = (n) => 265 - (200 * (n - min)) / (max - min || 1),
            events = [
              [
                "2020-01",
                t("WHO 宣布國際公衛緊急事件", "WHO emergency declaration"),
              ],
              ["2020-03", t("WHO 定性為全球大流行", "WHO pandemic assessment")],
            ];
          chart.innerHTML =
            svg(
              310,
              tag(5, 70, compact(max)) +
                tag(5, 265, compact(min)) +
                tag(65, 294, dates[0]) +
                tag(810, 294, dates.at(-1), "end") +
                `<polyline fill="none" stroke="#057d9b" stroke-width="2.3" points="${arr.map((n, i) => x(i) + "," + y(n)).join(" ")}"/>` +
                events
                  .map(([m, title], i) =>
                    dates.includes(m)
                      ? `<path d="M${x(dates.indexOf(m))} 55V268" stroke="${palette[2 + i]}" stroke-dasharray="4 4"/>` +
                        tag(50, i * 20 + 20, m + " · " + title)
                      : "",
                  )
                  .join(""),
            ) +
            `<a href="https://www.who.int/europe/emergencies/situations/covid-19">WHO · COVID-19</a>`;
          desc.textContent =
            unit +
            " · " +
            t(
              "標示期間內的 WHO 公告，時間相近不能證明因果。",
              "WHO milestones are shown where dates overlap. Timing alone does not establish causation.",
            );
        }
      }
    }
    draw();
  }
  document.addEventListener("visibilitychange", stop);
  init().catch(() => fail(panel));
})();
