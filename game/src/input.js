// input.js — mouse delegation + keyboard: 1-5 play a card, E/Space ends the
// turn, Tab cycles target, D deck viewer, Esc pause/close.

export function bindInput(root, dispatch) {
  root.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-action]');
    if (!el || el.disabled) return;
    dispatch(el.dataset.action, el.dataset.arg);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key >= '1' && ev.key <= '9') dispatch('play', String(Number(ev.key) - 1));
    else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); dispatch('endturn'); }
    else if (ev.key === 'Tab') { ev.preventDefault(); dispatch('cycle-target'); }
    else if (ev.key === 'd' || ev.key === 'D') dispatch('deck');
    else if (ev.key === 'Escape') dispatch('escape');
    else if (ev.key === 'm' || ev.key === 'M') dispatch('mute');
  });
}
