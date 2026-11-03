const requestForm = document.getElementById('request-form');
const locationInput = document.getElementById('location');
const locationHint = document.getElementById('location-hint');
const useLocationButton = document.getElementById('use-location');
const mapLocationLabel = document.getElementById('map-location-label');
const statusPill = document.getElementById('status-pill');
const emptyState = document.getElementById('empty-state');
const requestProgress = document.getElementById('request-progress');
const requestReference = document.getElementById('request-reference');
const progressMessage = document.getElementById('progress-message');
const toast = document.getElementById('toast');

let coordinates = null;
let toastTimeout;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('is-visible'), 3600);
}

useLocationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    locationHint.textContent = 'Location sharing is not available in this browser. Enter your location above.';
    locationHint.className = 'field-hint is-error';
    return;
  }

  useLocationButton.disabled = true;
  useLocationButton.textContent = 'Getting location…';
  locationHint.textContent = 'Waiting for your permission…';
  locationHint.className = 'field-hint';

  navigator.geolocation.getCurrentPosition(
    ({ coords: currentPosition }) => {
      coordinates = {
        latitude: Number(currentPosition.latitude.toFixed(5)),
        longitude: Number(currentPosition.longitude.toFixed(5))
      };
      locationInput.value = `${coordinates.latitude}, ${coordinates.longitude}`;
      locationHint.textContent = 'Location captured on this device for the demo only; it has not been sent.';
      locationHint.className = 'field-hint is-success';
      mapLocationLabel.textContent = 'Approx. location captured on this device';
      useLocationButton.disabled = false;
      useLocationButton.innerHTML = '<span aria-hidden="true">⌖</span> Use my location';
    },
    (error) => {
      const message = error.code === error.PERMISSION_DENIED
        ? 'Location permission was denied. Enter a nearby road or landmark instead.'
        : 'Could not get your location. Enter a nearby road or landmark instead.';
      locationHint.textContent = message;
      locationHint.className = 'field-hint is-error';
      useLocationButton.disabled = false;
      useLocationButton.innerHTML = '<span aria-hidden="true">⌖</span> Use my location';
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
});

requestForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!requestForm.reportValidity()) return;

  const formData = new FormData(requestForm);
  const assistanceRequest = {
    name: formData.get('name').trim(),
    phone: formData.get('phone').trim(),
    vehicle: formData.get('vehicle'),
    issue: formData.get('issue'),
    location: formData.get('location').trim(),
    coordinates,
    details: formData.get('details').trim(),
    createdAt: new Date().toISOString()
  };

  // Connect assistanceRequest to the dispatch API when its endpoint is available.
  const reference = `RR-${Date.now().toString().slice(-6)}`;
  requestReference.textContent = `· ${reference}`;
  progressMessage.textContent = `Demo only: ${assistanceRequest.issue.toLowerCase()} assistance for ${assistanceRequest.vehicle.toLowerCase()} at ${assistanceRequest.location}. This request has not been sent to a service provider.`;
  emptyState.hidden = true;
  requestProgress.hidden = false;
  statusPill.classList.add('is-active');
  statusPill.innerHTML = '<span></span> Demo request created';
  showToast('Demo request created in this browser only. No help has been dispatched.');
  document.getElementById('request-status-title').focus({ preventScroll: true });
});

document.getElementById('clear-request').addEventListener('click', () => {
  requestProgress.hidden = true;
  emptyState.hidden = false;
  statusPill.classList.remove('is-active');
  statusPill.innerHTML = '<span></span> No active request';
  requestReference.textContent = '';
  requestForm.reset();
  coordinates = null;
  locationHint.textContent = 'Location is only read if you choose to share it.';
  locationHint.className = 'field-hint';
  mapLocationLabel.textContent = 'Location not shared';
});

const navigationLinks = [...document.querySelectorAll('.nav-link')];
const navigationTargets = navigationLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    const visibleEntry = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visibleEntry) return;

    navigationLinks.forEach((link) => {
      const isActive = link.hash === `#${visibleEntry.target.id}`;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-20% 0px -65% 0px', threshold: [0, 0.2, 0.5] });
  navigationTargets.forEach((target) => observer.observe(target));
}
