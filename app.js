const state = {
  activeTab: 'morning',
  stockFilter: 'all',
  stockSort: 'absDesc',
  selectedTicker: null,
  newsCategory: '全部',
  morning: null,
  afterHours: null,
  analysts: null,
  radar: null,
  radarThreshold: 3,
  history: null
};

const esc = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const dirClass = (dir) => {
  if (dir === 'up') return 'is-up';
  if (dir === 'down') return 'is-down';
  if (dir === 'warn') return 'is-warn';
  return 'is-flat';
};

const impactClass = (impact = '') => {
  if (impact.includes('支撐') || impact.includes('受惠')) return 'is-up';
  if (impact.includes('受壓') || impact.includes('壓抑')) return 'is-down';
  return 'is-flat';
};

const newsCatColor = (cat = '') => {
  if (cat.includes('總經／政策')) return 'cat-blue';
  if (cat.includes('美股／科技')) return 'cat-purple';
  if (cat.includes('台股')) return 'cat-pink';
  if (cat.includes('併購')) return 'cat-amber';
  if (cat.includes('車電')) return 'cat-cyan';
  return 'cat-green';
};

const heatLevel = (pct) => {
  if (pct <= -6) return 'lvl-down-3';
  if (pct <= -3.5) return 'lvl-down-2';
  if (pct < -0.5) return 'lvl-down-1';
  if (pct >= 0.5) return 'lvl-up-1';
  return 'lvl-flat';
};

const starsText = (n = 0) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));

function updateThemeUI(theme) {
  const label = document.querySelector('.theme-label');
  const icon = document.querySelector('.theme-icon');
  if (label) label.textContent = theme === 'dark' ? '深色看盤' : '淺色日報';
  if (icon) icon.textContent = theme === 'dark' ? '☾' : '☀';
}

function initTheme() {
  const btn = document.getElementById('theme-toggle');
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  updateThemeUI(current);
  btn?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('market_hub_theme', next); } catch (e) {}
    updateThemeUI(next);
  });
}

function initTabs() {
  const tabs = document.querySelectorAll('.nav-tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      state.activeTab = target;
      tabs.forEach((t) => {
        const active = t.dataset.tab === target;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('is-active', p.id === `panel-${target}`);
      });
      updateUpdatedLabel();
    });
  });
}

function updateUpdatedLabel() {
  const el = document.getElementById('updated-label');
  const d = state[state.activeTab];
  if (el && d?.updatedLabel) el.textContent = d.updatedLabel;
  else if (el && d?.displayDate) el.textContent = d.displayDate;
}

/* VIX 半圓儀表盤 SVG（0~35 區間） */
function renderVixGauge(vixItem) {
  const vixVal = parseFloat(String(vixItem?.price ?? '').replace(/[^0-9.]/g, '')) || 0;
  const subLabel = vixItem
    ? `${vixItem.points ? vixItem.points + ' ' : ''}(${vixItem.change || '—'})`
    : '—';
  const maxV = 35;
  const clamped = Math.max(0, Math.min(maxV, vixVal));
  const angle = Math.PI - (clamped / maxV) * Math.PI; // 180deg -> 0deg
  const cx = 110;
  const cy = 104;
  const r = 80;
  const px = cx + r * Math.cos(angle);
  const py = cy - r * Math.sin(angle);
  const nx = cx + (r - 18) * Math.cos(angle);
  const ny = cy - (r - 18) * Math.sin(angle);

  const arc = (startV, endV, color) => {
    const a1 = Math.PI - (startV / maxV) * Math.PI;
    const a2 = Math.PI - (endV / maxV) * Math.PI;
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy - r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2);
    const y2 = cy - r * Math.sin(a2);
    return `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="butt" />`;
  };

  let levelLabel = '平穩';
  let levelColor = 'var(--down)';
  if (vixVal >= 30) { levelLabel = '恐慌'; levelColor = 'var(--up)'; }
  else if (vixVal >= 20) { levelLabel = '警戒'; levelColor = '#f97316'; }
  else if (vixVal >= 15) { levelLabel = '注意'; levelColor = 'var(--warn)'; }

  return `
    <div class="gauge-card">
      <div class="gauge-head">
        <span>VIX 恐慌儀表</span>
        <span class="stat-badge is-warn">${levelLabel}級</span>
      </div>
      <svg class="gauge-svg" viewBox="0 0 220 112" aria-label="VIX 指數 ${vixVal}">
        ${arc(0, 14.8, '#22c55e')}
        ${arc(15.2, 19.8, '#f5b841')}
        ${arc(20.2, 29.8, '#f97316')}
        ${arc(30.2, 35, '#ff5b73')}
        <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--text)" stroke-width="3" stroke-linecap="round" />
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${levelColor}" stroke="var(--bg-card)" stroke-width="2" />
        <circle cx="${cx}" cy="${cy}" r="5.5" fill="var(--text)" />
      </svg>
      <div style="text-align:center;margin:-6px 0 4px;">
        <div class="mono" style="font-size:36px;font-weight:800;line-height:1.15;color:var(--text);">${vixItem?.price ? vixVal.toFixed(2) : '—'}</div>
        <div class="mono muted" style="font-size:16.5px;font-weight:600;">${esc(subLabel)}</div>
      </div>
      <div class="gauge-legend">
        <span style="color:#22c55e;">&lt;15 平穩</span>
        <span style="color:#f5b841;font-weight:700;">15-20 注意</span>
        <span style="color:#f97316;">20-30 警戒</span>
        <span style="color:#ff5b73;">&gt;30 恐慌</span>
      </div>
    </div>
  `;
}

