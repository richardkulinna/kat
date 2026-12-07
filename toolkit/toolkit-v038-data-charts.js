const toolkitDataChartNames = {
  horizontal: "Balken", stacked: "Gestapelte Säulen", percentStacked: "100 % gestapelte Säulen",
  pie: "Kreis", scatter: "XY-Streuung", radar: "Radar",
};

function toolkitDataScatterData(chart, read) {
  const box = Hh(chart.range);
  if (!box || box.left === box.right) return {message: "Wähle mindestens zwei Spalten. Die erste enthält die X-Werte."};
  const first = box.top + Number(chart.header);
  const count = box.bottom - first + 1;
  if (count < 1 || count > FOe || box.right - box.left > qOe) {
    return {message: "Wähle bis zu " + FOe + " Datenzeilen und " + qOe + " Y-Reihen."};
  }
  const clean = value => typeof value === "number" && Number.isFinite(value) ? value : null;
  const get = column => Array.from({length: count}, (_, row) => clean(read(first + row, column)));
  const x = get(box.left);
  const series = [];
  for (let column = box.left + 1; column <= box.right; column++) {
    const values = get(column).map((value, row) => x[row] === null ? null : value);
    if (values.some(value => value !== null)) series.push({
      name: chart.header && _a(read(box.top, column)) || "Spalte " + Rm(column), values,
    });
  }
  if (!series.length) return {message: "Für XY-Streuung braucht jede dargestellte Zeile einen numerischen X- und Y-Wert."};
  return {x, xName: chart.header && _a(read(box.top, box.left)) || "X", categories: x, series};
}

function toolkitDataChartFrame(canvas, chart, data, profile) {
  const context = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const background = profile?.colors[7] ?? "#ffffff";
  const ink = profile ? br(profile, background) : "#0f1728";
  const palette = [];
  for (const hue of profile ? Im(profile) : ewt) {
    const color = profile ? hr(profile, background, hue, 3, palette) : hue;
    if (!palette.includes(color) && Xn(color, background) >= 2.9) palette.push(color);
  }
  const colorAt = index => palette[index % palette.length] || ink;
  const body = '"' + (profile?.bodyFont ?? "Inter") + '", sans-serif';
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  if (data.message) return {context};
  context.fillStyle = ink;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.font = '700 32px "' + (profile?.headingFont ?? "Inter") + '", sans-serif';
  context.fillText(H8(context, chart.title || "Diagramm", width - 100), 49, 48);
  context.font = "19px " + body;
  const legendWidth = (width - 100) / Math.min(data.series.length, 4);
  for (const [index, series] of data.series.entries()) {
    const x = 50 + index % 4 * legendWidth;
    const y = 90 + Math.floor(index / 4) * 27;
    context.fillStyle = colorAt(index);
    context.fillRect(x, y - 7, 14, 14);
    context.fillStyle = ink;
    context.fillText(H8(context, series.name, legendWidth - 28), x + 20, y);
  }
  context.fillStyle = ink;
  context.fillText("Datenbereich " + chart.range, 50, height - 23);
  return {context, width, height, ink, colorAt,
    plot: {left: 110, top: data.series.length > 4 ? 155 : 132, right: width - 50, bottom: height - 91}};
}

function toolkitDataAxis(values, includeZero, reverse = false) {
  const scale = Math.max(1, ...values.flatMap(value => value === null ? [] : [Math.abs(value)]));
  const names = values.flatMap(value => value === null ? [] : [value / scale]);
  let min = Math.min(...names);
  let max = Math.max(...names);
  if (includeZero) { min = Math.min(0, min); max = Math.max(0, max); }
  if (min === max) { min -= .5; max += .5; }
  const ratio = value => (value / scale - min) / (max - min);
  const ticks = Array.from({length: 6}, (_, step) => {
    const fraction = step / 5;
    return {fraction: reverse ? 1 - fraction : fraction, val: (min + fraction * (max - min)) * scale};
  });
  return {ratio, ticks};
}

