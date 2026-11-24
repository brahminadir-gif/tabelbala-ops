/* =====================================================================
   CENTRALE TABELBALA — Disposition téléphone / tablette tactile
   Code original — usage libre et gratuit.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const mq = window.matchMedia('(max-width: 940px), (max-height: 560px)');

  function el(tag, attrs, html) { const e = document.createElement(tag); Object.assign(e, attrs || {}); if (html != null) e.innerHTML = html; return e; }
  function relayout() { setTimeout(() => { window.dispatchEvent(new Event('resize')); if (window.__PLANT) window.__PLANT.resize(); if (!body.classList.contains('plant') && window.__CTAB && body.classList.contains('mobile')) window.__CTAB.fit(); }, 40); }
  function closeAll() { ['drawer', 'side-open', 'props-open', 'pal-open', 'sheet-open'].forEach((c) => body.classList.remove(c)); }

  // Bouton menu dans l'en-tête
  const menu = el('button', { className: 'btn mOnly', id: 'mMenu', title: 'Menu' }, '☰');
  document.querySelector('header').appendChild(menu);
  menu.onclick = () => { const open = !body.classList.contains('drawer'); closeAll(); body.classList.toggle('drawer', open); };
  // fermer le menu après un choix
  document.querySelectorAll('header .tb').forEach((tb) => tb.addEventListener('change', () => body.classList.remove('drawer')));
  document.querySelectorAll('header .tb .btn').forEach((b) => b.addEventListener('click', () => { if (b.id !== 'bUndo' && b.id !== 'bRedo') body.classList.remove('drawer'); }));
  document.querySelectorAll('.tabs .tab').forEach((t) => t.addEventListener('click', () => { closeAll(); relayout(); }));

  // ---------- Conduite centrale ----------
  const pside = $('pside');
  const pclose = el('div', { className: 'mOnly mClose' }, '<span>Commandes</span><button class="btn" title="Fermer">✕</button>');
  pside.insertBefore(pclose, pside.firstChild);
  pclose.querySelector('button').onclick = () => { body.classList.remove('side-open'); };

  const fabP = el('div', { className: 'fab mOnly' });
  fabP.innerHTML = '<button class="btn" data-a="cmd">☰ Commandes</button><button class="btn" data-a="sheet">📈 Courbes</button><button class="btn" data-a="zm">−</button><button class="btn" data-a="zp">+</button><button class="btn" data-a="fit">⤢</button>';
  $('synWrap').appendChild(fabP);
  fabP.onclick = (e) => {
    const a = e.target.dataset.a; if (!a) return;
    const PL = window.__PLANT;
    if (a === 'cmd') { const o = !body.classList.contains('side-open'); closeAll(); if (o) { PL.deselect(); body.classList.add('side-open'); } }
    if (a === 'sheet') { const o = !body.classList.contains('sheet-open'); closeAll(); body.classList.toggle('sheet-open', o); relayout(); }
    if (a === 'zm') PL.zoom(1 / 1.3); if (a === 'zp') PL.zoom(1.3); if (a === 'fit') PL.fit();
  };
  const sheetClose = el('button', { className: 'btn mOnly sheetX', title: 'Fermer' }, '✕');
  $('pBottom').appendChild(sheetClose);
  sheetClose.onclick = () => { body.classList.remove('sheet-open'); };

  // ---------- Schéma électrique ----------
  const fabS = el('div', { className: 'fab mOnly' });
  fabS.innerHTML = '<button class="btn" data-a="pal">＋ Composants</button><button class="btn" data-a="props">Propriétés</button><button class="btn" data-a="sel">↖</button><button class="btn" data-a="scope">∿</button><button class="btn" data-a="zm">−</button><button class="btn" data-a="zp">+</button><button class="btn" data-a="fit">⤢</button>';
  $('stage').appendChild(fabS);
  fabS.onclick = (e) => {
    const a = e.target.dataset.a; if (!a) return;
    const C = window.__CTAB;
    if (a === 'pal') { const o = !body.classList.contains('pal-open'); closeAll(); body.classList.toggle('pal-open', o); }
    if (a === 'props') { const o = !body.classList.contains('props-open'); closeAll(); body.classList.toggle('props-open', o); }
    if (a === 'sel') C.setTool('select');
    if (a === 'scope') { $('scope').classList.toggle('hidden'); relayout(); }
    if (a === 'zm') C.zoom(1 / 1.25); if (a === 'zp') C.zoom(1.25); if (a === 'fit') C.fit();
  };
  $('palette').addEventListener('click', (e) => { if (e.target.closest('.pitem')) body.classList.remove('pal-open'); });
  const propsClose = el('div', { className: 'mOnly mClose' }, '<span>Propriétés</span><button class="btn" title="Fermer">✕</button>');
  $('props').parentNode.insertBefore(propsClose, $('props'));
  const pw = el('div', { id: 'propsWrap' }); $('props').parentNode.insertBefore(pw, propsClose); pw.appendChild(propsClose); pw.appendChild($('props'));
  propsClose.querySelector('button').onclick = () => body.classList.remove('props-open');

  // Touche « retour » Android
  window.__back = function () {
    const modal = document.querySelector('.modal.on'); if (modal) { modal.classList.remove('on'); return true; }
    for (const c of ['drawer', 'side-open', 'props-open', 'pal-open', 'sheet-open']) if (body.classList.contains(c)) { body.classList.remove(c); relayout(); return true; }
    if (!body.classList.contains('plant') && window.__CTAB && window.__CTAB.S.tool !== 'select') { window.__CTAB.setTool('select'); return true; }
    return false;
  };

  $('card').addEventListener('click', (e) => { if (e.target.tagName === 'H3') $('card').classList.toggle('open'); });
  let firstMobile = true;
  function apply() { body.classList.toggle('mobile', mq.matches || !!window.AndroidBridge);
    if (!body.classList.contains('mobile')) closeAll();
    else if (firstMobile) { firstMobile = false; $('scope').classList.add('hidden'); }
    relayout(); }
  if (mq.addEventListener) mq.addEventListener('change', apply); else mq.addListener(apply);
  apply();
})();
