// Data Readiness Review form (assessment.html).
// Same spam protection as ticket-form.js: optional Cloudflare Turnstile,
// a hidden honeypot field, and a minimum time on the page before submitting.
(function () {
  // Use the same public Turnstile site key as ticket-form.js once it is set.
  var TURNSTILE_SITE_KEY = '0x4AAAAAAA_REPLACE_WITH_SITE_KEY';
  var API_URL = 'https://rs-tech-api.vercel.app/api/assessment';
  var MIN_FILL_MS = 8000;

  var form = document.getElementById('assessmentForm');
  if (!form) return;

  var status = document.getElementById('assessmentStatus');
  var submitButton = form.querySelector('button[type="submit"]');
  var openedAt = Date.now();
  var turnstileOn = TURNSTILE_SITE_KEY && TURNSTILE_SITE_KEY.indexOf('REPLACE') === -1;
  var widgetId = null;
  var token = '';

  var trap = document.createElement('div');
  trap.setAttribute('aria-hidden', 'true');
  trap.style.cssText = 'position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden;';
  trap.innerHTML = '<label for="a-website">Leave this field empty</label>' +
    '<input id="a-website" type="text" name="website" tabindex="-1" autocomplete="off">';
  form.appendChild(trap);

  var box = document.createElement('div');
  box.id = 'assessmentHumanCheck';
  box.className = 'human-check';
  submitButton.parentNode.insertBefore(box, submitButton);

  if (turnstileOn) {
    submitButton.disabled = true;
    window.rsAssessTurnstileLoaded = function () {
      widgetId = window.turnstile.render('#assessmentHumanCheck', {
        sitekey: TURNSTILE_SITE_KEY,
        action: 'assessment',
        theme: 'light',
        callback: function (t) { token = t; submitButton.disabled = false; status.textContent = ''; },
        'expired-callback': function () { token = ''; submitButton.disabled = true; },
        'error-callback': function () {
          token = ''; submitButton.disabled = true;
          status.textContent = 'The security check could not load. Refresh the page, or email contact@randstechnology.tech.';
        }
      });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=rsAssessTurnstileLoaded&render=explicit';
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
  }

  function resetCheck() {
    token = '';
    if (turnstileOn && window.turnstile && widgetId !== null) {
      window.turnstile.reset(widgetId);
      submitButton.disabled = true;
    } else {
      submitButton.disabled = false;
    }
  }

  function checked(name) {
    return Array.prototype.map.call(
      form.querySelectorAll('input[name="' + name + '"]:checked'),
      function (el) { return el.value; }
    );
  }

  // Returns the first problem found, and marks it for the user.
  function validate() {
    form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
    var fields = [
      ['a-name', 'your name'],
      ['a-institution', 'your institution'],
      ['a-email', 'your work email']
    ];
    for (var i = 0; i < fields.length; i++) {
      var el = document.getElementById(fields[i][0]);
      if (!el.value.trim() || (el.type === 'email' && !el.checkValidity())) {
        el.classList.add('is-invalid');
        el.focus();
        return 'Please enter ' + fields[i][1] + '.';
      }
    }
    var groups = form.querySelectorAll('fieldset[data-required="true"]');
    for (var g = 0; g < groups.length; g++) {
      if (!groups[g].querySelector('input:checked')) {
        groups[g].classList.add('is-invalid');
        groups[g].querySelector('input').focus();
        var num = groups[g].querySelector('legend').textContent.split('.')[0];
        return 'Please answer question ' + num + '.';
      }
    }
    return '';
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();

    var problem = validate();
    if (problem) { status.textContent = problem; return; }
    if (turnstileOn && !token) {
      status.textContent = 'Please complete the security check above the button.';
      return;
    }
    if (Date.now() - openedAt < MIN_FILL_MS) {
      status.textContent = 'Please take a moment to review your answers, then send again.';
      return;
    }

    var fd = new FormData(form);
    var payload = {
      name: fd.get('name'),
      institution: fd.get('institution'),
      role: fd.get('role'),
      email: fd.get('email'),
      systems: checked('systems'),
      mismatches: checked('mismatches'),
      manualReports: checked('manualReports'),
      firstAutomation: fd.get('firstAutomation'),
      signOff: checked('signOff'),
      sensitivity: fd.get('sensitivity'),
      shareMethod: fd.get('shareMethod'),
      timing: fd.get('timing'),
      notes: fd.get('notes'),
      website: fd.get('website'),
      elapsedMs: Date.now() - openedAt,
      turnstileToken: token
    };

    try {
      submitButton.disabled = true;
      status.textContent = 'Sending your answers...';
      var response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      var result = {};
      try { result = await response.json(); } catch (e) { /* non-JSON error page */ }

      if (response.ok) {
        status.textContent = result.message ||
          "Thanks. Tyson will read your answers himself and reply within two business days with next steps and whether the review is a good fit.";
        form.reset();
        openedAt = Date.now();
        resetCheck();
        return;
      }
      status.textContent = result.message || 'We could not send your answers right now. Please email contact@randstechnology.tech.';
      resetCheck();
    } catch (error) {
      console.error(error);
      status.textContent = 'We could not send your answers right now. Please email contact@randstechnology.tech.';
      resetCheck();
    }
  });
})();
