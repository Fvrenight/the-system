'use strict';
/* Temporary, entirely local diagnostic. No network requests or persistent data modifications. */
(() => {
  const $ = id => document.getElementById(id);
  let currentReadout = '';
  const rounded = value => typeof value === 'number' ? String(Math.round(value * 10) / 10) : 'n/a';
  const rect = element => {
    if (!element) return null;
    const r = element.getBoundingClientRect();
    return { top:r.top, bottom:r.bottom, height:r.height, left:r.left, right:r.right };
  };
  function getInsets() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(probe);
    const css = getComputedStyle(probe);
    const value = {top:parseFloat(css.paddingTop)||0, right:parseFloat(css.paddingRight)||0, bottom:parseFloat(css.paddingBottom)||0, left:parseFloat(css.paddingLeft)||0};
    probe.remove();
    return value;
  }
  function collect() {
    const safe = getInsets();
    const vv = window.visualViewport;
    const nav = rect($('bottom-nav'));
    const header = rect(document.querySelector('.compact-topbar'));
    const shell = rect(document.querySelector('.app-shell'));
    const intro = rect($('boot-screen'));
    const skip = rect($('boot-skip'));
    const pad = value => rounded(value);
    const screenHeight = window.screen.height;
    const viewportHeight = window.innerHeight;
    const physicalGap = screenHeight - viewportHeight;
    const navGap = nav ? viewportHeight - nav.bottom : null;
    const snapshot = [
      'THE SYSTEM // iPHONE LAYOUT TEST',
      `DEVICE: ${navigator.userAgent.match(/OS \d+[._]\d+/)?.[0] || navigator.platform}`,
      `MODE: ${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'INSTALLED APP' : 'BROWSER'}`,
      `SCREEN: ${screen.width} x ${screen.height} CSS px`,
      `WINDOW: ${innerWidth} x ${innerHeight} CSS px`,
      `VISUAL: ${pad(vv?.width)} x ${pad(vv?.height)}`,
      `VISUAL OFFSET: ${pad(vv?.offsetTop)} px`,
      `ROOT CLIENT HEIGHT: ${document.documentElement.clientHeight} px`,
      `CSS 100dvh: ${pad((() => { const x=document.createElement('div');x.style.cssText='position:absolute;height:100dvh;visibility:hidden;pointer-events:none';document.body.append(x);const h=x.getBoundingClientRect().height;x.remove();return h;})())} px`,
      `SAFE TOP: ${pad(safe.top)} px`,
      `SAFE BOTTOM: ${pad(safe.bottom)} px`,
      `SCREEN - WINDOW: ${pad(physicalGap)} px`,
      `HEADER top/bottom: ${pad(header?.top)} / ${pad(header?.bottom)}`,
      `SHELL top/bottom: ${pad(shell?.top)} / ${pad(shell?.bottom)}`,
      `DOCK top/bottom: ${pad(nav?.top)} / ${pad(nav?.bottom)}`,
      `WINDOW - DOCK bottom: ${pad(navGap)} px`,
      `INTRO top/bottom: ${pad(intro?.top)} / ${pad(intro?.bottom)}`,
      `SKIP top/bottom: ${pad(skip?.top)} / ${pad(skip?.bottom)}`,
      `VIEWPORT META: ${document.querySelector('meta[name="viewport"]')?.content || 'n/a'}`,
      `STATUS META: ${document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content || 'n/a'}`,
      '',
      physicalGap > 32 && Math.abs(physicalGap-safe.top) < 16
        ? 'SIGNATURE: likely iOS WebKit bottom-viewport gap.'
        : physicalGap > 32
          ? 'SIGNATURE: page viewport shorter than physical screen.'
          : 'SIGNATURE: physical screen height appears available.',
      navGap > 8 ? 'DOCK: gap exists inside the web viewport.' : 'DOCK: anchored at the web viewport bottom.'
    ];
    currentReadout=snapshot.join('\n');
    $('layout-diagnostic-readout').textContent=currentReadout;
  }
  function close() {
    $('layout-diagnostic-panel').hidden=true;
    $('layout-diagnostic-edge').hidden=true;
    document.body.classList.remove('layout-diagnostic-on');
  }
  function open() {
    const settings = $('settings-dialog');
    if (settings?.open) settings.close();
    $('layout-diagnostic-panel').hidden=false;
    $('layout-diagnostic-edge').hidden=false;
    document.body.classList.add('layout-diagnostic-on');
    collect();
    setTimeout(collect, 160);
  }
  function initialize() {
    $('layout-diagnostic-button')?.addEventListener('click', open);
    $('layout-diagnostic-close')?.addEventListener('click', close);
    $('layout-diagnostic-refresh')?.addEventListener('click', collect);
    $('layout-diagnostic-copy')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(currentReadout); $('layout-diagnostic-copy').textContent='COPIED'; }
      catch { $('layout-diagnostic-copy').textContent='SCREENSHOT INSTEAD'; }
    });
    addEventListener('resize', () => { if (!$('layout-diagnostic-panel').hidden) collect(); });
    document.addEventListener('keydown', e => { if (e.key==='Escape' && !$('layout-diagnostic-panel').hidden) close(); });
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
})();
