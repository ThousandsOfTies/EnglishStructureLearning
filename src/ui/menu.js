'use strict';

// Both lists have a persistent popover and buttons that are rebuilt with the exercise.
function createOptionMenu({ $, id, triggers, align = 'left', render, select }) {
  const menu = $(id);
  const view = menu.ownerDocument.defaultView;
  let active = null, dismissed = null;
  function position() {
    if (!active || !menu.matches(':popover-open')) return;
    const margin = 8, gap = 6;
    const rect = active.getBoundingClientRect();
    const below = view.innerHeight - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const maxHeight = Math.max(120, above, below);
    menu.style.setProperty('--choice-max-height', `${Math.floor(maxHeight)}px`);
    const { width, height } = menu.getBoundingClientRect();
    const top = below >= above ? rect.bottom + gap : Math.max(margin, rect.top - gap - Math.min(height, maxHeight));
    const anchor = align === 'right' ? rect.right - width : rect.left;
    const left = Math.max(margin, Math.min(anchor, view.innerWidth - width - margin));
    menu.style.setProperty('--choice-left', `${Math.round(left)}px`);
    menu.style.setProperty('--choice-top', `${Math.round(top)}px`);
  }
  function release() {
    active?.setAttribute('aria-expanded', 'false');
    active = null;
  }
  function close() {
    release();
    if (menu.matches(':popover-open')) menu.hidePopover();
  }
  menu.addEventListener('beforetoggle', event => {
    if (event.newState !== 'closed' || !active) return;
    // A tap on the trigger can dismiss the popover before its click arrives.
    dismissed = { trigger: active, time: Date.now() };
    release();
  });
  function toggle(event) {
    const trigger = event.target.closest(`button[aria-controls="${id}"]`);
    if (!trigger || trigger.disabled) return;
    if (event.type === 'keydown') {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
    }
    if (active === trigger) return close();
    const repeat = dismissed?.trigger === trigger && Date.now() - dismissed.time < 250;
    dismissed = null;
    if (repeat && event.type === 'click') return;
    const html = render(trigger, menu);
    if (!html) return;
    release();
    menu.innerHTML = html;
    active = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    if (!menu.matches(':popover-open')) menu.showPopover();
    position();
    const selected = menu.querySelector('[aria-selected="true"]') || menu.querySelector('.choice-option');
    selected?.focus({ preventScroll: true });
  }
  triggers.addEventListener('click', toggle);
  triggers.addEventListener('keydown', toggle);
  menu.addEventListener('click', event => {
    const option = event.target.closest('.choice-option');
    if (!active || !option) return;
    const trigger = active;
    close();
    const next = select(trigger, option) ?? trigger;
    next.focus({ preventScroll: true });
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      const trigger = active;
      close();
      if (event.key === 'Escape') {
        event.preventDefault();
        trigger?.focus({ preventScroll: true });
      }
      return;
    }
    const options = [...menu.querySelectorAll('.choice-option')];
    if (!options.length) return;
    const current = options.indexOf(menu.ownerDocument.activeElement);
    let index;
    switch (event.key) {
      case 'ArrowDown': index = (current + 1) % options.length; break;
      case 'ArrowUp': index = (current + options.length - 1) % options.length; break;
      case 'Home': index = 0; break;
      case 'End': index = options.length - 1; break;
      default: return;
    }
    event.preventDefault();
    options[index].focus();
  });
  view.addEventListener('resize', position);
  $('practicePane').addEventListener('scroll', position, { passive: true });
  return { close };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { createOptionMenu };
