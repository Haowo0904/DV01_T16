"use strict";

const chartUI = (() => {
  const formatter = new Intl.NumberFormat("en-AU");
  const number = value => formatter.format(value);
  const percent = value => value == null ? "N/A" : `${value.toFixed(1)}%`;
  const pageSize = 100;

  // Build tables on first open and format only the current page of rows.
  function dataTable(id) {
    const host = document.getElementById(`${id}-table`);
    const disclosure = host.closest("details");
    let model, page = 0, dirty = false;

    function render() {
      if (!disclosure.open || !dirty) return;
      const { headers, rows, caption, cells } = model;
      const first = page * pageSize;
      const root = d3.select(host);
      const table = root.selectAll("table").data([null]).join("table");
      table.selectAll("caption").data([caption]).join("caption").text(d => d);
      table.selectAll("thead").data([null]).join("thead").selectAll("tr").data([null]).join("tr")
        .selectAll("th").data(headers).join("th").attr("scope", "col").text(d => d);
      table.selectAll("tbody").data([null]).join("tbody").selectAll("tr")
        .data(rows.slice(first, first + pageSize)).join("tr")
        .selectAll("td").data(cells).join("td").text(d => d);

      const controls = root.selectAll(".table-pagination")
        .data(rows.length > pageSize ? [null] : []).join(enter => {
          const group = enter.insert("div", "table").attr("class", "table-pagination");
          group.append("button").attr("type", "button").attr("aria-label", `Previous page of ${id.toUpperCase()} data`)
            .text("Previous").on("click", () => move(-1));
          group.append("span").attr("role", "status");
          group.append("button").attr("type", "button").attr("aria-label", `Next page of ${id.toUpperCase()} data`)
            .text("Next").on("click", () => move(1));
          return group;
        });
      controls.select("span").text(`Rows ${first + 1}–${Math.min(first + pageSize, rows.length)} of ${rows.length}`);
      const buttons = controls.selectAll("button");
      buttons.attr("aria-disabled", (_, i) => String(i === 0 ? page === 0 : first + pageSize >= rows.length));
      dirty = false;
    }

    function move(delta) {
      const next = page + delta;
      if (next < 0 || next * pageSize >= model.rows.length) return;
      page = next;
      dirty = true;
      render();
    }

    disclosure.addEventListener("toggle", render);
    return (headers, rows, caption, cells = row => row) => {
      model = { headers, rows, caption, cells };
      page = 0;
      dirty = true;
      render();
    };
  }

  function tooltipFor(id, targets, offsetX, offsetY, escapeScope = document) {
    const tooltip = document.getElementById(id);
    const hide = () => { tooltip.hidden = true; };
    function show(event) {
      const mark = event.currentTarget;
      const box = mark.getBoundingClientRect();
      tooltip.textContent = mark.getAttribute("aria-label");
      tooltip.hidden = false;
      const x = event.clientX || box.left + (offsetX ? box.width / 2 : 0);
      const y = event.clientY || box.top;
      tooltip.style.left = `${Math.max(8, Math.min(x + offsetX, innerWidth - tooltip.offsetWidth - 8))}px`;
      tooltip.style.top = `${Math.max(8, Math.min(y + offsetY, innerHeight - tooltip.offsetHeight - 8))}px`;
    }

    escapeScope.addEventListener("keydown", event => { if (event.key === "Escape") hide(); });
    document.addEventListener("pointerdown", event => { if (!event.target.closest(targets)) hide(); });
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    return {
      hide,
      bind(marks, describe) {
        marks.attr("tabindex", 0).attr("role", "img").attr("aria-label", describe)
          .on("pointerenter.chartTooltip focus.chartTooltip click.chartTooltip", show)
          .on("pointerleave.chartTooltip blur.chartTooltip", hide);
      }
    };
  }

  // Ignore height-only observations from chart/table updates and widths below the SVG minimum.
  function observeChartWidth(host, render) {
    let width = chartWidth(host);
    const resize = () => {
      const next = chartWidth(host);
      if (next === width) return;
      width = next;
      render();
    };
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(host);
    else window.addEventListener("resize", resize);
  }

  const chartWidth = host => Math.max(780, host.clientWidth);
  return { chartWidth, dataTable, number, observeChartWidth, percent, tooltipFor };
})();
