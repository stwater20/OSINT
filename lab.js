(() => {
  "use strict";
  const cfg = JSON.parse(document.getElementById("labdata").textContent);
  const { series, names } = cfg,
    en = document.documentElement.lang === "en",
    t = (a, b) => (en ? b : a);
  const el = (id) => document.getElementById(id),
    each = (s, f) => document.querySelectorAll(s).forEach(f);
  const fmt = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 4 });
  if (cfg.page === "catalog") {
    let topic = "all",
      more = false;
    const draw = () => {
      const q = el("findSeries")
        .value.toLowerCase()
        .trim()
        .replaceAll("臺", "台");
      let n = 0;
      each(".seriesGrid a", (a) => {
        const ok =
          (topic === "all" || a.dataset.topic === topic) &&
          a.dataset.key.startsWith(el("scope").value) &&
          q
            .split(/\s+/)
            .every((w) => a.dataset.terms.toLowerCase().includes(w));
        a.hidden = !ok || (++n > 6 && !more);
      });
      el("resultCount").textContent = n
        ? t(`共 ${n} 個指標`, `${n} indicators`)
        : t(
            "找不到指標，請換個關鍵字或清除分類。",
            "Try a different term or clear the filters.",
          );
      el("allData").textContent = more
        ? t("收起", "Show fewer")
        : t(`展開全部 ${n} 個指標`, `Show all ${n} indicators`);
      el("allData").hidden = n <= 6;
    };
    each(
      "[data-filter]",
      (b) =>
        (b.onclick = () => {
          topic = b.dataset.filter;
          more = false;
          each("[data-filter]", (i) => i.setAttribute("aria-pressed", i === b));
          draw();
        }),
    );
    el("findSeries").oninput = el("scope").onchange = () => {
      more = false;
      draw();
    };
    el("allData").onclick = () => {
      more = !more;
      draw();
      if (!more) el("indexLab").scrollIntoView();
    };
    draw();
    return;
  }
  const single = cfg.page === "single";
  window.observations = {};
  const promises = {};
  function loadMetric(key) {
    if (!Object.hasOwn(series, key)) throw Error("Invalid ID");
    if (!promises[key])
      promises[key] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = cfg.base + "datasets/js/" + key + ".js?d=" + series[key].date;
        s.onload = () => resolve(window.observations[key]);
        s.onerror = () => {
          delete promises[key];
          reject(Error(key));
        };
        document.head.append(s);
      });
    return promises[key];
  }
  const params = new URLSearchParams(location.hash.slice(1)),
    slots = single ? ["A"] : ["A", "B"];
  const setOptions = (node, items, pick) =>
    node.replaceChildren(
      ...items.map(
        ([key, label]) => new Option(label, key, false, key === pick),
      ),
    );
  const state = {};
  let epoch = 0,
    common,
    mode = single ? "line" : "base",
    view = [],
    active,
    ready = false;
  if (
    (single ? ["line", "base"] : ["base", "dual", "scatter"]).includes(
      params.get("mode"),
    )
  )
    mode = params.get("mode");
  const from = el("startLab"),
    to = el("endLab"),
    plot = el("plotLab"),
    zero = el("zeroLab");
  zero.checked = params.get("zero") === "1";
  const compareName = (r) => r.area + " · " + r.title;
  const indicatorOptions = Object.values(series).map((r) => [
    r.key,
    compareName(r),
  ]);
  for (const slot of slots) {
    let k = single ? cfg.key : params.get(slot);
    if (!Object.hasOwn(series, k))
      k = slot === "A" ? "tw-house-price" : "tw-wage";
    setOptions(el("series" + slot), indicatorOptions, k);
    el("series" + slot).onchange = () => update(false);
    el("place" + slot).onchange = () => update(false);
  }
  function convert(values, source, target) {
    if (target === source.freq) return values;
    const grouped = {},
      out = {};
    for (const [k, v] of Object.entries(values)) {
      const period =
        k.slice(0, 4) + (target === 4 ? "-Q" + Math.ceil(+k.slice(5) / 3) : "");
      (grouped[period] ??= []).push(v);
    }
    for (const [k, v] of Object.entries(grouped)) {
      if (v.length !== source.freq / target) continue;
      const sum = v.reduce((a, b) => a + b, 0);
      out[k] =
        source.roll === "last"
          ? v.at(-1)
          : source.roll === "sum"
            ? sum
            : sum / v.length;
    }
    return out;
  }
  function sync() {
    const q = new URLSearchParams();
    for (const slot of slots) {
      const r = state[slot];
      q.set(slot, r.info.key);
      q.set(slot + "Place", r.area);
    }
    q.set("mode", mode);
    if (zero.checked) q.set("zero", 1);
    if (view.length) {
      q.set("from", from.value);
      q.set("to", to.value);
    }
    history.replaceState(null, "", "#" + q);
    if (typeof setLanguageLink === "function") setLanguageLink(location.hash);
  }
  async function update(initial) {
    const request = ++epoch;
    ready = false;
    for (const id of ["shareLab", "citeLab", "csvLab"]) el(id).disabled = true;
    for (const id of [
      "copied",
      "interpret",
      "legendLab",
      "cursorLab",
      "methodsLab",
      "gridLab",
    ])
      el(id).replaceChildren();
    plot.replaceChildren();
    const keys = slots.map((s) => el("series" + s).value);
    el("noticeLab").textContent = t("讀取資料…", "Loading…");
    let raw;
    try {
      raw = await Promise.all(keys.map(loadMetric));
    } catch (e) {
      if (request === epoch) {
        el("noticeLab").textContent = t(
          "資料載入失敗，請重新整理。",
          "Could not load the data. Reload to retry.",
        );
        plot.replaceChildren();
      }
      return;
    }
    if (request !== epoch) return;
    const frequency = Math.min(...keys.map((k) => series[k].freq));
    slots.forEach((s, i) => {
      const info = series[keys[i]],
        items = raw[i],
        place = el("place" + s);
      const prev = initial ? params.get(s + "Place") : place.value;
      const area = Object.hasOwn(items, prev) ? prev : info.def;
      const opts = Object.keys(items)
        .map((id) => [id, names[id] || id])
        .sort((a, b) => a[1].localeCompare(b[1], en ? "en" : "zh-Hant"));
      setOptions(place, opts, area);
      place.disabled = opts.length === 1;
      const sourceDates = Object.keys(items[area]).sort();
      const latest = sourceDates.at(-1);
      if (single) {
        for (const [id, target] of [
          ["saveMetric", "dashboard.html#add="],
          ["auditMetric", "audit.html#key="],
        ])
          if (el(id))
            el(id).href =
              "../../" +
              target +
              info.key +
              "&area=" +
              encodeURIComponent(area);
        const label = names[area] || area;
        el("placeHeadline").textContent =
          label +
          " · " +
          latest +
          "　" +
          fmt(items[area][latest]) +
          " " +
          info.unit;
        const recent = el("recentPlace");
        recent.textContent =
          t("近期數據", "Recent observations") + " · " + label;
        recent.nextElementSibling.replaceChildren(
          ...sourceDates.slice(-5).map((date) => {
            const chip = document.createElement("span"),
              figure = document.createElement("b");
            figure.textContent = fmt(items[area][date]);
            chip.append(date, figure);
            return chip;
          }),
        );
        setOptions(el("soloPlace"), opts, area);
        el("soloPlace").parentNode.hidden = opts.length === 1;
        el("soloPlace").onchange = () => {
          place.value = el("soloPlace").value;
          update(false);
        };
        el("addLab").href =
          "../../compare.html?from=indicator#" +
          new URLSearchParams({
            A: info.key,
            APlace: area,
            B:
              info.key === "tw-population"
                ? "tw-households"
                : info.key === "global-gdp-per-capita"
                  ? "global-gdp"
                  : info.key.startsWith("global-")
                    ? "global-gdp-per-capita"
                    : "tw-population",
            BPlace: area,
          });
      }
      const label = info.title + " · " + (names[area] || area);
      state[s] = {
        area,
        info: { ...info, from: sourceDates[0], to: latest },
        label,
        data: convert(items[area], info, frequency),
      };
    });
    common = Object.keys(state.A.data)
      .filter((d) => single || Object.hasOwn(state.B.data, d))
      .sort();
    const opts = common.map((x) => [x, x]);
    setOptions(
      from,
      opts,
      initial && common.includes(params.get("from"))
        ? params.get("from")
        : common[0],
    );
    setOptions(
      to,
      opts,
      initial && common.includes(params.get("to"))
        ? params.get("to")
        : common.at(-1),
    );
    if (from.value > to.value) from.selectedIndex = 0;
    const methods = el("methodsLab");
    methods.replaceChildren();
    for (const s of slots) {
      const { info } = state[s],
        p = document.createElement("p"),
        a = document.createElement("a");
      a.href = info.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = info.source;
      const local = document.createElement("a");
      local.href = single ? "../../" + info.href : info.href;
      local.textContent = info.title;
      const rule =
        info.freq === frequency
          ? t("原始值", "as reported")
          : {
              last: t("期末值", "last value"),
              sum: t("合計", "sum"),
              avg: t("算術平均", "mean"),
            }[info.roll];
      p.append(
        local,
        " · ",
        a,
        " · " + info.from + " – " + info.to + " · " + rule,
      );
      methods.append(p);
    }
    if (!single)
      methods.append(
        t(
          "依較低頻率對齊。缺月或缺季的期間不列入換算，空缺不補零。",
          "Uses the lower frequency. Aggregation excludes incomplete periods. Missing values are not zeros.",
        ),
      );
    ready = true;
    el("shareLab").disabled = false;
    el("citeLab").disabled = !common.length;
    render();
  }
  const colors = ["#006d9d", "#be5523"];
  const display = (v) =>
    Math.abs(v) >= 1e6 || (Math.abs(v) > 0 && Math.abs(v) < 0.001)
      ? v.toExponential(2)
      : fmt(v);
  function axis(vals, space) {
    let min = Math.min(...vals),
      max = Math.max(...vals);
    if (zero.checked) {
      min = Math.min(0, min);
      max = Math.max(0, max);
    }
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.06;
    if (!zero.checked || min !== 0) min -= pad;
    if (!zero.checked || max !== 0) max += pad;
    const at = (v) =>
      space[0] + ((space[1] - space[0]) * (v - min)) / (max - min);
    return {
      at,
      labels: Array.from({ length: 5 }, (_, i) => {
        const n = min + ((max - min) * i) / 4;
        return [at(n), display(+n.toPrecision(4))];
      }),
    };
  }
  let dots = [];
  function readPoint(i) {
    if (!view.length) return;
    active = Math.max(0, Math.min(i, view.length - 1));
    const row = view[active];
    el("cursorLab").textContent = [
      row[0],
      ...slots.map((s, j) => fmt(row[j + 1]) + " " + state[s].info.unit),
    ].join("　·　");
    const group = el("highlightLab");
    if (!group) return;
    const [x, ...ys] = dots[active];
    group.innerHTML =
      `<line x1="${x}" x2="${x}" y1="12" y2="283" stroke="#7194ac" stroke-dasharray="4 4"/>` +
      ys
        .map(
          (y, j) =>
            `<circle cx="${x}" cy="${y}" r="5" fill="white" stroke="${colors[j]}" stroke-width="3"/>`,
        )
        .join("");
  }
  function draw() {
    if (!ready || !view.length) return;
    const w = plot.clientWidth;
    if (!w) return;
    const enabled =
      mode === "base" && slots.every((_, i) => view[0][i + 1] > 0);
    const v = slots.map((s, i) =>
      view.map((row) =>
        enabled ? (row[i + 1] / view[0][i + 1]) * 100 : row[i + 1],
      ),
    );
    const scatter = mode === "scatter",
      dual = mode === "dual" || (mode === "base" && !enabled && !single);
    const cols = scatter ? [v[1]] : v;
    const left = w < 450 ? 55 : 78,
      right = w - (dual ? left : 36);
    const x = scatter
      ? axis(v[0], [left, right])
      : {
          at: (i) =>
            left +
            (right - left) * (view.length === 1 ? 0.5 : i / (view.length - 1)),
        };
    const ys = dual
      ? v.map((c) => axis(c, [282, 16]))
      : [axis(cols.flat(), [282, 16])];
    let svg = "";
    ys.forEach((scale, j) =>
      scale.labels.forEach(([y, n]) => {
        if (!j)
          svg += `<path d="M${left},${y}H${right}" stroke="#d6e6ef" stroke-dasharray="3 4"/>`;
        svg += `<text x="${j ? right + 4 : left - 4}" y="${y + 4}" fill="${scatter ? colors[1] : colors[j]}" text-anchor="${j ? "start" : "end"}">${n}</text>`;
      }),
    );
    const ticks = Math.min(
      view.length - 1,
      Math.max(1, Math.floor((right - left) / 73)),
    );
    const xlabels = scatter
      ? x.labels.filter((a, i) => i % (w < 510 ? 2 : 1) === 0)
      : Array.from({ length: ticks + 1 }, (_, j) => {
          const i = ticks ? Math.round(((view.length - 1) * j) / ticks) : 0;
          return [x.at(i), view[i][0]];
        });
    for (const [pos, n] of xlabels)
      svg += `<text x="${pos}" y="307" fill="#345c78" text-anchor="middle">${n}</text>`;
    dots = view.map((_, i) => [
      x.at(scatter ? v[0][i] : i),
      ...cols.map((c, j) => (ys[j] || ys[0]).at(c[i])),
    ]);
    cols.forEach((_, j) => {
      if (scatter || view.length === 1)
        svg += dots
          .map(
            ([x, y]) =>
              `<circle cx="${x}" cy="${y}" r="4.2" fill="#0487a7" opacity=".62"/>`,
          )
          .join("");
      else
        svg += `<polyline stroke="${colors[j]}" stroke-width="2.4" ${j ? 'stroke-dasharray="6 4"' : ""} fill="none" points="${dots.map((d) => [d[0], d[j + 1]].map((n) => n.toFixed(2)).join(",")).join(" ")}"/>`;
    });
    plot.innerHTML = `<svg width="${w}" height="320" aria-hidden="true">${svg}<g id="highlightLab"></g></svg>`;
    readPoint(active);
  }
  function pearson(rows) {
    const n = rows.length;
    if (n < 3) return null;
    const avg = (i) => rows.reduce((s, r) => s + r[i], 0) / n;
    const a = avg(1),
      b = avg(2);
    let xx = 0,
      yy = 0,
      xy = 0;
    for (const [, x, y] of rows) {
      xx += (x - a) ** 2;
      yy += (y - b) ** 2;
      xy += (x - a) * (y - b);
    }
    return xx && yy ? xy / Math.sqrt(xx * yy) : null;
  }
  function render() {
    if (!ready) return;
    view = common
      .filter((k) => k >= from.value && k <= to.value)
      .map((k) => [k, ...slots.map((s) => state[s].data[k])]);
    active = view.length - 1;
    sync();
    each("#displayMode button", (b) =>
      b.setAttribute("aria-pressed", mode === b.dataset.mode),
    );
    const noBase =
      mode === "base" && view.length && view[0].slice(1).some((n) => n <= 0);
    el("noticeLab").textContent = !view.length
      ? t(
          "沒有共同的完整期間，請改選資料。",
          "No complete dates in common. Try another series.",
        )
      : noBase
        ? t(
            "起點小於或等於零，改顯示原始值。",
            "A baseline is zero or negative. Showing raw values.",
          )
        : mode === "base"
          ? t(
              "每期除以起點再乘 100。下方讀數、表格和 CSV 保留原始值。",
              "Values are indexed to the first date. Readout, table and CSV keep original units.",
            )
          : mode === "dual"
            ? t(
                "左右軸刻度不同，線條交會沒有數值相等的意義。",
                "The axes differ. A crossing does not mean equal values.",
              )
            : mode === "scatter"
              ? t(
                  "橫軸是 A，縱軸是 B，每一點代表同一期的兩個數字。",
                  "A is horizontal, B vertical. Each dot is a paired observation.",
                )
              : "";
    plot.hidden = !view.length;
    el("csvLab").disabled = !view.length;
    const legend = el("legendLab");
    legend.replaceChildren();
    slots.forEach((s, i) => {
      const item = document.createElement("span");
      item.style.color = colors[i];
      item.textContent =
        (single ? "" : s + " · ") +
        state[s].label +
        " (" +
        state[s].info.unit +
        ")";
      legend.append(item);
    });
    el("interpret").textContent = "";
    el("cursorLab").textContent = "";
    if (view.length) {
      const r = pearson(single ? [] : view);
      const n = view.length;
      el("interpret").textContent = single
        ? t(
            `共 ${n} 期，最高 ${fmt(Math.max(...view.map((a) => a[1])))}，最低 ${fmt(Math.min(...view.map((a) => a[1])))}。`,
            `${n} observations. High ${fmt(Math.max(...view.map((a) => a[1])))}, low ${fmt(Math.min(...view.map((a) => a[1])))}.`,
          )
        : t(
            `共 ${n} 期。皮爾森相關係數 r `,
            `${n} paired observations. Pearson r `,
          ) +
          (r === null
            ? t(
                "無法計算，需要至少三期、兩組數字都要有變化。",
                "requires three or more observations and two varying series.",
              )
            : r.toFixed(3) +
              t(
                "。越接近 1 越常同向，越接近 −1 越常反向。共同時間趨勢也會提高相關，不能據此判定因果。",
                ". Values near 1 move together, near −1 in opposite directions. Shared trends can inflate correlation. This does not establish causation.",
              ));
    }
    const grid = el("gridLab");
    grid.replaceChildren();
    const head = grid.createTHead().insertRow();
    for (const name of headers()) {
      const th = document.createElement("th");
      th.textContent = name;
      head.append(th);
    }
    const tbody = grid.createTBody();
    for (const row of view.slice().reverse()) {
      const tr = tbody.insertRow();
      for (const value of row)
        tr.insertCell().textContent =
          typeof value === "number" ? fmt(value) : value;
    }
    draw();
  }
  function headers() {
    return [
      t("期間", "Period"),
      ...slots.map((s) => state[s].label + " (" + state[s].info.unit + ")"),
    ];
  }
  function pick(e) {
    if (!ready || !view.length) return;
    const box = plot.getBoundingClientRect(),
      x = e.clientX - box.left,
      y = e.clientY - box.top;
    const distance = ([u, v]) =>
      (u - x) ** 2 + (mode === "scatter" ? (y - v) ** 2 : 0);
    readPoint(
      dots.reduce(
        (best, p, i) => (distance(p) < distance(dots[best]) ? i : best),
        0,
      ),
    );
  }
  plot.onpointermove = plot.onclick = pick;
  plot.onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      readPoint(active + (e.key === "ArrowRight" ? 1 : -1));
    }
  };
  new ResizeObserver(draw).observe(plot);
  each(
    "#displayMode button",
    (b) =>
      (b.onclick = () => {
        mode = b.dataset.mode;
        render();
      }),
  );
  each(
    "[data-pair]",
    (b) =>
      (b.onclick = () => {
        const [a, c] = b.dataset.pair.split(",");
        el("seriesA").value = a;
        el("seriesB").value = c;
        el("placeA").selectedIndex = el("placeB").selectedIndex = -1;
        mode = "base";
        update(false);
      }),
  );
  from.onchange = () => {
    if (from.value > to.value) to.value = from.value;
    render();
  };
  to.onchange = () => {
    if (from.value > to.value) from.value = to.value;
    render();
  };
  zero.onchange = render;
  el("csvLab").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            [headers(), ...view]
              .map((row) =>
                row
                  .map((x) => '"' + String(x).replaceAll('"', '""') + '"')
                  .join(","),
              )
              .join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    a.download = slots.map((s) => state[s].info.key).join("-") + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  for (const id of ["shareLab", "citeLab"])
    el(id).onclick = async () => {
      const value =
        id === "shareLab"
          ? location.href
          : slots
              .map(
                (s) =>
                  state[s].label +
                  " · " +
                  state[s].info.source +
                  " · " +
                  state[s].info.url +
                  " · " +
                  from.value +
                  " – " +
                  to.value,
              )
              .join("\n") +
            "\n" +
            location.href;
      try {
        await navigator.clipboard.writeText(value);
        el("copied").textContent = t("已複製", "Copied");
      } catch {
        el("copied").textContent = value;
      }
    };
  update(true);
  // The official MOTC report allows cross-origin reads. A live check only
  // replaces the in-memory chart after all regional and highway totals agree.
  const transport = el("transportCheck");
  if (transport) {
    const code = {
      "tw-crashes": 1133,
      "tw-road-deaths": 1134,
      "tw-injuries": 1135,
    }[cfg.key];
    const status = el("transportState");
    transport.onclick = async () => {
      transport.disabled = true;
      status.textContent = t(
        "正在核對交通部統計…",
        "Checking the MOTC report…",
      );
      try {
        const prior = await loadMetric(cfg.key);
        const response = await fetch(
          "https://statis.motc.gov.tw/motc/Statistics/Display.json?Seq=124",
          {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(18000),
          },
        );
        if (!response.ok) throw Error("report");
        const report = await response.json();
        const names = report.nameMapping.codeListMappings["101"].nameMappings;
        const wanted = {
          1133: "事故件數(件)",
          1134: "死亡人數(人)",
          1135: "受傷人數(人)",
        };
        if (
          report.seq !== 124 ||
          report.nameMapping.columnNameMappings[code] !== wanted[code] ||
          Object.keys(names).length !== 25
        )
          throw Error("schema");
        const next = structuredClone(prior);
        let last = "";
        for (const row of report.data) {
          const m = /^(\d{3})-(0[1-9]|1[012])-00$/.exec(row.date);
          if (!m) continue;
          const month = String(Number(m[1]) + 1911) + "-" + m[2];
          if (month < series[cfg.key].to) continue;
          const values = new Map();
          for (const [id, area] of Object.entries(names)) {
            const cell = String(row["Column_" + code + "_101." + id])
              .trim()
              .replaceAll(",", "");
            if (cell === "-") {
              values.set(area, null);
              continue;
            }
            if (!/^\d+$/.test(cell)) throw Error("cell");
            values.set(area === "總計" ? "全台" : area, Number(cell));
          }
          if (
            !values.get("全台") ||
            !values.has("國道") ||
            !values.has("其他") ||
            values.size !== 25 ||
            Array.from(values.values()).reduce((a, b) => a + b, 0) !==
              2 * values.get("全台")
          )
            throw Error("total");
          for (const area of Object.keys(next)) {
            if (!values.has(area)) throw Error("area");
            if (values.get(area) != null) next[area][month] = values.get(area);
            else if (month in next[area]) throw Error("missing");
          }
          if (month > last) last = month;
        }
        if (last < series[cfg.key].to) throw Error("older");
        promises[cfg.key] = Promise.resolve(next);
        await update(false);
        status.textContent = t(
          "已核對交通部至 " +
            last +
            "，本次圖表與 CSV 使用即時查詢結果。本站 JSON 仍為排程版本。",
          "Checked through " +
            last +
            ". The chart and CSV use this session’s live data. JSON remains the scheduled snapshot.",
        );
      } catch {
        status.textContent = t(
          "暫時無法核對最新報表，已保留目前圖表。",
          "Could not verify the latest report. The displayed series is unchanged.",
        );
      } finally {
        transport.disabled = false;
      }
    };
    if (transport.dataset.retry === "true") transport.click();
  }
})();
