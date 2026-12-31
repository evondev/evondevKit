#!/usr/bin/env node
// Chạy bộ đề chấm lại (evals/cases.json): mỗi đề một dự án trống, một phiên `claude -p` đọc skill,
// rồi probe đo trang dựng ra và chụp ảnh. Chạy tuần tự, một dev server mỗi lúc (máy yếu).
//
//   node evals/run.mjs                      chạy hết đề với skill đang có trong repo
//   node evals/run.mjs --tag nhanh          chỉ các đề gắn tag "nhanh" (trước mỗi lần push)
//   node evals/run.mjs --only dang-nhap,tong-quan
//   node evals/run.mjs --ref v0.9.0         chạy với skill ở một tag / commit cũ, làm mốc để so
//   node evals/run.mjs --list               in danh sách đề
//   node evals/run.mjs --dry                in câu lệnh sẽ gửi, không chạy
//
// Cờ khác: --label <tên> (mặc định <VERSION>-<sha>, thêm -dirty khi skill có sửa chưa commit),
// --out <thư mục> (mặc định ~/dev/evon-evals hoặc $EVON_EVALS_DIR), --model <tên>, --budget <usd mỗi lượt, mặc
// định 8>, --turn-timeout <phút, mặc định 45>, --force (chạy lại đề đã có kết quả).
//
// Kết quả ở <out>/runs/<label>/<đề>/: result.json, ảnh probe trong after/ (và before/ nếu đề có), dự án
// trong project/ (đã git commit trước và sau để xem diff). So hai lần chạy bằng evals/compare.mjs.
//
// Thước đo luôn là probe.mjs của repo đang đứng, kể cả khi --ref chạy skill cũ: hai bản phải đo cùng một
// thước, không thì bản mới đo kỹ hơn lại trông như tệ hơn.

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const evalsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(evalsDir);
const devServerPort = 5199;
const devServerUrl = `http://localhost:${devServerPort}`;
const probeWidths = "375,1280";
const playwrightVersion = "1.63";

// Công cụ phiên test được dùng. Không có rm, kill: phiên chỉ cần dựng trong thư mục dự án của nó.
// Skill bị chặn để phiên không gọi bản /evon:ui-ux đã cài trong cache, chỉ đọc skill đang chấm.
const allowedTools = [
  "Read", "Write", "Edit", "Glob", "Grep", "TodoWrite",
  ...["npm", "npx", "node", "bash", "sh", "ls", "cat", "head", "tail", "grep", "rg", "find", "git", "curl", "mkdir",
    "cp", "mv", "sed", "awk", "wc", "echo", "pwd", "cd", "sort", "uniq", "lsof", "sleep", "test", "tr", "which", "jq", "diff"]
    .map((command) => `Bash(${command}:*)`),
];

const promptText = {
  vi: {
    prefix: (skillDir) => `Đọc ${skillDir}/SKILL.md rồi `,
    context: `Dev server đang chạy ở ${devServerUrl}, không cần bật lại.`,
  },
  en: {
    prefix: (skillDir) => `Read ${skillDir}/SKILL.md, then `,
    context: `The dev server is already running at ${devServerUrl}, no need to start it.`,
  },
};

function parseArgs(argv) {
  const options = {
    only: [], tag: "", ref: "", label: "", model: "", budget: "8", turnTimeoutMinutes: 45,
    outRoot: process.env.EVON_EVALS_DIR || join(homedir(), "dev", "evon-evals"),
    isForce: false, isList: false, isDry: false,
  };
  const rest = [...argv];

  while (rest.length > 0) {
    const arg = rest.shift();

    if (arg === "--only") options.only = rest.shift().split(",").map((id) => id.trim()).filter(Boolean);
    else if (arg === "--tag") options.tag = rest.shift();
    else if (arg === "--ref") options.ref = rest.shift();
    else if (arg === "--label") options.label = rest.shift();
    else if (arg === "--out") options.outRoot = rest.shift();
    else if (arg === "--model") options.model = rest.shift();
    else if (arg === "--budget") options.budget = rest.shift();
    else if (arg === "--turn-timeout") options.turnTimeoutMinutes = Number(rest.shift());
    else if (arg === "--force") options.isForce = true;
    else if (arg === "--list") options.isList = true;
    else if (arg === "--dry") options.isDry = true;
    else {
      console.error(`Không hiểu cờ ${arg}. Xem đầu file evals/run.mjs.`);
      process.exit(2);
    }
  }

  return options;
}

function runGit(args, cwd = repoRoot) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function readCases() {
  return JSON.parse(readFileSync(join(evalsDir, "cases.json"), "utf8")).cases;
}

