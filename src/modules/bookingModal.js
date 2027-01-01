/**
 * Modal Limpio de Reserva — Control de apertura/cierre, bloqueo de scroll con Lenis,
 * accesibilidad por teclado (Escape + foco) y confirmación serena sin alertas nativas.
 *
 * Referencia: DESIGN.md §5 (Header Fijo y Frame 06)
 */

export function initBookingModal({ lenis } = {}) {
  const modal = document.querySelector('[data-booking-modal]');
  if (!modal) return null;

  const openButtons = Array.from(
    document.querySelectorAll('[data-open-booking]')
  );
  const closeButtons = Array.from(
    modal.querySelectorAll('[data-close-booking]')
  );
  const form = modal.querySelector('[data-booking-form]');
  const errorEl = modal.querySelector('[data-booking-error]');
  const successEl = modal.querySelector('[data-booking-success]');
  const guestEl = modal.querySelector('[data-booking-guest]');
  const summaryEl = modal.querySelector('[data-booking-summary]');
  const refEl = modal.querySelector('[data-booking-ref]');

  let isOpen = false;
  let lastTrigger = null;
  let closeTimer = null;

  const setDefaultDates = () => {
    if (!form) return;
    const checkinInput = form.elements.namedItem('checkin');
    const checkoutInput = form.elements.namedItem('checkout');
    if (!checkinInput || !checkoutInput) return;

    const today = new Date();
    const arrival = new Date(today);
    arrival.setDate(today.getDate() + 14);
    const departure = new Date(arrival);
    departure.setDate(arrival.getDate() + 3);

    const fmt = (d) => d.toISOString().slice(0, 10);
    checkinInput.min = fmt(today);
    checkoutInput.min = fmt(today);

    if (!checkinInput.value) checkinInput.value = fmt(arrival);
    if (!checkoutInput.value) checkoutInput.value = fmt(departure);
  };

  const resetView = () => {
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
    if (form) form.hidden = false;
    if (successEl) successEl.hidden = true;
  };

  const openModal = (trigger = null) => {
    if (isOpen) return;
    isOpen = true;
    lastTrigger = trigger;

    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    resetView();
    setDefaultDates();

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lenis?.stop?.();

    window.requestAnimationFrame(() => {
      modal.classList.add('is-open');
      const firstInput = modal.querySelector('input, select, textarea, button');
      firstInput?.focus?.();
    });
  };

  const closeModal = () => {
    if (!isOpen) return;
    isOpen = false;

    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lenis?.start?.();

    closeTimer = window.setTimeout(() => {
      if (!isOpen) {
        modal.hidden = true;
      }
    }, 380);

    lastTrigger?.focus?.();
  };

  const onKeyDown = (event) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      closeModal();
    }
  };

  openButtons.forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn));
  });

  closeButtons.forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  window.addEventListener('keydown', onKeyDown);

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const checkin = String(data.get('checkin') || '');
      const checkout = String(data.get('checkout') || '');
      const guests = String(data.get('guests') || '2');

      const showError = (msg) => {
        if (!errorEl) return;
        errorEl.textContent = msg;
        errorEl.hidden = false;
      };

      if (!name) {
        showError('Ingresa tu nombre para continuar con la solicitud.');
        return;
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError('Ingresa un correo electrónico válido.');
        return;
      }

      if (!checkin || !checkout || checkout <= checkin) {
        showError('La fecha de salida debe ser posterior a la llegada.');
        return;
      }

      if (errorEl) errorEl.hidden = true;

      const guestLabel =
        guests === 'privado'
          ? 'retiro privado'
          : `${guests} ${guests === '1' ? 'huésped' : 'huéspedes'}`;

      if (guestEl) guestEl.textContent = name.split(/\s+/)[0];
      if (summaryEl) {
        summaryEl.textContent = `Recibimos tu solicitud del ${checkin} al ${checkout} para ${guestLabel}. Confirmaremos disponibilidad en ${email}.`;
      }
      if (refEl) {
        const code = String(Math.floor(1000 + Math.random() * 9000));
        refEl.textContent = `REF · HP-${code}`;
      }

      form.reset();
      form.hidden = true;
      if (successEl) successEl.hidden = false;
    });
  }

  return {
    open: openModal,
    close: closeModal,
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
