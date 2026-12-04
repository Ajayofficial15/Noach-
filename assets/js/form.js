/**
 * NOACH Transport Services — Dual Form Controller & Live Email Dispatcher
 *
 * Configured with live Formspree endpoint: https://formspree.io/f/xbggzloq
 * Handles:
 * 1. Contact Us Form (#contact-form in slide-in right drawer)
 * 2. Request a Vehicle Form (#vehicle-request-form)
 * 3. Client-side field validations, interactive chips, and date restrictions
 * 4. Submission loading states, duplicate prevention, and success modals
 */

// ============================================================================
// EMAIL & DATABASE CONFIGURATION (FORMSPREE + SUPABASE)
// Live Formspree Endpoint: https://formspree.io/f/xbggzloq
// ============================================================================
const FORMSPREE_CONFIG = {
  endpoint: 'https://formspree.io/f/xbggzloq',
  notificationEmail: 'noach.transportservice@gmail.com'
};

const SUPABASE_CONFIG = {
  url: 'https://oxeayhorrcodipbuilky.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im94ZWF5aG9ycmNvZGlwYnVpbGt5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM2NzQxMzQsImV4cCI6MjEwOTI1MDEzNH0.YKX9yggRrW1h7EAaGyEhEyFbfgaAHJ5mSmtaEyQucf0'
};

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================================================
  // MODAL UTILITIES
  // ==========================================================================
  function showSuccessModal(title, message, subtext) {
    const modal = document.getElementById('success-modal');
    const titleEl = document.getElementById('modal-title-text');
    const msgEl = document.getElementById('modal-message-text');
    const subtextEl = document.getElementById('modal-subtext');

    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = `"${message}"`;
    if (subtextEl) subtextEl.textContent = subtext;
    if (modal) modal.classList.add('open');
  }

  function hideSuccessModal() {
    const modal = document.getElementById('success-modal');
    if (modal) modal.classList.remove('open');
  }

  document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.addEventListener('click', hideSuccessModal);
  });

  const successModal = document.getElementById('success-modal');
  if (successModal) {
    successModal.addEventListener('click', (e) => {
      if (e.target === successModal) hideSuccessModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideSuccessModal();
  });

  // ==========================================================================
  // HELPER: FIELD ERROR DISPLAY
  // ==========================================================================
  function showFieldError(input, message) {
    input.classList.add('invalid');
    const group = input.closest('.form-group');
    if (group) {
      const errEl = group.querySelector('.form-error-msg');
      if (errEl) {
        errEl.textContent = message;
        errEl.classList.add('visible');
      }
    }
  }

  function clearFieldError(input) {
    input.classList.remove('invalid');
    const group = input.closest('.form-group');
    if (group) {
      const errEl = group.querySelector('.form-error-msg');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.remove('visible');
      }
    }
  }

  // Helper: Post form data to Formspree endpoint
  async function postFormspreeData(payload) {
    try {
      const response = await fetch(FORMSPREE_CONFIG.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      return { ok: response.ok, status: response.status, data };
    } catch (err) {
      console.warn('Formspree dispatch error:', err);
      return { ok: false, error: err };
    }
  }


  // ==========================================================================
  // 1. CONTACT US FORM CONTROLLER (SLIDE-IN RIGHT DRAWER)
  // ==========================================================================
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {

    function validateContactField(input) {
      const id = input.id;
      const value = input.value.trim();
      let isValid = true;
      let errorMsg = '';

      switch (id) {
        case 'contact-name':
          if (!value) {
            isValid = false;
            errorMsg = 'Please enter your full name.';
          } else if (value.length < 2) {
            isValid = false;
            errorMsg = 'Name must be at least 2 characters long.';
          }
          break;

        case 'contact-phone':
          if (!value) {
            isValid = false;
            errorMsg = 'Please provide a contact phone number.';
          } else {
            const digits = value.replace(/\D/g, '');
            if (digits.length < 7 || digits.length > 15) {
              isValid = false;
              errorMsg = 'Please enter a valid phone number (at least 7 digits).';
            }
          }
          break;

        case 'contact-email':
          // Email is optional (no *). If entered, validate format
          if (value) {
            const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRe.test(value)) {
              isValid = false;
              errorMsg = 'Please enter a valid email address.';
            }
          }
          break;

        default:
          break;
      }

      if (!isValid) {
        showDrawerFieldError(input, errorMsg);
      } else {
        clearDrawerFieldError(input);
      }

      return isValid;
    }

    function showDrawerFieldError(input, message) {
      input.classList.add('invalid');
      const group = input.closest('.drawer-field-group') || input.closest('.form-group');
      if (group) {
        const errEl = group.querySelector('.drawer-error-msg') || group.querySelector('.form-error-msg');
        if (errEl) {
          errEl.textContent = message;
          errEl.classList.add('visible');
        }
      }
    }

    function clearDrawerFieldError(input) {
      input.classList.remove('invalid');
      const group = input.closest('.drawer-field-group') || input.closest('.form-group');
      if (group) {
        const errEl = group.querySelector('.drawer-error-msg') || group.querySelector('.form-error-msg');
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.remove('visible');
        }
      }
    }

    // Real-time listener for contact inputs
    ['contact-name', 'contact-phone', 'contact-email'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('blur', () => validateContactField(el));
        el.addEventListener('input', () => {
          if (el.classList.contains('invalid')) validateContactField(el);
        });
      }
    });

    // Form submission
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const requiredIds = ['contact-name', 'contact-phone'];
      let hasErrors = false;
      let firstInvalid = null;

      requiredIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateContactField(el)) {
          hasErrors = true;
          if (!firstInvalid) firstInvalid = el;
        }
      });

      // Validate email only if user entered something
      const emailEl = document.getElementById('contact-email');
      if (emailEl && emailEl.value.trim() && !validateContactField(emailEl)) {
        hasErrors = true;
        if (!firstInvalid) firstInvalid = emailEl;
      }

      if (hasErrors) {
        if (firstInvalid) {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
          firstInvalid.focus();
        }
        return;
      }

      const submitBtn = document.getElementById('submit-contact-btn');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '<span>Submit</span>';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <svg class="spinner" style="width:20px;height:20px;animation:spin 1s linear infinite;" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25"></circle>
            <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" stroke-width="3"></path>
          </svg>
          <span>Submitting...</span>
        `;
      }

      const nameVal = document.getElementById('contact-name').value.trim();
      const phoneVal = document.getElementById('contact-phone').value.trim();
      const companyVal = document.getElementById('contact-company') ? document.getElementById('contact-company').value.trim() : '';
      const emailVal = document.getElementById('contact-email') ? document.getElementById('contact-email').value.trim() : '';

      const payload = {
        _subject: `New Contact Inquiry from ${nameVal} - NOACH Transport`,
        'Form Type': 'Contact Us (Quick Drawer)',
        'Customer Name': nameVal,
        'Phone Number': phoneVal,
        'Company Name': companyVal || 'Not specified',
        'Email Address': emailVal || 'Not specified',
        'Submission Time': new Date().toLocaleString()
      };

      if (emailVal) {
        payload._replyto = emailVal;
      }

      try {
        // Dispatch to Formspree endpoint (sending to ajaygudavalli24@gmail.com)
        const dispatchResult = await postFormspreeData(payload);

        if (!dispatchResult.ok) {
          const errMsg = (dispatchResult.data && dispatchResult.data.error) ? dispatchResult.data.error : 'There was a problem submitting your message to Formspree. Please check your form or try again.';
          alert(errMsg);
          return;
        }

        // Reset form
        contactForm.reset();
        ['contact-name', 'contact-phone', 'contact-email', 'contact-company'].forEach(id => {
          const el = document.getElementById(id);
          if (el) clearDrawerFieldError(el);
        });

        // Close the contact drawer if open
        if (window.closeContactDrawer) {
          window.closeContactDrawer();
        }

        // Present confirmation modal
        showSuccessModal(
          'Submission Successful',
          'Thank you for contacting NOACH Transport Services. Your submission has been received successfully. Our team will contact you shortly.',
          `Our operations team has received your details and an email notification has been dispatched to ${FORMSPREE_CONFIG.notificationEmail}.`
        );

        if (window.showToast) {
          window.showToast('Your inquiry has been submitted successfully!');
        }
      } catch (err) {
        console.error('Submission error:', err);
        alert('An error occurred. Please try again.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<span>Submit</span>`;
        }
      }
    });
  }


  // Helper: Persist vehicle request to Supabase database (preserving existing records)
  async function saveVehicleRequestToDatabase(dbPayload) {
    try {
      const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/vehicle_requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_CONFIG.anonKey,
          'Authorization': `Bearer ${SUPABASE_CONFIG.anonKey}`,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(dbPayload)
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          error: (data && (data.message || data.error)) || `HTTP ${response.status}`
        };
      }

      return { ok: true, status: response.status, data };
    } catch (err) {
      console.warn('Supabase persistence error:', err);
      return { ok: false, error: err && err.message ? err.message : 'Network error' };
    }
  }

  // Helper: Generate UUID v4 session token for Google Places Autocomplete
  function createPlacesSessionToken() {
    if (window.google && window.google.maps && window.google.maps.places && window.google.maps.places.AutocompleteSessionToken) {
      return new window.google.maps.places.AutocompleteSessionToken();
    }
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function escapeLocationHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Google Attribution Footer HTML (required for custom Places Autocomplete dropdowns)
  const GOOGLE_ATTRIBUTION_HTML = `
    <div class="location-google-attribution" aria-label="Powered by Google">
      <span>powered by</span>
      <span class="location-google-wordmark" aria-hidden="true">
        <span style="color:#4285F4;">G</span><span style="color:#EA4335;">o</span><span style="color:#FBBC05;">o</span><span style="color:#4285F4;">g</span><span style="color:#34A853;">l</span><span style="color:#EA4335;">e</span>
      </span>
    </div>
  `;

  // Independent Google Maps Places Autocomplete Controller (per field, separate session tokens)
  function createLocationAutocomplete(config) {
    const input = document.getElementById(config.inputId);
    const dropdown = document.getElementById(config.dropdownId);
    const wrapper = document.getElementById(config.wrapperId);
    const statusEl = document.getElementById(config.statusId);
    const addressInput = document.getElementById(config.addressInputId);
    const latInput = document.getElementById(config.latInputId);
    const lngInput = document.getElementById(config.lngInputId);
    const placeIdInput = document.getElementById(config.placeIdInputId);

    if (!input || !dropdown || !wrapper) {
      return {
        isConfirmed: () => false,
        getConfirmed: () => null,
        reset: () => {}
      };
    }

    let sessionToken = createPlacesSessionToken();
    let suggestions = [];
    let activeIndex = -1; // Never auto-select or pre-highlight the first suggestion
    let confirmedLocation = null;
    let debounceTimer = null;
    let fetchSeq = 0;

    function updateHint(text, stateClass) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.classList.remove('confirmed', 'unconfirmed');
      if (stateClass) statusEl.classList.add(stateClass);
    }

    function clearConfirmedMetadata(keepHintText) {
      confirmedLocation = null;
      if (addressInput) addressInput.value = '';
      if (latInput) latInput.value = '';
      if (lngInput) lngInput.value = '';
      if (placeIdInput) placeIdInput.value = '';
      input.classList.remove('confirmed');

      if (keepHintText) {
        updateHint(keepHintText, input.value.trim() ? 'unconfirmed' : '');
      } else if (input.value.trim()) {
        updateHint('Select one of the Google Maps suggestions below to confirm this location.', 'unconfirmed');
      } else {
        updateHint(config.defaultHint, '');
      }
    }

    function closeDropdown() {
      dropdown.classList.remove('open');
      dropdown.innerHTML = '';
      suggestions = [];
      activeIndex = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function setActiveItem(nextIndex) {
      const items = dropdown.querySelectorAll('.location-suggestion-item');
      items.forEach((el, idx) => {
        if (idx === nextIndex) {
          el.classList.add('active');
          el.setAttribute('aria-selected', 'true');
          input.setAttribute('aria-activedescendant', el.id);
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('active');
          el.setAttribute('aria-selected', 'false');
        }
      });
      activeIndex = nextIndex;
    }

    function renderDropdownState(message, isError) {
      dropdown.innerHTML = `
        <div class="location-dropdown-state${isError ? ' error' : ''}">${escapeLocationHtml(message)}</div>
        ${GOOGLE_ATTRIBUTION_HTML}
      `;
      dropdown.classList.add('open');
      input.setAttribute('aria-expanded', 'true');
    }

    function renderSuggestions(list) {
      suggestions = list;
      activeIndex = -1; // Explicitly keep unselected until user interacts

      if (!list.length) {
        renderDropdownState('No matching locations found in India. Try refining your search.', false);
        return;
      }

      const itemsHtml = list.map((item, idx) => `
        <li
          id="${config.prefix}-suggestion-${idx}"
          class="location-suggestion-item"
          role="option"
          aria-selected="false"
          data-index="${idx}"
        >
          <svg class="location-suggestion-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <div class="location-suggestion-text">
            <div class="location-suggestion-main">${escapeLocationHtml(item.mainText || item.description)}</div>
            ${item.secondaryText ? `<div class="location-suggestion-secondary">${escapeLocationHtml(item.secondaryText)}</div>` : ''}
          </div>
        </li>
      `).join('');

      dropdown.innerHTML = `
        <ul class="location-suggestions-list">${itemsHtml}</ul>
        ${GOOGLE_ATTRIBUTION_HTML}
      `;
      dropdown.classList.add('open');
      input.setAttribute('aria-expanded', 'true');

      dropdown.querySelectorAll('.location-suggestion-item').forEach(itemEl => {
        // Prevent blur before selection registers on desktop and touch devices
        itemEl.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });
        itemEl.addEventListener('click', () => {
          const idx = Number(itemEl.getAttribute('data-index'));
          if (!Number.isNaN(idx) && suggestions[idx]) {
            confirmSuggestion(suggestions[idx]);
          }
        });
      });
    }

    async function fetchSuggestionsFromServerOrSdk(query) {
      // Browser Maps JS SDK path (if explicitly loaded with a browser-restricted key)
      if (window.google && window.google.maps && window.google.maps.places && window.google.maps.places.AutocompleteService) {
        const service = new window.google.maps.places.AutocompleteService();
        return new Promise((resolve, reject) => {
          service.getPlacePredictions(
            {
              input: query,
              sessionToken,
              componentRestrictions: { country: 'in' }
            },
            (predictions, status) => {
              const okStatus = window.google.maps.places.PlacesServiceStatus.OK;
              const zeroStatus = window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS;
              if (status === zeroStatus) return resolve([]);
              if (status !== okStatus) return reject(new Error(`Places SDK error: ${status}`));
              resolve((predictions || []).map(p => ({
                placeId: p.place_id,
                mainText: (p.structured_formatting && p.structured_formatting.main_text) || p.description,
                secondaryText: (p.structured_formatting && p.structured_formatting.secondary_text) || '',
                description: p.description
              })));
            }
          );
        });
      }

      // Server-side Vercel Places API (New) proxy (keeps API key off the browser)
      const res = await fetch('/api/places-autocomplete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          input: query,
          sessionToken: typeof sessionToken === 'string' ? sessionToken : ''
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.message || 'Unable to load Google Maps location suggestions.');
        err.code = data.error;
        throw err;
      }
      return Array.isArray(data.suggestions) ? data.suggestions : [];
    }

    async function fetchDetailsFromServerOrSdk(placeId) {
      if (window.google && window.google.maps && window.google.maps.places && window.google.maps.places.PlacesService) {
        const container = document.createElement('div');
        const service = new window.google.maps.places.PlacesService(container);
        return new Promise((resolve, reject) => {
          service.getDetails(
            {
              placeId,
              sessionToken,
              fields: ['formatted_address', 'geometry.location', 'place_id', 'name']
            },
            (place, status) => {
              if (status !== window.google.maps.places.PlacesServiceStatus.OK || !place || !place.geometry || !place.geometry.location) {
                return reject(new Error(`Place details error: ${status}`));
              }
              resolve({
                placeId: place.place_id,
                formattedAddress: place.formatted_address || place.name,
                latitude: place.geometry.location.lat(),
                longitude: place.geometry.location.lng()
              });
            }
          );
        });
      }

      const params = new URLSearchParams({ placeId });
      if (typeof sessionToken === 'string' && sessionToken) {
        params.set('sessionToken', sessionToken);
      }

      const res = await fetch(`/api/place-details?${params.toString()}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.placeId || !data.formattedAddress || typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
        throw new Error(data.message || 'Unable to confirm selected place details.');
      }
      return data;
    }

    async function confirmSuggestion(suggestion) {
      const seq = ++fetchSeq;
      renderDropdownState('Confirming selected location...', false);

      try {
        const details = await fetchDetailsFromServerOrSdk(suggestion.placeId);
        if (seq !== fetchSeq) return;

        confirmedLocation = {
          address: details.formattedAddress,
          latitude: details.latitude,
          longitude: details.longitude,
          placeId: details.placeId
        };

        input.value = details.formattedAddress;
        if (addressInput) addressInput.value = details.formattedAddress;
        if (latInput) latInput.value = String(details.latitude);
        if (lngInput) lngInput.value = String(details.longitude);
        if (placeIdInput) placeIdInput.value = details.placeId;

        input.classList.add('confirmed');
        clearFieldError(input);
        updateHint(`✓ Confirmed location (${details.latitude.toFixed(4)}, ${details.longitude.toFixed(4)})`, 'confirmed');

        closeDropdown();

        // Rotate session token after place selection completes this billing session
        sessionToken = createPlacesSessionToken();
      } catch (err) {
        if (seq !== fetchSeq) return;
        clearConfirmedMetadata('Could not verify location details. Please select a suggestion again.');
        renderDropdownState(err.message || 'Failed to retrieve location details.', true);
      }
    }

    input.addEventListener('input', () => {
      const currentVal = input.value;

      // Always clear Place ID & coordinates if user manually edits away from confirmed address
      if (!confirmedLocation || currentVal !== confirmedLocation.address) {
        clearConfirmedMetadata();
      }

      if (debounceTimer) clearTimeout(debounceTimer);
      const query = currentVal.trim();

      if (query.length < 2) {
        fetchSeq++;
        closeDropdown();
        return;
      }

      debounceTimer = setTimeout(async () => {
        const seq = ++fetchSeq;
        renderDropdownState('Searching Google Maps in India...', false);
        try {
          const list = await fetchSuggestionsFromServerOrSdk(query);
          if (seq !== fetchSeq) return;
          renderSuggestions(list);
        } catch (err) {
          if (seq !== fetchSeq) return;
          renderDropdownState(err.message || 'Location search is currently unavailable.', true);
        }
      }, 250);
    });

    input.addEventListener('keydown', (e) => {
      const isOpen = dropdown.classList.contains('open');
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        if (!suggestions.length) return;
        e.preventDefault();
        const next = activeIndex < suggestions.length - 1 ? activeIndex + 1 : 0;
        setActiveItem(next);
      } else if (e.key === 'ArrowUp') {
        if (!suggestions.length) return;
        e.preventDefault();
        const prev = activeIndex > 0 ? activeIndex - 1 : suggestions.length - 1;
        setActiveItem(prev);
      } else if (e.key === 'Enter') {
        // Only confirm if the user explicitly highlighted a suggestion
        if (activeIndex >= 0 && suggestions[activeIndex]) {
          e.preventDefault();
          confirmSuggestion(suggestions[activeIndex]);
        } else {
          // Never auto-select the first suggestion on Enter
          e.preventDefault();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeDropdown();
      }
    });

    document.addEventListener('click', (e) => {
      if (!wrapper.contains(e.target)) {
        closeDropdown();
      }
    });

    return {
      isConfirmed: () => Boolean(
        confirmedLocation &&
        confirmedLocation.placeId &&
        confirmedLocation.address &&
        input.value.trim() === confirmedLocation.address &&
        Number.isFinite(confirmedLocation.latitude) &&
        Number.isFinite(confirmedLocation.longitude)
      ),
      getConfirmed: () => (confirmedLocation ? { ...confirmedLocation } : null),
      close: closeDropdown,
      reset: () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        fetchSeq++;
        input.value = '';
        clearConfirmedMetadata(config.defaultHint);
        updateHint(config.defaultHint, '');
        closeDropdown();
        sessionToken = createPlacesSessionToken();
      }
    };
  }


  // ==========================================================================
  // 2. REQUEST A VEHICLE FORM CONTROLLER (ORIGINAL FORM)
  // ==========================================================================
  const vehicleForm = document.getElementById('vehicle-request-form');
  if (vehicleForm) {

    // Set minimum date picker to today
    const dateInput = document.getElementById('req-transport-date');
    if (dateInput) {
      dateInput.min = new Date().toISOString().split('T')[0];
    }

    // Independent Google Maps Places Autocomplete instances (separate session tokens)
    const pickupAutocomplete = createLocationAutocomplete({
      prefix: 'pickup',
      inputId: 'req-pickup-location',
      dropdownId: 'pickup-autocomplete-dropdown',
      wrapperId: 'pickup-autocomplete-wrapper',
      statusId: 'pickup-location-status',
      addressInputId: 'req-pickup-address',
      latInputId: 'req-pickup-latitude',
      lngInputId: 'req-pickup-longitude',
      placeIdInputId: 'req-pickup-place-id',
      defaultHint: 'Search and select a location from Google Maps suggestions.'
    });

    const deliveryAutocomplete = createLocationAutocomplete({
      prefix: 'delivery',
      inputId: 'req-delivery-location',
      dropdownId: 'delivery-autocomplete-dropdown',
      wrapperId: 'delivery-autocomplete-wrapper',
      statusId: 'delivery-location-status',
      addressInputId: 'req-delivery-address',
      latInputId: 'req-delivery-latitude',
      lngInputId: 'req-delivery-longitude',
      placeIdInputId: 'req-delivery-place-id',
      defaultHint: 'Search and select a destination from Google Maps suggestions.'
    });

    // Vehicle Type Chips synchronization
    const chips = document.querySelectorAll('.vehicle-chip');
    const vehicleSelect = document.getElementById('req-vehicle-type');

    function updateActiveChip(val) {
      chips.forEach(c => {
        if (c.getAttribute('data-value') === val) {
          c.classList.add('selected');
        } else {
          c.classList.remove('selected');
        }
      });
    }

    if (chips.length && vehicleSelect) {
      chips.forEach(chip => {
        chip.addEventListener('click', () => {
          const val = chip.getAttribute('data-value');
          vehicleSelect.value = val;
          updateActiveChip(val);
          clearFieldError(vehicleSelect);
        });
      });

      vehicleSelect.addEventListener('change', () => {
        updateActiveChip(vehicleSelect.value);
      });
    }

    function validateVehicleField(input) {
      const id = input.id;
      const value = input.value.trim();
      let isValid = true;
      let errorMsg = '';

      switch (id) {
        case 'req-customer-name':
          if (!value) {
            isValid = false;
            errorMsg = 'Please enter your full name.';
          } else if (value.length < 2) {
            isValid = false;
            errorMsg = 'Name must be at least 2 characters long.';
          }
          break;

        case 'req-mobile-number':
          if (!value) {
            isValid = false;
            errorMsg = 'Please provide a contact mobile number.';
          } else {
            const digits = value.replace(/\D/g, '');
            if (digits.length < 7 || digits.length > 15) {
              isValid = false;
              errorMsg = 'Please enter a valid phone number with area/country code.';
            }
          }
          break;

        case 'req-pickup-location':
          if (!value) {
            isValid = false;
            errorMsg = 'Pickup location is required. Search and select a location from suggestions.';
          } else if (!pickupAutocomplete.isConfirmed()) {
            isValid = false;
            errorMsg = 'Please select a valid pickup location from the Google Maps suggestions dropdown.';
          }
          break;

        case 'req-delivery-location':
          if (!value) {
            isValid = false;
            errorMsg = 'Delivery location is required. Search and select a destination from suggestions.';
          } else if (!deliveryAutocomplete.isConfirmed()) {
            isValid = false;
            errorMsg = 'Please select a valid delivery location from the Google Maps suggestions dropdown.';
          }
          break;

        case 'req-vehicle-type':
          if (!value) {
            isValid = false;
            errorMsg = 'Please select a vehicle category.';
          }
          break;

        case 'req-transport-date':
          if (!value) {
            isValid = false;
            errorMsg = 'Please select your required transportation date.';
          } else {
            const selectedDate = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (selectedDate < today) {
              isValid = false;
              errorMsg = 'Transportation date cannot be in the past.';
            }
          }
          break;

        default:
          break;
      }

      if (!isValid) {
        showFieldError(input, errorMsg);
      } else {
        clearFieldError(input);
      }

      return isValid;
    }

    // Real-time listener
    ['req-customer-name', 'req-mobile-number', 'req-pickup-location', 'req-delivery-location', 'req-vehicle-type', 'req-transport-date'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('blur', () => {
          if (id === 'req-pickup-location') {
            setTimeout(() => {
              pickupAutocomplete.close();
              validateVehicleField(el);
            }, 150);
          } else if (id === 'req-delivery-location') {
            setTimeout(() => {
              deliveryAutocomplete.close();
              validateVehicleField(el);
            }, 150);
          } else {
            validateVehicleField(el);
          }
        });
        el.addEventListener('input', () => {
          if (el.classList.contains('invalid')) validateVehicleField(el);
        });
      }
    });

    // Form submission
    vehicleForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const requiredIds = [
        'req-customer-name',
        'req-mobile-number',
        'req-pickup-location',
        'req-delivery-location',
        'req-vehicle-type',
        'req-transport-date'
      ];

      let hasErrors = false;
      let firstInvalid = null;

      requiredIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateVehicleField(el)) {
          hasErrors = true;
          if (!firstInvalid) firstInvalid = el;
        }
      });

      const pickupConfirmed = pickupAutocomplete.getConfirmed();
      const deliveryConfirmed = deliveryAutocomplete.getConfirmed();

      if (!pickupConfirmed || !deliveryConfirmed) {
        hasErrors = true;
      }

      if (hasErrors) {
        if (firstInvalid) {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
          firstInvalid.focus();
        }
        return;
      }

      const submitBtn = document.getElementById('submit-request-btn');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <svg class="spinner" style="width:20px;height:20px;animation:spin 1s linear infinite;" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25"></circle>
            <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" stroke-width="3"></path>
          </svg>
          <span>Submitting Request...</span>
        `;
      }

      const customerName = document.getElementById('req-customer-name').value.trim();
      const mobileNumber = document.getElementById('req-mobile-number').value.trim();
      const companyName = document.getElementById('req-company-name')?.value.trim() || '';
      const vehicleType = document.getElementById('req-vehicle-type').value;
      const transportDate = document.getElementById('req-transport-date').value;
      const goodsType = document.getElementById('req-goods-type')?.value.trim() || '';
      const loadWeight = document.getElementById('req-load-weight')?.value.trim() || '';
      const additionalReqs = document.getElementById('req-additional-reqs')?.value.trim() || '';

      const requestCode = `NOACH-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

      // Database payload (preserves pickup_location & delivery_location for backward compatibility)
      const dbPayload = {
        request_id: requestCode,
        customer_name: customerName,
        mobile_number: mobileNumber,
        company_name: companyName || null,
        pickup_location: pickupConfirmed.address,
        delivery_location: deliveryConfirmed.address,
        pickup_address: pickupConfirmed.address,
        pickup_latitude: pickupConfirmed.latitude,
        pickup_longitude: pickupConfirmed.longitude,
        pickup_place_id: pickupConfirmed.placeId,
        delivery_address: deliveryConfirmed.address,
        delivery_latitude: deliveryConfirmed.latitude,
        delivery_longitude: deliveryConfirmed.longitude,
        delivery_place_id: deliveryConfirmed.placeId,
        vehicle_type: vehicleType,
        transport_date: transportDate,
        goods_type: goodsType || null,
        load_weight: loadWeight || null,
        additional_requirements: additionalReqs || null,
        status: 'New'
      };

      const payload = {
        _subject: `New Vehicle Request ${requestCode}: ${customerName} (${vehicleType}) - NOACH Transport`,
        'Request ID': requestCode,
        'Form Type': 'Vehicle Request Form (Navbar)',
        'Customer Name': customerName,
        'Mobile Number': mobileNumber,
        'Company Name': companyName || 'Not specified',
        'Pickup Location': pickupConfirmed.address,
        'Pickup Coordinates': `${pickupConfirmed.latitude}, ${pickupConfirmed.longitude}`,
        'Pickup Place ID': pickupConfirmed.placeId,
        'Delivery Location': deliveryConfirmed.address,
        'Delivery Coordinates': `${deliveryConfirmed.latitude}, ${deliveryConfirmed.longitude}`,
        'Delivery Place ID': deliveryConfirmed.placeId,
        'Vehicle Type': vehicleType,
        'Transportation Date': transportDate,
        'Goods Type': goodsType || 'Not specified',
        'Load Weight': loadWeight || 'Not specified',
        'Additional Requirements': additionalReqs || 'None',
        'Submission Time': new Date().toLocaleString()
      };

      try {
        const [dbResult, dispatchResult] = await Promise.all([
          saveVehicleRequestToDatabase(dbPayload),
          postFormspreeData(payload)
        ]);

        if (!dbResult.ok) {
          alert(`There was a problem saving your vehicle request (${dbResult.error || 'database error'}). Please try again.`);
          return;
        }

        if (!dispatchResult.ok) {
          console.warn('Formspree dispatch warning:', dispatchResult);
        }

        // Preserve local store mirror if loaded
        if (window.NoachStore && typeof window.NoachStore.addRequest === 'function') {
          window.NoachStore.addRequest({
            customerName,
            mobileNumber,
            companyName,
            pickupLocation: pickupConfirmed.address,
            deliveryLocation: deliveryConfirmed.address,
            pickupAddress: pickupConfirmed.address,
            pickupLatitude: pickupConfirmed.latitude,
            pickupLongitude: pickupConfirmed.longitude,
            pickupPlaceId: pickupConfirmed.placeId,
            deliveryAddress: deliveryConfirmed.address,
            deliveryLatitude: deliveryConfirmed.latitude,
            deliveryLongitude: deliveryConfirmed.longitude,
            deliveryPlaceId: deliveryConfirmed.placeId,
            vehicleType,
            transportDate,
            goodsType,
            loadWeight,
            additionalRequirements: additionalReqs
          }).catch(() => {});
        }

        // Reset form, chips, and independent location autocomplete states
        vehicleForm.reset();
        updateActiveChip('');
        pickupAutocomplete.reset();
        deliveryAutocomplete.reset();

        // Present confirmation modal
        showSuccessModal(
          'Vehicle Request Submitted',
          'Thank you for contacting NOACH Transport Services. Your vehicle request has been submitted successfully. Our team will contact you shortly.',
          `Request ID ${requestCode} has been saved with confirmed pickup & delivery coordinates and sent to ${FORMSPREE_CONFIG.notificationEmail}.`
        );

        if (window.showToast) {
          window.showToast(`Vehicle request ${requestCode} submitted successfully!`);
        }
      } catch (err) {
        console.error('Submission error:', err);
        alert('An error occurred. Please try again.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });
  }

});