/* 15 檔情緒環圈圖 SVG */
function renderSentimentDonut(d) {
  const downCount = d.usTwLinks.filter((s) => s.pct < -0.5).length;
  const upCount = d.usTwLinks.filter((s) => s.pct > 0.5).length;
  const flatCount = d.usTwLinks.filter((s) => Math.abs(s.pct) <= 0.5).length + (d.omittedStocks?.length || 0);
  const total = Math.max(1, downCount + upCount + flatCount);
  const r = 56;
  const circ = 2 * Math.PI * r;
  const segs = [
    { label: '顯著受壓 (<-0.5%)', count: downCount, color: 'var(--down)' },
    { label: '逆勢抗跌 (>+0.5%)', count: upCount, color: 'var(--up)' },
    { label: '持平／未列', count: flatCount, color: 'var(--cat-blue)' }
  ];

  let offset = 0;
  const paths = segs.map((s) => {
    const len = (s.count / total) * circ;
    const html = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${s.color}" stroke-width="20" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 80 80)" />`;
    offset += len;
    return html;
  }).join('');

  return `
    <div class="donut-wrap">
      <svg class="donut-svg" viewBox="0 0 160 160" aria-label="15檔美股漲跌分布">
        <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="20" />
        ${paths}
        <text x="80" y="75" text-anchor="middle" fill="var(--text)" font-family="var(--font-mono)" font-size="24" font-weight="800">${downCount}/${total}</text>
        <text x="80" y="95" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">顯著受壓</text>
      </svg>
      <div class="donut-legend">
        ${segs.map((s) => `
          <div class="legend-item">
            <span class="legend-left"><span class="legend-swatch" style="background:${s.color};"></span>${esc(s.label)}</span>
            <span class="mono" style="font-weight:800;">${s.count} 檔</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderMorning() {
  const panel = document.getElementById('panel-morning');
  const d = state.morning;
  if (!panel || !d) return;

  const categories = ['全部', ...new Set(d.news.map((n) => n.category))];
  const filteredNews = state.newsCategory === '全部'
    ? d.news
    : d.news.filter((n) => n.category === state.newsCategory);

  let stocks = [...d.usTwLinks];
  if (state.stockFilter === 'down') stocks = stocks.filter((s) => s.pct < 0);
  if (state.stockFilter === 'up') stocks = stocks.filter((s) => s.pct > 0);
  if (state.stockFilter === 'major') stocks = stocks.filter((s) => s.majorNewsOnly);

  stocks.sort((a, b) => {
    if (state.stockSort === 'asc') return a.pct - b.pct;
    if (state.stockSort === 'desc') return b.pct - a.pct;
    return Math.abs(b.pct) - Math.abs(a.pct);
  });

  const maxAbs = Math.max(10, ...d.usTwLinks.map((s) => Math.abs(s.pct)));

  const allMarketItems = (d.markets || []).flatMap((g) => g.items || []);
  const vixItem = allMarketItems.find((m) => m.symbol === '^VIX') || null;
  const indexSymbols = ['^SOX', 'TSM', 'KOSPI', '^N225', 'TXF', 'NQ=F', 'ES=F', 'YM=F'];
  const indexBars = allMarketItems
    .filter((m) => indexSymbols.includes(m.symbol))
    .map((m) => {
      const match = String(m.change || '').match(/[+-]?\d+(?:\.\d+)?/);
      const pct = match ? parseFloat(match[0]) : null;
      return { name: `${m.name} ${m.symbol}`, pct };
    })
    .filter((b) => b.pct !== null && !Number.isNaN(b.pct))
    .sort((a, b) => b.pct - a.pct);
  const idxMax = Math.max(2, ...indexBars.map((b) => Math.abs(b.pct))) * 1.1;

  const allHeatmap = [
    ...d.usTwLinks.map((s) => ({ ticker: s.ticker, name: s.name, pct: s.pct, sector: s.sector, listed: true })),
    ...d.omittedStocks.map((o) => ({ ticker: o.ticker, name: o.price, pct: o.pct, sector: '未入列 (<1%)', listed: false }))
  ].sort((a, b) => a.pct - b.pct);

  const focusTones = ['tone-blue', 'tone-purple', 'tone-amber'];
  const grpDots = ['dot-blue', 'dot-amber', 'dot-purple'];

  panel.innerHTML = `
    <div class="hero-grid">
      <article class="hero">
        <div class="hero-top">
          <div class="hero-meta">
            <span class="stance-pill">${esc(d.headline.stance)}</span>
            <span class="date-chip">${esc(d.displayDate)} · 每個交易日 07:15 更新</span>
          </div>
          <div class="hero-badges">
            ${d.headline.badges.map((b) => `
              <span class="stat-badge ${dirClass(b.direction)}">
                <span>${esc(b.label)}</span>
                <span class="mono">${esc(b.value)}</span>
              </span>
            `).join('')}
          </div>
        </div>
        <h1 class="hero-summary">${esc(d.headline.summary)}</h1>
        <p class="hero-detail">${esc(d.headline.detail)}</p>
      </article>
      ${renderVixGauge(vixItem)}
    </div>

    <div class="grid-3">
      ${d.focusPoints.map((fp, idx) => `
        <article class="focus-card ${focusTones[idx % focusTones.length]}">
          <span class="focus-tag">${esc(fp.tag)}</span>
          <h3>${esc(fp.title)}</h3>
          <p>${esc(fp.body)}</p>
        </article>
      `).join('')}
    </div>

    <div class="chart-row">
      <div class="chart-card">
        <div class="chart-head">
          <h3 class="chart-title"><span class="dot-blue"></span>全球主要指數漲跌比較圖</h3>
          <span class="muted" style="font-size:17.2px;">單日 % 變動（以 0% 為中軸）</span>
        </div>
        <div class="div-chart">
          ${indexBars.map((b) => {
            const w = Math.max(2, (Math.abs(b.pct) / idxMax) * 48);
            const cls = b.pct < 0 ? 'is-down' : 'is-up';
            return `
              <div class="div-row">
                <span class="div-label">${esc(b.name)}</span>
                <div class="div-track">
                  <div class="div-axis"></div>
                  <div class="div-bar ${cls}" style="width:${w.toFixed(1)}%"></div>
                </div>
                <span class="div-val ${cls}" style="color:var(${b.pct < 0 ? '--down' : '--up'});">${b.pct > 0 ? '+' : ''}${b.pct.toFixed(2)}%</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="chart-card" style="display:flex;flex-direction:column;justify-content:center;">
        <div class="chart-head">
          <h3 class="chart-title"><span class="dot-purple"></span>15 檔美股強弱結構</h3>
          <span class="muted" style="font-size:17.2px;">${esc(d.displayDate)}</span>
        </div>
        ${renderSentimentDonut(d)}
      </div>
    </div>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-amber"></span>全球與隔夜美股 <span class="section-count">13 項指標</span></h2>
        <span class="muted" style="font-size:18px;">藍：美股期貨｜金：波動與債匯原物料｜紫：亞股與夜盤</span>
      </div>
      <div class="market-groups">
        ${d.markets.map((g, gi) => `
          <div>
            <p class="group-label"><span class="${grpDots[gi % grpDots.length]}"></span>${esc(g.group)}</p>
            <div class="market-grid ${g.items.length === 5 ? 'cols-5' : ''}">
              ${g.items.map((m) => `
                <article class="metric-card grp-${gi % 3}">
                  <div class="metric-top">
                    <span class="metric-name">${esc(m.name)}</span>
                    <span class="metric-symbol">${esc(m.symbol)}</span>
                  </div>
                  <div class="metric-price">${esc(m.price)}</div>
                  <div class="metric-change-row">
                    <span class="delta-pill ${dirClass(m.direction)}">${esc(m.change)}</span>
                    ${m.points ? `<span class="mono muted" style="font-size:16.5px;">${esc(m.points)}</span>` : ''}
                    ${m.badge ? `<span class="delta-pill is-warn">${esc(m.badge)}</span>` : ''}
                  </div>
                  <div class="metric-note">${esc(m.note || '')}</div>
                </article>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-green"></span>重點 15 檔漲跌熱力圖 <span class="section-count">點磚塊可定位下方連動</span></h2>
        ${state.selectedTicker ? `<button type="button" class="filter-pill is-active" id="clear-ticker">清除高亮：${esc(state.selectedTicker)} ×</button>` : ''}
      </div>
      <div class="heatmap-grid">
        ${allHeatmap.map((h) => `
          <button type="button" class="heat-tile ${heatLevel(h.pct)} ${state.selectedTicker === h.ticker ? 'is-selected' : ''}" data-heat-ticker="${esc(h.ticker)}" data-listed="${h.listed}">
            <div class="heat-top">
              <span class="heat-code">${esc(h.ticker)}</span>
              <span class="heat-pct">${h.pct > 0 ? '+' : ''}${h.pct.toFixed(2)}%</span>
            </div>
            <div class="heat-sub">${esc(h.sector)}</div>
          </button>
        `).join('')}
      </div>
    </section>

    <section class="section" id="us-tw-section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-cyan"></span>美股—台股連動分析 <span class="section-count">已顯示 ${stocks.length} / 15 檔</span></h2>
        <div class="toolbar">
          ${[
            { id: 'all', label: `全部 (${d.usTwLinks.length})` },
            { id: 'down', label: '受壓股 (<0%)' },
            { id: 'up', label: '抗跌股 (>0%)' },
            { id: 'major', label: '<1% 重大消息' }
          ].map((f) => `
            <button type="button" class="filter-pill ${state.stockFilter === f.id ? 'is-active' : ''}" data-stock-filter="${f.id}">
              ${esc(f.label)}
            </button>
          `).join('')}
          <select class="select-ctrl" id="stock-sort" aria-label="排序方式">
            <option value="absDesc" ${state.stockSort === 'absDesc' ? 'selected' : ''}>依｜漲跌幅度｜</option>
            <option value="asc" ${state.stockSort === 'asc' ? 'selected' : ''}>跌幅最大優先</option>
            <option value="desc" ${state.stockSort === 'desc' ? 'selected' : ''}>漲幅最大優先</option>
          </select>
        </div>
      </div>
      <div class="card-shell">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>美股標的</th>
                <th>漲跌幅</th>
                <th>對應台股族群 / 龍頭</th>
                <th>受惠 / 受壓判讀</th>
              </tr>
            </thead>
            <tbody>
              ${stocks.map((s) => {
                const pctDir = s.pct > 0 ? 'is-up' : s.pct < 0 ? 'is-down' : 'is-flat';
                const pctLabel = `${s.pct > 0 ? '+' : ''}${s.pct.toFixed(2)}%`;
                const width = Math.max(4, Math.round((Math.abs(s.pct) / maxAbs) * 100));
                const isHl = state.selectedTicker === s.ticker;
                return `
                  <tr class="${isHl ? 'is-highlight' : ''}" data-row-ticker="${esc(s.ticker)}">
                    <td class="ticker-cell">
                      <div class="ticker-code">${esc(s.ticker)}</div>
                      <div class="ticker-name">${esc(s.name)} · <span class="mono">${esc(s.price)}</span></div>
                    </td>
                    <td class="pct-bar-wrap">
                      <div class="pct-val ${pctDir}">${pctLabel}</div>
                      <div class="bar-track"><div class="bar-fill ${pctDir}" style="width:${width}%"></div></div>
                    </td>
                    <td>
                      <div style="font-weight:700;font-size:18.8px;margin-bottom:6px;">${esc(s.sector)}</div>
                      <div class="chips">${s.twLeaders.map((tw) => `<span class="tw-chip">${esc(tw)}</span>`).join('')}</div>
                    </td>
                    <td style="min-width:240px;">
                      <span class="impact-tag ${impactClass(s.impact)}">${esc(s.impact)}</span>
                      <div class="verdict-text">${esc(s.verdict)}</div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="omitted-box">
          未列入主表之 &lt;1% 個股：${d.omittedStocks.map((o) => `<span class="mono">${esc(o.ticker)}</span>（${o.pct > 0 ? '+' : ''}${o.pct.toFixed(2)}%，${esc(o.reason)}）`).join('；')}
        </div>
      </div>
    </section>

    <section class="split-2">
      <div>
        <div class="section-head">
          <h2 class="section-title"><span class="dot-pink"></span>每日消息早報 <span class="section-count">${filteredNews.length} 則</span></h2>
          <div class="toolbar toolbar-scroll">
            ${categories.map((cat) => `
              <button type="button" class="filter-pill ${state.newsCategory === cat ? 'is-active' : ''}" data-news-cat="${esc(cat)}">
                ${esc(cat)}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="card-shell news-list">
          ${filteredNews.map((n) => {
            const c = newsCatColor(n.category);
            return `
              <article class="news-item ${c}">
                <div class="news-meta">
                  <span class="cat-badge ${c}">${esc(n.category)}</span>
                  <span class="source-badge">${esc(n.source)}</span>
                </div>
                <h3 class="news-title">${esc(n.title)}</h3>
                <p class="news-summary">${esc(n.summary)}</p>
              </article>
            `;
          }).join('')}
        </div>
      </div>

      <div>
        <div class="section-head">
          <h2 class="section-title"><span class="dot-amber"></span>重要經濟數據 <span class="section-count">台灣時間</span></h2>
        </div>
        <div class="card-shell">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>重要度 / 數據</th>
                  <th>預測</th>
                  <th>前值</th>
                  <th>實際</th>
                </tr>
              </thead>
              <tbody>
                ${d.economicCalendar.map((e) => `
                  <tr>
                    <td>
                      <div class="stars">${starsText(e.stars)}</div>
                      <div style="font-weight:700;font-size:18.8px;">${esc(e.name)}</div>
                      <div class="muted" style="font-size:16.5px;">${esc(e.time)}</div>
                    </td>
                    <td class="mono nowrap">${esc(e.forecast)}</td>
                    <td class="mono muted nowrap">${esc(e.previous)}</td>
                    <td class="mono muted nowrap" style="font-size:17.2px;">${esc(e.actual)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="cal-note">${esc(d.calendarNote)}</div>
        </div>
      </div>
    </section>
  `;

  panel.querySelectorAll('[data-heat-ticker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tk = btn.dataset.heatTicker;
      const isListed = btn.dataset.listed === 'true';
      if (!isListed) return;
      state.selectedTicker = state.selectedTicker === tk ? null : tk;
      state.stockFilter = 'all';
      renderMorning();
      const row = document.querySelector(`[data-row-ticker="${tk}"]`);
      row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  panel.querySelector('#clear-ticker')?.addEventListener('click', () => {
    state.selectedTicker = null;
    renderMorning();
  });

  panel.querySelectorAll('[data-stock-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stockFilter = btn.dataset.stockFilter;
      renderMorning();
    });
  });

  panel.querySelector('#stock-sort')?.addEventListener('change', (e) => {
    state.stockSort = e.target.value;
    renderMorning();
  });

  panel.querySelectorAll('[data-news-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.newsCategory = btn.dataset.newsCat;
      renderMorning();
    });
  });

  const disclaimer = document.getElementById('footer-disclaimer');
  if (disclaimer && d.disclaimer) {
    disclaimer.textContent = `※ 附註：${d.disclaimer}`;
  }
}

/* 盤後三大法人 SVG 柱狀圖 */
function renderInstitutionalSvg(items) {
  const maxAbs = Math.max(180, ...items.map((i) => Math.abs(i.amount)));
  const w = 480;
  const h = 238;
  const baseY = 66;
  const maxBarH = 100;
  const slotW = w / items.length;

  const bars = items.map((item, idx) => {
    const cx = idx * slotW + slotW / 2;
    const barW = 54;
    const barH = Math.max(4, (Math.abs(item.amount) / maxAbs) * maxBarH);
    const isUp = item.amount >= 0;
    const y = isUp ? baseY - barH : baseY;
    const color = isUp ? 'var(--up)' : 'var(--down)';
    const valY = isUp ? y - 9 : y + barH + 17;
    const valTxt = `${isUp ? '+' : ''}${item.amount.toFixed(1)}億`;
    return `
      <rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${color}" />
      <text x="${cx}" y="${valY}" text-anchor="middle" fill="${color}" font-family="var(--font-mono)" font-size="11.5" font-weight="700">${valTxt}</text>
      <text x="${cx}" y="${h - 16}" text-anchor="middle" fill="var(--text-secondary)" font-size="12" font-weight="700">${esc(item.name)}</text>
    `;
  }).join('');

  return `
    <svg class="inst-svg" viewBox="0 0 ${w} ${h}" aria-label="三大法人買賣超柱狀圖">
      <line x1="16" y1="${baseY}" x2="${w - 16}" y2="${baseY}" stroke="var(--border-strong)" stroke-width="1.5" stroke-dasharray="4 3" />
      ${bars}
    </svg>
  `;
}

function renderAfterHours() {
  const panel = document.getElementById('panel-afterHours');
  const d = state.afterHours;
  if (!panel || !d) return;

  panel.innerHTML = `
    <article class="hero" style="margin-bottom:16px;">
      <div class="hero-top">
        <div class="hero-meta">
          <span class="stance-pill is-down">${esc(d.headline.stance)}</span>
          <span class="date-chip">${esc(d.displayDate)} · 盤後解析</span>
        </div>
      </div>
      <h1 class="hero-summary">${esc(d.headline.summary)}</h1>
      <p class="hero-detail">${esc(d.headline.detail)}</p>
    </article>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-blue"></span>收盤核心指標</h2>
      </div>
      <div class="market-grid">
        ${d.kpis.map((k, idx) => `
          <article class="metric-card grp-${idx % 3}">
            <span class="metric-name">${esc(k.name)}</span>
            <div class="metric-price">${esc(k.value)}</div>
            <div class="metric-change-row">
              <span class="delta-pill ${dirClass(k.direction)}">${esc(k.change)}</span>
              ${k.points ? `<span class="mono muted" style="font-size:17.2px;">${esc(k.points)}</span>` : ''}
            </div>
            <div class="metric-note">${esc(k.note)}</div>
          </article>
        `).join('')}
      </div>
    </section>

    <section class="section inst-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3 class="chart-title"><span class="dot-green"></span>三大法人買賣超柱狀圖</h3>
          <span class="muted" style="font-size:17.2px;">紅買超／綠賣超（億元）</span>
        </div>
        ${renderInstitutionalSvg(d.institutional)}
      </div>

      <div class="chart-card" style="display:flex;flex-direction:column;gap:12px;">
        <div class="chart-head" style="margin-bottom:2px;">
          <h3 class="chart-title"><span class="dot-purple"></span>外資期貨與盤面強弱</h3>
        </div>
        <div class="focus-card tone-purple" style="background:var(--bg-subtle);">
          <span class="focus-tag">期貨籌碼</span>
          <p style="margin:0 0 6px;color:var(--text);font-weight:700;">外資淨空單變動：${esc(d.futuresChips.foreignNetShortChange)}</p>
          <p>總部位：${esc(d.futuresChips.foreignNetShortTotal)}｜價差：${esc(d.futuresChips.basis)}</p>
          <p style="margin-top:6px;">${esc(d.futuresChips.comment)}</p>
        </div>
        <div>
          <p class="group-label"><span class="dot-pink"></span>逆勢抗跌族群</p>
          <div class="chips">${d.sectorRotation.strong.map((s) => `<span class="stat-badge is-up">${esc(s)}</span>`).join('')}</div>
        </div>
        <div>
          <p class="group-label"><span class="dot-green"></span>承壓修正族群</p>
          <div class="chips">${d.sectorRotation.weak.map((s) => `<span class="stat-badge is-down">${esc(s)}</span>`).join('')}</div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-amber"></span>重點觀察股收盤</h2>
      </div>
      <div class="market-grid">
        ${d.heavyweights.map((h) => `
          <article class="metric-card grp-1">
            <div class="metric-top">
              <span class="metric-name">${esc(h.name)}</span>
              <span class="metric-symbol">${esc(h.code)}</span>
            </div>
            <div class="metric-price">${esc(h.close)}</div>
            <div class="metric-change-row">
              <span class="delta-pill ${dirClass(h.direction)}">${esc(h.change)}</span>
            </div>
          </article>
        `).join('')}
      </div>
    </section>

    ${renderHistorySection()}
  `;
}

function renderHistorySection() {
  const hist = state.history?.records || [];
  if (hist.length < 2) return '';

  const vals = hist.map((r) => r.twii);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const pad = Math.max(200, (maxV - minV) * 0.12);
  const lo = minV - pad;
  const hi = maxV + pad;

  const w = 960;
  const h = 240;
  const pL = 62;
  const pR = 20;
  const pT = 18;
  const pB = 34;
  const cw = w - pL - pR;
  const ch = h - pT - pB;

  const xOf = (i) => pL + (i / (hist.length - 1)) * cw;
  const yOf = (v) => pT + ((hi - v) / (hi - lo)) * ch;

  const pts = hist.map((r, i) => `${xOf(i).toFixed(1)},${yOf(r.twii).toFixed(1)}`).join(' ');
  const area = `${xOf(0).toFixed(1)},${h - pB} ${pts} ${xOf(hist.length - 1).toFixed(1)},${h - pB}`;
  const last = hist[hist.length - 1];
  const first = hist[0];
  const periodPct = (((last.twii - first.twii) / first.twii) * 100).toFixed(2);
  const recentRows = [...hist].reverse().slice(0, 12);

  return `
    <section class="section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-cyan"></span>近兩個月加權指數走勢（Notion ${hist.length} 交易日）</h2>
        <span class="stat-badge ${Number(periodPct) >= 0 ? 'is-up' : 'is-down'}">${esc(first.date)} → ${esc(last.date)}：${Number(periodPct) >= 0 ? '+' : ''}${periodPct}%</span>
      </div>
      <div class="card-shell" style="padding:16px 18px;margin-bottom:14px;">
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" aria-label="近兩個月加權指數走勢圖">
          <defs>
            <linearGradient id="twiiGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--cat-blue)" stop-opacity="0.32" />
              <stop offset="100%" stop-color="var(--cat-blue)" stop-opacity="0.02" />
            </linearGradient>
          </defs>
          <line x1="${pL}" y1="${yOf(maxV).toFixed(1)}" x2="${w - pR}" y2="${yOf(maxV).toFixed(1)}" stroke="var(--border)" stroke-dasharray="4 4" />
          <line x1="${pL}" y1="${yOf(minV).toFixed(1)}" x2="${w - pR}" y2="${yOf(minV).toFixed(1)}" stroke="var(--border)" stroke-dasharray="4 4" />
          <text x="${pL - 8}" y="${yOf(maxV).toFixed(1) + 4}" text-anchor="end" fill="var(--text-muted)" font-size="12" font-family="var(--font-mono)">${Math.round(maxV).toLocaleString()}</text>
          <text x="${pL - 8}" y="${yOf(minV).toFixed(1) + 4}" text-anchor="end" fill="var(--text-muted)" font-size="12" font-family="var(--font-mono)">${Math.round(minV).toLocaleString()}</text>
          <polygon points="${area}" fill="url(#twiiGrad)" />
          <polyline points="${pts}" fill="none" stroke="var(--cat-blue)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />
          <circle cx="${xOf(hist.length - 1).toFixed(1)}" cy="${yOf(last.twii).toFixed(1)}" r="4.5" fill="var(--accent)" stroke="var(--bg-card)" stroke-width="2" />
          <text x="${xOf(0).toFixed(1)}" y="${h - 10}" text-anchor="start" fill="var(--text-muted)" font-size="12" font-family="var(--font-mono)">${esc(first.date)}</text>
          <text x="${xOf(Math.floor(hist.length / 2)).toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="12" font-family="var(--font-mono)">${esc(hist[Math.floor(hist.length / 2)].date)}</text>
          <text x="${xOf(hist.length - 1).toFixed(1)}" y="${h - 10}" text-anchor="end" fill="var(--text-muted)" font-size="12" font-family="var(--font-mono)">${esc(last.date)}</text>
        </svg>
      </div>
      <div class="card-shell">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>加權收盤</th>
                <th>漲跌%</th>
                <th>外資(億)</th>
                <th>燈號</th>
                <th>市場一句話</th>
              </tr>
            </thead>
            <tbody>
              ${recentRows.map((r) => {
                const c = r.chgPct > 0 ? 'is-up' : r.chgPct < 0 ? 'is-down' : 'is-flat';
                const f = r.foreignBillion;
                const fc = f > 0 ? 'is-up' : f < 0 ? 'is-down' : 'is-flat';
                return `
                  <tr>
                    <td class="mono nowrap">${esc(r.date)}</td>
                    <td class="mono nowrap">${Number(r.twii).toLocaleString()}</td>
                    <td class="mono nowrap pct-val ${c}">${r.chgPct != null ? `${r.chgPct > 0 ? '+' : ''}${r.chgPct}%` : '—'}</td>
                    <td class="mono nowrap pct-val ${fc}">${f != null ? `${f > 0 ? '+' : ''}${f}` : '—'}</td>
                    <td class="nowrap">${esc(r.light)}</td>
                    <td class="verdict-text">${esc(r.note)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

function renderAnalysts() {
  const panel = document.getElementById('panel-analysts');
  const d = state.analysts;
  if (!panel || !d) return;

  if (d.isPlaceholder || !d.channels?.length) {
    panel.innerHTML = `
      <div class="empty-card">
        <span class="focus-tag">Schema 已就緒 · 對齊 tw-stock-analyst-digest</span>
        <h3>分析師摘要分頁（18:15 自動更新）</h3>
        <p>${esc(d.statusMessage)}</p>
        <pre class="code-preview">${esc(JSON.stringify(d.expectedSchema, null, 2))}</pre>
      </div>
    `;
    return;
  }

  const c = d.consensus || { bullish: 0, neutral: 0, bearish: 0 };
  const total = Math.max(1, c.bullish + c.neutral + c.bearish);
  const stanceLabel = (s) => (s === 'bullish' ? '偏多' : s === 'bearish' ? '偏空' : '中性');
  const stanceCls = (s) => (s === 'bullish' ? 'is-up' : s === 'bearish' ? 'is-down' : 'is-flat');

  panel.innerHTML = `
    <article class="hero" style="margin-bottom:16px;">
      <div class="hero-top">
        <div class="hero-meta">
          <span class="stance-pill">${esc(d.displayDate)} · 分析師彙整</span>
          <span class="date-chip">共 ${d.channels.length} 個頻道</span>
        </div>
        <div class="hero-badges">
          <span class="stat-badge is-up">偏多 ${c.bullish}</span>
          <span class="stat-badge">中性 ${c.neutral}</span>
          <span class="stat-badge is-down">偏空 ${c.bearish}</span>
        </div>
      </div>
      <h1 class="hero-summary">${esc(d.summary || '今日台股分析師觀點彙整')}</h1>
      <div style="display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--bg-subtle);margin-top:10px;">
        <div style="width:${(c.bullish / total) * 100}%;background:var(--up);"></div>
        <div style="width:${(c.neutral / total) * 100}%;background:var(--cat-blue);"></div>
        <div style="width:${(c.bearish / total) * 100}%;background:var(--down);"></div>
      </div>
      ${d.sopReminder ? `<p class="hero-detail" style="margin-top:10px;">SOP 原則：${esc(d.sopReminder)}</p>` : ''}
    </article>

    ${d.consensusStocks?.length ? `
      <section class="section" style="margin-bottom:20px;">
        <div class="section-head">
          <h2 class="section-title"><span class="dot-green"></span>今日共識個股觀察（提及 ≥ 2 位） <span class="section-count">${d.consensusStocks.length} 檔</span></h2>
          <span class="stat-badge is-warn">僅統計提及次數，不把提及等同推薦</span>
        </div>
        <div class="card-shell">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>個股</th>
                  <th>提及人數</th>
                  <th>提及分析師</th>
                </tr>
              </thead>
              <tbody>
                ${d.consensusStocks.map((cs) => `
                  <tr>
                    <td class="nowrap"><strong>${esc(cs.stock)}</strong></td>
                    <td class="mono nowrap"><span class="stat-badge ${cs.count >= 4 ? 'is-up' : cs.count === 3 ? 'is-warn' : ''}">${cs.count} 位</span></td>
                    <td><div class="chips">${cs.analysts.map((a) => `<span class="tw-chip">${esc(a)}</span>`).join('')}</div></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    ` : ''}

    ${(d.commonThemes?.length || d.divergences?.length) ? `
      <div class="split-2" style="margin-bottom:18px;">
        <div class="focus-card tone-blue">
          <span class="focus-tag">市場共識</span>
          <ul style="margin:6px 0 0;padding-left:20px;color:var(--text-secondary);">
            ${(d.commonThemes || []).map((t) => `<li>${esc(t)}</li>`).join('') || '<li>—</li>'}
          </ul>
        </div>
        <div class="focus-card tone-amber">
          <span class="focus-tag">觀點分歧</span>
          <ul style="margin:6px 0 0;padding-left:20px;color:var(--text-secondary);">
            ${(d.divergences || []).map((t) => `<li>${esc(t)}</li>`).join('') || '<li>—</li>'}
          </ul>
        </div>
      </div>
    ` : ''}

    <div class="grid-3" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));">
      ${d.channels.map((ch) => `
        <article class="card-shell" style="padding:18px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong style="font-size:1.1em;">【${esc(ch.channel)}】</strong>
            <span class="stat-badge ${stanceCls(ch.stance)}">${stanceLabel(ch.stance)}</span>
          </div>
          <div class="muted" style="font-size:0.9em;">
            ${ch.url && ch.url !== '—'
              ? `<a href="${esc(ch.url)}" target="_blank" rel="noopener" style="color:var(--cat-blue);">${esc(ch.videoTitle)}</a>`
              : esc(ch.videoTitle)}
            <span class="mono"> · ${esc(ch.publishedAt)}</span>
          </div>
          <ul style="margin:0;padding-left:20px;color:var(--text-secondary);font-size:0.92em;">
            ${(ch.keyPoints || []).map((kp) => `<li>${esc(kp)}</li>`).join('')}
          </ul>
          ${ch.mentionedStocks?.length ? `<div class="chips">${ch.mentionedStocks.map((s) => `<span class="tw-chip">${esc(s)}</span>`).join('')}</div>` : ''}
          ${ch.sopNote ? `<div class="focus-card tone-purple" style="padding:10px 12px;background:var(--bg-subtle);"><span class="focus-tag">SOP 檢核</span><p>${esc(ch.sopNote)}</p></div>` : ''}
        </article>
      `).join('')}
    </div>

    ${d.notebookLmLinks?.length ? `
      <div class="card-shell" style="padding:16px 18px;margin-top:16px;">
        <div class="chart-head">
          <h3 class="chart-title"><span class="dot-cyan"></span>NotebookLM 連結清單</h3>
          <button type="button" class="copy-btn" id="copy-nlm-links">一鍵複製全部連結</button>
        </div>
        <pre class="code-preview" style="max-width:none;">${esc(d.notebookLmLinks.join('\n'))}</pre>
      </div>
    ` : ''}
  `;

  panel.querySelector('#copy-nlm-links')?.addEventListener('click', async (e) => {
    try {
      await navigator.clipboard.writeText(d.notebookLmLinks.join('\n'));
      e.target.textContent = '已複製';
      setTimeout(() => { e.target.textContent = '一鍵複製全部連結'; }, 1200);
    } catch (err) {
      e.target.textContent = '手動選取';
    }
  });
}

function renderRadar() {
  const panel = document.getElementById('panel-radar');
  const d = state.radar;
  if (!panel || !d) return;

  const mo = d.marketOutlook;
  const rl = d.roundLevels;
  const filteredLevels = (rl.items || []).filter((it) => Math.abs(it.distPct) <= state.radarThreshold);

  panel.innerHTML = `
    <div class="split-2" style="margin-bottom:20px;">
      <article class="hero">
        <div class="hero-top">
          <div class="hero-meta">
            <span class="stance-pill is-down">${esc(mo.direction)}</span>
            <span class="date-chip">${esc(mo.title)}</span>
          </div>
          <span class="stat-badge is-warn">訊號：${esc(mo.signalStrength)}</span>
        </div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin:8px 0 10px;">
          <div class="metric-card grp-1" style="flex:1;min-width:140px;">
            <span class="metric-name">綜合評分</span>
            <div class="metric-price">${esc(mo.score)}</div>
          </div>
          <div class="metric-card grp-2" style="flex:1;min-width:140px;">
            <span class="metric-name">預估跳空幅度</span>
            <div class="metric-price">${esc(mo.gapEstimate)}</div>
          </div>
        </div>
        <p class="hero-detail">${esc(mo.note)}</p>
      </article>

      <article class="chart-card" style="display:flex;flex-direction:column;gap:12px;">
        <div class="chart-head" style="margin-bottom:0;">
          <h3 class="chart-title"><span class="dot-purple"></span>預測準確率追蹤</h3>
          <span class="muted" style="font-size:0.8em;">收盤自動對答案</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="metric-card grp-0">
            <span class="metric-name">累積命中率</span>
            <div class="metric-price">${esc(mo.history.totalHitRate)}</div>
            <span class="metric-note">已判定 ${mo.history.resolvedDays} 天</span>
          </div>
          <div class="metric-card grp-2">
            <span class="metric-name">近 20 天命中率</span>
            <div class="metric-price">${esc(mo.history.recent20HitRate)}</div>
            <span class="metric-note">未接入回測前保留 —</span>
          </div>
        </div>
        ${(mo.history.recentLogs || []).map((log) => `
          <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);font-size:0.9em;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
              <span><strong class="mono">${esc(log.date)}</strong> <span class="delta-pill is-down">${esc(log.call)}</span></span>
              <span class="mono muted">${esc(log.actual)}</span>
            </div>
            <div class="muted" style="font-size:0.85em;">${esc(log.detail)}</div>
          </div>
        `).join('')}
      </article>
    </div>

    <div class="split-2" style="margin-bottom:22px;">
      <div class="chart-card">
        <div class="chart-head">
          <h3 class="chart-title"><span class="dot-pink"></span>昨日強勢族群</h3>
          <span class="muted" style="font-size:0.82em;">${esc(d.strongSectors.basis)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${d.strongSectors.groups.map((g) => `
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>${esc(g.name)}</strong>
                <span class="stat-badge is-up">${esc(g.badge)}</span>
              </div>
              ${g.stocks.map((s) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed var(--border);">
                  <span><span class="mono muted">${esc(s.code)}</span> <strong>${esc(s.name)}</strong> ${s.limitUp ? '<span class="delta-pill is-up">漲停</span>' : ''}</span>
                  <span class="mono pct-val is-up">${esc(s.close)}（${esc(s.pct)}）</span>
                </div>
              `).join('')}
            </div>
          `).join('')}
          <div class="cal-note" style="border-radius:10px;border:1px solid var(--border);">觀察重點：${esc(d.strongSectors.watchNote)}</div>
        </div>
      </div>

      <div class="chart-card">
        <div class="chart-head">
          <h3 class="chart-title"><span class="dot-green"></span>強勢股轉弱</h3>
          <span class="muted" style="font-size:0.82em;">${esc(d.weakeningSectors.basis)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${d.weakeningSectors.groups.map((g) => `
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>${esc(g.name)}</strong>
                <span class="stat-badge is-down">${esc(g.badge)}</span>
              </div>
              ${g.stocks.map((s) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed var(--border);">
                  <span><span class="mono muted">${esc(s.code)}</span> <strong>${esc(s.name)}</strong></span>
                  <span class="mono pct-val is-down">${esc(s.close)}（${esc(s.pct)}）</span>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <section class="section">
      <div class="section-head">
        <h2 class="section-title"><span class="dot-amber"></span>整數關卡（50 倍數） <span class="section-count">顯示 ${filteredLevels.length} 檔示範</span></h2>
        <div class="toolbar">
          ${[1, 2, 3].map((t) => `
            <button type="button" class="filter-pill ${state.radarThreshold === t ? 'is-active' : ''}" data-radar-th="${t}">
              距關卡 ${t}% 內
            </button>
          `).join('')}
        </div>
      </div>
      <div class="grid-3" style="margin-bottom:14px;">
        <div class="metric-card grp-1">
          <span class="metric-name">今日已碰到關卡</span>
          <div class="metric-price">${rl.summary.touched} 檔</div>
        </div>
        <div class="metric-card grp-0">
          <span class="metric-name">接近關卡中（3% 內）</span>
          <div class="metric-price">${rl.summary.approaching3pct} 檔</div>
        </div>
        <div class="metric-card grp-2">
          <span class="metric-name">碰關後站上／跌破</span>
          <div class="metric-price">${esc(rl.summary.heldVsBroken)}</div>
        </div>
      </div>
      <div class="card-shell" style="padding:16px 18px;display:flex;flex-direction:column;gap:14px;">
        <div class="muted" style="font-size:0.86em;">${esc(rl.basis)}</div>
        ${filteredLevels.map((it) => {
          const span = Math.max(0.1, it.high - it.low);
          const posPct = Math.max(0, Math.min(100, ((it.price - it.low) / span) * 100));
          const lvlPct = Math.max(0, Math.min(100, ((it.level - it.low) / span) * 100));
          return `
            <article style="padding:14px 16px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <div><span class="mono muted">${esc(it.code)}</span> <strong style="font-size:1.1em;">${esc(it.name)}</strong></div>
                <span class="stat-badge ${it.tone === 'down' ? 'is-down' : 'is-warn'}">${esc(it.status)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                <span class="mono pct-val is-down">${it.price}（${it.pct.toFixed(2)}%）</span>
                <span class="muted" style="font-size:0.86em;">距關卡 <strong class="mono">${it.distPct.toFixed(2)}%</strong> · 量第 ${it.volRank} 名 · ${esc(it.volume)}</span>
              </div>
              <div style="position:relative;height:8px;border-radius:999px;background:var(--border-strong);margin:8px 0 6px;">
                <div style="position:absolute;top:-4px;bottom:-4px;left:${lvlPct.toFixed(1)}%;width:3px;background:var(--accent);border-radius:2px;" title="整數關卡 ${it.level}"></div>
                <div style="position:absolute;top:-4px;left:calc(${posPct.toFixed(1)}% - 7px);width:14px;height:14px;border-radius:50%;background:var(--down);border:2px solid var(--bg-card);" title="現價 ${it.price}"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:0.8em;" class="mono muted">
                <span>低 ${it.low}</span>
                <span style="color:var(--accent);">關卡 ${it.level}</span>
                <span>高 ${it.high}</span>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </section>

    <section class="section">
      <div class="empty-card">
        <span class="focus-tag">盤中／回測訊號介面（零編造佔位）</span>
        <h3>當沖／回測觸發追蹤卡</h3>
        <p>${esc(d.intradaySignals.note)}</p>
        <pre class="code-preview">${esc(JSON.stringify(d.intradaySignals.expectedSchema, null, 2))}</pre>
      </div>
    </section>
  `;

  panel.querySelectorAll('[data-radar-th]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.radarThreshold = Number(btn.dataset.radarTh);
      renderRadar();
    });
  });
}

function initApiDialog() {
  const btn = document.getElementById('api-btn');
  const dialog = document.getElementById('api-dialog');
  const close = document.getElementById('api-close');
  const list = document.getElementById('api-list');

  const base = window.location.origin === 'null'
    ? 'https://<your-user>.github.io/<your-repo>'
    : `${window.location.origin}${window.location.pathname.replace(/\/[^/]*$/, '')}`;

  const endpoints = [
    { name: '總索引 Manifest', path: 'data/manifest.json' },
    { name: '早盤分析 Latest', path: 'data/morning/latest.json' },
    { name: '盤後解析 Latest', path: 'data/after-hours/latest.json' },
    { name: '分析師摘要 Latest', path: 'data/analysts/latest.json' },
    { name: '盤面雷達 Latest', path: 'data/radar/latest.json' },
    { name: '近兩月歷史 History', path: 'data/history.json' }
  ];

  list.innerHTML = endpoints.map((e) => {
    const url = `${base}/${e.path}`;
    return `
      <div class="api-item">
        <div>
          <div style="font-size:18px;font-weight:700;margin-bottom:2px;">${esc(e.name)}</div>
          <code>${esc(url)}</code>
        </div>
        <button type="button" class="copy-btn" data-copy="${esc(url)}">複製</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-copy]').forEach((copyBtn) => {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copy);
        copyBtn.textContent = '已複製';
        setTimeout(() => { copyBtn.textContent = '複製'; }, 1200);
      } catch (err) {
        copyBtn.textContent = '手動選取';
      }
    });
  });

  btn?.addEventListener('click', () => dialog?.showModal());
  close?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}

async function boot() {
  initTheme();
  initTabs();
  initApiDialog();

  try {
    const [morning, afterHours, analysts, radar, history] = await Promise.all([
      fetch('data/morning/latest.json').then((r) => r.json()),
      fetch('data/after-hours/latest.json').then((r) => r.json()),
      fetch('data/analysts/latest.json').then((r) => r.json()),
      fetch('data/radar/latest.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('data/history.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    ]);
    state.morning = morning;
    state.afterHours = afterHours;
    state.analysts = analysts;
    state.radar = radar;
    state.history = history;
    renderMorning();
    renderAfterHours();
    renderAnalysts();
    renderRadar();
    updateUpdatedLabel();
  } catch (err) {
    const banner = document.getElementById('cors-banner');
    if (banner) {
      banner.classList.remove('is-hidden');
      banner.textContent = '無法直接透過 file:// 讀取 JSON。請部署至 GitHub Pages，或在本機執行 `python -m http.server 8080` 後開啟 http://localhost:8080 預覽。';
    }
    const label = document.getElementById('updated-label');
    if (label) label.textContent = '等待本機伺服器或 GitHub Pages';
  }
}

boot();
