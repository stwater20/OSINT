(() => {
  const { years, counts } = JSON.parse($("#series").textContent),
    cities = Object.keys(counts);
  const a = $("#region"),
    b = $("#against"),
    start = $("#since"),
    end = $("#until"),
    plot = $("#trend"),
    more = $("#moreRanks");
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  let unit = "rate",
    active = 0,
    expanded = false,
    first,
    last,
    lines,
    coords;
  const value = (city, i) => {
    const data = counts[city],
      delta = data[i] - data[first];
    return unit === "rate"
      ? (100 * delta) / data[first]
      : unit === "change"
        ? delta
        : data[i];
  };
  const pretty = (n) =>
    (n > 0 && unit !== "count" ? "+" : "") +
    (unit === "rate" ? n.toFixed(2) + "%" : fmt(n) + "");
  function read(i) {
    active = Math.max(first, Math.min(last, i));
    const x = coords.x(active);
    $("#cursorLine").setAttribute("x1", x);
    $("#cursorLine").setAttribute("x2", x);
    $("#readout").innerHTML =
      `<b>${years[active]}</b>` +
      lines
        .map((city, j) => {
          const dot = $("#dot" + j);
          dot.setAttribute("cx", x);
          dot.setAttribute("cy", coords.y(value(city, active)));
          return `<span><i></i>${city} <strong>${pretty(value(city, active))}</strong></span>`;
        })
        .join("");
  }
  function draw() {
    const w = plot.clientWidth,
      h = plot.clientHeight;
    if (!w || !lines) return;
    const yearsShown = years.slice(first, last + 1);
    const values = lines.flatMap((c) =>
      yearsShown.map((_, i) => value(c, i + first)),
    );
    const lo = Math.min(...values),
      hi = Math.max(...values);
    const pad = (hi - lo || 1) * 0.1;
    const low = unit === "count" ? Math.max(0, lo - pad) : lo - pad,
      high = hi + pad;
    const left = unit === "rate" ? 50 : 62,
      right = w - 21;
    const x = (i) => left + ((right - left) * (i - first)) / (last - first),
      y = (v) => 16 + ((high - v) * (h - 52)) / (high - low);
    coords = { x, y };
    const step = (high - low) / 5;
    const mag = 10 ** Math.floor(Math.log10(step));
    const spacing = [1, 2, 2.5, 5, 10].find((k) => k * mag >= step) * mag;
    const ticks = [];
    for (
      let i = Math.ceil(low / spacing);
      i <= Math.floor(high / spacing);
      i++
    ) {
      const n = i * spacing;
      const label =
        unit === "rate"
          ? +n.toFixed(3) + "%"
          : Math.abs(n) >= 10000 && spacing >= 1000
            ? +(n / 10000).toFixed(1) + " ×10k"
            : fmt(n);
      ticks.push(
        `<line x1="${left}" x2="${right}" y1="${y(n)}" y2="${y(n)}" stroke="${n ? "#dae8f0" : "#829cae"}" stroke-dasharray="${n ? "3 4" : "none"}"/><text x="${left - 7}" y="${y(n) + 4}" text-anchor="end">${label}</text>`,
      );
    }
    const skip = Math.ceil((48 * (last - first)) / (right - left));
    const labels = yearsShown.map((yr, i) =>
      i === last - first || (i % skip === 0 && last - first - i >= skip)
        ? `<text x="${x(i + first)}" y="${h - 7}" text-anchor="middle">${yr}</text>`
        : "",
    );
    const paths = lines.map((c, j) => {
      const dots = yearsShown.map((_, i) => [
        x(i + first),
        y(value(c, i + first)),
      ]);
      return `<g stroke="${j ? "#c56226" : "#0079ad"}" stroke-width="3" fill="white"><polyline fill="none" points="${dots.join(" ")}" stroke-linejoin="round" ${j ? 'stroke-dasharray="7 5"' : ""}/>${dots.map(([u, v]) => `<circle cx="${u}" cy="${v}" r="3" stroke-width="2"/>`).join("")}<circle r="5" id="dot${j}"/></g>`;
    });
    plot.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${ticks.join("")}${labels.join("")}<line id="cursorLine" y1="10" y2="${h - 31}" stroke="#8aaabd" stroke-dasharray="4 4"/>${paths.join("")}</svg>`;
    read(active);
  }
  function render(changed) {
    if (+start.value >= +end.value) {
      if (changed === end) start.value = String(+end.value - 1);
      else end.value = String(+start.value + 1);
    }
    if (a.value === b.value) b.value = "None";
    for (const o of b.options) o.disabled = o.value === a.value;
    first = years.indexOf(+start.value);
    last = years.indexOf(+end.value);
    lines = [a.value, b.value].filter((c) => counts[c]);
    active = last;
    const period = start.value + " to " + end.value;
    $("#takeaway").textContent =
      period +
      ", " +
      lines
        .map((c) => {
          const diff = counts[c][last] - counts[c][first];
          return (
            c + " " +
            (unit === "count"
              ? "went from " +
                fmt(counts[c][first]) +
                " to " +
                fmt(counts[c][last]) +
                " people"
              : diff === 0
                ? "was unchanged"
                : (diff < 0 ? "fell by " : "rose by ") +
                  (unit === "rate"
                    ? Math.abs(value(c, last)).toFixed(2) + "%"
                    : fmt(Math.abs(diff)) + " people"))
          );
        })
        .join(", ") +
      ". ";
    $("#readHelp").textContent =
      {
        rate:
          "Changes use " +
          start.value +
          " as the baseline. A rise from 100 to 105 people represents +5%. ",
        change:
          "Subtract the population in " + start.value + " from each year. Negative means a decrease.",
        count:
          "The vertical scale may start above zero. Compare relative change using “Change %”. ",
      }[unit] + " Select a year to see values.";
    const metric = { rate: "Change %", change: "Change", count: "Total" }[
      unit
    ];
    $("#rankTitle").textContent =
      (unit === "count" ? end.value + " year-end" : period) +
      " · " +
      metric +
      " ranking";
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
          textContent: "Middle 14 places hidden",
        }),
      );
    more.setAttribute("aria-expanded", expanded);
    more.textContent = expanded ? "Show first and last four" : "Show all 22 regions";
    draw();
  }
  for (const c of [a, b, start, end]) c.onchange = () => render(c);
  for (const btn of all("[data-unit]"))
    btn.onclick = () => {
      unit = btn.dataset.unit;
      for (const item of all("[data-unit]"))
        item.setAttribute("aria-pressed", item === btn);
      render();
    };
  plot.onpointermove = plot.onclick = (e) => {
    const x = e.clientX - plot.getBoundingClientRect().left;
    read(
      Math.round(
        first +
          ((x - coords.x(first)) * (last - first)) /
            (coords.x(last) - coords.x(first)),
      ),
    );
  };
  plot.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      read(active + (e.key === "ArrowRight" ? 1 : -1));
    }
  };
  $("#ranks").onclick = (e) => {
    const city = e.target.closest("button")?.dataset.city;
    if (!city) return;
    if (city === b.value) b.value = a.value;
    a.value = city;
    render();
    plot.focus({ preventScroll: true });
    $("#population").scrollIntoView({ block: "start" });
  };
  more.onclick = () => {
    expanded = !expanded;
    render();
  };
  $("#saveStats").onclick = () => {
    const csv = [
      ["Place", ...years.slice(first, last + 1), "Change", "Change (%)"],
      ...cities.map((c) => {
        const d = counts[c][last] - counts[c][first];
        return [
          c,
          ...counts[c].slice(first, last + 1),
          d,
          ((100 * d) / counts[c][first]).toFixed(2),
        ];
      }),
    ]
      .map((row) => row.join(","))
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "Taiwan-population-" + start.value + "-" + end.value + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  render();
  new ResizeObserver(draw).observe(plot);
})();
