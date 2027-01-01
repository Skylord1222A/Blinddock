import { demoOrder } from '../demo-data.js';
import { escapeHtml, txUrl, addressUrl, shortAddr, formatCusdc, formatTime } from '../ui.js';

const STEP_MS = 12000;

function stepHtml(step, index, total) {
  return `<div class="tour-head">
      <span class="badge info">Step ${index + 1} of ${total}</span>
      <span class="muted small">${Math.round((STEP_MS * total) / 1000)}s tour · under 3 minutes</span>
    </div>
    <h3 class="tour-title">${escapeHtml(step.title)}</h3>
    <p class="tour-summary">${escapeHtml(step.summary)}</p>
    <div class="tx-proof">
      <div class="tx-proof-row">
        <span class="badge ok">real testnet tx</span>
        <span class="mono small">${escapeHtml(step.label)}</span>
      </div>
      <a class="tx-link mono" href="${txUrl(step.txHash)}" target="_blank" rel="noreferrer">${escapeHtml(step.txHash)}</a>
      <div class="tx-meta small muted">BscScan testnet · block ${step.blockNumber} · gas ${step.gasUsed.toLocaleString(
        'en-US',
      )}${step.hcu ? ` · HCU ${step.hcu.toLocaleString('en-US')}` : ''}</div>
      <p class="small note">${escapeHtml(step.note)}</p>
    </div>`;
}

