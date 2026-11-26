/* MindMap — tópicos conectados, arrastar, editar, colorir, organizar e exportar PNG */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};
const CORES = ['#5b5bd6', '#e5484d', '#f76b15', '#ffb224', '#30a46c', '#12a594', '#0090ff', '#d6409f', '#6e56cf', '#8d8d8d'];

function exemplo() {
  const n = (id, text, pai, cor) => ({ id, text, pai, cor });
  return {
    nos: [n(1, 'Meu site novo', null, '#5b5bd6'),
      n(2, 'Conteúdo', 1, '#30a46c'), n(3, 'Sobre mim', 2, '#30a46c'), n(4, 'Portfólio', 2, '#30a46c'), n(5, 'Contato', 2, '#30a46c'),
      n(6, 'Design', 1, '#d6409f'), n(7, 'Paleta de cores', 6, '#d6409f'), n(8, 'Fontes', 6, '#d6409f'),
      n(9, 'Tecnologia', 1, '#0090ff'), n(10, 'HTML e CSS', 9, '#0090ff'), n(11, 'JavaScript', 9, '#0090ff'), n(12, 'Hospedagem', 9, '#0090ff'),
      n(13, 'Divulgação', 1, '#f76b15'), n(14, 'Redes sociais', 13, '#f76b15'), n(15, 'Google', 13, '#f76b15')],
    prox: 16
  };
}
let mapa = banco.ler('mm_mapa', null) ?? exemplo();
let sel = mapa.nos[0]?.id ?? null, vista = { x: 0, y: 0, z: 1 };
const salvar = () => banco.salvar('mm_mapa', mapa);
const no = (id) => mapa.nos.find((n) => n.id === id);
const filhos = (id) => mapa.nos.filter((n) => n.pai === id);
const raiz = () => mapa.nos.find((n) => n.pai === null);
const nivel = (n) => { let k = 0, x = n; while (x.pai !== null) { x = no(x.pai); k++; } return k; };
const visivel = (n) => { let x = n; while (x.pai !== null) { x = no(x.pai); if (x.recolhido) return false; } return true; };

/* ---------- Layout automático: filhos da raiz divididos entre direita e esquerda ---------- */
function organizar() {
  const r = raiz(); if (!r) return;
  r.x = 0; r.y = 0;
  const DX = 230, DY = 62;
  const folhas = (n) => { const f = filhos(n.id); return n.recolhido || !f.length ? 1 : f.reduce((s, c) => s + folhas(c), 0); };
  const posicionar = (n, x, yTopo, lado) => {
    const altura = folhas(n) * DY;
    n.x = x; n.y = yTopo + altura / 2; n.lado = lado;
    if (n.recolhido) return;
    let y = yTopo;
    filhos(n.id).forEach((c) => { posicionar(c, x + DX * lado, y, lado); y += folhas(c) * DY; });
  };
  const fs = filhos(r.id), dir = fs.filter((_, i) => i % 2 === 0), esq = fs.filter((_, i) => i % 2 === 1);
  [[dir, 1], [esq, -1]].forEach(([grupo, lado]) => {
    const total = grupo.reduce((s, c) => s + folhas(c), 0) * DY;
    let y = -total / 2;
    grupo.forEach((c) => { posicionar(c, DX * 1.15 * lado, y, lado); y += folhas(c) * DY; });
  });
}

