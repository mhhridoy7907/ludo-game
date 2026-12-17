
        const $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
        const C = { red: '#ef3e4f', green: '#1fb86a', yellow: '#ffc531', blue: '#2f8bff' };
        const ORDER = ['red', 'green', 'yellow', 'blue'], OFF = { red: 0, green: 13, yellow: 26, blue: 39 };
        const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
        const ORD = ['1st', '2nd', '3rd', '4th'], MED = ['\u{1F947}', '\u{1F948}', '\u{1F949}', '\u{1F3C5}'];
        const KEY = 'mh2_hridoy_ludu_save_v2';
        // 52-cell main loop, grid 15x15, start = red start (1,6) going clockwise
        const L = [];
        for (let x = 1; x <= 5; x++)L.push([x, 6]);
        for (let y = 5; y >= 0; y--)L.push([6, y]);
        L.push([7, 0]);
        for (let y = 0; y <= 5; y++)L.push([8, y]);
        for (let x = 9; x <= 14; x++)L.push([x, 6]);
        L.push([14, 7], [14, 8]);
        for (let x = 13; x >= 9; x--)L.push([x, 8]);
        for (let y = 9; y <= 14; y++)L.push([8, y]);
        L.push([7, 14], [6, 14]);
        for (let y = 13; y >= 9; y--)L.push([6, y]);
        for (let x = 5; x >= 0; x--)L.push([x, 8]);
        L.push([0, 7], [0, 6]);
        const COL = { red: i => [1 + i, 7], green: i => [7, 1 + i], yellow: i => [13 - i, 7], blue: i => [7, 13 - i] };
        const YARD = { red: [0, 0], green: [9, 0], blue: [0, 9], yellow: [9, 9] }, SP = [[2, 2], [4, 2], [2, 4], [4, 4]];
        const FIN = { red: [-.6, 0], green: [0, -.6], yellow: [.6, 0], blue: [0, .6] };
        const P = [[4], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

        const cv = $('#cv'), ctx = cv.getContext('2d'), fx = $('#fx'), fc = fx.getContext('2d');
        let S = 360, cs = 24, np = 4, bots = true, G = null, paused = false, tt;

        // ---------- UI slots (dice beside each player) ----------
        function face(c, n) { [...$('#s-' + c + ' .die').children].forEach((e, i) => e.classList.toggle('on', P[n].includes(i))) }
        const SL = {};
        ORDER.forEach(c => {
            const d = document.createElement('div');
            d.className = 'slot' + (c === 'green' || c === 'yellow' ? ' rev' : ''); d.id = 's-' + c; d.style.setProperty('--c', C[c]);
            d.innerHTML = '<div class="info"><b class="av"></b><span class="nm"></span><span class="rank"></span></div><div class="die">' + '<i></i>'.repeat(9) + '</div>';
            d.querySelector('.die').onclick = () => { if (G && !G.over && !paused && cur().c === c && !cur().bot) roll() };
            SL[c] = d;
        });
        $('#top').append(SL.red, SL.green); $('#bot').append(SL.blue, SL.yellow);
        ORDER.forEach(c => face(c, 1));

        function showRank(p) {
            const s = $('#s-' + p.c), r = s.querySelector('.rank');
            r.textContent = ''; void r.offsetWidth; r.textContent = MED[p.rank - 1] + ' ' + ORD[p.rank - 1];
            s.classList.add('done');
        }
        function setupSlots() {
            ORDER.forEach(c => {
                const s = $('#s-' + c), p = G.pl.find(q => q.c === c);
                s.style.visibility = p ? 'visible' : 'hidden';
                s.classList.remove('done', 'on', 'rolling'); s.querySelector('.rank').textContent = ''; face(c, 1);
                if (p) { s.querySelector('.nm').textContent = p.name; if (p.rank) showRank(p) }
            });
        }

        // ---------- board geometry ----------
        function xy(t) {
            if (t.p < 0) { const y = YARD[t.c], s = SP[t.i]; return [y[0] + s[0], y[1] + s[1]] }
            if (t.p <= 50) { const c = L[(OFF[t.c] + t.p) % 52]; return [c[0] + .5, c[1] + .5] }
            if (t.p < 56) { const c = COL[t.c](t.p - 51); return [c[0] + .5, c[1] + .5] }
            const f = FIN[t.c]; return [7.5 + f[0] + (t.i - 1.5) * (f[0] ? 0 : .15), 7.5 + f[1] + (t.i - 1.5) * (f[1] ? 0 : .15)]
        }
        function resize() {
            const dpr = devicePixelRatio || 1;
            S = Math.floor(Math.max(150, Math.min(innerWidth - 16, innerHeight - 250, 640)) / 15) * 15; cs = S / 15;
            cv.width = cv.height = S * dpr; cv.style.width = cv.style.height = S + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; fc.setTransform(dpr, 0, 0, dpr, 0, 0);
            document.documentElement.style.setProperty('--S', S + 'px');
        }
        addEventListener('resize', resize); resize();

        function star(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } ctx.fill() }
        function drawBoard() {
            const u = cs; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S);
            ORDER.forEach(c => {
                const y = YARD[c];
                ctx.fillStyle = C[c]; ctx.fillRect(y[0] * u, y[1] * u, 6 * u, 6 * u);
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect((y[0] + 1) * u, (y[1] + 1) * u, 4 * u, 4 * u, u * .5); ctx.fill();
                SP.forEach(s => { ctx.fillStyle = C[c] + '55'; ctx.beginPath(); ctx.arc((y[0] + s[0]) * u, (y[1] + s[1]) * u, u * .45, 0, 7); ctx.fill(); ctx.strokeStyle = C[c]; ctx.lineWidth = 2; ctx.stroke() });
            });
            ctx.lineWidth = 1; ctx.strokeStyle = '#8a97ad';
            const cell = (x, y, f) => { ctx.fillStyle = f; ctx.fillRect(x * u, y * u, u, u); ctx.strokeRect(x * u, y * u, u, u) };
            L.forEach(([x, y]) => cell(x, y, '#fff'));
            ORDER.forEach(c => {
                for (let i = 0; i < 5; i++) { const q = COL[c](i); cell(q[0], q[1], C[c]) }
                const s = L[OFF[c]]; cell(s[0], s[1], C[c]);
            });
            SAFE.forEach(i => { const [x, y] = L[i]; const own = ORDER.some(c => OFF[c] === i); star((x + .5) * u, (y + .5) * u, u * .32, own ? '#fff' : '#9aa6bd') });
            const m = 7.5 * u, tri = (a, b, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(a[0] * u, a[1] * u); ctx.lineTo(b[0] * u, b[1] * u); ctx.lineTo(m, m); ctx.fill() };
            tri([6, 6], [6, 9], C.red); tri([6, 6], [9, 6], C.green); tri([9, 6], [9, 9], C.yellow); tri([6, 9], [9, 9], C.blue);
        }

        // ---------- paper bomb (confetti) ----------
        const PC = ['#ef3e4f', '#1fb86a', '#ffc531', '#2f8bff', '#ffffff', '#ff7ad9', '#7af0ff'];
        let FX = [], lastT = 0;
        function bomb(sx, sy, n, pal) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * 6.283, v = 150 + Math.random() * 480;
                FX.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 16, w: 5 + Math.random() * 7, h: 3 + Math.random() * 5, col: pal[Math.random() * pal.length | 0], life: 0, max: 1.6 + Math.random() * 1.3 });
            }
        }
        function burstGrid(gx, gy, n, pal) { const r = cv.getBoundingClientRect(); bomb(r.left + gx * cs, r.top + gy * cs, n, pal || PC) }
        function drawFX(now) {
            const dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now;
            fc.clearRect(0, 0, innerWidth, innerHeight);
            FX = FX.filter(p => p.life < p.max);
            for (const p of FX) {
                p.life += dt; p.vy += 720 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
                fc.save(); fc.globalAlpha = Math.max(0, Math.min(1, (p.max - p.life) / .5));
                fc.translate(p.x, p.y); fc.rotate(p.rot); fc.scale(1, Math.cos(p.life * 9 + p.w));
                fc.fillStyle = p.col; fc.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fc.restore();
            }
        }

        // ---------- save / load (survives reload) ----------
        function save() {
            try {
                if (!G || G.over) { localStorage.removeItem(KEY); return }
                localStorage.setItem(KEY, JSON.stringify({ np, bots, cur: G.cur, d: G.d, phase: G.phase, rc: G.rc, pl: G.pl.map(p => ({ c: p.c, bot: p.bot, name: p.name, rank: p.rank || 0, t: p.t.map(t => t.p) })) }));
            } catch (e) { }
        }
        function clearSave() { try { localStorage.removeItem(KEY) } catch (e) { } }
        function load() {
            try {
                const s = JSON.parse(localStorage.getItem(KEY));
                if (!s || !Array.isArray(s.pl) || s.pl.length < 2) return null;
                if (!s.pl.every(p => C[p.c] && Array.isArray(p.t) && p.t.length === 4 && p.t.every(v => Number.isInteger(v) && v >= -1 && v <= 56))) return null;
                np = s.np; bots = !!s.bots;
                G = {
                    cur: Math.min(s.cur | 0, s.pl.length - 1), d: s.d || 1, mv: [], phase: 'busy', over: false, rc: s.rc || 0,
                    pl: s.pl.map(p => ({ c: p.c, bot: !!p.bot, name: String(p.name || ''), rank: p.rank || 0, t: p.t.map((v, i) => { const t = { c: p.c, i, p: v, h: 0 }; [t.x, t.y] = xy(t); return t }) }))
                };
                return s;
            } catch (e) { return null }
        }

        // ---------- game ----------
        const cur = () => G.pl[G.cur];
        function start() {
            const cols = np === 2 ? ['red', 'yellow'] : np === 3 ? ['red', 'green', 'yellow'] : ORDER;
            G = { cur: 0, d: 1, mv: [], phase: 'roll', over: false, rc: 0, pl: cols.map((c, k) => ({ c, bot: bots && k > 0, name: bots && k > 0 ? 'CPU' : 'P' + (k + 1), rank: 0, t: [0, 1, 2, 3].map(i => { const t = { c, i, p: -1, h: 0 };[t.x, t.y] = xy(t); return t }) })) };
            setupSlots(); paused = false;
            $('#menu').style.display = 'none'; ensureSentinel(); turnStart();
        }
        function resumeGame(s) {
            setupSlots(); $('#menu').style.display = 'none';
            if (s.phase === 'pick') {
                const mv = cur().t.filter(t => can(t, G.d));
                if (mv.length) {
                    ORDER.forEach(c => $('#s-' + c).classList.toggle('on', cur().c === c));
                    face(cur().c, G.d); G.mv = mv; G.phase = 'pick';
                    toast(cur().bot ? 'CPU turn' : cur().name + ': tap a token');
                    if (cur().bot) { const g = G; setTimeout(() => { if (G === g && G.phase === 'pick') doMove(best()) }, 900) }
                    return;
                }
            }
            G.phase = 'roll'; turnStart();
        }
        function turnStart() {
            ORDER.forEach(c => $('#s-' + c).classList.toggle('on', cur().c === c));
            toast(cur().bot ? 'CPU turn' : cur().name + ': tap dice');
            save();
            if (cur().bot) setTimeout(roll, 900);
        }
        async function roll() {
            if (paused) { setTimeout(roll, 300); return }
            if (!G || G.phase !== 'roll' || G.over) return; G.phase = 'busy'; const g = G;
            const s = $('#s-' + cur().c); s.classList.add('rolling');
            for (let i = 0; i < 9; i++) { face(cur().c, 1 + Math.floor(Math.random() * 6)); await sleep(70); if (G !== g) return }
            s.classList.remove('rolling');
            const d = 1 + Math.floor(Math.random() * 6); G.d = d; face(cur().c, d);
            const mv = cur().t.filter(t => can(t, d));
            if (!mv.length) { toast(d === 6 ? 'Blocked!' : 'No move'); await sleep(900); if (G !== g) return; return next(false) }
            G.mv = mv; G.phase = 'pick'; save();
            if (cur().bot) { await sleep(700); while (paused) await sleep(150); if (G !== g) return; doMove(best()) }
            else toast('Tap a glowing token')
        }
        const can = (t, d) => t.p < 0 ? d === 6 : t.p + d <= 56;
        function hit(t, np) { if (np > 50) return []; return G.pl.filter(q => q !== cur()).flatMap(q => q.t.filter(o => o.p >= 0 && o.p <= 50 && (OFF[o.c] + o.p) % 52 === (OFF[t.c] + np) % 52)) }
        function score(t) {
            const n = t.p < 0 ? 0 : t.p + G.d; let s = n; if (n === 56) s += 80; if (t.p < 0) s += 50;
            if (n <= 50) { if (SAFE.has((OFF[t.c] + n) % 52)) s += 25; else if (hit(t, n).length) s += 100 }
            return s + Math.random();
        }
        const best = () => G.mv.map(t => [t, score(t)]).sort((a, b) => b[1] - a[1])[0][0];
        function tween(t, x, y, ms, hop) { return new Promise(r => { const x0 = t.x, y0 = t.y, t0 = performance.now(); (function f(n) { let k = Math.min(1, (n - t0) / ms); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; t.x = x0 + (x - x0) * e; t.y = y0 + (y - y0) * e; t.h = hop ? Math.sin(Math.PI * k) * .3 : 0; k < 1 ? requestAnimationFrame(f) : r() })(t0) }) }
        async function doMove(t) {
            if (!G || G.phase !== 'pick') return; const g = G, d = G.d, me = cur(); G.phase = 'busy'; G.mv = [];
            if (t.p < 0) { t.p = 0; const [x, y] = xy(t); await tween(t, x, y, 300, 1) }
            else for (let k = 0; k < d; k++) { t.p++; const [x, y] = xy(t); await tween(t, x, y, 150, 1); if (G !== g) return }
            if (G !== g) return;
            let cap = false;
            if (t.p <= 50 && !SAFE.has((OFF[t.c] + t.p) % 52)) hit(t, t.p).forEach(o => { burstGrid(o.x, o.y, 30, [C[o.c], '#fff']); o.p = -1; cap = true; const [x, y] = xy(o); tween(o, x, y, 500, 1) });
            if (cap) { toast('Captured! \u{1F4A5}'); await sleep(550); if (G !== g) return }
            const fin = t.p === 56;
            if (fin) { toast('Home! \u{1F3E0}'); burstGrid(t.x, t.y, 90, PC) }
            if (me.t.every(k => k.p === 56)) {
                me.rank = ++G.rc; showRank(me);
                toast(MED[me.rank - 1] + ' ' + me.name + ' (' + me.c + ') ' + ORD[me.rank - 1] + '!', 1800);
                burstGrid(7.5, 7.5, 150, PC); setTimeout(() => burstGrid(3, 4, 70, PC), 250); setTimeout(() => burstGrid(12, 4, 70, PC), 450);
                const rem = G.pl.filter(q => !q.rank);
                if (rem.length <= 1) {
                    if (rem[0]) { rem[0].rank = ++G.rc; showRank(rem[0]) }
                    G.over = true; save();
                    await sleep(2200); if (G !== g) return;
                    const res = G.pl.slice().sort((a, b) => a.rank - b.rank).map(p => MED[p.rank - 1] + ' ' + ORD[p.rank - 1] + ' — ' + p.name + ' (' + p.c + ')').join('<br>');
                    return showMenu('Game over!<br>' + res);
                }
                save(); await sleep(1300); if (G !== g) return;
                return next(false);
            }
            const extra = d === 6 || cap || fin;
            if (extra && !cap && !fin) toast('6! Roll again');
            next(extra);
        }
        function next(extra) {
            if (!extra || cur().rank) { do { G.cur = (G.cur + 1) % G.pl.length } while (cur().rank) }
            G.phase = 'roll'; turnStart();
        }
        cv.addEventListener('pointerdown', e => {
            if (!G || G.phase !== 'pick' || cur().bot || paused) return;
            const r = cv.getBoundingClientRect(), gx = (e.clientX - r.left) / cs, gy = (e.clientY - r.top) / cs;
            let b = null, bd = .9;
            G.mv.forEach(t => { const d = Math.hypot(t.x + (t._o || 0) - gx, t.y - .12 - gy); if (d < bd) { bd = d; b = t } });
            if (b) { navigator.vibrate && navigator.vibrate(15); doMove(b) }
        });

        // ---------- drawing ----------
        function drawTok(t, now) {
            const mov = t._m, ox = t._o || 0, sc = t._s || 1, p = .5 + .5 * Math.sin(now / 170);
            const x = (t.x + ox) * cs, r = cs * .36 * sc;
            let yy = t.y - t.h; if (mov) yy -= .12 + .05 * Math.sin(now / 150);   // movable token rises up
            const y = yy * cs;
            ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(x, t.y * cs + r * .7, r * .9, r * .4, 0, 0, 7); ctx.fill();
            if (mov) {
                const gr = ctx.createRadialGradient(x, y, r * .4, x, y, r * (2.1 + .4 * p));
                gr.addColorStop(0, C[t.c] + 'dd'); gr.addColorStop(1, C[t.c] + '00');
                ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r * (2.1 + .4 * p), 0, 7); ctx.fill();
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.globalAlpha = .55 + .45 * p;
                ctx.beginPath(); ctx.arc(x, y, r + 4 + p * 3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
                ctx.shadowColor = C[t.c]; ctx.shadowBlur = 12 + 16 * p;
            }
            ctx.fillStyle = C[t.c]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
            if (mov) { ctx.fillStyle = 'rgba(255,255,255,' + (.12 + .38 * p) + ')'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }   // light-bulb blink
            ctx.strokeStyle = '#0005'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r * .55, 0, 7); ctx.stroke();
            ctx.fillStyle = '#fff6'; ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .2, 0, 7); ctx.fill();
        }
        function frame(now) {
            drawBoard();
            if (G) {
                const all = G.pl.flatMap(p => p.t), grp = {}, pick = G.phase === 'pick' && !G.over;
                all.forEach(t => { t._m = pick && G.mv.includes(t); const k = Math.round(t.x * 4) + ',' + Math.round(t.y * 4); (grp[k] = grp[k] || []).push(t) });
                Object.values(grp).forEach(a => a.forEach((t, i) => { t._o = a.length > 1 ? (i - (a.length - 1) / 2) * .24 : 0; t._s = a.length > 1 && !t._m ? .78 : 1 }));
                // movable tokens are drawn last => they always sit on top of other colours
                all.sort((a, b) => (a._m - b._m) || (a.y - b.y)).forEach(t => drawTok(t, now));
            }
            drawFX(now);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);

        // ---------- menu / toast ----------
        function toast(m, ms) { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), ms || 1100) }
        function showMenu(m) { $('#msg').innerHTML = m; $('#menu').style.display = 'flex' }
        function seg(id, fn) { $(id).onclick = e => { const b = e.target.closest('.opt'); if (!b) return; $(id).querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); fn(+b.dataset.v) } }
        seg('#optN', v => np = v); seg('#optM', v => bots = !!v);
        function syncOpts() {
            $('#optN').querySelectorAll('.opt').forEach(b => b.classList.toggle('sel', +b.dataset.v === np));
            $('#optM').querySelectorAll('.opt').forEach(b => b.classList.toggle('sel', !!+b.dataset.v === bots));
        }
        $('#go').onclick = start;

        // ---------- back button / quit confirm ----------
        function ensureSentinel() { try { if (!(history.state && history.state.g)) history.pushState({ g: 1 }, '') } catch (e) { } }
        function ask() { if (!G || G.over) return; paused = true; $('#confirm').style.display = 'flex' }
        function quit() {
            G = null; clearSave(); paused = false;
            ORDER.forEach(c => $('#s-' + c).classList.remove('on', 'rolling', 'done'));
            showMenu('');
            try { if (history.state && history.state.g) history.back() } catch (e) { }
        }
        $('#menuBtn').onclick = ask;
        $('#cNo').onclick = () => { paused = false; $('#confirm').style.display = 'none' };
        $('#cYes').onclick = () => { $('#confirm').style.display = 'none'; quit() };
        addEventListener('popstate', () => { if (G && !G.over) { try { history.pushState({ g: 1 }, '') } catch (e) { } ask() } });
        addEventListener('pointerdown', () => { if (G && !G.over) ensureSentinel() }, { passive: true });

        // ---------- boot: resume saved game after reload ----------
        const saved = load();
        if (saved) { syncOpts(); setupSlots(); $('#menu').style.display = 'none' }
        setTimeout(() => { $('#splash').classList.add('out'); setTimeout(() => $('#splash').remove(), 800); if (saved && G) resumeGame(saved) }, 3200);
