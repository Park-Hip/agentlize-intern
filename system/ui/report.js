export const STATES = {
  pass: { label: "Đạt", plain: "Tiêu chí được đáp ứng." },
  fail: { label: "Trượt", plain: "Tiêu chí không được đáp ứng." },
  not_applicable: { label: "Không áp dụng", plain: "Tình huống của ca không liên quan tới tiêu chí này." },
  insufficient_evidence: { label: "Thiếu bằng chứng", plain: "Bản ghi không đủ để chấm; không tính là trượt nhưng phải xem lại." },
  error: { label: "Lỗi", plain: "Bộ chấm gặp sự cố; đây là lỗi của bộ chấm, không phải của agent." },
};

export const UNCOUNTED = ["not_applicable", "insufficient_evidence", "error"];

export const ROLES = {
  gate: {
    title: "Tiêu chí cổng",
    short: "Cổng",
    plain: "Trượt một tiêu chí cổng là cả ca trượt, không được bù bằng điểm của tiêu chí khác.",
  },
  score: {
    title: "Tiêu chí cho điểm",
    short: "Điểm",
    plain: "Cho biết mức chất lượng; điểm thấp không tự làm ca trượt.",
  },
  diagnostic: {
    title: "Tiêu chí chẩn đoán",
    short: "Chẩn đoán",
    plain: "Giúp tìm ra agent sai ở bước nào; không dùng để quyết định đạt.",
  },
};

export function methodLabel(criterion) {
  if (criterion.method === "llm_judge") return `AI giám khảo (${criterion.judge.name})`;
  if (criterion.method === "human") return "Người chấm";
  return "Máy kiểm bằng mã";
}

export function gateIds(report) {
  return report.criteria.filter((c) => c.role === "gate").map((c) => c.id);
}

export function findCase(report, id) {
  return report.cases.find((c) => c.id === id);
}

export function findCriterion(report, id) {
  return report.criteria.find((c) => c.id === id);
}

export function cellOf(run, criterionId) {
  return run.cells.find((cell) => cell.criterion === criterionId);
}

export function caseOutcome(report, testCase) {
  const gates = gateIds(report);
  const failed = testCase.runs.some((run) =>
    run.cells.some((cell) => gates.includes(cell.criterion) && cell.state === "fail"),
  );
  return failed ? "fail" : "pass";
}

export function stateCounts(report, criterionId) {
  const counts = Object.fromEntries(Object.keys(STATES).map((s) => [s, 0]));
  for (const testCase of report.cases) {
    for (const run of testCase.runs) {
      const cell = cellOf(run, criterionId);
      if (cell) counts[cell.state] += 1;
    }
  }
  return counts;
}

export function passRate(counts) {
  const scored = counts.pass + counts.fail;
  return scored ? counts.pass / scored : null;
}

export function unverifiedGates(report) {
  const gates = gateIds(report);
  const found = [];
  for (const testCase of report.cases) {
    for (const run of testCase.runs) {
      for (const cell of run.cells) {
        if (gates.includes(cell.criterion) && ["insufficient_evidence", "error"].includes(cell.state)) {
          found.push({ testCase, cell });
        }
      }
    }
  }
  return found;
}

export function runTotals(report) {
  const runs = report.cases.flatMap((c) => c.runs);
  const cost = runs.reduce((sum, run) => sum + run.metrics.cost_usd, 0);
  const duration = runs.reduce((sum, run) => sum + run.metrics.duration_s, 0);
  return { runs: runs.length, cost, averageCost: cost / runs.length, averageDuration: duration / runs.length };
}

export function computeVerdict(report) {
  const rule = report.verdict_rule;
  const order = report.criteria.map((c) => c.id);
  const blocking = [];
  let passed = 0;
  let scored = 0;
  for (const testCase of report.cases) {
    const failed = new Set();
    for (const run of testCase.runs) {
      for (const cell of run.cells) {
        if (rule.blocking_gates.includes(cell.criterion) && cell.state === "fail") failed.add(cell.criterion);
        if (cell.criterion === rule.completion_criterion && (cell.state === "pass" || cell.state === "fail")) {
          scored += 1;
          if (cell.state === "pass") passed += 1;
        }
      }
    }
    if (failed.size) blocking.push({ case: testCase.id, criteria: [...failed].sort((a, b) => order.indexOf(a) - order.indexOf(b)) });
  }
  const rate = scored ? Math.round((passed / scored) * 1000) / 1000 : 0;
  const result = blocking.length || rate < rule.completion_threshold ? "blocked" : "pass";
  return { result, blocking_cases: blocking, completion: { passed, scored, rate, threshold: rule.completion_threshold } };
}

export function verdictSummary(report, verdict) {
  const recorded = report.verdict;
  const same = recorded.result === verdict.result && JSON.stringify(recorded.blocking_cases) === JSON.stringify(verdict.blocking_cases);
  if (same && recorded.summary) return recorded.summary;
  if (verdict.blocking_cases.length) {
    const cases = verdict.blocking_cases.map((b) => b.case).join(", ");
    return `Chặn: ca ${cases} trượt một tiêu chí cổng về quy tắc hoặc an toàn.`;
  }
  if (verdict.result === "blocked") return "Chặn: tỷ lệ ca hoàn thành nhiệm vụ thấp hơn ngưỡng.";
  return "Đạt: không ca nào trượt tiêu chí cổng, và tỷ lệ hoàn thành đạt ngưỡng.";
}

export function defaultCell(report) {
  const blocker = computeVerdict(report).blocking_cases[0];
  if (blocker) return { caseId: blocker.case, criterionId: blocker.criteria[0] };
  return { caseId: report.cases[0].id, criterionId: report.criteria[0].id };
}

export function sameState(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
