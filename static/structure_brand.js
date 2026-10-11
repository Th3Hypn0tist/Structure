// Shared Structure brand element.
// One includeable element for every Structure surface.

const TAG = 'structure-brand';

class StructureBrandElement extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host{
          display:inline-flex;
          align-items:center;
          flex:0 0 auto;
          white-space:nowrap;
          vertical-align:middle;
        }
        a{
          display:inline-flex;
          align-items:center;
          gap:6px;
          color:#eef2f7;
          text-decoration:none;
          line-height:1;
        }
        img{
          display:block;
          width:auto;
          height:33px;
          object-fit:contain;
        }
        .separator{
          color:#71839b;
          font-weight:700;
        }
        strong{
          font:700 17px/1 system-ui,sans-serif;
          font-variant-caps:small-caps;
          letter-spacing:.04em;
          color:#eef2f7;
        }
      </style>
      <a href="https://aigm.fi" aria-label="AIGM - Structure">
        <img src="/images/AIGM-LOGO-tight.png" alt="AIGM">
        <span class="separator" aria-hidden="true">-</span>
        <strong>Structure</strong>
      </a>
    `;
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, StructureBrandElement);

export { StructureBrandElement };
