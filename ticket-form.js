// Shared support-ticket form logic for helpdesk.html and contact.html.
// Spam protection:
//   1. Cloudflare Turnstile human check (token is verified again on the server).
//   2. A hidden "website" field that real people never see or fill in (honeypot).
//   3. The time the form was opened, so instant bot submissions can be rejected.
(function () {
  // Paste the Turnstile *site key* (public) here. The secret key goes only in Vercel.
  var TURNSTILE_SITE_KEY = '0x4AAAAAAA_REPLACE_WITH_SITE_KEY';
  var API_URL = 'https://rs-tech-api.vercel.app/api/ticket';
  var MIN_FILL_MS = 4000;

  var form = document.getElementById('ticketForm');
  if (!form) return;

  var status = document.getElementById('ticketStatus');
  var submitButton = form.querySelector('button[type="submit"]');
  var openedAt = Date.now();
  var turnstileOn = TURNSTILE_SITE_KEY && TURNSTILE_SITE_KEY.indexOf('REPLACE') === -1;
  var widgetId = null;
  var token = '';

  // Honeypot: positioned off-screen, hidden from screen readers and skipped by keyboard.
  var trap = document.createElement('div');
  trap.setAttribute('aria-hidden', 'true');
  trap.style.cssText = 'position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden;';
  trap.innerHTML = '<label for="website">Leave this field empty</label>' +
    '<input id="website" type="text" name="website" tabindex="-1" autocomplete="off">';
  form.appendChild(trap);

  // Human check box, shown just above the submit button.
  var box = document.createElement('div');
  box.id = 'humanCheck';
  box.className = 'human-check';
  submitButton.parentNode.insertBefore(box, submitButton);

  function setReady(ready) {
    submitButton.disabled = !ready;
  }

  if (turnstileOn) {
    setReady(false);
    window.rsTurnstileLoaded = function () {
      widgetId = window.turnstile.render('#humanCheck', {
        sitekey: TURNSTILE_SITE_KEY,
        action: 'ticket',
        theme: 'light',
        callback: function (t) { token = t; setReady(true); status.textContent = ''; },
        'expired-callback': function () { token = ''; setReady(false); },
        'error-callback': function () {
          token = ''; setReady(false);
          status.textContent = 'The security check could not load. Refresh the page, or call or email us directly.';
        }
      });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=rsTurnstileLoaded&render=explicit';
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
  }

  function resetCheck() {
    token = '';
    if (turnstileOn && window.turnstile && widgetId !== null) {
      window.turnstile.reset(widgetId);
      setReady(false);
    } else {
      setReady(true);
    }
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    var fd = new FormData(form);

    if (turnstileOn && !token) {
      status.textContent = 'Please complete the security check above the Submit button.';
      return;
    }
    if (Date.now() - openedAt < MIN_FILL_MS) {
      status.textContent = 'Please take a moment to review your request, then submit again.';
      return;
    }

    var payload = {
      name: fd.get('name'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      device: fd.get('device'),
      priority: fd.get('priority'),
      category: fd.get('category'),
      notes: fd.get('notes'),
      website: fd.get('website'),
      elapsedMs: Date.now() - openedAt,
      turnstileToken: token
    };

    try {
      submitButton.disabled = true;
      status.textContent = 'Sending your request...';

      var response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      var result = {};
      try { result = await response.json(); } catch (e) { /* non-JSON error page */ }

      if (response.ok) {
        status.textContent = result.message || 'Your request was submitted successfully. We will follow up within 24 hours.';
        form.reset();
        openedAt = Date.now();
        resetCheck();
        return;
      }
      status.textContent = result.message || 'We could not submit the request right now. Please call or email us directly.';
      resetCheck(); // Turnstile tokens are single-use
    } catch (error) {
      console.error(error);
      status.textContent = 'We could not submit the request right now. Please call or email us directly.';
      resetCheck();
    }
  });
})();
