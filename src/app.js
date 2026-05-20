const scenarios = [
  {
    id: "dca",
    title: "稳定币定投",
    delegate: "DCA Bot",
    description: "允许自动化工具在固定周期内用 USDC 买入 ETH。",
    defaultAmount: 10,
    unit: "USDC",
    period: "week",
    expiry: 30,
    recommendedContracts: ["swapRouter", "usdc"],
    mapping: "未来可用 sign_message 签署权限声明，再由 sign_tx 对受限交易做最终确认。当前仅用 MockWalletCoreAdapter 演示。",
    icon: "calendar"
  },
  {
    id: "agent",
    title: "AI 调仓助手",
    delegate: "Portfolio Agent",
    description: "限制 AI 只能在白名单策略内做小额再平衡。",
    defaultAmount: 75,
    unit: "USDC",
    period: "day",
    expiry: 7,
    recommendedContracts: ["vault", "swapRouter"],
    mapping: "AI 只能提出请求，不能持有密钥。签名能力未来仍应由 tcx-wasm / tcx-eth 在本地确认后触发。",
    icon: "agent"
  },
  {
    id: "subscription",
    title: "链上订阅扣款",
    delegate: "Subscription App",
    description: "给订阅服务一个小额、可到期、可撤销的周期权限。",
    defaultAmount: 6,
    unit: "USDC",
    period: "month",
    expiry: 90,
    recommendedContracts: ["subscription", "usdc"],
    mapping: "权限卡适合映射为可读消息签名；真实扣款执行属于智能账户或外部服务边界，不属于 Token Core。",
    icon: "receipt"
  }
];

const contracts = {
  swapRouter: {
    label: "Verified Swap Router",
    address: "0x1111111254EEB25477B68fb85Ed929f73A960582"
  },
  usdc: {
    label: "USDC Token",
    address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
  },
  vault: {
    label: "Strategy Vault",
    address: "0x7F92a1b6c91F4D9a0C9F8a41c9e0b4F2190cA441"
  },
  subscription: {
    label: "Subscription Manager",
    address: "0x5bC0E2d01aE97E90f4D9A426dD846A91E9620120"
  },
  unknown: {
    label: "Unknown Contract",
    address: "0x000000000000000000000000000000000000dEaD"
  }
};

const requestTemplates = [
  {
    id: "normal",
    title: "按计划执行",
    amountRatio: 0.8,
    contract: "swapRouter",
    timing: "当前周期第 1 次",
    note: "额度、对象和周期都在保险丝范围内。"
  },
  {
    id: "overspend",
    title: "额度越界",
    amountRatio: 1.65,
    contract: "swapRouter",
    timing: "当前周期第 2 次",
    note: "请求金额超过当前周期上限。"
  },
  {
    id: "unknown",
    title: "陌生合约请求",
    amountRatio: 0.45,
    contract: "unknown",
    timing: "当前周期第 1 次",
    note: "请求对象不在允许列表里。"
  }
];

const state = {
  scenario: scenarios[0],
  amount: scenarios[0].defaultAmount,
  period: scenarios[0].period,
  expiry: scenarios[0].expiry,
  enabledContracts: new Set(scenarios[0].recommendedContracts),
  fuseArmed: false,
  activeRequest: null
};

const els = {
  scenarioGrid: document.querySelector("#scenarioGrid"),
  amountInput: document.querySelector("#amountInput"),
  amountOutput: document.querySelector("#amountOutput"),
  periodSelect: document.querySelector("#periodSelect"),
  expirySelect: document.querySelector("#expirySelect"),
  scopeBadge: document.querySelector("#scopeBadge"),
  contractList: document.querySelector("#contractList"),
  toggleAllContracts: document.querySelector("#toggleAllContracts"),
  riskBadge: document.querySelector("#riskBadge"),
  permissionId: document.querySelector("#permissionId"),
  permissionTitle: document.querySelector("#permissionTitle"),
  delegateLabel: document.querySelector("#delegateLabel"),
  limitLabel: document.querySelector("#limitLabel"),
  expiryLabel: document.querySelector("#expiryLabel"),
  allowListLabel: document.querySelector("#allowListLabel"),
  coreMapping: document.querySelector("#coreMapping"),
  armFuse: document.querySelector("#armFuse"),
  fuseState: document.querySelector("#fuseState"),
  requestList: document.querySelector("#requestList"),
  resultPanel: document.querySelector("#resultPanel"),
  stepButtons: Array.from(document.querySelectorAll(".step-button"))
};