export function mountDemo(container) {
  const d = demoOrder;
  const facts = d.facts;
  container.innerHTML = `
    <section class="card hero-card">
      <div class="hero-top">
        <div>
          <span class="badge info">No wallet needed · judge demo</span>
          <h2>One real BlindDock settlement, start to finish</h2>
          <p class="lead">This is recorded <strong>Phase 2 live evidence</strong> from <strong>BSC testnet (chain 97)</strong> with real Zama FHE host contracts and the live test token <strong>cUSDCMock</strong>. Every step below links to a real testnet transaction. Test money only — no real funds.</p>
        </div>
      </div>
      <div class="facts-grid">
        <div class="fact"><div class="fact-label">Order</div><div class="fact-value">#${d.orderId} · ${escapeHtml(d.itemName)}</div><div class="fact-sub">${escapeHtml(d.scenarioName)}</div></div>
        <div class="fact"><div class="fact-label">Ordered × unit price</div><div class="fact-value">${facts.orderedQty} × ${facts.unitPriceDisplay} cUSDCMock</div><div class="fact-sub">Brief calls this 100 × $10 test units</div></div>
        <div class="fact"><div class="fact-label">Blind counts</div><div class="fact-value">Clerk ${facts.clerkCount} / Driver ${facts.driverCount}</div><div class="fact-sub">Encrypted; ACL to own role only</div></div>
        <div class="fact"><div class="fact-label">Settlement</div><div class="fact-value">Supplier ${facts.paidDisplay} · Buyer ${facts.refundDisplay}</div><div class="fact-sub">Accepted ${facts.accepted}, held ${facts.heldDisplay} cUSDCMock</div></div>
      </div>
      <div class="contract-strip">
        <div><span class="muted small">Contract</span><br><a class="mono" href="${addressUrl(d.contract)}" target="_blank" rel="noreferrer">${escapeHtml(d.contract)}</a></div>
        <div><span class="muted small">Deploy tx</span><br><a class="mono small" href="${txUrl(d.deployTx)}" target="_blank" rel="noreferrer">${shortAddr(d.deployTx)}</a></div>
        <div><span class="muted small">Source</span><br><span class="badge ok">Sourcify verified</span> <a class="small" href="${d.sourcifyUrl}" target="_blank" rel="noreferrer" data-testid="sourcify-link">lookup</a></div>
      </div>
    </section>

    <section class="card tour-card" data-testid="demo-tour">
      <div class="tour-progress"><div class="tour-progress-bar" id="tour-progress-bar"></div></div>
      <div id="tour-body">${stepHtml(d.steps[0], 0, d.steps.length)}</div>
      <div class="tour-controls">
        <button class="btn primary" id="tour-toggle" data-testid="tour-toggle" type="button">Start 108s tour</button>
        <button class="btn" id="tour-prev" type="button">Back</button>
        <button class="btn" id="tour-next" type="button">Next</button>
        <span class="muted small" id="tour-hint">Auto-advances every 12s. You can also click Next.</span>
      </div>
      <div class="tour-dots" id="tour-dots" aria-label="Tour steps"></div>
    </section>

    <section class="card">
      <h3>What the chain reveals and what stays encrypted</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Field</th><th>Value in this order</th><th>Visibility</th></tr></thead>
          <tbody>
            ${d.resultRows
              .map(
                ([field, value, visibility]) =>
                  `<tr><td>${escapeHtml(field)}</td><td><strong>${escapeHtml(value)}</strong></td><td>${escapeHtml(
                    visibility,
                  )}</td></tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <p class="small muted">Timing from the recorded run: flow ${(d.flowDurationMs / 1000).toFixed(
        1,
      )}s, settlement finalization ${(d.settlementFinalizationMs / 1000).toFixed(1)}s, total with pre-encryption ${(
        d.totalWithPreEncryptionMs / 1000
      ).toFixed(1)}s. Recorded ${d.recordedAt} (UTC).</p>
    </section>

    <section class="card">
      <h3>Privacy checks from the same live evidence</h3>
      <ul class="check-list">
        ${d.aclChecks.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}
      </ul>
      <p class="small muted">Public view in this app shows only wallets, timing, item name, status and the public <code>held &gt; 0</code> flag. Amounts are never shown publicly and never put in URLs.</p>
    </section>

    <section class="card">
      <h3>Honest limits</h3>
      <ul class="limit-list">
        ${d.limits.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}
      </ul>
      <p class="small muted">Recorded deadlines (UTC): accept ${formatTime(d.deadlines.accept)}, dispatch ${formatTime(
        d.deadlines.dispatch,
      )}, count ${formatTime(d.deadlines.count)}, dispute ${formatTime(d.deadlines.dispute)}.</p>
    </section>
  `;

  let index = 0;
  let playing = false;
  let timer = null;

  const body = container.querySelector('#tour-body');
  const bar = container.querySelector('#tour-progress-bar');
  const toggle = container.querySelector('#tour-toggle');
  const hint = container.querySelector('#tour-hint');
  const dots = container.querySelector('#tour-dots');

  const renderDots = () => {
    dots.innerHTML = d.steps
      .map(
        (_, i) =>
          `<button type="button" class="tour-dot ${i === index ? 'active' : ''} ${i < index ? 'done' : ''}" data-step="${i}" aria-label="Step ${
            i + 1
          }"></button>`,
      )
      .join('');
  };

  const renderStep = () => {
    const s = d.steps[index];
    body.innerHTML = stepHtml(s, index, d.steps.length);
    bar.style.width = `${((index + 1) / d.steps.length) * 100}%`;
    renderDots();
    hint.textContent =
      index === d.steps.length - 1
        ? 'Tour complete. Total auto-play time 108s, under 3 minutes.'
        : playing
          ? 'Playing — auto-advances every 12s. Click Pause to stop.'
          : 'Paused. Click Play to continue, or use Next / Back.';
    toggle.textContent = playing ? 'Pause tour' : index === d.steps.length - 1 ? 'Replay tour' : 'Play 108s tour';
  };

  const stop = () => {
    playing = false;
    if (timer) clearInterval(timer);
    timer = null;
  };

  const start = () => {
    if (index === d.steps.length - 1) index = 0;
    playing = true;
    renderStep();
    timer = setInterval(() => {
      if (index >= d.steps.length - 1) {
        stop();
        renderStep();
        return;
      }
      index += 1;
      renderStep();
      if (index === d.steps.length - 1) {
        stop();
        renderStep();
      }
    }, STEP_MS);
  };

  toggle.addEventListener('click', () => {
    if (playing) {
      stop();
      renderStep();
    } else {
      start();
    }
  });
  container.querySelector('#tour-next').addEventListener('click', () => {
    stop();
    index = Math.min(d.steps.length - 1, index + 1);
    renderStep();
  });
  container.querySelector('#tour-prev').addEventListener('click', () => {
    stop();
    index = Math.max(0, index - 1);
    renderStep();
  });
  dots.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-step]');
    if (!btn) return;
    stop();
    index = Number(btn.dataset.step);
    renderStep();
  });

  renderStep();

  return () => stop();
}
