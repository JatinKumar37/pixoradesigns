// Overlay for the 3D palace opening (text + controls). The 3D itself lives in ../palace/.
import { html } from '../core/dom.js';

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
export const usePalace = (cfg) => (cfg.reveal?.style || 'palace') === 'palace' && webglOK();

export function palaceMarkup(cfg, guest) {
  const c = cfg.couple, p = cfg.reveal.palace || {};
  return html`
  <div id="palace" class="palace" role="dialog" aria-modal="true" aria-label="${p.cta || 'Touch to Enter'}" data-sound="${p.sound === false ? 'off' : 'on'}">
    <canvas class="pl-canvas" aria-hidden="true"></canvas>
    <div class="pl-vignette" aria-hidden="true"></div>
    <div class="pl-ui">
      <div class="pl-top">
        <div class="pl-mono" aria-hidden="true"><span>${c.bride.first[0]}</span><i>&amp;</i><span>${c.groom.first[0]}</span></div>
        <p class="pl-kicker">${p.headline || 'An Invitation to Forever'}</p>
        ${guest ? html`<p class="pl-guest">for ${guest}</p>` : ''}
      </div>
      <div class="pl-bottom">
        <p class="pl-sub">${p.subline || 'Two Families. One Beautiful Celebration.'}</p>
        <button class="pl-enter" type="button"><span class="pl-dot" aria-hidden="true"></span>${p.cta || 'Touch to Enter'}</button>
      </div>
    </div>
    <button class="pl-sound" type="button" aria-pressed="${p.sound === false ? 'false' : 'true'}" aria-label="Door sound effects"><svg class="ic" aria-hidden="true"><use href="#i-music"/></svg><span>${p.sound === false ? 'Sound off' : 'Sound on'}</span></button>
    <div class="pl-veil" aria-hidden="true"></div>
  </div>`;
}
