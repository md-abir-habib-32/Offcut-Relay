"use strict";

const comparisons = [
  ["Morning shift", sites.morning, 0.2],
  ["Tight windows · reuse priority", sites.rush, 0],
  ["Tight windows · reliability priority", sites.rush, 1]
];

const tbody = document.getElementById("evidence-rows");
for (const [name, scenario, priority] of comparisons) {
  const { chosen, baseline } = plan(scenario.lots, scenario.orders, priority);
  const planned = totals(chosen);
  const row = tbody.insertRow();
  const label = document.createElement("th");
  label.scope = "row";
  label.textContent = name;
  row.append(label);
  row.insertCell().textContent = `${planned.kg} kg`;
  row.insertCell().textContent = `${totals(baseline).kg} kg`;
  row.insertCell().textContent = `${planned.expected.toFixed(1)} kg`;
}
document.getElementById("model-metric").textContent =
  `Held-out synthetic Brier score: ${brier.toFixed(3)} across ${heldOut.length} independent simulated rows. Training used ${training.length} rows.`;
