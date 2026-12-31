#!/usr/bin/env node
// Dựng trang HTML đặt hai lần chạy bộ đề cạnh nhau: số mục probe xếp Hỏng, chi phí, thời gian, file skill
// đã đọc, ảnh 1280 và 375 của từng đề, mục Hỏng mới xuất hiện, và danh sách cần nhìn bằng mắt.
//
//   node evals/compare.mjs --list                   các lần chạy đã có
//   node evals/compare.mjs <label cũ> <label mới>   so hai lần
//   node evals/compare.mjs <label>                  xem một lần
//   thêm --open để mở trang ngay, --out <thư mục> nếu run.mjs chạy với --out khác mặc định

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const evalsDir = dirname(fileURLToPath(import.meta.url));
const maxMobileShots = 8;

function parseArgs(argv) {
  const options = { labels: [], outRoot: process.env.EVON_EVALS_DIR || join(homedir(), "dev", "evon-evals"), isList: false, isOpen: false };
  const rest = [...argv];

  while (rest.length > 0) {
    const arg = rest.shift();

    if (arg === "--list") options.isList = true;
    else if (arg === "--open") options.isOpen = true;
    else if (arg === "--out") options.outRoot = rest.shift();
    else options.labels.push(arg);
  }

  return options;
}

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}

function listRuns(runsDir) {
  if (!existsSync(runsDir)) return [];

  return readdirSync(runsDir)
    .map((label) => ({ label, info: readJson(join(runsDir, label, "run.json")) }))
    .filter((run) => run.info)
    .sort((first, second) => first.info.updatedAt.localeCompare(second.info.updatedAt));
}

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);
}

function pickScreenshots(probe) {
  const webShots = ["1280.png", "375.png"].filter((name) => probe.screenshots.includes(name));
  const mobileShots = probe.screenshots.filter((name) => name.startsWith("mobile-") && !name.startsWith("mobile-board")).slice(0, maxMobileShots);

  return mobileShots.length > 0 ? mobileShots : webShots;
}

function formatBroken(probes) {
  if (!probes || probes.length === 0) return "";

  return probes.map((probe) => (probe.brokenCount === null ? "?" : probe.brokenCount)).join(" + ");
}

function describeMetrics(result) {
  if (!result) return null;
  const before = formatBroken(result.probes.before);

  return {
    broken: `${before ? `${before} → ` : ""}${formatBroken(result.probes.after)}`,
    costUsd: result.totals.costUsd,
    minutes: result.minutes,
    agentTurns: result.totals.agentTurns,
    inputTokens: result.totals.inputTokens.toLocaleString("vi-VN"),
    skillFiles: result.totals.skillFilesRead.length,
    status: result.hasError ? "lỗi" : "xong",
  };
}

const metricRows = [
  ["broken", "Probe xếp Hỏng"],
  ["costUsd", "USD"],
  ["minutes", "Phút"],
  ["agentTurns", "Lượt agent"],
  ["inputTokens", "Token vào"],
  ["skillFiles", "File skill đã đọc"],
  ["status", "Trạng thái"],
];

function renderMetrics(results) {
  const metrics = results.map(describeMetrics);
  const rows = metricRows.map(([key, name]) => {
    const cells = metrics.map((metric) => `<td>${metric ? escapeHtml(metric[key]) : "chưa chạy"}</td>`).join("");
    return `<tr><th>${name}</th>${cells}</tr>`;
  });

  return `<table class="metrics">${rows.join("")}</table>`;
}