/* ---------- Desenho ---------- */
function desenhar() {
  const html = mapa.nos.filter(visivel).map((n) => {
    const nv = nivel(n), temFilhos = filhos(n.id).length;
    return `<div class="no ${nv === 0 ? 'raiz' : nv === 1 ? 'nivel1' : ''} ${n.id === sel ? 'sel' : ''} ${n.x < 0 ? 'esquerda' : ''}" data-id="${n.id}" style="left:${n.x}px;top:${n.y}px;--c:${n.cor}" tabindex="-1" role="button" aria-label="${n.text.replace(/"/g, '&quot;')}">${escapar(n.text)}${temFilhos && nv > 0 ? `<button class="recolher" data-recolher aria-label="${n.recolhido ? 'Expandir' : 'Recolher'}">${n.recolhido ? filhos(n.id).length : '−'}</button>` : ''}</div>`;
  }).join('');
  $('#nos').innerHTML = html;
  desenharLigacoes();
  aplicarVista();
  const s = no(sel);
  $('#apagar').disabled = !s || s.pai === null; $('#add-irmao').disabled = !s || s.pai === null;
  $$('#cores button').forEach((b) => b.setAttribute('aria-pressed', s && b.dataset.cor === s.cor));
}
function escapar(t) { return String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function desenharLigacoes() {
  const O = 5000;
  $('#ligacoes').innerHTML = mapa.nos.filter((n) => n.pai !== null && visivel(n)).map((n) => {
    const p = no(n.pai), x1 = p.x + O, y1 = p.y + O, x2 = n.x + O, y2 = n.y + O, mx = (x1 + x2) / 2;
    return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" stroke="${n.cor}" stroke-width="${nivel(n) === 1 ? 4 : 2.5}"/>`;
  }).join('');
}
function aplicarVista() {
  $('#mundo').style.transform = `translate(${vista.x}px, ${vista.y}px) scale(${vista.z})`;
  $('#zoom-val').textContent = `${Math.round(vista.z * 100)}%`;
  $('#area').style.backgroundPosition = `${vista.x}px ${vista.y}px`;
  $('#area').style.backgroundSize = `${24 * vista.z}px ${24 * vista.z}px`;
}
function centralizar() {
  const a = $('#area').getBoundingClientRect(), vis = mapa.nos.filter(visivel);
  if (!vis.length) return;
  const xs = vis.map((n) => n.x), ys = vis.map((n) => n.y);
  const w = Math.max(...xs) - Math.min(...xs) + 320, h = Math.max(...ys) - Math.min(...ys) + 140;
  vista.z = Math.min(1.2, Math.max(0.3, Math.min(a.width / w, a.height / h)));
  vista.x = a.width / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * vista.z;
  vista.y = a.height / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * vista.z;
  aplicarVista();
}

/* ---------- Edição ---------- */
function selecionar(id) { sel = id; $$('.no').forEach((e) => e.classList.toggle('sel', +e.dataset.id === id)); const s = no(id); $('#apagar').disabled = !s || s.pai === null; $('#add-irmao').disabled = !s || s.pai === null; $$('#cores button').forEach((b) => b.setAttribute('aria-pressed', s && b.dataset.cor === s.cor)); }
function adicionar(paiId) {
  const p = no(paiId); if (!p) return;
  const irmaos = filhos(paiId), lado = p.pai === null ? (irmaos.length % 2 === 0 ? 1 : -1) : (p.x >= 0 ? 1 : -1);
  const ultimo = irmaos.at(-1);
  const novo = { id: mapa.prox++, text: 'Novo tópico', pai: paiId, cor: p.pai === null ? CORES[(irmaos.length + 1) % CORES.length] : p.cor,
    x: p.x + 230 * lado, y: ultimo ? ultimo.y + 62 : p.y };
  p.recolhido = false;
  mapa.nos.push(novo); salvar(); sel = novo.id; desenhar(); editar(novo.id, true);
}
function editar(id, novo = false) {
  const el = $(`.no[data-id="${id}"]`), n = no(id); if (!el) return;
  el.querySelector('.recolher')?.remove();
  el.contentEditable = 'true'; el.textContent = n.text; el.focus();
  const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r);
  const fim = (cancelar) => {
    el.removeEventListener('blur', aoSair); el.removeEventListener('keydown', teclas);
    const t = el.textContent.trim().slice(0, 120);
    if (!cancelar && t) n.text = t;
    else if (novo && cancelar) { mapa.nos = mapa.nos.filter((x) => x !== n); sel = n.pai; }
    salvar(); desenhar(); $('#area').focus();
  };
  const aoSair = () => fim(false);
  const teclas = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.blur(); }
    if (e.key === 'Escape') { e.preventDefault(); el.removeEventListener('blur', aoSair); fim(true); }
    if (e.key === 'Tab') { e.preventDefault(); el.blur(); adicionar(id); }
    e.stopPropagation();
  };
  el.addEventListener('blur', aoSair); el.addEventListener('keydown', teclas);
}
function apagar() {
  const n = no(sel); if (!n || n.pai === null) return;
  const remover = (id) => { filhos(id).forEach((f) => remover(f.id)); mapa.nos = mapa.nos.filter((x) => x.id !== id); };
  const qtd = (() => { let c = 0; const conta = (id) => { c++; filhos(id).forEach((f) => conta(f.id)); }; conta(n.id); return c; })();
  remover(n.id); sel = n.pai; salvar(); desenhar();
  toast(qtd > 1 ? `Apagado com ${qtd - 1} subtópicos` : 'Tópico apagado');
}