function toolkitDataDrawAxes(frame, xAxis, yAxis, percentage = false) {
  const {context, plot, ink} = frame;
  const percent = new Intl.NumberFormat("de-DE", {style: "percent", maximumFractionDigits: 0});
  for (const [axis, horizontal] of [[xAxis, true], [yAxis, false]]) {
    for (const tick of axis?.ticks ?? []) {
      const x = horizontal ? plot.left + tick.fraction * (plot.right - plot.left) : plot.left;
      const y = horizontal ? plot.bottom : plot.top + tick.fraction * (plot.bottom - plot.top);
      context.strokeStyle = ink;
      context.globalAlpha = .17;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(horizontal ? x : plot.right, horizontal ? plot.top : y);
      context.stroke();
      context.globalAlpha = 1;
      context.fillStyle = ink;
      context.textAlign = horizontal ? "center" : "right";
      context.fillText(percentage ? percent.format(tick.val) : twt.format(tick.val),
        horizontal ? x : x - 10, horizontal ? y + 23 : y);
    }
  }
}

function toolkitDataBars(frame, data, type) {
  const {context, plot, ink, colorAt} = frame;
  const {series, categories} = data;
  const horizontal = type === "horizontal";
  const stacked = !horizontal;
  const normalized = type === "percentStacked";
  const magnitude = Math.max(1, ...series.flatMap(({values}) => values.map(value => Math.abs(value ?? 0))));
  const positives = categories.map((_, column) => series.reduce((total, item) => total + Math.max(0, item.values[column] ?? 0) / magnitude, 0));
  const negatives = categories.map((_, column) => series.reduce((total, item) => total + Math.min(0, item.values[column] ?? 0) / magnitude, 0));
  const raw = series.flatMap(({values}) => values.filter(value => value !== null));
  const bounds = horizontal ? raw : normalized ? [negatives.some(value => value < 0) ? -1 : 0,
    positives.some(value => value > 0) ? 1 : 0] : [...positives, ...negatives];
  const axis = toolkitDataAxis(bounds, true, !horizontal);
  if (stacked && !normalized) for (const tick of axis.ticks) tick.val *= magnitude;
  if (horizontal) {
    plot.left = 177;
    toolkitDataDrawAxes(frame, axis);
  } else toolkitDataDrawAxes(frame, null, axis, normalized);
  const band = (horizontal ? plot.bottom - plot.top : plot.right - plot.left) / categories.length;
  const labelStep = Math.max(1, Math.ceil((horizontal ? 21 : 68) / band));
  const track = horizontal ? (value => plot.left + axis.ratio(value) * (plot.right - plot.left)) :
    (value => plot.bottom - axis.ratio(value) * (plot.bottom - plot.top));
  for (const [index, name] of categories.entries()) {
    const middle = (horizontal ? plot.top : plot.left) + (index + .5) * band;
    let above = 0;
    let below = 0;
    for (const [order, {values}] of series.entries()) {
      if (values[index] === null) continue;
      const value = values[index];
      const part = !stacked ? value : normalized ? (value / magnitude) / (Math.abs(value < 0 ? negatives[index] : positives[index]) || 1) :
        value / magnitude;
      const start = value < 0 ? below : above;
      if (stacked) {
        if (value < 0) below += part;
        else above += part;
      }
      const baseline = track(stacked ? start : 0);
      const endpoint = track((stacked ? start : 0) + part);
      const thickness = Math.min(58, band * .74 / (stacked ? 1 : series.length));
      const lane = middle + (stacked ? -.5 : order - series.length / 2) * thickness;
      context.fillStyle = colorAt(order);
      if (horizontal) context.fillRect(Math.min(baseline, endpoint), lane, Math.abs(endpoint - baseline), Math.max(1, thickness - 1));
      else context.fillRect(lane, Math.min(baseline, endpoint), Math.max(1, thickness - 1), Math.abs(endpoint - baseline));
    }
    if (index % labelStep !== 0) continue;
    context.fillStyle = ink;
    context.textAlign = horizontal ? "right" : "center";
    context.fillText(H8(context, name, horizontal ? 125 : band * labelStep - 8), horizontal ? plot.left - 10 : middle,
      horizontal ? middle : plot.bottom + 22);
  }
}

