// Services page dropdowns: each service opens on hover (mouse), or on click / tap / Enter.
// A click "pins" it open so it stays open after the pointer leaves; clicking again closes it.
(function () {
  var items = document.querySelectorAll('.service-drop');
  if (!items.length) return;
  items.forEach(function (item) {
    var btn = item.querySelector('.service-toggle');
    var pinned = false;

    function set(open) {
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    btn.addEventListener('click', function () {
      pinned = !pinned;
      set(pinned);
    });

    // Hover only for a real mouse; touch screens use the tap (click) above.
    item.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') set(true); });
    item.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !pinned) set(false); });
  });

  // Opening a link like services.html#security shows that service already open.
  var target = location.hash && document.getElementById(location.hash.slice(1));
  if (target && target.classList.contains('service-drop')) {
    target.querySelector('.service-toggle').click();
  }
})();
