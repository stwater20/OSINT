(() => {
  const en = document.documentElement.lang === "en",
    t = (zh, english) => (en ? english : zh);
  const { years, counts, months } = JSON.parse($("#series").textContent);
  const dates = Object.keys(months),
    cities = Object.keys(counts);
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const signed = (n) => (n > 0 ? "+" : "") + fmt(n);
  const palette = ["#0079ad", "#c56226", "#178472"];
  function options(select, items, chosen) {
    select.replaceChildren(
      ...items.map((item) => new Option(item, item, false, item === chosen)),
    );
  }
  function download(file, rows) {
    const csv = rows.map((row) => row.join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = file + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function table(el, headers, rows) {
    el.innerHTML =
      `<thead><tr>${headers.map((s) => `<th scope="col">${s}</th>`).join("")}</tr></thead><tbody>` +
      rows
        .map(
          ([name, ...values]) =>
            `<tr><th scope="row">${name}</th>${values.map((n) => `<td>${n}</td>`).join("")}</tr>`,
        )
        .join("") +
      "</tbody>";
  }
  // Both graphs share pointer, keyboard, resize and tick behavior.
  function graph(plot, onRead) {
    let labels, lines, mode, active, left, right, x, y;
    function read(i) {
      active = Math.max(0, Math.min(labels.length - 1, i));
      const cursor = plot.querySelector(".cursor");
      if (cursor) {
        for (const attr of ["x1", "x2"]) cursor.setAttribute(attr, x(active));
        plot.querySelectorAll(".tracker").forEach((dot, j) => {
          dot.setAttribute("cx", x(active));
          dot.setAttribute("cy", y(lines[j][active]));
        });
      }
      onRead(
        labels[active],
        lines.map((line) => line[active]),
      );
    }
    function draw() {
      const w = plot.clientWidth,
        h = plot.clientHeight;
      if (!labels || !w) return;
      const lo = Math.min(...lines.flat()),
        hi = Math.max(...lines.flat()),
        pad = (hi - lo || 1) * 0.1;
      const low =
          lo >= 0 && mode !== "delta" ? Math.max(0, lo - pad) : lo - pad,
        high = hi + pad;
      const raw = (high - low) / 5;
      const mag = 10 ** Math.floor(Math.log10(raw));
      const step = Math.max(
        mode === "people" || mode === "delta" ? 1 : 0,
        [1, 2, 2.5, 5, 10].find((k) => k * mag >= raw) * mag,
      );
      const ticks = [];
      for (let i = Math.ceil(low / step); i <= Math.floor(high / step); i++) {
        const n = i * step;
        const text =
          mode === "rate"
            ? +n.toFixed(4) + "%"
            : mode === "size"
              ? +n.toFixed(4)
              : Math.abs(n) >= 10000 && step >= 1000
                ? en
                  ? fmt(n / 1000) + "k"
                  : +(n / 10000).toFixed(1) + "萬"
                : n.toLocaleString("en-US", { maximumFractionDigits: 1 });
        ticks.push({ n, text });
      }
      left = Math.max(40, ...ticks.map(({ text }) => text.length * 7.5 + 9));
      const dateWidth = String(labels[0]).length > 4 ? 64 : 46;
      right = w - dateWidth / 2;
      const last = labels.length - 1;
      x = (i) => left + ((right - left) * i) / last;
      y = (v) => 15 + ((high - v) * (h - 50)) / (high - low);
      const grid = ticks.map(
        ({ n, text }) =>
          `<line x1="${left}" x2="${right}" y1="${y(n)}" y2="${y(n)}" stroke="${n ? "#d4e6ef" : "#829cae"}" stroke-dasharray="${n ? "3 4" : "none"}"/><text x="${left - 7}" y="${y(n) + 4}" text-anchor="end">${text}</text>`,
      );
      const steps = Math.max(
        1,
        Math.min(last, Math.floor((right - left) / dateWidth)),
      );
      for (let j = 0; j <= steps; j++) {
        const i = Math.round((j * last) / steps);
        grid.push(
          `<text x="${x(i)}" y="${h - 7}" text-anchor="middle">${labels[i]}</text>`,
        );
      }
      const paths = lines.map((line, j) => {
        const dots = line.map((n, i) => [x(i).toFixed(2), y(n).toFixed(2)]);
        return `<g stroke="${palette[j]}" stroke-width="2.7" fill="white"><polyline fill="none" points="${dots.join(" ")}" stroke-linejoin="round" ${j === 1 ? 'stroke-dasharray="7 4"' : j === 2 ? 'stroke-dasharray="3 3"' : ""}/>${last * 14 < right - left ? dots.map(([u, v]) => `<circle cx="${u}" cy="${v}" r="3" stroke-width="2"/>`).join("") : ""}<circle r="4.6" class="tracker"/></g>`;
      });
      plot.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${grid.join("")}<line class="cursor" y1="9" y2="${h - 30}" stroke="#8aaabd" stroke-dasharray="4 4"/>${paths.join("")}</svg>`;
      read(active);
    }
    plot.onpointermove = plot.onclick = (e) => {
      const v =
        (e.clientX - plot.getBoundingClientRect().left - left) / (right - left);
      read(Math.round(v * (labels.length - 1)));
    };
    plot.onkeydown = (e) => {
      const keys = {
        ArrowLeft: active - 1,
        ArrowRight: active + 1,
        Home: 0,
        End: labels.length - 1,
      };
      if (Object.hasOwn(keys, e.key)) {
        e.preventDefault();
        read(keys[e.key]);
      }
    };
    new ResizeObserver(draw).observe(plot);
    return {
      read,
      update(keys, data, format) {
        labels = keys;
        lines = data;
        mode = format;
        active = keys.length - 1;
        draw();
      },
    };
  }
  function legend(el, date, names, values, format) {
    el.innerHTML =
      `<b>${date}</b>` +
      names
        .map(
          (name, i) =>
            `<span><i style="background:${palette[i]}"></i>${name} <strong>${format(values[i])}</strong></span>`,
        )
        .join("");
  }
  const pct = (n) => n.toFixed(2) + "%";
  const panels = {
    births: {
      title: t("出生和死亡人數", "Births and deaths"),
      names: [t("出生", "Births"), t("死亡", "Deaths")],
      values: (r) => [r.births, r.deaths],
      insight: (r) =>
        t("自然增減 ", "Natural change ") +
        signed(r.births - r.deaths) +
        t(
          " 人。出生人數減去死亡人數，不含遷入和遷出。",
          " people. Births minus deaths excludes migration.",
        ),
    },
    change: {
      title: t("人口為什麼增減？", "What changed the population?"),
      names: [
        t("自然增減", "Natural change"),
        t("社會增減", "Net registration flows"),
      ],
      values: (r) => [r.births - r.deaths, r.social],
      mode: "delta",
      format: signed,
      insight: (r) =>
        t("本月人口增減合計 ", "Total monthly change ") +
        signed(r.births - r.deaths + r.social) +
        t(
          " 人。自然增減是出生減死亡，社會增減是戶籍遷入減遷出，包含初設與廢止戶籍等登記。",
          " people. Natural change is births minus deaths. Net flows include moves, new registrations and cancellations.",
        ),
    },
    age: {
      title: t("幼年和高齡人口占比", "Children and older adults"),
      names: [t("65 歲以上", "65+"), t("0 至 14 歲", "Ages 0–14")],
      values: (r) =>
        [r.age[2], r.age[0]].map((n) => (100 * n) / r.population[0]),
      mode: "rate",
      format: pct,
      insight: (r) =>
        t(
          "每 100 位幼年人口，約有 ",
          "For every 100 children under 15, there are about ",
        ) +
        fmt((100 * r.age[2]) / r.age[0]) +
        t(
          " 位 65 歲以上人口。下方表格可查看各年齡層的人數。",
          " people aged 65 or over. See the table for counts in each group.",
        ),
    },
    marriage: {
      title: t("結婚和離婚對數", "Marriages and divorces"),
      names: [t("結婚", "Marriages"), t("離婚", "Divorces")],
      values: (r) => [r.marriages, r.divorces],
      insight: () =>
        t(
          "單位是登記的對數。當月離婚的伴侶可能多年前就結婚了，兩個數字相除無法推算婚姻以離婚收場的機率。",
          "These are registered couples. Divorces can involve marriages from years ago. Dividing the two counts cannot tell you the chance of divorce.",
        ),
    },
    size: {
      title: t("平均每戶有幾人？", "People per household"),
      names: [t("平均戶量", "Household size")],
      values: (r) => [r.population[0] / r.households],
      mode: "size",
      format: (n) => n.toFixed(2),
      insight: (r) =>
        t("全台共 ", "Taiwan has ") +
        fmt(r.households) +
        t(
          " 戶。用戶籍人口除以戶數，算出每戶平均登記人數。實際同住的人數可能不同。",
          " registered households. The average uses registered residents, who may live elsewhere.",
        ),
    },
    total: {
      title: t("全台月底人口", "Month-end population"),
      names: [t("戶籍人口", "Registered residents")],
      values: (r) => [r.population[0]],
      insight: (r) =>
        t(
          "男性和女性、各年齡層都計入總數。本月人口增減 ",
          "This includes all age groups. Monthly change ",
        ) +
        signed(r.births - r.deaths + r.social) +
        t(" 人。可往下比較縣市。", " people. Compare regions below."),
    },
  };
  let panel,
    periods,
    range = 36;
  const monthPick = $("#monthPick");
  const national = graph($("#pulsePlot"), (date, values) => {
    const row = months[date];
    monthPick.value = date;
    legend($("#pulseKeys"), date, panel.names, values, panel.format || fmt);
    $("#pulseHelp").textContent = panel.insight(row);
    const ageNames = [
      t("0 至 14 歲", "0–14"),
      t("15 至 64 歲", "15–64"),
      t("65 歲以上", "65+"),
    ];
    $("#breakdown").innerHTML =
      panel === panels.age
        ? `<div class="ageBar">${row.age.map((n) => `<i style="width:${(100 * n) / row.population[0]}%"></i>`).join("")}</div><div class="ageLabels">${row.age.map((n, i) => `<span>${ageNames[i]} <b>${pct((100 * n) / row.population[0])}</b></span>`).join("")}</div>`
        : "";
  });
  monthPick.onchange = () => national.read(monthPick.selectedIndex);
  const allFields = [
    t("月份", "Month"),
    t("總人口", "Population"),
    t("出生", "Births"),
    t("死亡", "Deaths"),
    t("自然增減", "Natural change"),
    t("社會增減", "Net registration flows"),
    t("人口增減", "Net change"),
    t("結婚對數", "Marriages"),
    t("離婚對數", "Divorces"),
    t("戶數", "Households"),
    t("平均戶量", "Household size"),
    t("0 至 14 歲", "Ages 0–14"),
    t("15 至 64 歲", "Ages 15–64"),
    t("65 歲以上", "Ages 65+"),
    t("65 歲以上占比 (%)", "Age 65+ (%)"),
    t("幼年占比 (%)", "Age 0–14 (%)"),
  ];
  function monthlyRows() {
    return periods.map((date) => {
      const r = months[date],
        pop = r.population[0],
        net = r.births - r.deaths;
      return [
        date,
        pop,
        r.births,
        r.deaths,
        net,
        r.social,
        net + r.social,
        r.marriages,
        r.divorces,
        r.households,
        (pop / r.households).toFixed(2),
        ...r.age,
        ...panels.age.values(r).map((n) => n.toFixed(2)),
      ];
    });
  }
  $("#saveMonthly").onclick = () =>
    download("taiwan-monthly-" + periods[0] + "-" + periods.at(-1), [
      allFields,
      ...monthlyRows(),
    ]);
  function choose(key) {
    panel = panels[key];
    periods = dates.slice(-range);
    for (const button of all("[data-stat]"))
      button.setAttribute("aria-pressed", button.dataset.stat === key);
    for (const button of all("[data-range]"))
      button.setAttribute("aria-pressed", +button.dataset.range === range);
    $("#pulseTitle").textContent = panel.title;
    options(monthPick, periods, periods.at(-1));
    national.update(
      periods,
      panel.names.map((_, i) => periods.map((d) => panel.values(months[d])[i])),
      panel.mode || "people",
    );
    table(
      $("#monthTable"),
      allFields,
      monthlyRows()
        .reverse()
        .map((row) => row.map((n) => (typeof n === "number" ? fmt(n) : n))),
    );
  }
  const selectedKey = () => $('[data-stat][aria-pressed="true"]').dataset.stat;
  for (const button of all("[data-stat]"))
    button.onclick = () => {
      choose(button.dataset.stat);
      if ($("#pulsePlot").getBoundingClientRect().bottom > innerHeight)
        $("#detailPlot").scrollIntoView({ block: "nearest" });
    };
  for (const button of all("[data-range]"))
    button.onclick = () => {
      range = +button.dataset.range;
      choose(selectedKey());
    };
  choose("births");
  const a = $("#region"),
    b = $("#against"),
    start = $("#since"),
    end = $("#until"),
    interval = $("#interval"),
    more = $("#moreRanks");
  let unit = "rate",
    expanded = false,
    keys,
    series,
    lines,
    first,
    last,
    monthly;
  const local = graph($("#trend"), (date, values) =>
    legend($("#readout"), date, lines, values, pretty),
  );
  function pretty(n) {
    return (
      (n > 0 && unit !== "count" ? "+" : "") +
      (unit === "rate" ? pct(n) : fmt(n) + t(" 人", ""))
    );
  }
  function value(city, i) {
    const data = series[city],
      delta = data[i] - data[first];
    return unit === "rate"
      ? (100 * delta) / data[first]
      : unit === "change"
        ? delta
        : data[i];
  }
  function render(changed) {
    first = keys.indexOf(start.value);
    last = keys.indexOf(end.value);
    if (first >= last) {
      if (changed === end) start.value = keys[(first = last - 1)];
      else end.value = keys[(last = first + 1)];
    }
    if (a.value === b.value) b.value = b.options[b.length - 1].value;
    for (const o of b.options) o.disabled = o.value === a.value;
    lines = [a.value, b.value].filter((c) => series[c]);
    const period = start.value + t(" 至 ", " to ") + end.value;
    $("#takeaway").textContent =
      period +
      t("，", ", ") +
      lines
        .map((c) => {
          const diff = series[c][last] - series[c][first];
          if (unit === "count")
            return (
              c +
              t("從 ", " went from ") +
              fmt(series[c][first]) +
              t(" 人變成 ", " to ") +
              fmt(series[c][last]) +
              t(" 人", " people")
            );
          if (!diff) return c + t("人數不變", " was unchanged");
          return (
            c +
            (diff < 0 ? t("減少 ", " fell by ") : t("增加 ", " rose by ")) +
            (unit === "rate"
              ? pct(Math.abs(value(c, last)))
              : fmt(Math.abs(diff)) + t(" 人", " people"))
          );
        })
        .join(t("，", " and ")) +
      t("。", ".");
    $("#readHelp").textContent =
      {
        rate: t(
          "以起點為基準。例如從 100 人變成 105 人，增減率就是 +5%。",
          "Each point is compared with the start. A rise from 100 to 105 people represents +5%.",
        ),
        change: t(
          "各期人數減去起點人數，負數表示人口減少。",
          "Each point shows the difference from the start. Negative values mean a decrease.",
        ),
        count: t(
          "折線圖的刻度會隨選擇的地區調整，起點可能高於零。",
          "The scale may start above zero. Switch to Change % to compare relative changes.",
        ),
      }[unit] + t("點折線看數字。", " Select a point to see the numbers.");
    const metric = $('[data-unit][aria-pressed="true"]').textContent;
    $("#rankTitle").textContent =
      (unit === "count"
        ? end.value + (monthly ? "" : t(" 年底", " year-end"))
        : period) +
      " · " +
      metric +
      t("排名", " ranking");
    const shown = keys.slice(first, last + 1);
    local.update(
      shown,
      lines.map((c) => shown.map((_, i) => value(c, first + i))),
      unit === "rate" ? "rate" : unit === "change" ? "delta" : "people",
    );
    table(
      $("#chartTable table"),
      [t("地區", "Place"), ...shown],
      cities.map((c) => [c, ...series[c].slice(first, last + 1).map(fmt)]),
    );
    const rows = cities
      .slice(1)
      .map((c) => [c, value(c, last)])
      .sort((a, b) => b[1] - a[1]);
    const max = Math.max(0, rows[0][1]),
      min = Math.min(0, rows.at(-1)[1]),
      scale = 100 / (max - min || 1);
    $("#ranks").innerHTML = rows
      .map(
        ([city, v], j) =>
          `<button data-city="${city}" ${!expanded && j >= 4 && j < rows.length - 4 ? "hidden" : ""}><span>${j + 1}</span><strong>${city}</strong><span class="rail"><i style="left:${-min * scale}%"></i><b style="left:${(Math.min(v, 0) - min) * scale}%;width:${Math.abs(v) * scale}%;background:${v < 0 ? "#db8748" : "#1a9abe"}"></b></span><span>${pretty(v)}</span></button>`,
      )
      .join("");
    if (!expanded)
      $("#ranks button:nth-child(4)").after(
        Object.assign(document.createElement("small"), {
          textContent: t("中間 14 個縣市已收起", "Middle 14 regions hidden"),
        }),
      );
    more.setAttribute("aria-expanded", expanded);
    more.textContent = expanded
      ? t("只看前四名和後四名", "Show first and last four")
      : t("看全部 22 個縣市", "Show all 22 regions");
  }
  for (const c of [a, b, start, end]) c.onchange = () => render(c);
  for (const btn of all("[data-unit]"))
    btn.onclick = () => {
      unit = btn.dataset.unit;
      for (const item of all("[data-unit]"))
        item.setAttribute("aria-pressed", item === btn);
      render();
    };
  $("#ranks").onclick = (e) => {
    const city = e.target.closest("button")?.dataset.city;
    if (!city) return;
    if (city === b.value) b.value = a.value;
    a.value = city;
    render();
    $("#trend").focus({ preventScroll: true });
    $("#population").scrollIntoView({ block: "start" });
  };
  more.onclick = () => {
    expanded = !expanded;
    render();
  };
  $("#saveStats").onclick = () => {
    const csv = [
      [
        t("地區", "Place"),
        ...keys.slice(first, last + 1),
        t("增減人數", "Change"),
        t("增減率(%)", "Change (%)"),
      ],
      ...cities.map((c) => {
        const d = series[c][last] - series[c][first];
        return [
          c,
          ...series[c].slice(first, last + 1),
          d,
          ((100 * d) / series[c][first]).toFixed(2),
        ];
      }),
    ];
    download("taiwan-population-" + start.value + "-" + end.value, csv);
  };
  function setup() {
    monthly = interval.value === "month";
    keys = monthly ? dates : years.map(String);
    series = monthly
      ? Object.fromEntries(
          cities.map((c, i) => [c, dates.map((d) => months[d].population[i])]),
        )
      : counts;
    options(start, keys.slice(0, -1), monthly ? keys.at(-13) : keys[0]);
    options(end, keys.slice(1), keys.at(-1));
    render();
  }
  interval.onchange = setup;
  setup();
})();
