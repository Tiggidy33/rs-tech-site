// Site-wide view-only protections for the public pages of randstechnology.tech.
// - Refuses to run inside another site's frame (clickjacking).
// - No right-click menu, dragging, or copying page text (links, form fields and the Ticket/contact forms still work normally).
// - Blocks the Save, Print, View Source and developer-tools keyboard shortcuts.
// Form fields keep normal typing, copy and paste so visitors can still fill in forms.
(function () {
  // Clickjacking: if the page is loaded inside someone else's frame, break out or hide it.
  // Browsers often block the redirect silently, so the page always hides itself first.
  if (window.top !== window.self) {
    document.documentElement.style.display = 'none';
    try { window.top.location = window.self.location.href; } catch (e) { /* stays hidden */ }
    return;
  }

  var EDITABLE = 'input, textarea, select, [contenteditable="true"]';
  function inEditable(t) { return t && t.closest && t.closest(EDITABLE); }

  // Right-click: allowed on links (so "copy email address" still works) and form fields only.
  document.addEventListener('contextmenu', function (e) {
    if (!(e.target.closest && e.target.closest('a, ' + EDITABLE))) e.preventDefault();
  });

  // Dragging images or text out of the page.
  document.addEventListener('dragstart', function (e) {
    if (!inEditable(e.target)) e.preventDefault();
  });

  // Copying or cutting page text (form fields still work).
  ['copy', 'cut'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (!inEditable(e.target)) e.preventDefault();
    });
  });

  // Selecting page text with the mouse or Ctrl+A.
  document.addEventListener('selectstart', function (e) {
    if (!inEditable(e.target)) e.preventDefault();
  });

  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    var blocked =
      k === 'f12' ||
      (mod && ['s', 'p', 'u'].indexOf(k) !== -1) ||                 // save, print, view source
      (mod && e.shiftKey && ['i', 'j', 'c'].indexOf(k) !== -1) ||   // developer tools
      (mod && e.altKey && ['i', 'j', 'c', 'u'].indexOf(k) !== -1) || // developer tools (Mac)
      (mod && k === 'a' && !inEditable(e.target));                   // select all (outside form fields)
    if (blocked) e.preventDefault();
  });
})();