function toolkitDataScatter(frame, data) {
  const {context, plot, ink, colorAt} = frame;
  const xAxis = toolkitDataAxis(data.x, false);
  const yAxis = toolkitDataAxis(data.series.flatMap(({values}) => values), false, true);
  toolkitDataDrawAxes(frame, xAxis, yAxis);
  for (const [index, {values}] of data.series.entries()) {
    context.fillStyle = colorAt(index);
    for (const [row, value] of values.entries()) {
      if (value === null) continue;
      const x = plot.left + xAxis.ratio(data.x[row]) * (plot.right - plot.left);
      const y = plot.bottom - yAxis.ratio(value) * (plot.bottom - plot.top);
      context.beginPath();
      context.arc(x, y, 5, 0, 2 * Math.PI);
      context.fill();
    }
  }
  context.fillStyle = ink;
  context.textAlign = "center";
  context.fillText(H8(context, data.xName, plot.right - plot.left), (plot.left + plot.right) / 2, plot.bottom + 51);
}

function toolkitDataRadar(frame, data) {
  const {context, plot, ink, colorAt} = frame;
  const {series, categories} = data;
  const axis = toolkitDataAxis(series.flatMap(({values}) => values), true);
  const cx = (plot.left + plot.right) / 2;
  const cy = (plot.top + plot.bottom) / 2;
  const radius = Math.max(50, Math.min((plot.right - plot.left) * .44, (plot.bottom - plot.top) * .39));
  const point = (index, fraction) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / categories.length;
    return [cx + Math.cos(angle) * radius * fraction, cy + Math.sin(angle) * radius * fraction];
  };
  context.strokeStyle = ink;
  context.globalAlpha = .2;
  context.lineWidth = 1;
  for (const tick of axis.ticks.slice(1)) {
    context.beginPath();
    for (let index = 0; index < categories.length; index++) context[index ? "lineTo" : "moveTo"](...point(index, tick.fraction));
    context.closePath();
    context.stroke();
  }
  for (const [index, name] of categories.entries()) {
    const [x, y] = point(index, 1);
    context.beginPath();
    context.moveTo(cx, cy);
    context.lineTo(x, y);
    context.stroke();
    if (index % Math.max(1, Math.ceil(categories.length / 12))) continue;
    context.globalAlpha = 1;
    const [labelX, labelY] = point(index, 1.16);
    context.fillStyle = ink;
    context.textAlign = labelX < cx - 8 ? "right" : labelX > cx + 8 ? "left" : "center";
    context.fillText(H8(context, name, 150), labelX, labelY);
    context.globalAlpha = .2;
  }
  context.globalAlpha = 1;
  for (const [index, {values}] of series.entries()) {
    context.strokeStyle = context.fillStyle = colorAt(index);
    context.lineWidth = 2.4;
    context.beginPath();
    let connected = values.at(-1) !== null;
    if (connected) context.moveTo(...point(values.length - 1, axis.ratio(values.at(-1))));
    values.forEach((value, position) => {
      if (value === null) { connected = false; return; }
      context[connected ? "lineTo" : "moveTo"](...point(position, axis.ratio(value)));
      connected = true;
    });
    context.stroke();
    values.forEach((value, position) => {
      if (value === null) return;
      context.beginPath();
      context.arc(...point(position, axis.ratio(value)), 3.2, 0, 2 * Math.PI);
      context.fill();
    });
  }
}

function toolkitDataPaintExtendedChart(canvas, chart, data, profile) {
  const frame = toolkitDataChartFrame(canvas, chart, data, profile);
  if (data.message) return {message: data.message};
  if (chart.type === "scatter") toolkitDataScatter(frame, data);
  else if (chart.type === "radar") toolkitDataRadar(frame, data);
  else toolkitDataBars(frame, data, chart.type);
  return {categories: data.categories.length, series: data.series.length};
}

function toolkitDataXlsxChartType(chart) {
  const type = chart.localName;
  if (type === "barChart") {
    const direction = Ua(chart, "barDir")?.getAttribute("val");
    const grouping = Ua(chart, "grouping")?.getAttribute("val");
    if (direction === "bar") return grouping === "stacked" || grouping === "percentStacked" ? null : "horizontal";
    return grouping === "stacked" ? "stacked" : grouping === "percentStacked" ? "percentStacked" : "bar";
  }
  return {lineChart: "line", areaChart: "area", doughnutChart: "donut", pieChart: "pie",
    scatterChart: "scatter", radarChart: "radar"}[type];
}
