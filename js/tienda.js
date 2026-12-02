/* Carrito, pedidos y formularios — funciona en todas las páginas, sin servidor.
   Datos guardados en el navegador (localStorage). Configuración en js/config.js */
(function () {
  'use strict';
  var d = document;
  var CFG = window.TIENDA_CONFIG || {};
  var M = CFG.moneda || '$';
  var KEY = 'calzado_cristian_carrito_v1';
  var TALLAS = [36, 37, 38, 39, 40, 41, 42, 43, 44];

  var CATALOGO = {
    1: { nombre: 'Deportivo Running', precio: 45, img: 'assets/imagen-8.jpg' },
    2: { nombre: 'Urbano Casual', precio: 50, img: 'assets/imagen-9.jpg' },
    3: { nombre: 'Deportivo Clásico', precio: 55, img: 'assets/imagen-10.jpg' },
    4: { nombre: 'Training Sport', precio: 65, img: 'assets/imagen-11.jpg' },
    5: { nombre: 'Sneaker Moderno', precio: 48, img: 'assets/imagen-13.jpg' },
    6: { nombre: 'Deportivo Urbano', precio: 60, img: 'assets/imagen-12.jpg' }
  };

  /* ---------- utilidades ---------- */
  function money(n) { return M + (Math.round(n * 100) / 100).toFixed(2); }
  function leer() {
    try { var c = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(c) ? c : []; }
    catch (e) { return []; }
  }
  function guardar(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} pintar(); }
  function total(c) { return c.reduce(function (s, i) { return s + i.precio * i.qty; }, 0); }
  function cuenta(c) { return c.reduce(function (s, i) { return s + i.qty; }, 0); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function waLink(texto) { return 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(texto); }

  var avisoT;
  function aviso(txt) {
    var a = d.getElementById('avisoTienda');
    if (!a) { a = d.createElement('div'); a.id = 'avisoTienda'; a.className = 'aviso-tienda'; a.setAttribute('role', 'status'); d.body.appendChild(a); }
    a.textContent = txt; a.classList.add('on');
    clearTimeout(avisoT); avisoT = setTimeout(function () { a.classList.remove('on'); }, 2200);
  }

  /* ---------- carrito ---------- */
  function agregar(id, talla, precio) {
    var p = CATALOGO[id]; if (!p) return;
    var pr = typeof precio === 'number' && !isNaN(precio) ? precio : p.precio;
    var c = leer();
    var it = c.filter(function (i) { return i.id === id && i.talla === String(talla) && i.precio === pr; })[0];
    if (it) it.qty += 1; else c.push({ id: id, talla: String(talla), precio: pr, qty: 1 });
    guardar(c);
    aviso('✓ ' + p.nombre + ' (talla ' + talla + ') agregado al carrito');
  }
  function cambiarQty(idx, delta) {
    var c = leer(); if (!c[idx]) return;
    c[idx].qty += delta;
    if (c[idx].qty <= 0) c.splice(idx, 1);
    guardar(c);
  }
  function quitar(idx) { var c = leer(); c.splice(idx, 1); guardar(c); }
  function vaciar() { guardar([]); }

  function pintar() {
    var c = leer(), n = cuenta(c);
    [].forEach.call(d.querySelectorAll('[id^="contador"]'), function (el) { el.textContent = n; });
    var lista = d.getElementById('listaCarrito'), tot = d.getElementById('total');
    if (tot) tot.textContent = total(c).toFixed(2);
    var btnSig = d.getElementById('btnContinuarPedido'), btnVac = d.getElementById('btnVaciar');
    if (btnSig) btnSig.disabled = !c.length;
    if (btnVac) btnVac.style.display = c.length ? '' : 'none';
    if (!lista) return;
    if (!c.length) {
      lista.innerHTML = '<div class="carrito-vacio"><i class="bi bi-cart-x"></i>Tu carrito está vacío.</div>';
      return;
    }
    lista.innerHTML = c.map(function (i, idx) {
      var p = CATALOGO[i.id];
      return '<div class="item-carrito">' +
        '<img src="' + p.img + '" alt="' + esc(p.nombre) + '">' +
        '<div class="info"><div class="nombre">' + esc(p.nombre) + '</div>' +
        '<div class="sub">Talla ' + esc(i.talla) + ' · ' + money(i.precio) + ' c/u</div>' +
        '<div class="cantidad mt-2"><button type="button" data-qty="-1" data-idx="' + idx + '" aria-label="Restar uno"><i class="bi bi-dash-lg"></i></button>' +
        '<span>' + i.qty + '</span>' +
        '<button type="button" data-qty="1" data-idx="' + idx + '" aria-label="Sumar uno"><i class="bi bi-plus-lg"></i></button></div></div>' +
        '<div class="precio-linea">' + money(i.precio * i.qty) + '</div>' +
        '<button type="button" class="btn-quitar" data-quitar="' + idx + '" aria-label="Quitar del carrito"><i class="bi bi-trash3"></i></button>' +
        '</div>';
    }).join('');
  }

  /* ---------- ventanas (se crean en todas las páginas) ---------- */
  function crearModales() {
    if (d.getElementById('carritoModal')) return;
    var tallaOpts = TALLAS.map(function (t) { return '<option>' + t + '</option>'; }).join('');
    var html =
      '<div id="carritoModal" class="modal fade" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"><div class="modal-content">' +
      '<div class="modal-header"><h5 class="modal-title fw-bold"><i class="bi bi-cart3"></i> Mi carrito de compras</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>' +
      '<div class="modal-body"><div id="listaCarrito"></div><div class="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">' +
      '<button type="button" id="btnVaciar" class="btn btn-sm btn-outline-danger"><i class="bi bi-trash3"></i> Vaciar carrito</button>' +
      '<h5 class="mb-0 ms-auto">Total: ' + esc(M) + '<span id="total">0.00</span></h5></div></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Seguir comprando</button>' +
      '<button type="button" id="btnContinuarPedido" class="btn btn-lime">Continuar con el pedido <i class="bi bi-arrow-right"></i></button></div></div></div></div>' +

      '<div id="pagoModal" class="modal fade" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><div class="modal-content">' +
      '<form id="formPedido" novalidate><div class="modal-header"><h5 class="modal-title fw-bold"><i class="bi bi-bag-check"></i> Datos del pedido</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>' +
      '<div class="modal-body">' +
      '<div class="mb-3"><label class="form-label" for="p-nombre">Nombre completo</label><input class="form-control" id="p-nombre" name="nombre" required autocomplete="name"><div class="invalid-feedback">Escribe tu nombre.</div></div>' +
      '<div class="mb-3"><label class="form-label" for="p-correo">Correo electrónico</label><input class="form-control" type="email" id="p-correo" name="correo" required autocomplete="email"><div class="invalid-feedback">Escribe un correo válido.</div></div>' +
      '<div class="mb-3"><label class="form-label" for="p-tel">Teléfono</label><input class="form-control" type="tel" id="p-tel" name="telefono" required minlength="7" autocomplete="tel"><div class="invalid-feedback">Escribe tu teléfono.</div></div>' +
      '<div class="mb-3"><label class="form-label" for="p-ciudad">Ciudad</label><input class="form-control" id="p-ciudad" name="ciudad" required autocomplete="address-level2"><div class="invalid-feedback">Escribe tu ciudad.</div></div>' +
      '<div class="mb-3"><label class="form-label" for="p-dir">Dirección de entrega</label><textarea class="form-control" id="p-dir" name="direccion" rows="2" required></textarea><div class="invalid-feedback">Escribe la dirección de entrega.</div></div>' +
      '<div class="mb-3"><label class="form-label" for="p-metodo">Método de pago</label><select class="form-select" id="p-metodo" name="metodo" required><option value="">Seleccionar</option><option>Efectivo contra entrega</option><option>Transferencia bancaria</option><option>Tarjeta (coordinación externa)</option></select><div class="invalid-feedback">Elige un método de pago.</div></div>' +
      '<div class="small text-secondary">No se realizan cobros en línea ni se piden datos de tarjeta; el pago se coordina contigo.</div></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="btnVolverCarrito"><i class="bi bi-arrow-left"></i> Volver al carrito</button><button type="submit" class="btn btn-lime">Confirmar pedido</button></div></form></div></div></div>' +

      '<div id="confirmacionModal" class="modal fade" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content text-center p-4">' +
      '<div style="font-size:3.5rem;color:#baff29"><i class="bi bi-check-circle-fill"></i></div><h3 class="fw-bold h4">¡Pedido registrado!</h3><p id="mensajeConfirmacion" class="text-secondary"></p>' +
      '<div class="d-grid gap-2"><a id="btnEnviarWA" class="btn btn-success" target="_blank" rel="noopener" style="display:none"><i class="bi bi-whatsapp"></i> Enviar pedido por WhatsApp</a>' +
      '<button type="button" class="btn btn-lime" data-bs-dismiss="modal">Aceptar</button></div></div></div></div>' +

      '<div id="tallaModal" class="modal fade" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-sm modal-dialog-centered"><div class="modal-content">' +
      '<div class="modal-header"><h5 class="modal-title fw-bold" id="tallaTitulo">Elige tu talla</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>' +
      '<div class="modal-body"><label class="form-label" for="tallaSelect">Talla</label><select id="tallaSelect" class="form-select">' + tallaOpts + '</select></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button type="button" id="btnTallaOk" class="btn btn-lime"><i class="bi bi-cart-plus"></i> Agregar</button></div></div></div></div>';
    var w = d.createElement('div'); w.innerHTML = html;
    while (w.firstChild) d.body.appendChild(w.firstChild);
  }

  function modal(id) { return window.bootstrap.Modal.getOrCreateInstance(d.getElementById(id)); }
  function mostrarTras(ocultar, mostrar) {
    var el = d.getElementById(ocultar);
    if (!el.classList.contains('show')) { modal(mostrar).show(); return; }
    el.addEventListener('hidden.bs.modal', function once() { el.removeEventListener('hidden.bs.modal', once); modal(mostrar).show(); });
    modal(ocultar).hide();
  }

  /* ---------- pedido ---------- */
  function textoPedido(c, f) {
    var l = ['*Nuevo pedido - ' + (CFG.nombre || 'Tienda') + '*', ''];
    c.forEach(function (i) { l.push('• ' + i.qty + ' x ' + CATALOGO[i.id].nombre + ' (talla ' + i.talla + ') - ' + money(i.precio * i.qty)); });
    l.push('', '*Total: ' + money(total(c)) + '*', '',
      'Nombre: ' + f.nombre, 'Correo: ' + f.correo, 'Teléfono: ' + f.telefono,
      'Ciudad: ' + f.ciudad, 'Dirección: ' + f.direccion, 'Pago: ' + f.metodo);
    return l.join('\n');
  }
  function enviarPedido(e) {
    e.preventDefault();
    var form = e.target;
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
    var c = leer(); if (!c.length) { aviso('Tu carrito está vacío'); return; }
    var f = {}; Array.from(new FormData(form).entries()).forEach(function (p) { f[p[0]] = String(p[1]).trim(); });
    var texto = textoPedido(c, f);
    try {
      var hist = JSON.parse(localStorage.getItem('calzado_cristian_pedidos') || '[]');
      hist.push({ fecha: new Date().toISOString(), datos: f, items: c, total: total(c) });
      localStorage.setItem('calzado_cristian_pedidos', JSON.stringify(hist));
    } catch (err) {}
    var msg = d.getElementById('mensajeConfirmacion'), wa = d.getElementById('btnEnviarWA');
    if (CFG.whatsapp) {
      wa.href = waLink(texto); wa.style.display = '';
      msg.textContent = 'Gracias, ' + f.nombre + '. Envía tu pedido por WhatsApp para que lo confirmemos contigo.';
    } else {
      wa.style.display = 'none';
      msg.textContent = 'Gracias, ' + f.nombre + '. Hemos registrado tu pedido por ' + money(total(c)) + '. Nos pondremos en contacto contigo.';
    }
    vaciar(); form.reset(); form.classList.remove('was-validated');
    mostrarTras('pagoModal', 'confirmacionModal');
  }

  /* ---------- contacto ---------- */
  function enviarContacto(e) {
    e.preventDefault();
    var form = e.target, out = d.getElementById('respuesta');
    if (!form.checkValidity()) { form.classList.add('was-validated'); form.reportValidity(); return; }
    var f = {}; Array.from(new FormData(form).entries()).forEach(function (p) { f[p[0]] = String(p[1]).trim(); });
    var txt = '*Mensaje desde la web*\nNombre: ' + f.nombre + '\nCorreo: ' + f.correo + '\nTeléfono: ' + (f.telefono || '-') + '\nAsunto: ' + f.asunto + '\n\n' + f.mensaje;
    var url = CFG.whatsapp ? waLink(txt) : (CFG.correo ? 'mailto:' + CFG.correo + '?subject=' + encodeURIComponent(f.asunto) + '&body=' + encodeURIComponent(txt) : '');
    out.innerHTML = '';
    var al = d.createElement('div'); al.className = 'alert alert-success';
    al.setAttribute('role', 'status');
    al.textContent = '¡Gracias, ' + f.nombre + '! Tu mensaje fue registrado.' + (url ? ' Se abrirá ' + (CFG.whatsapp ? 'WhatsApp' : 'tu correo') + ' para enviarlo.' : '');
    out.appendChild(al);
    try {
      var h = JSON.parse(localStorage.getItem('calzado_cristian_mensajes') || '[]');
      h.push({ fecha: new Date().toISOString(), datos: f }); localStorage.setItem('calzado_cristian_mensajes', JSON.stringify(h));
    } catch (err) {}
    form.reset(); form.classList.remove('was-validated');
    if (url) window.open(url, '_blank', 'noopener');
  }

  /* ---------- datos de contacto, redes y WhatsApp flotante ---------- */
  function datosContacto() {
    [].forEach.call(d.querySelectorAll('[data-cfg]'), function (el) {
      var k = el.getAttribute('data-cfg'), v = CFG[k];
      if (!v) return;
      if (k === 'correo') { el.innerHTML = '<a class="enlace" href="mailto:' + esc(v) + '">' + esc(v) + '</a>'; }
      else if (k === 'telefono') { el.innerHTML = '<a class="enlace" href="tel:' + esc(String(v).replace(/[^\d+]/g, '')) + '">' + esc(v) + '</a>'; }
      else el.textContent = v;
    });
    var redes = [['instagram', 'bi-instagram', 'Instagram'], ['facebook', 'bi-facebook', 'Facebook'], ['tiktok', 'bi-tiktok', 'TikTok']];
    [].forEach.call(d.querySelectorAll('[data-redes]'), function (box) {
      var h = '';
      redes.forEach(function (r) { if (CFG[r[0]]) h += '<a href="' + esc(CFG[r[0]]) + '" target="_blank" rel="noopener" aria-label="' + r[2] + '"><i class="bi ' + r[1] + '"></i></a>'; });
      if (CFG.whatsapp) h += '<a href="' + waLink('Hola, quisiera información sobre sus zapatos.') + '" target="_blank" rel="noopener" aria-label="WhatsApp"><i class="bi bi-whatsapp"></i></a>';
      box.innerHTML = h;
    });
    if (CFG.whatsapp && !d.querySelector('.whatsapp-flotante')) {
      var a = d.createElement('a'); a.className = 'whatsapp-flotante'; a.target = '_blank'; a.rel = 'noopener';
      a.href = waLink('Hola, quisiera información sobre sus zapatos.'); a.setAttribute('aria-label', 'Escríbenos por WhatsApp');
      a.innerHTML = '<i class="bi bi-whatsapp"></i>'; d.body.appendChild(a);
    }
  }

  /* ---------- filtros en Productos ---------- */
  function filtros() {
    var cards = [].slice.call(d.querySelectorAll('.product-card'));
    var fila = cards.length ? cards[0].closest('.row') : null;
    if (!fila || !d.querySelector('[data-producto]')) return;
    var bar = d.createElement('div'); bar.className = 'filtros'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Filtrar productos');
    [['todos', 'Todos'], ['hombre', 'Hombre'], ['mujer', 'Mujer']].forEach(function (f, i) {
      var b = d.createElement('button'); b.type = 'button'; b.textContent = f[1]; b.setAttribute('data-filtro', f[0]);
      if (!i) b.className = 'activo'; bar.appendChild(b);
    });
    fila.parentNode.insertBefore(bar, fila);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filtro]'); if (!b) return;
      [].forEach.call(bar.children, function (x) { x.classList.toggle('activo', x === b); });
      var f = b.getAttribute('data-filtro');
      cards.forEach(function (c) {
        var t = (c.querySelector('.badge') || {}).textContent || '';
        var ok = f === 'todos' || (f === 'hombre' ? /hombre|unisex/i.test(t) : /mujer|unisex/i.test(t));
        c.parentElement.style.display = ok ? '' : 'none';
      });
    });
  }

  /* ---------- eventos ---------- */
  var pendiente = null; // {id, precio} esperando talla
  function pedirTalla(id, precio) {
    pendiente = { id: id, precio: precio };
    d.getElementById('tallaTitulo').textContent = CATALOGO[id].nombre + ' — elige tu talla';
    modal('tallaModal').show();
  }

  function iniciar() {
    crearModales();
    pintar(); datosContacto(); filtros();

    d.addEventListener('click', function (e) {
      var t = e.target;
      var b = t.closest && t.closest('[data-producto]');
      if (b) { // botón "Agregar al carrito" de Productos
        var id = +b.getAttribute('data-producto');
        var sel = d.getElementById('talla-' + id);
        agregar(id, sel ? sel.value : 40);
        return;
      }
      b = t.closest && t.closest('[data-agregar]');
      if (b) { // botones "Comprar" de Inicio y Ofertas
        e.preventDefault();
        var p = parseFloat(b.getAttribute('data-precio'));
        pedirTalla(+b.getAttribute('data-agregar'), isNaN(p) ? undefined : p);
        return;
      }
      b = t.closest && t.closest('[data-qty]');
      if (b) { cambiarQty(+b.getAttribute('data-idx'), +b.getAttribute('data-qty')); return; }
      b = t.closest && t.closest('[data-quitar]');
      if (b) { quitar(+b.getAttribute('data-quitar')); return; }
      if (t.closest && t.closest('#btnVaciar')) { if (confirm('¿Vaciar todo el carrito?')) vaciar(); return; }
      if (t.closest && t.closest('#btnContinuarPedido')) { if (leer().length) mostrarTras('carritoModal', 'pagoModal'); return; }
      if (t.closest && t.closest('#btnVolverCarrito')) { mostrarTras('pagoModal', 'carritoModal'); return; }
      if (t.closest && t.closest('#btnTallaOk') && pendiente) {
        agregar(pendiente.id, d.getElementById('tallaSelect').value, pendiente.precio);
        pendiente = null; modal('tallaModal').hide();
      }
    });

    d.getElementById('formPedido').addEventListener('submit', enviarPedido);
    var fc = d.getElementById('formContacto'); if (fc) { fc.noValidate = true; fc.addEventListener('submit', enviarContacto); }
    window.addEventListener('storage', pintar); // sincroniza entre pestañas
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