// Đề soi có thêm hàng "trước khi soi": cùng một trang vụng, chỉ cần một cột.
function renderShots(results, labels, testCase) {
  const phases = testCase.probeBefore ? [["before", "trước khi soi"], ["after", "sau"]] : [["after", ""]];

  return testCase.paths.flatMap((path, pathIndex) => phases.map(([phase, phaseName]) => {
    const slug = path.replace(/^\/+|\/+$/g, "").replace(/[^\w-]+/g, "-") || "root";
    const phaseResults = phase === "before" ? results.slice(0, 1) : results;
    const phaseLabels = phase === "before" ? labels.slice(0, 1) : labels;
    const columns = phaseResults.map((result, resultIndex) => {
      const probe = result?.probes[phase][pathIndex];
      if (!probe) return `<div class="shot-col"><p class="muted">Không có ảnh</p></div>`;
      const images = pickScreenshots(probe).map((name) => {
        const source = `../runs/${encodeURIComponent(phaseLabels[resultIndex])}/${testCase.id}/${phase}/${slug}/${name}`;
        return `<a href="${source}" target="_blank"><img class="${name === "375.png" ? "narrow" : ""}" src="${source}" alt="${escapeHtml(name)}" loading="lazy"></a>`;
      });
      return `<div class="shot-col">${images.join("") || '<p class="muted">Probe không chụp được</p>'}</div>`;
    });
    const heading = [path, phaseName].filter(Boolean).join(" · ");

    return `<h4>${escapeHtml(heading)}</h4><div class="shots" style="--cols:${phaseResults.length}">${columns.join("")}</div>`;
  })).join("");
}

function collectBrokenItems(result) {
  return new Set((result?.probes.after || []).flatMap((probe) => probe.brokenItems));
}

function renderList(title, items) {
  if (items.length === 0) return "";

  return `<details><summary>${escapeHtml(title)} (${items.length})</summary><ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></details>`;
}

function renderDiffs(results, labels) {
  if (results.length < 2 || !results[0] || !results[1]) {
    return renderList("Mục probe xếp Hỏng", [...collectBrokenItems(results[0] || results[1])]);
  }

  const [oldItems, newItems] = results.map(collectBrokenItems);
  const [oldFiles, newFiles] = results.map((result) => new Set(result.totals.skillFilesRead));

  return [
    renderList(`Hỏng mới ở ${labels[1]}`, [...newItems].filter((item) => !oldItems.has(item))),
    renderList(`Hỏng đã hết ở ${labels[1]}`, [...oldItems].filter((item) => !newItems.has(item))),
    renderList(`File skill chỉ ${labels[0]} đọc`, [...oldFiles].filter((file) => !newFiles.has(file))),
    renderList(`File skill chỉ ${labels[1]} đọc`, [...newFiles].filter((file) => !oldFiles.has(file))),
  ].join("");
}

function renderReplies(results, labels) {
  return results.map((result, index) => {
    const lastReply = result?.turns.at(-1)?.reply;
    if (!lastReply) return "";
    return `<details><summary>Câu giao của ${escapeHtml(labels[index])}</summary><pre>${escapeHtml(lastReply)}</pre></details>`;
  }).join("");
}

function renderCase(testCase, results, labels) {
  const checks = testCase.checks.map((check) => `<li>${escapeHtml(check)}</li>`).join("");

  return `<section id="${testCase.id}">
  <h2>${escapeHtml(testCase.title)} <code>${testCase.id}</code></h2>
  ${renderMetrics(results)}
  <div class="checks"><strong>Nhìn bằng mắt</strong><ul>${checks}</ul></div>
  ${renderShots(results, labels, testCase)}
  ${renderDiffs(results, labels)}
  ${renderReplies(results, labels)}
</section>`;
}

