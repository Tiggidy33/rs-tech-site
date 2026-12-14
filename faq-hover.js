// FAQ: each question opens when a mouse hovers over it and closes when the mouse leaves.
// Clicking a question "pins" it open (click again to close). Touch and keyboard work as normal.
(function () {
  var items = document.querySelectorAll('.faq-item');

  items.forEach(function (item) {
    var summary = item.querySelector('summary');
    var pinned = item.hasAttribute('open');

    summary.addEventListener('click', function (e) {
      e.preventDefault();
      pinned = !pinned;
      item.open = pinned;
    });

    item.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') item.open = true;
    });
    item.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse' && !pinned) item.open = false;
    });
  });
})();