/* ---------- Ponteiro: arrastar tópicos (com os filhos) e mover a tela ---------- */
let gesto = null;
const pontos = new Map();
$('#area').addEventListener('pointerdown', (e) => {
  if (e.target.closest('[contenteditable="true"]')) return;
  pontos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pontos.size === 2) { const [a, b] = [...pontos.values()]; gesto = { tipo: 'pinca', d: Math.hypot(a.x - b.x, a.y - b.y), z: vista.z }; return; }
  if (e.target.closest('[data-recolher]')) return;
  const el = e.target.closest('.no');
  $('#area').setPointerCapture(e.pointerId);
  if (el) {
    const n = no(+el.dataset.id); selecionar(n.id);
    const sub = []; const junta = (id) => { sub.push(no(id)); filhos(id).forEach((f) => junta(f.id)); }; junta(n.id);
    gesto = { tipo: 'no', n, sub: sub.map((s) => ({ s, x: s.x, y: s.y })), x0: e.clientX, y0: e.clientY, moveu: false, el };
  } else gesto = { tipo: 'tela', x0: e.clientX, y0: e.clientY, vx: vista.x, vy: vista.y };
});
$('#area').addEventListener('pointermove', (e) => {
  if (pontos.has(e.pointerId)) pontos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gesto) return;
  if (gesto.tipo === 'pinca' && pontos.size === 2) { const [a, b] = [...pontos.values()]; zoomEm((a.x + b.x) / 2, (a.y + b.y) / 2, (gesto.z * Math.hypot(a.x - b.x, a.y - b.y)) / gesto.d); return; }
  const dx = e.clientX - gesto.x0, dy = e.clientY - gesto.y0;
  if (gesto.tipo === 'tela') { vista.x = gesto.vx + dx; vista.y = gesto.vy + dy; $('#area').classList.add('movendo'); aplicarVista(); }
  if (gesto.tipo === 'no') {
    if (!gesto.moveu && Math.hypot(dx, dy) < 4) return;
    gesto.moveu = true; gesto.el.classList.add('arrastando');
    gesto.sub.forEach(({ s, x, y }) => { s.x = x + dx / vista.z; s.y = y + dy / vista.z; const el = $(`.no[data-id="${s.id}"]`); if (el) { el.style.left = `${s.x}px`; el.style.top = `${s.y}px`; } });
    desenharLigacoes();
  }
});
const soltar = (e) => {
  pontos.delete(e.pointerId);
  if (!gesto) return;
  if (gesto.tipo === 'no' && gesto.moveu) { salvar(); desenhar(); }
  if (gesto.tipo === 'tela') $('#area').classList.remove('movendo');
  gesto = pontos.size ? gesto : null;
  if (gesto?.tipo === 'pinca' && pontos.size < 2) gesto = null;
};
$('#area').addEventListener('pointerup', soltar);
$('#area').addEventListener('pointercancel', soltar);
$('#area').addEventListener('dblclick', (e) => { const el = e.target.closest('.no'); if (el && !el.isContentEditable) editar(+el.dataset.id); });
$('#area').addEventListener('click', (e) => {
  const r = e.target.closest('[data-recolher]'); if (!r) return;
  const n = no(+r.closest('.no').dataset.id); n.recolhido = !n.recolhido; salvar(); desenhar();
});
function zoomEm(cx, cy, z) {
  const a = $('#area').getBoundingClientRect(); z = Math.min(2.5, Math.max(0.25, z));
  const px = (cx - a.left - vista.x) / vista.z, py = (cy - a.top - vista.y) / vista.z;
  vista.z = z; vista.x = cx - a.left - px * z; vista.y = cy - a.top - py * z; aplicarVista();
}
$('#area').addEventListener('wheel', (e) => { e.preventDefault(); zoomEm(e.clientX, e.clientY, vista.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
const meio = () => { const a = $('#area').getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2]; };
$('#zoom-mais').addEventListener('click', () => zoomEm(...meio(), vista.z * 1.2));
$('#zoom-menos').addEventListener('click', () => zoomEm(...meio(), vista.z / 1.2));
$('#centralizar').addEventListener('click', centralizar);

/* ---------- Ferramentas e teclado ---------- */
$('#cores').innerHTML = CORES.map((c) => `<button style="--c:${c}" data-cor="${c}" aria-label="Cor ${c}" aria-pressed="false"></button>`).join('');
$('#cores').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cor]'), n = no(sel); if (!b || !n) return;
  // muda a cor do tópico e dos filhos dele
  const pinta = (x) => { x.cor = b.dataset.cor; filhos(x.id).forEach(pinta); }; pinta(n);
  salvar(); desenhar();
});
$('#add-filho').addEventListener('click', () => adicionar(sel ?? raiz()?.id));
$('#add-irmao').addEventListener('click', () => { const n = no(sel); if (n?.pai !== null && n) adicionar(n.pai); });
$('#apagar').addEventListener('click', apagar);
$('#organizar').addEventListener('click', () => { organizar(); salvar(); desenhar(); centralizar(); toast('Mapa organizado ✨'); });
$('#novo').addEventListener('click', (e) => {
  if (!e.target.dataset.conf) { e.target.dataset.conf = '1'; e.target.textContent = 'Apagar o mapa atual?'; setTimeout(() => { delete e.target.dataset.conf; e.target.textContent = 'Novo mapa'; }, 3000); return; }
  delete e.target.dataset.conf; e.target.textContent = 'Novo mapa';
  mapa = { nos: [{ id: 1, text: 'Ideia central', pai: null, cor: CORES[0], x: 0, y: 0 }], prox: 2 }; sel = 1; salvar(); desenhar(); centralizar(); editar(1);
});
$('#area').addEventListener('keydown', (e) => {
  if (e.target.isContentEditable) return;
  const n = no(sel); if (!n) return;
  if (e.key === 'Tab') { e.preventDefault(); adicionar(n.id); }
  else if (e.key === 'Enter') { e.preventDefault(); if (n.pai !== null) adicionar(n.pai); else editar(n.id); }
  else if (e.key === 'F2' || e.key === ' ') { e.preventDefault(); editar(n.id); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); apagar(); }
  else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    // navega para o tópico mais próximo na direção da seta
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const alvo = mapa.nos.filter((m) => m !== n && visivel(m)).map((m) => ({ m, vx: m.x - n.x, vy: m.y - n.y }))
      .filter(({ vx, vy }) => vx * dx + vy * dy > 0).sort((a, b) => (Math.hypot(a.vx, a.vy) + Math.abs(dx ? a.vy : a.vx) * 2) - (Math.hypot(b.vx, b.vy) + Math.abs(dx ? b.vy : b.vx) * 2))[0];
    if (alvo) selecionar(alvo.m.id);
  }
});

