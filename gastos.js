/* Modelo y utilidades compartidas. Los datos viven dentro de cada tarjeta de Trello
   (pluginData, card/shared). Trello permite 4096 caracteres por tarjeta, por eso
   cada gasto se guarda como una lista compacta. */
var G = (function () {
  var CLAVE = 'g', LIMITE = 4000;
  var CARGO = { C: 'Comprador', V: 'Vendedor', E: 'Escribanía' };
  var MON = ['$', 'USD'];

  function abrir(a) { return { id: a[0], fecha: '20' + a[1].slice(0, 2) + '-' + a[1].slice(2, 4) + '-' + a[1].slice(4), concepto: a[2], importe: a[3], moneda: a[4], cargo: a[5], cobrado: !!a[6], nota: a[7] || '', quien: a[8] || '' }; }
  function cerrar(g) { return [g.id, g.fecha.slice(2).replace(/-/g, ''), g.concepto, g.importe, g.moneda, g.cargo, g.cobrado ? 1 : 0, g.nota || '', g.quien || '']; }

  function leer(t, tarjeta) {
    return t.get(tarjeta || 'card', 'shared', CLAVE, []).then(function (l) { return (l || []).map(abrir); });
  }
  // Relee justo antes de escribir, para no pisar lo que acaba de cargar otra persona.
  function cambiar(t, fn) {
    return leer(t).then(function (l) {
      var datos = fn(l).sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; }).map(cerrar);
      if (JSON.stringify(datos).length > LIMITE) throw new Error('LLENO');
      return t.set('card', 'shared', CLAVE, datos);
    });
  }
  // "119.000" = 119000 · "50.400,00" = 50400 · "1756,5" = 1756.5
  function numero(s) {
    s = String(s).replace(/[$\s]|USD/gi, '');
    if (s.indexOf(',') >= 0) {
      if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(s)) return NaN;
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN;
  }
  function plano(n) { return n.toLocaleString('es-AR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function plata(n, m) { return MON[m] + ' ' + plano(n); }
  function dia(f) { return f.split('-').reverse().join('/'); }
  function pendiente(g) { return g.cargo !== 'E' && !g.cobrado; }
  function sumar(l, filtro) {
    var s = [0, 0];
    l.forEach(function (g) { if (!filtro || filtro(g)) s[g.moneda] += Math.round(g.importe * 100); });
    return [s[0] / 100, s[1] / 100];
  }
  // Pesos y dólares nunca se mezclan ni se convierten.
  function texto(s) {
    var p = [];
    if (s[0] || !s[1]) p.push(plata(s[0], 0));
    if (s[1]) p.push(plata(s[1], 1));
    return p.join(' + ');
  }
  function el(tag, props, hijos) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); });
    (hijos || []).forEach(function (h) { e.append(h); });
    return e;
  }
  function tema(t) {
    var c = t.getContext && t.getContext();
    if (c && c.theme) document.documentElement.setAttribute('data-color-mode', c.theme);
  }
  return { CARGO: CARGO, MON: MON, leer: leer, cambiar: cambiar, numero: numero, plano: plano, plata: plata, dia: dia, pendiente: pendiente, sumar: sumar, texto: texto, el: el, tema: tema };
})();