function renderPage(cases, runs, labels) {
  const resultsByCase = cases.map((testCase) => labels.map((label) => readJson(join(runs.runsDir, label, testCase.id, "result.json"))));
  const visibleCases = cases.filter((testCase, index) => resultsByCase[index].some(Boolean));
  const header = labels.map((label) => `<th>${escapeHtml(label)}</th>`).join("");
  const totals = labels.map((label, labelIndex) => {
    const results = resultsByCase.map((caseResults) => caseResults[labelIndex]).filter(Boolean);
    const broken = results.reduce((total, result) => total + result.probes.after.reduce((sum, probe) => sum + (probe.brokenCount || 0), 0), 0);
    const cost = results.reduce((total, result) => total + result.totals.costUsd, 0);
    const minutes = results.reduce((total, result) => total + result.minutes, 0);
    return `<td>${results.length} đề · Hỏng ${broken} · $${cost.toFixed(2)} · ${minutes.toFixed(0)} phút</td>`;
  }).join("");
  const navigation = visibleCases.map((testCase) => `<a href="#${testCase.id}">${escapeHtml(testCase.title)}</a>`).join("");
  const sections = cases.map((testCase, index) => (resultsByCase[index].some(Boolean) ? renderCase(testCase, resultsByCase[index], labels) : "")).join("");

  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>So bộ đề: ${escapeHtml(labels.join(" ↔ "))}</title>
<style>
  body { font: 14px/1.5 system-ui, sans-serif; margin: 0; color: #18181b; background: #fafafa; }
  header { position: sticky; top: 0; z-index: 1; background: #fff; border-bottom: 1px solid #e4e4e7; padding: 12px 24px; }
  header h1 { font-size: 16px; margin: 0 0 6px; }
  nav { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; }
  nav a { color: #52525b; }
  main { padding: 0 24px 48px; max-width: 1600px; margin: 0 auto; }
  section { background: #fff; border: 1px solid #e4e4e7; border-radius: 10px; padding: 16px 20px; margin-top: 20px; }
  h2 { font-size: 16px; margin: 0 0 12px; } h2 code { color: #71717a; font-weight: 400; font-size: 13px; }
  h4 { margin: 16px 0 6px; font-size: 13px; color: #52525b; }
  table { border-collapse: collapse; } th, td { text-align: left; padding: 4px 14px 4px 0; vertical-align: top; }
  .metrics th { font-weight: 500; color: #71717a; }
  .metrics td { font-variant-numeric: tabular-nums; min-width: 160px; }
  .checks { margin: 12px 0; padding: 10px 14px; background: #f4f4f5; border-radius: 8px; }
  .checks ul { margin: 4px 0 0; padding-left: 18px; }
  .shots { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 16px; }
  .shot-col { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; }
  .shot-col img { display: block; max-width: 100%; max-height: 900px; border: 1px solid #e4e4e7; border-radius: 6px; }
  .shot-col img.narrow { max-width: 30%; }
  details { margin-top: 8px; } summary { cursor: pointer; color: #3f3f46; }
  pre { white-space: pre-wrap; background: #f4f4f5; padding: 10px; border-radius: 6px; font-size: 12px; }
  .muted { color: #a1a1aa; }
</style></head>
<body>
<header>
  <h1>So bộ đề</h1>
  <table><tr><th></th>${header}</tr><tr><th>Tổng</th>${totals}</tr></table>
  <nav>${navigation}</nav>
</header>
<main>${sections}</main>
</body></html>`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const runsDir = join(options.outRoot, "runs");
  const runs = listRuns(runsDir);

  if (options.isList || options.labels.length === 0) {
    if (runs.length === 0) console.log(`Chưa có lần chạy nào ở ${runsDir}. Chạy node evals/run.mjs trước.`);
    for (const run of runs) {
      const caseCount = readdirSync(join(runsDir, run.label)).filter((name) => existsSync(join(runsDir, run.label, name, "result.json"))).length;
      console.log(`${run.label.padEnd(28)} ${run.info.updatedAt.slice(0, 16).replace("T", " ")}  ${caseCount} đề  model ${run.info.model}`);
    }
    return;
  }

  const missingLabels = options.labels.filter((label) => !runs.some((run) => run.label === label));
  if (missingLabels.length > 0) {
    console.error(`Không có lần chạy: ${missingLabels.join(", ")}. Xem --list.`);
    process.exit(2);
  }

  const cases = JSON.parse(readFileSync(join(evalsDir, "cases.json"), "utf8")).cases;
  const compareDir = join(options.outRoot, "compare");
  mkdirSync(compareDir, { recursive: true });
  const pagePath = join(compareDir, `${options.labels.join("__")}.html`);
  writeFileSync(pagePath, renderPage(cases, { runsDir }, options.labels));
  console.log(pagePath);
  if (options.isOpen) execFileSync("open", [pagePath]);
}

main();