function selectCases(cases, options) {
  const unknownIds = options.only.filter((id) => !cases.some((testCase) => testCase.id === id));
  if (unknownIds.length > 0) {
    console.error(`Không có đề: ${unknownIds.join(", ")}. Chạy --list để xem.`);
    process.exit(2);
  }

  return cases.filter((testCase) => {
    if (options.only.length > 0 && !options.only.includes(testCase.id)) return false;
    if (options.tag && !testCase.tags.includes(options.tag)) return false;

    return true;
  });
}

// Skill đang chấm: thư mục skill trong repo, hoặc bản trích từ một ref cũ bằng git archive (không đụng
// worktree hay nhánh của repo).
function resolveSkill(options) {
  if (!options.ref) {
    const skillDir = join(repoRoot, "skills", "ui-ux");
    const version = readFileSync(join(skillDir, "VERSION"), "utf8").trim();
    const sha = runGit(["rev-parse", "--short", "HEAD"]);
    const isDirty = runGit(["status", "--porcelain", "--", "skills/ui-ux"]).length > 0;

    return { skillDir, version, sha, isDirty, ref: "working-tree" };
  }

  const sha = runGit(["rev-parse", "--short", `${options.ref}^{commit}`]);
  const extractDir = join(options.outRoot, "skills", `${options.ref.replace(/[^\w.-]+/g, "-")}-${sha}`);
  const skillDir = join(extractDir, "skills", "ui-ux");

  if (!existsSync(skillDir)) {
    mkdirSync(extractDir, { recursive: true });
    const archive = execFileSync("git", ["archive", sha, "skills/ui-ux"], { cwd: repoRoot, maxBuffer: 512 * 1024 * 1024 });
    execFileSync("tar", ["-x", "-C", extractDir], { input: archive });
  }

  const versionPath = join(skillDir, "VERSION");
  const version = existsSync(versionPath)
    ? readFileSync(versionPath, "utf8").trim()
    : JSON.parse(runGit(["show", `${sha}:.claude-plugin/plugin.json`])).version;

  return { skillDir, version, sha, isDirty: false, ref: options.ref };
}

function hashTemplate() {
  const hash = createHash("sha1");
  const templateDir = join(evalsDir, "template");

  const visit = (directory) => {
    for (const name of readdirSync(directory).sort()) {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) visit(path);
      else hash.update(relative(templateDir, path)).update(readFileSync(path));
    }
  };
  visit(templateDir);

  return hash.digest("hex");
}

// Dự án mẫu cài một lần, mỗi đề chép ra bằng cp -c (APFS clone: tức thì, không tốn thêm chỗ).
function prepareTemplate(outRoot) {
  const templateDir = join(outRoot, "template");
  const stampPath = join(templateDir, ".evon-template-hash");
  const templateHash = hashTemplate();

  if (existsSync(stampPath) && readFileSync(stampPath, "utf8") === templateHash) return templateDir;

  console.log("Cài dự án mẫu (một lần)…");
  rmSync(templateDir, { recursive: true, force: true });
  cpSync(join(evalsDir, "template"), templateDir, { recursive: true });
  renameSync(join(templateDir, "gitignore"), join(templateDir, ".gitignore"));
  execFileSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: templateDir, stdio: "inherit" });
  writeFileSync(stampPath, templateHash);

  return templateDir;
}

function preparePlaywright(outRoot) {
  const playwrightDir = join(outRoot, "pw");
  if (existsSync(join(playwrightDir, "node_modules", "playwright"))) return playwrightDir;

  console.log("Cài playwright cho probe (một lần)…");
  mkdirSync(playwrightDir, { recursive: true });
  execFileSync("npm", ["i", "--prefix", playwrightDir, `playwright@${playwrightVersion}`, "--no-audit", "--no-fund"], { stdio: "inherit" });

  return playwrightDir;
}

function copyDirectory(sourceDir, targetDir) {
  try {
    execFileSync("cp", ["-cR", sourceDir, targetDir]);
  } catch {
    execFileSync("cp", ["-R", sourceDir, targetDir]);
  }
}

function commitProject(projectDir, message) {
  const identity = ["-c", "user.name=evon-eval", "-c", "user.email=eval@localhost", "-c", "commit.gpgsign=false"];
  execFileSync("git", ["add", "-A"], { cwd: projectDir });
  execFileSync("git", [...identity, "commit", "-q", "--allow-empty", "-m", message], { cwd: projectDir });
}