function icon(name) {
  const paths = {
    calendar: '<rect x="7" y="9" width="34" height="30" rx="8"></rect><path d="M15 5v8M33 5v8M7 18h34M16 27h5M27 27h5"></path>',
    agent: '<path d="M24 6v7"></path><rect x="10" y="13" width="28" height="24" rx="9"></rect><path d="M18 25h.01M30 25h.01M19 32h10"></path>',
    receipt: '<path d="M13 5h22v38l-5-3-5 3-5-3-5 3-2-1V5Z"></path><path d="M18 16h12M18 24h12M18 32h8"></path>'
  };
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${paths[name]}</svg>`;
}

function periodLabel(period) {
  return ({ day: "每天", week: "每周", month: "每月" })[period];
}

function renderScenarios() {
  els.scenarioGrid.innerHTML = scenarios
    .map((item) => `
      <button class="scenario-card ${item.id === state.scenario.id ? "active" : ""}" data-scenario="${item.id}" type="button">
        ${icon(item.icon)}
        <h4>${item.title}</h4>
        <p>${item.description}</p>
      </button>
    `)
    .join("");

  els.scenarioGrid.querySelectorAll("[data-scenario]").forEach((button) => {
    button.addEventListener("click", () => selectScenario(button.dataset.scenario));
  });
}

function renderContracts() {
  els.contractList.innerHTML = Object.entries(contracts)
    .filter(([id]) => id !== "unknown")
    .map(([id, contract]) => `
      <label class="contract-row">
        <input type="checkbox" value="${id}" ${state.enabledContracts.has(id) ? "checked" : ""} />
        <span>
          ${contract.label}
          <code>${contract.address}</code>
        </span>
      </label>
    `)
    .join("");

  els.contractList.querySelectorAll("input").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) {
        state.enabledContracts.add(input.value);
      } else {
        state.enabledContracts.delete(input.value);
      }
      state.fuseArmed = false;
      update();
    });
  });
}

function renderRequests() {
  const requests = getScenarioRequests();
  els.requestList.innerHTML = requests
    .map((request) => `
      <button class="request-button ${state.activeRequest?.id === request.id ? "active" : ""}" data-request="${request.id}" type="button">
        <strong>${request.title}</strong>
        <span>${request.amount} ${state.scenario.unit} · ${contracts[request.contract].label}</span>
      </button>
    `)
    .join("");

  els.requestList.querySelectorAll("[data-request]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeRequest = requests.find((request) => request.id === button.dataset.request);
      update();
      document.querySelector("#test").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function evaluateRequest(request) {
  if (!state.fuseArmed) {
    return {
      level: "warn",
      title: "保险丝尚未启用",
      summary: "当前只是在预览请求。请先启用模拟保险丝，再判断是否允许执行。",
      rules: [["权限状态", "未启用"], ["建议", "先完成 Step 3 的可读授权确认"]]
    };
  }

  const rules = [];
  let level = "pass";
  let title = "请求通过";
  let summary = "这次请求符合保险丝范围，可以进入下一步模拟确认。";

  if (request.amount > state.amount) {
    level = "block";
    title = "保险丝已烧断";
    summary = "请求金额超过当前周期上限，模拟执行被硬拦截。";
    rules.push(["额度检查", `${request.amount} ${state.scenario.unit} > ${state.amount} ${state.scenario.unit}`]);
  } else {
    rules.push(["额度检查", `${request.amount} ${state.scenario.unit} 不超过上限`]);
  }

  if (!state.enabledContracts.has(request.contract)) {
    level = "block";
    title = "保险丝已烧断";
    summary = "请求对象不在允许列表里，模拟执行被硬拦截。";
    rules.push(["对象检查", `${contracts[request.contract].label} 不在允许列表`]);
  } else {
    rules.push(["对象检查", `${contracts[request.contract].label} 已允许`]);
  }

  if (request.id === "normal" && state.amount > 150) {
    level = "warn";
    title = "需要二次确认";
    summary = "请求本身通过，但你设置的周期额度偏高，建议缩小保险丝范围。";
    rules.push(["额度建议", "周期上限偏高，建议降低"]);
  }

  rules.push(["周期检查", request.timing]);
  rules.push(["说明", request.note]);

  return { level, title, summary, rules };
}

function getScenarioRequests() {
  return requestTemplates.map((template) => {
    const recommendedContract = state.scenario.recommendedContracts[0] || "swapRouter";
    const contract = template.contract === "unknown" ? "unknown" : recommendedContract;
    const amount = Math.max(1, Math.round(state.amount * template.amountRatio));
    return { ...template, amount, contract };
  });
}

function updateReview() {
  const selectedContracts = Array.from(state.enabledContracts).map((id) => contracts[id].label);
  const risk = state.amount > 150 || selectedContracts.length > 3 ? "warning" : "success";

  els.amountOutput.textContent = `${state.amount} ${state.scenario.unit}`;
  els.scopeBadge.textContent = state.fuseArmed ? "已启用" : "需要确认";
  els.scopeBadge.className = `badge ${state.fuseArmed ? "success" : "warning"}`;
  els.riskBadge.textContent = risk === "warning" ? "中风险" : "低风险";
  els.riskBadge.className = `badge ${risk}`;
  els.permissionId.textContent = `PF-${state.scenario.id.toUpperCase()}-${state.amount}`;
  els.permissionTitle.textContent = state.scenario.title;
  els.delegateLabel.textContent = state.scenario.delegate;
  els.limitLabel.textContent = `${periodLabel(state.period)}最多 ${state.amount} ${state.scenario.unit}`;
  els.expiryLabel.textContent = `${state.expiry} 天后自动失效`;
  els.allowListLabel.textContent = selectedContracts.length ? selectedContracts.join("、") : "没有允许对象";
  els.coreMapping.textContent = state.scenario.mapping;
  els.fuseState.textContent = state.fuseArmed ? "已启用" : "未启用";
  els.fuseState.className = `badge ${state.fuseArmed ? "success" : "neutral"}`;
  els.armFuse.textContent = state.fuseArmed ? "重新确认模拟保险丝" : "启用模拟保险丝";
}

function updateResult() {
  const request = state.activeRequest
    ? getScenarioRequests().find((item) => item.id === state.activeRequest.id)
    : null;
  if (!request) {
    els.resultPanel.className = "result-panel";
    els.resultPanel.innerHTML = `
      <div class="result-icon" aria-hidden="true">
        <svg viewBox="0 0 48 48">
          <path d="M24 5 42 14v13c0 8.6-7.5 14.5-18 18C13.5 41.5 6 35.6 6 27V14L24 5Z" />
          <path d="M17 24h14" />
          <path d="M24 17v14" />
        </svg>
      </div>
      <p class="eyebrow">Policy result</p>
      <h4>请选择一个请求</h4>
      <p>保险丝会根据额度、周期、允许对象和到期时间给出 Pass、Warn、Block 三种结果。</p>
    `;
    return;
  }

  const result = evaluateRequest(request);
  const resultPath = result.level === "block"
    ? '<path d="M17 17l14 14M31 17 17 31" />'
    : result.level === "warn"
      ? '<path d="M24 15v12" /><path d="M24 33h.01" />'
      : '<path d="M16 25l6 6 11-13" />';
  els.resultPanel.className = `result-panel ${result.level}`;
  els.resultPanel.innerHTML = `
    <div class="result-icon" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <path d="M24 5 42 14v13c0 8.6-7.5 14.5-18 18C13.5 41.5 6 35.6 6 27V14L24 5Z" />
        ${resultPath}
      </svg>
    </div>
    <p class="eyebrow">Policy result · ${result.level.toUpperCase()}</p>
    <h4>${result.title}</h4>
    <p>${result.summary}</p>
    <div class="rule-list">
      ${result.rules.map(([label, text]) => `<div><strong>${label}</strong> · ${text}</div>`).join("")}
    </div>
  `;
}

function selectScenario(id) {
  const scenario = scenarios.find((item) => item.id === id);
  state.scenario = scenario;
  state.amount = scenario.defaultAmount;
  state.period = scenario.period;
  state.expiry = scenario.expiry;
  state.enabledContracts = new Set(scenario.recommendedContracts);
  state.fuseArmed = false;
  state.activeRequest = null;
  syncInputs();
  renderScenarios();
  renderContracts();
  update();
}

function syncInputs() {
  els.amountInput.value = String(state.amount);
  els.periodSelect.value = state.period;
  els.expirySelect.value = String(state.expiry);
}

function update() {
  updateReview();
  renderRequests();
  updateResult();
}

els.amountInput.addEventListener("input", () => {
  state.amount = Number(els.amountInput.value);
  state.fuseArmed = false;
  update();
});

els.periodSelect.addEventListener("change", () => {
  state.period = els.periodSelect.value;
  state.fuseArmed = false;
  update();
});

els.expirySelect.addEventListener("change", () => {
  state.expiry = Number(els.expirySelect.value);
  state.fuseArmed = false;
  update();
});

els.toggleAllContracts.addEventListener("click", () => {
  state.enabledContracts = new Set(state.scenario.recommendedContracts);
  state.fuseArmed = false;
  renderContracts();
  update();
});

els.armFuse.addEventListener("click", () => {
  state.fuseArmed = true;
  update();
  document.querySelector("#test").scrollIntoView({ behavior: "smooth", block: "start" });
});

els.stepButtons.forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(`#${button.dataset.stepTarget}`).scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      els.stepButtons.forEach((button) => {
        button.classList.toggle("active", button.dataset.stepTarget === entry.target.id);
      });
    });
  },
  { rootMargin: "-20% 0px -65% 0px", threshold: 0.01 }
);

document.querySelectorAll("[data-step]").forEach((section) => observer.observe(section));

syncInputs();
renderScenarios();
renderContracts();
update();
