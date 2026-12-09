/*
 * dc-lite.js — runtime mínimo para abrir las pantallas del prototipo fuera del lienzo de diseño.
 * Lee el bloque <x-dc> (plantilla) y el <script type="text/x-dc"> (lógica) de cada pantalla
 * y los dibuja en el navegador, sin dependencias.
 *
 * Soporta: {{ruta.dotted}} en texto y atributos, <sc-for list as>, <sc-if value>,
 * eventos onClick / onChange / onKeyDown / onBlur / onMouseDown, setState y componentDidMount.
 */
(function () {
  'use strict';

  var EVENTS = { onclick: 'click', onchange: 'input', oninput: 'input', onkeydown: 'keydown', onkeyup: 'keyup', onblur: 'blur', onfocus: 'focus', onmousedown: 'mousedown', onmouseup: 'mouseup' };
  var BOOL = { disabled: 1, autofocus: 1, checked: 1, readonly: 1, hidden: 1, required: 1, selected: 1 };
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var WHOLE = /^\s*\{\{\s*([\s\S]+?)\s*\}\}\s*$/;
  var PART = /\{\{\s*([\s\S]+?)\s*\}\}/g;

  function lookup(expr, scope) {
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var q = /^(['"])(.*)\1$/.exec(expr);
    if (q) return q[2];
    var parts = expr.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function resolve(str, scope) {
    var m = WHOLE.exec(str);
    if (m) return lookup(m[1], scope);
    if (str.indexOf('{{') === -1) return str;
    return str.replace(PART, function (_, e) {
      var v = lookup(e, scope);
      return v == null || v === false ? '' : String(v);
    });
  }

  // Plantilla -> nodos virtuales
  function build(t, scope, out, inSvg) {
    if (t.nodeType === 3) {
      var txt = t.data.indexOf('{{') === -1 ? t.data : t.data.replace(PART, function (_, e) { var v = lookup(e, scope); return v == null || v === false ? '' : String(v); });
      out.push({ text: txt }); return;
    }
    if (t.nodeType !== 1) return;
    var tag = t.tagName.toLowerCase();
    var i;
    if (tag === 'sc-for') {
      var list = resolve(t.getAttribute('list') || '', scope) || [];
      var as = t.getAttribute('as') || 'item';
      for (var n = 0; n < list.length; n++) {
        var s = Object.create(scope);
        s[as] = list[n];
        for (i = 0; i < t.childNodes.length; i++) build(t.childNodes[i], s, out, inSvg);
      }
      return;
    }
    if (tag === 'sc-if') {
      if (resolve(t.getAttribute('value') || '', scope)) {
        for (i = 0; i < t.childNodes.length; i++) build(t.childNodes[i], scope, out, inSvg);
      }
      return;
    }
    var svg = inSvg || tag === 'svg';
    var attrs = {}, events = {};
    for (i = 0; i < t.attributes.length; i++) {
      var a = t.attributes[i];
      var name = a.name;
      if (name.indexOf('hint-') === 0) continue;
      var low = name.toLowerCase();
      var v = resolve(a.value, scope);
      if (EVENTS[low]) events[EVENTS[low]] = v;
      else attrs[name] = v;
    }
    var children = [];
    for (i = 0; i < t.childNodes.length; i++) build(t.childNodes[i], scope, children, svg);
    out.push({ tag: tag, svg: svg, attrs: attrs, events: events, children: children });
  }

  // Nodos virtuales -> DOM
  function setAttr(el, k, v) {
    var low = k.toLowerCase();
    if (low === 'autofocus') return;
    if (low === 'value' && 'value' in el) {
      var sv = v == null ? '' : String(v);
      if (el.value !== sv) el.value = sv;
      return;
    }
    if (low === 'maxlength') k = 'maxLength';
    if (low === 'inputmode') k = 'inputmode';
    if (v === false || v == null || (BOOL[low] && v === 'false')) {
      el.removeAttribute(k);
      if (BOOL[low] && low in el) el[low] = false;
      return;
    }
    if (v === true) v = BOOL[low] ? '' : 'true';
    if (typeof v === 'function' || typeof v === 'object') return;
    if (el.getAttribute(k) !== String(v)) el.setAttribute(k, String(v));
    if (low === 'disabled') el.disabled = true;
  }

  function bindEvents(el, events) {
    el._ev = events;
    el._bound = el._bound || {};
    Object.keys(events).forEach(function (type) {
      if (el._bound[type]) return;
      el._bound[type] = true;
      el.addEventListener(type, function (e) {
        var h = el._ev && el._ev[type];
        if (typeof h === 'function') h(e);
      });
    });
  }

  var toFocus = [];
  function create(v) {
    if ('text' in v) return document.createTextNode(v.text);
    var el = v.svg ? document.createElementNS(SVG_NS, v.tag) : document.createElement(v.tag);
    Object.keys(v.attrs).forEach(function (k) { setAttr(el, k, v.attrs[k]); });
    bindEvents(el, v.events);
    v.children.forEach(function (c) { el.appendChild(create(c)); });
    if ('autofocus' in v.attrs && v.attrs.autofocus !== false) toFocus.push(el);
    return el;
  }

  function patchNode(parent, dom, o, n) {
    if ('text' in n) {
      if ('text' in o) { if (dom.data !== n.text) dom.data = n.text; return; }
      parent.replaceChild(create(n), dom); return;
    }
    if ('text' in o || o.tag !== n.tag) { parent.replaceChild(create(n), dom); return; }
    Object.keys(o.attrs).forEach(function (k) { if (!(k in n.attrs)) dom.removeAttribute(k); });
    Object.keys(n.attrs).forEach(function (k) { setAttr(dom, k, n.attrs[k]); });
    bindEvents(dom, n.events);
    patchChildren(dom, o.children, n.children);
  }

  function patchChildren(el, oldV, newV) {
    var i;
    for (i = 0; i < newV.length; i++) {
      if (i >= oldV.length) el.appendChild(create(newV[i]));
      else patchNode(el, el.childNodes[i], oldV[i], newV[i]);
    }
    for (i = oldV.length - 1; i >= newV.length; i--) el.removeChild(el.childNodes[i]);
  }

  // Base de los componentes
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    if (p) Object.assign(this.state, p);
    if (this.__render) this.__schedule();
  };

  function boot() {
    var xdc = document.querySelector('x-dc');
    var code = document.querySelector('script[type="text/x-dc"]');
    if (!xdc || !code) return;

    var helmet = xdc.querySelector('helmet');
    if (helmet) {
      Array.prototype.slice.call(helmet.children).forEach(function (n) { document.head.appendChild(n); });
      helmet.parentNode.removeChild(helmet);
    }

    var props = {};
    try { props = JSON.parse(code.getAttribute('data-props') || '{}'); } catch (e) { props = {}; }
    var size = props.$preview || {};

    var tpl = document.createElement('div');
    while (xdc.firstChild) tpl.appendChild(xdc.firstChild);
    xdc.parentNode.removeChild(xdc);

    var mount = document.createElement('div');
    mount.id = 'dc-root';
    if (size.width) mount.style.width = size.width + 'px';
    if (size.height) mount.style.height = size.height + 'px';
    document.body.appendChild(mount);

    var Component = new Function('DCLogic', code.textContent + '\n;return Component;')(DCLogic);
    var comp = new Component({});
    if (!comp.state) comp.state = {};

    var prev = [];
    var queued = false;
    var first = true;
    comp.__render = function () {
      queued = false;
      var vals = comp.renderVals();
      var next = [];
      for (var i = 0; i < tpl.childNodes.length; i++) build(tpl.childNodes[i], vals, next, false);
      patchChildren(mount, prev, next);
      prev = next;
      var f = toFocus; toFocus = [];
      var embedded = window.self !== window.top;
      if (!(embedded && first)) f.forEach(function (el) { if (el.isConnected) el.focus({ preventScroll: embedded }); });
      first = false;
    };
    comp.__schedule = function () {
      if (queued) return;
      queued = true;
      Promise.resolve().then(comp.__render);
    };
    comp.__render();
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