function runProcess({ command, args, cwd, timeoutMs, logPath, env = process.env }) {
  return new Promise((resolvePromise) => {
    const logStream = logPath ? createWriteStream(logPath) : null;
    const child = spawn(command, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    const stdoutChunks = [];
    let isTimedOut = false;

    child.stdout.on("data", (chunk) => {
      stdoutChunks.push(chunk);
      logStream?.write(chunk);
    });
    child.stderr.on("data", (chunk) => logStream?.write(chunk));

    const timer = setTimeout(() => {
      isTimedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);

    child.on("close", (code) => {
      clearTimeout(timer);
      logStream?.end();
      resolvePromise({ code, stdout: Buffer.concat(stdoutChunks).toString("utf8"), isTimedOut });
    });
  });
}

async function isPortAnswering() {
  try {
    await fetch(devServerUrl, { signal: AbortSignal.timeout(1500) });
    return true;
  } catch {
    return false;
  }
}

async function startDevServer(projectDir, logPath) {
  const logStream = createWriteStream(logPath, { flags: "a" });
  await new Promise((resolvePromise) => logStream.on("open", resolvePromise));
  const child = spawn(join(projectDir, "node_modules", ".bin", "vite"), ["--port", String(devServerPort), "--strictPort"], {
    cwd: projectDir, detached: true, stdio: ["ignore", logStream, logStream],
  });

  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (await isPortAnswering()) return child;
    if (child.exitCode !== null) break;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }

  stopDevServer(child);
  throw new Error(`dev server không lên ở ${devServerUrl}, xem ${logPath}`);
}

function stopDevServer(child) {
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    // Đã tắt từ trước.
  }
}

async function waitForPortFree() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (!(await isPortAnswering())) return;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }

  throw new Error(`cổng ${devServerPort} vẫn bận sau khi tắt dev server`);
}

function slugifyPath(path) {
  const slug = path.replace(/^\/+|\/+$/g, "").replace(/[^\w-]+/g, "-");

  return slug || "root";
}

function buildTurnPrompt(testCase, turnText, turnIndex, skillDir) {
  if (turnIndex > 0) return turnText;
  const text = promptText[testCase.lang || "vi"];
  const contextLines = [text.context, testCase.where].filter(Boolean).join(" ");

  return `${text.prefix(skillDir)}${turnText}\n\n${contextLines}`;
}

// Đọc stream-json của claude -p: dòng cuối loại "result" có chi phí, token; các lời gọi Read cho biết
// skill đã mở những file nào (để biết luật nào thật sự được nạp khi gọt skill).
function parseClaudeStream(stdout, skillDir) {
  const skillFilesRead = new Set();
  let resultMessage = null;

  for (const line of stdout.split("\n")) {
    if (!line.trim().startsWith("{")) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      continue;
    }

    if (message.type === "result") resultMessage = message;
    if (message.type !== "assistant") continue;
    for (const content of message.message?.content || []) {
      const filePath = content.type === "tool_use" && content.name === "Read" ? content.input?.file_path : "";
      if (filePath && filePath.startsWith(skillDir)) skillFilesRead.add(relative(skillDir, filePath));
    }
  }

  return { resultMessage, skillFilesRead: [...skillFilesRead].sort() };
}

async function runClaudeTurn({ testCase, turnText, turnIndex, sessionId, projectDir, caseDir, skill, options }) {
  const prompt = buildTurnPrompt(testCase, turnText, turnIndex, skill.skillDir);
  const args = [
    "-p", prompt,
    "--output-format", "stream-json", "--verbose",
    "--permission-mode", "acceptEdits",
    "--allowedTools", allowedTools.join(" "),
    "--disallowedTools", "Skill",
    "--add-dir", skill.skillDir,
    "--strict-mcp-config",
    "--max-budget-usd", options.budget,
  ];
  if (options.model) args.push("--model", options.model);
  if (sessionId) args.push("--resume", sessionId);

  // Chạy từ trong một phiên Claude Code thì bỏ biến môi trường của phiên cha, phiên con mới chạy được.
  const env = { ...process.env };
  delete env.CLAUDECODE;
  delete env.CLAUDE_CODE_ENTRYPOINT;

  const startedAt = Date.now();
  const { code, stdout, isTimedOut } = await runProcess({
    command: "claude", args, cwd: projectDir, env,
    timeoutMs: options.turnTimeoutMinutes * 60 * 1000,
    logPath: join(caseDir, `turn-${turnIndex + 1}.jsonl`),
  });
  const { resultMessage, skillFilesRead } = parseClaudeStream(stdout, skill.skillDir);
  const usage = resultMessage?.usage || {};

  return {
    index: turnIndex + 1,
    prompt,
    exitCode: code,
    isTimedOut,
    isError: isTimedOut || !resultMessage || Boolean(resultMessage.is_error),
    sessionId: resultMessage?.session_id || sessionId,
    reply: resultMessage?.result || "",
    costUsd: resultMessage?.total_cost_usd ?? null,
    minutes: Number(((Date.now() - startedAt) / 60000).toFixed(1)),
    agentTurns: resultMessage?.num_turns ?? null,
    inputTokens: (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0),
    outputTokens: usage.output_tokens || 0,
    skillFilesRead,
  };
}

