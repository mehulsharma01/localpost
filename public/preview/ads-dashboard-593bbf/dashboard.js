(function () {
	const cfg = window.GLIMSERA_ADS || {};
	const root = document.getElementById('gad');
	if (!root) return;

	const $ = (s) => root.querySelector(s);
	const form = $('#gad-form');
	const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
	const nf = (x, d = 0) => Number(x || 0).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
	let cur = 'INR', rows = [], bdFields = [], chart = null, sortKey = 'spend', sortDir = -1, state = {};

	const money = (x, d = 2) => {
		try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, minimumFractionDigits: d, maximumFractionDigits: d }).format(x || 0); }
		catch (e) { return cur + ' ' + nf(x, d); }
	};
	const pretty = (s) => String(s || '').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

	const KEY = 'gad-key';
	let key = '';
	try { key = sessionStorage.getItem(KEY) || ''; } catch (e) {}

	function post(action, data) {
		const route = action.replace('glimsera_ads_', '');
		return fetch('/api/ads/' + route, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', 'x-ads-key': key },
			body: JSON.stringify(data || {}),
		})
			.then((r) => r.json().then((j) => ({ status: r.status, j })))
			.then(({ status, j }) => {
				if (status === 401) { askKey(j.data && key ? j.data.message : ''); throw new Error('locked'); }
				if (!j || !j.success) throw new Error((j && j.data && j.data.message) || 'Request failed');
				return j.data;
			});
	}

	function askKey(msg) {
		const gate = document.getElementById('gad-gate');
		root.hidden = true;
		gate.hidden = false;
		document.getElementById('gad-gate-msg').textContent = msg || '';
		document.getElementById('gad-pass').focus();
	}

	function showError(msg) {
		const box = $('#gad-error');
		box.hidden = !msg;
		box.textContent = msg || '';
	}

	function readForm() {
		const f = new FormData(form);
		const camps = Array.from($('#gad-camps').selectedOptions).map((o) => o.value);
		return {
			preset: f.get('preset'),
			since: f.get('since') || '',
			until: f.get('until') || '',
			level: f.get('level'),
			breakdown: f.get('breakdown'),
			increment: f.get('increment'),
			campaigns: camps.join(','),
		};
	}

	function load(force) {
		state = readForm();
		showError('');
		root.classList.add('loading');
		$('#gad-meta').textContent = 'Loading from Meta…';
		const data = Object.assign({}, state);
		if (force) data.force = '1';
		post('glimsera_ads_insights', data)
			.then((d) => {
				cur = d.currency || 'INR';
				bdFields = d.breakdown || [];
				rows = (d.rows || []).map((r) => Object.assign(r, {
					ctr: r.impressions ? (r.clicks / r.impressions) * 100 : 0,
					cpc: r.clicks ? r.spend / r.clicks : 0,
					cpm: r.impressions ? (r.spend / r.impressions) * 1000 : 0,
				}));
				const t = new Date(d.fetched * 1000);
				$('#gad-meta').textContent = rows.length + ' rows · updated ' + t.toLocaleString() + (d.cached ? ' (cached)' : '');
				render();
			})
			.catch((e) => { if (e.message !== 'locked') showError(e.message); $('#gad-meta').textContent = ''; })
			.finally(() => root.classList.remove('loading'));
	}

	function label(r) {
		const p = [];
		if (state.level !== 'account') p.push(r.name);
		bdFields.forEach((f) => p.push(pretty(r[f])));
		return p.join(' · ') || 'Account';
	}

	function render() {
		renderKpis();
		renderChart();
		renderTable();
	}

	function totals() {
		const t = rows.reduce((a, r) => {
			['spend', 'impressions', 'clicks', 'link_clicks', 'engagement', 'video_views', 'leads', 'purchases'].forEach((k) => (a[k] = (a[k] || 0) + (r[k] || 0)));
			return a;
		}, {});
		t.ctr = t.impressions ? (t.clicks / t.impressions) * 100 : 0;
		t.cpc = t.clicks ? t.spend / t.clicks : 0;
		t.cpm = t.impressions ? (t.spend / t.impressions) * 1000 : 0;
		return t;
	}

	function renderKpis() {
		const t = totals();
		const single = rows.length === 1;
		const k = [
			['Spend', money(t.spend)],
			['Impressions', nf(t.impressions)],
			['Clicks', nf(t.clicks)],
			['Link clicks', nf(t.link_clicks)],
			['CTR', nf(t.ctr, 2) + '%'],
			['Cost per click', money(t.cpc, 3)],
			['CPM', money(t.cpm)],
			['Video views', nf(t.video_views)],
		];
		if (single) k.splice(2, 0, ['Reach', nf(rows[0].reach)]);
		if (t.leads) k.push(['Leads', nf(t.leads)]);
		if (t.purchases) k.push(['Purchases', nf(t.purchases)]);
		$('#gad-kpis').innerHTML = k.map((x) => '<div class="gad-kpi"><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>').join('');
	}

	function renderChart() {
		if (!window.Chart) return;
		if (chart) chart.destroy();
		const ctx = $('#gad-canvas');
		const ink = '#06222e', hot = '#ff2e7e';
		if (state.increment) {
			const by = {};
			rows.forEach((r) => {
				const d = by[r.date_start] || (by[r.date_start] = { spend: 0, clicks: 0 });
				d.spend += r.spend; d.clicks += r.clicks;
			});
			const dates = Object.keys(by).sort();
			chart = new Chart(ctx, {
				type: 'line',
				data: {
					labels: dates,
					datasets: [
						{ label: 'Spend (' + cur + ')', data: dates.map((d) => +by[d].spend.toFixed(2)), borderColor: ink, backgroundColor: ink, yAxisID: 'y', tension: 0.25 },
						{ label: 'Clicks', data: dates.map((d) => by[d].clicks), borderColor: hot, backgroundColor: hot, yAxisID: 'y1', tension: 0.25 },
					],
				},
				options: {
					maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
					scales: { y: { beginAtZero: true, title: { display: true, text: 'Spend' } }, y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Clicks' } } },
				},
			});
		} else {
			const by = {};
			rows.forEach((r) => {
				const l = label(r);
				const d = by[l] || (by[l] = { spend: 0, clicks: 0 });
				d.spend += r.spend; d.clicks += r.clicks;
			});
			const top = Object.keys(by).sort((a, b) => by[b].spend - by[a].spend).slice(0, 12);
			chart = new Chart(ctx, {
				type: 'bar',
				data: {
					labels: top.map((l) => (l.length > 48 ? l.slice(0, 46) + '…' : l)),
					datasets: [
						{ label: 'Spend (' + cur + ')', data: top.map((l) => +by[l].spend.toFixed(2)), backgroundColor: ink, xAxisID: 'x' },
						{ label: 'Clicks', data: top.map((l) => by[l].clicks), backgroundColor: hot, xAxisID: 'x1' },
					],
				},
				options: {
					indexAxis: 'y', maintainAspectRatio: false,
					scales: { x: { beginAtZero: true, position: 'bottom', title: { display: true, text: 'Spend' } }, x1: { beginAtZero: true, position: 'top', grid: { drawOnChartArea: false }, title: { display: true, text: 'Clicks' } } },
				},
			});
		}
	}

	function columns() {
		const lvl = { campaign: 'Campaign', adset: 'Ad set', ad: 'Ad' }[state.level];
		const c = [];
		if (state.increment) c.push({ k: 'date_start', t: 'Date', l: 1 });
		if (lvl) c.push({ k: 'name', t: lvl, l: 1 });
		if (state.level === 'adset' || state.level === 'ad') c.push({ k: 'campaign', t: 'Campaign', l: 1 });
		bdFields.forEach((f) => c.push({ k: f, t: pretty(f), l: 1, f: pretty }));
		const t = totals();
		c.push(
			{ k: 'spend', t: 'Spend', f: (v) => money(v) },
			{ k: 'impressions', t: 'Impressions', f: (v) => nf(v) },
			{ k: 'reach', t: 'Reach', f: (v) => nf(v), noTotal: 1 },
			{ k: 'frequency', t: 'Frequency', f: (v) => nf(v, 2), noTotal: 1 },
			{ k: 'clicks', t: 'Clicks', f: (v) => nf(v) },
			{ k: 'link_clicks', t: 'Link clicks', f: (v) => nf(v) },
			{ k: 'ctr', t: 'CTR', f: (v) => nf(v, 2) + '%' },
			{ k: 'cpc', t: 'CPC', f: (v) => money(v, 3) },
			{ k: 'cpm', t: 'CPM', f: (v) => money(v) },
			{ k: 'engagement', t: 'Engagement', f: (v) => nf(v) },
			{ k: 'video_views', t: 'Video views', f: (v) => nf(v) }
		);
		if (t.leads) c.push({ k: 'leads', t: 'Leads', f: (v) => nf(v) });
		if (t.purchases) c.push({ k: 'purchases', t: 'Purchases', f: (v) => nf(v) });
		return c;
	}

	function renderTable() {
		const cols = columns();
		if (!cols.some((c) => c.k === sortKey)) { sortKey = 'spend'; sortDir = -1; }
		const sorted = rows.slice().sort((a, b) => {
			const x = a[sortKey], y = b[sortKey];
			return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * sortDir;
		});
		const t = totals();
		const head = '<thead><tr>' + cols.map((c) =>
			'<th tabindex="0" data-k="' + c.k + '" class="' + (c.l ? 'l ' : '') + (c.k === sortKey ? 'on' : '') + '">' + esc(c.t) + (c.k === sortKey ? (sortDir < 0 ? ' ↓' : ' ↑') : '') + '</th>').join('') + '</tr></thead>';
		const body = '<tbody>' + (sorted.length ? sorted.map((r) => '<tr>' + cols.map((c) =>
			'<td class="' + (c.l ? 'l' : '') + '">' + esc(c.f ? c.f(r[c.k]) : r[c.k]) + '</td>').join('') + '</tr>').join('')
			: '<tr><td class="l" colspan="' + cols.length + '">No delivery in this period.</td></tr>') + '</tbody>';
		const foot = sorted.length > 1 ? '<tfoot><tr>' + cols.map((c, i) => {
			if (c.l) return '<td class="l">' + (i === 0 ? 'Total' : '') + '</td>';
			return '<td>' + (c.noTotal ? '' : esc(c.f(t[c.k]))) + '</td>';
		}).join('') + '</tr></tfoot>' : '';
		$('#gad-table').innerHTML = head + body + foot;
	}

	function sortBy(k) {
		if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = -1; }
		renderTable();
	}

	function csv() {
		if (!rows.length) return;
		const cols = columns();
		const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
		const lines = [cols.map((c) => q(c.t)).join(',')].concat(rows.map((r) => cols.map((c) => {
			const v = r[c.k];
			return q(typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(4)) : v);
		}).join(',')));
		const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'glimsera-ads-' + (state.preset || 'report') + '.csv';
		document.body.appendChild(a);
		a.click();
		setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
	}

	// Events
	$('#gad-preset').addEventListener('change', (e) => {
		root.querySelectorAll('.gad-custom').forEach((el) => (el.hidden = e.target.value !== 'custom'));
	});
	form.addEventListener('submit', (e) => { e.preventDefault(); load(false); });
	$('#gad-csv').addEventListener('click', csv);
	const refresh = $('#gad-refresh');
	if (cfg.isAdmin) { refresh.hidden = false; refresh.addEventListener('click', () => load(true)); }
	$('#gad-table').addEventListener('click', (e) => { const th = e.target.closest('th'); if (th) sortBy(th.dataset.k); });
	$('#gad-table').addEventListener('keydown', (e) => { const th = e.target.closest('th'); if (th && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sortBy(th.dataset.k); } });

	// Password gate
	document.getElementById('gad-gate').addEventListener('submit', (e) => {
		e.preventDefault();
		key = document.getElementById('gad-pass').value;
		try { sessionStorage.setItem(KEY, key); } catch (err) {}
		document.getElementById('gad-gate').hidden = true;
		root.hidden = false;
		start();
	});
	const out = document.getElementById('gad-logout');
	out.addEventListener('click', () => { try { sessionStorage.removeItem(KEY); } catch (err) {} key = ''; askKey(''); });

	// Start: campaigns list, then insights
	function start() {
	post('glimsera_ads_campaigns', {})
		.then((d) => {
			$('#gad-camps').innerHTML = (d.campaigns || []).map((c) =>
				'<option value="' + esc(c.id) + '">' + esc(c.name) + (c.status ? ' (' + esc(pretty(c.status.toLowerCase())) + ')' : '') + '</option>').join('');
		})
		.catch((e) => { if (e.message !== 'locked') showError(e.message); })
		.finally(() => { if (!root.hidden) load(false); });
	}
	if (key) start(); else askKey('');
})();
