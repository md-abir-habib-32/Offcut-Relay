"use strict";

fetch("./calibration.json").then(response => {
  if (!response.ok) throw new Error("Could not load calibration metrics");
  return response.json();
}).then(result => {
  const table = document.getElementById("metrics");
  for (const [label,scores] of [["Source model",result.baseline],["Recalibrated model",result.adapted]]) {
    const row = table.insertRow();
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;
    row.append(heading);
    row.insertCell().textContent = scores.brier.toFixed(4);
    row.insertCell().textContent = scores.log_loss.toFixed(4);
  }
}).catch(() => {
  document.getElementById("metric-status").textContent = "Results could not load here. Use the metrics download.";
});

const loadJson = async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error("Could not load model results");
  return response.json();
};

Promise.all([loadJson("./local-models.json"),loadJson("./ollama-eval.json")]).then(([runtime,ollama]) => {
  const table = document.getElementById("local-metrics");
  for (const run of [...runtime.models.map(model => ({...model,runtime:runtime.runtime})),ollama]) {
    const row = table.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = run.runtime;
    row.append(label);
    row.insertCell().textContent = run.model;
    row.insertCell().textContent = `${run.matched}/${run.runs.length}`;
  }
}).catch(() => {
  document.getElementById("local-status").textContent = "Results could not load here. Use the result downloads.";
});