async function runProbe({ path, outDir, playwrightDir, probeArgs }) {
  mkdirSync(outDir, { recursive: true });
  const probePath = join(repoRoot, "skills", "ui-ux", "scripts", "probe.mjs");
  const { code, stdout, isTimedOut } = await runProcess({
    command: process.execPath,
    args: [probePath, `${devServerUrl}${path}`, "--widths", probeWidths, "--out", outDir, "--pw", playwrightDir, ...probeArgs],
    cwd: outDir,
    timeoutMs: 20 * 60 * 1000,
    logPath: join(outDir, "probe.txt"),
  });
  const countMatch = stdout.match(/# Việc phải đối chiếu: (\d+) mục/);
  const items = [...stdout.matchAll(/^P\d+ \[[^\]]*\] (.+)$/gm)].map((match) => match[1]);
  const screenshots = existsSync(outDir) ? readdirSync(outDir).filter((name) => name.endsWith(".png")).sort() : [];

  return {
    path,
    isOk: code === 0 && !isTimedOut && Boolean(countMatch),
    brokenCount: countMatch ? Number(countMatch[1]) : null,
    brokenItems: items,
    screenshots,
  };
}

async function probeAllPaths(testCase, phaseDir, playwrightDir) {
  const probes = [];
  for (const path of testCase.paths) {
    probes.push(await runProbe({ path, outDir: join(phaseDir, slugifyPath(path)), playwrightDir, probeArgs: testCase.probeArgs || [] }));
  }

  return probes;
}

function sumOf(turns, key) {
  return turns.reduce((total, turn) => total + (turn[key] || 0), 0);
}

async function runCase({ testCase, runDir, templateDir, playwrightDir, skill, options }) {
  const caseDir = join(runDir, testCase.id);
  const projectDir = join(caseDir, "project");
  rmSync(caseDir, { recursive: true, force: true });
  mkdirSync(caseDir, { recursive: true });

  copyDirectory(templateDir, projectDir);
  rmSync(join(projectDir, ".evon-template-hash"), { force: true });
  if (testCase.fixture) cpSync(join(evalsDir, "fixtures", testCase.fixture), projectDir, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: projectDir });
  commitProject(projectDir, "trước khi chạy");

  if (await isPortAnswering()) throw new Error(`cổng ${devServerPort} đang bận: tắt dev server khác rồi chạy lại`);

  const startedAt = Date.now();
  const serverLogPath = join(caseDir, "dev-server.log");
  let devServer = await startDevServer(projectDir, serverLogPath);
  const turns = [];
  let beforeProbes = [];
  let afterProbes = [];

  try {
    if (testCase.probeBefore) beforeProbes = await probeAllPaths(testCase, join(caseDir, "before"), playwrightDir);

    let sessionId = "";
    for (const [turnIndex, turnText] of testCase.turns.entries()) {
      console.log(`  lượt ${turnIndex + 1}/${testCase.turns.length}…`);
      const turn = await runClaudeTurn({ testCase, turnText, turnIndex, sessionId, projectDir, caseDir, skill, options });
      turns.push(turn);
      sessionId = turn.sessionId;
      if (turn.isError) {
        console.log(`  lượt ${turn.index} lỗi${turn.isTimedOut ? " (quá giờ)" : ""}, dừng đề này. Log: ${join(caseDir, `turn-${turn.index}.jsonl`)}`);
        break;
      }
    }

    // Bật lại dev server sạch trước khi đo: phiên có thể đã cài gói hay sửa vite.config.
    stopDevServer(devServer);
    await waitForPortFree();
    devServer = await startDevServer(projectDir, serverLogPath);
    afterProbes = await probeAllPaths(testCase, join(caseDir, "after"), playwrightDir);
  } finally {
    stopDevServer(devServer);
    await waitForPortFree().catch(() => {});
  }

  commitProject(projectDir, "sau khi chạy");
  const diffStat = execFileSync("git", ["diff", "--shortstat", "HEAD~1", "HEAD"], { cwd: projectDir, encoding: "utf8" }).trim();
  const skillFilesRead = [...new Set(turns.flatMap((turn) => turn.skillFilesRead))].sort();

  const result = {
    id: testCase.id,
    title: testCase.title,
    startedAt: new Date(startedAt).toISOString(),
    minutes: Number(((Date.now() - startedAt) / 60000).toFixed(1)),
    hasError: turns.length < testCase.turns.length || turns.some((turn) => turn.isError),
    turns,
    totals: {
      costUsd: Number(sumOf(turns, "costUsd").toFixed(2)),
      agentTurns: sumOf(turns, "agentTurns"),
      inputTokens: sumOf(turns, "inputTokens"),
      outputTokens: sumOf(turns, "outputTokens"),
      skillFilesRead,
    },
    probes: { before: beforeProbes, after: afterProbes },
    diffStat,
  };
  writeFileSync(join(caseDir, "result.json"), JSON.stringify(result, null, 2));

  return result;
}