/* ---------- Exportar PNG (desenha o mapa num canvas) ---------- */
$('#exportar').addEventListener('click', () => {
  const vis = mapa.nos.filter(visivel), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const fonte = (n) => (nivel(n) === 0 ? '700 19px Poppins, sans-serif' : `${nivel(n) === 1 ? 600 : 500} 15px Poppins, sans-serif`);
  const medidas = vis.map((n) => { ctx.font = fonte(n); const w = ctx.measureText(n.text).width + (nivel(n) === 0 ? 56 : 36), h = nivel(n) === 0 ? 52 : 38; return { n, w, h }; });
  const minX = Math.min(...medidas.map((m) => m.n.x - m.w / 2)) - 40, maxX = Math.max(...medidas.map((m) => m.n.x + m.w / 2)) + 40;
  const minY = Math.min(...medidas.map((m) => m.n.y - m.h / 2)) - 40, maxY = Math.max(...medidas.map((m) => m.n.y + m.h / 2)) + 40;
  const esc = 2; cv.width = (maxX - minX) * esc; cv.height = (maxY - minY) * esc;
  ctx.scale(esc, esc); ctx.translate(-minX, -minY);
  ctx.fillStyle = '#f7f7fb'; ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  vis.filter((n) => n.pai !== null).forEach((n) => {
    const p = no(n.pai), mx = (p.x + n.x) / 2;
    ctx.strokeStyle = n.cor; ctx.globalAlpha = 0.55; ctx.lineWidth = nivel(n) === 1 ? 4 : 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(mx, p.y, mx, n.y, n.x, n.y); ctx.stroke(); ctx.globalAlpha = 1;
  });
  medidas.forEach(({ n, w, h }) => {
    const nv = nivel(n), x = n.x - w / 2, y = n.y - h / 2, r = nv === 0 ? 22 : h / 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = nv === 0 ? n.cor : nv === 1 ? n.cor + '24' : '#fff'; if (nv === 1) { ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = n.cor + '24'; }
    ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = n.cor; ctx.stroke();
    ctx.fillStyle = nv === 0 ? '#fff' : '#23243a'; ctx.font = fonte(n); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n.text, n.x, n.y + 1);
  });
  const a = document.createElement('a'); a.href = cv.toDataURL('image/png');
  a.download = `mapa-${(raiz()?.text || 'mental').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '-')}.png`; a.click();
  toast('Imagem baixada');
});

let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 2000); }

if (mapa.nos.some((n) => n.x === undefined)) organizar();
desenhar();
requestAnimationFrame(centralizar);
addEventListener('resize', () => { clearTimeout(window.tRes); window.tRes = setTimeout(centralizar, 200); });
