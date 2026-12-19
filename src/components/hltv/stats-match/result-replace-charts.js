function resultReplaceCharts(parent, ...children) {
  parent.querySelectorAll(".md3c-chart").forEach((chart) => chart.dispatchEvent(new Event("md3-chart-dispose")));
  parent.replaceChildren(...children);
}
export {
  resultReplaceCharts
};