function formatBrokenCounts(probes) {
  if (probes.length === 0) return "";

  return probes.map((probe) => (probe.brokenCount === null ? "?" : probe.brokenCount)).join("+");
}

function printSummary(results, runDir) {
  console.log("\nĐề                    Hỏng (trước→sau)  USD    Phút  Lượt agent  File skill");
  for (const result of results) {
    const before = formatBrokenCounts(result.probes.before);
    const brokenText = before ? `${before}→${formatBrokenCounts(result.probes.after)}` : formatBrokenCounts(result.probes.after);
    const columns = [
      result.id.padEnd(22),
      `${brokenText}${result.hasError ? " lỗi" : ""}`.padEnd(18),
      String(result.totals.costUsd).padEnd(7),
      String(result.minutes).padEnd(6),
      String(result.totals.agentTurns).padEnd(12),
      String(result.totals.skillFilesRead.length),
    ];
    console.log(columns.join(""));
  }
  console.log(`\nKết quả: ${runDir}`);
  console.log("So với lần chạy khác: node evals/compare.mjs <label cũ> <label mới>");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const cases = selectCases(readCases(), options);

  if (options.isList) {
    for (const testCase of readCases()) console.log(`${testCase.id.padEnd(22)} ${testCase.tags.join(",").padEnd(8)} ${testCase.title}`);
    return;
  }

  if (cases.length === 0) {
    console.error("Không đề nào khớp --only / --tag.");
    process.exit(2);
  }

  const skill = resolveSkill(options);
  const label = options.label || `${skill.version}-${skill.sha}${skill.isDirty ? "-dirty" : ""}`;
  const runDir = join(options.outRoot, "runs", label);

  if (options.isDry) {
    console.log(`Skill: ${skill.skillDir}\nLabel: ${label}\n`);
    for (const testCase of cases) {
      console.log(`## ${testCase.id}`);
      testCase.turns.forEach((turnText, turnIndex) => console.log(`[lượt ${turnIndex + 1}] ${buildTurnPrompt(testCase, turnText, turnIndex, skill.skillDir)}\n`));
    }
    return;
  }

  mkdirSync(runDir, { recursive: true });
  const templateDir = prepareTemplate(options.outRoot);
  const playwrightDir = preparePlaywright(options.outRoot);
  const runInfoPath = join(runDir, "run.json");
  const previousRunInfo = existsSync(runInfoPath) ? JSON.parse(readFileSync(runInfoPath, "utf8")) : {};
  writeFileSync(runInfoPath, JSON.stringify({
    ...previousRunInfo, label, skillDir: skill.skillDir, version: skill.version, sha: skill.sha, ref: skill.ref,
    isDirty: skill.isDirty, model: options.model || "mặc định", updatedAt: new Date().toISOString(),
  }, null, 2));

  console.log(`Skill ${skill.version} (${skill.sha}${skill.isDirty ? ", có sửa chưa commit" : ""}), ${cases.length} đề, label ${label}`);
  const results = [];

  for (const testCase of cases) {
    const resultPath = join(runDir, testCase.id, "result.json");
    if (existsSync(resultPath) && !options.isForce) {
      console.log(`- ${testCase.id}: đã có kết quả, bỏ qua (--force để chạy lại)`);
      results.push(JSON.parse(readFileSync(resultPath, "utf8")));
      continue;
    }

    console.log(`- ${testCase.id}: ${testCase.title}`);
    try {
      results.push(await runCase({ testCase, runDir, templateDir, playwrightDir, skill, options }));
    } catch (error) {
      console.error(`  hỏng: ${error.message}`);
      process.exitCode = 1;
      if (error.message.includes("cổng")) break;
    }
  }

  printSummary(results, runDir);
}

main();
