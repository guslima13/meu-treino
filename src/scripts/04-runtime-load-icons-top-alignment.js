
(function () {
  'use strict';

  let framePending = false;
  const observed = new WeakSet();
  let resizeObserver = null;

  function alignExercise(exercise) {
    if (!exercise) return;
    if (exercise.closest('#exerciseList')) { exercise.dataset.loadIconsTopAligned='true'; return; }
    if (exercise.classList.contains('is-collapsed')) { delete exercise.dataset.loadIconsTopAligned; return; }

    const table = exercise.querySelector('.exercise-sets-area .sets-table');
    const actions = exercise.querySelector('.actions');
    const firstIcon = actions && actions.querySelector('.iconbtn');
    if (!table || !actions || !firstIcon) return;

    const tableStyle = getComputedStyle(table);
    const actionsStyle = getComputedStyle(actions);
    if (tableStyle.display === 'none' || actionsStyle.display === 'none') return;

    // Mede a posição já renderizada, sem retirar o transform nem provocar
    // um quadro intermediário visível (o antigo reset causava o "pulo").
    const tableTop = table.getBoundingClientRect().top;
    const iconTop = firstIcon.getBoundingClientRect().top;
    const correction = tableTop - iconTop;
    if (Math.abs(correction) > 0.5) {
      const matrix = getComputedStyle(actions).transform;
      let currentY = 0;
      if (matrix && matrix !== 'none') {
        const values = matrix.match(/matrix(?:3d)?\(([^)]+)\)/);
        if (values) {
          const parts = values[1].split(',').map(Number);
          currentY = parts.length === 16 ? parts[13] : parts[5];
        }
      }
      actions.style.setProperty('transform',
        'translateY(' + (currentY + correction).toFixed(3) + 'px)', 'important');
    }

    // Marca o estado somente após conferir a geometria já aplicada.
    const finalTableTop = table.getBoundingClientRect().top;
    const finalIconTop = firstIcon.getBoundingClientRect().top;
    const difference = Math.abs(finalTableTop - finalIconTop);
    exercise.dataset.loadIconsTopAligned = difference < 1 ? 'true' : 'false';
  }

  function alignAll() {
    framePending = false;
    document.querySelectorAll('.exercise').forEach(alignExercise);
  }

  window.alignLoadIconsNow = alignAll;

  function scheduleAlignment() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(alignAll);
  }

  function observeCurrentExercises() {
    if (!resizeObserver && 'ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(scheduleAlignment);
    }
    document.querySelectorAll('.exercise').forEach(function (exercise) {
      if (!observed.has(exercise)) {
        observed.add(exercise);
        if (resizeObserver) resizeObserver.observe(exercise);
      }
      const table = exercise.querySelector('.sets-table');
      const actions = exercise.querySelector('.actions');
      if (resizeObserver && table) resizeObserver.observe(table);
      if (resizeObserver && actions) resizeObserver.observe(actions);
    });
    scheduleAlignment();
  }

  const mutationObserver = new MutationObserver(function (mutations) {
    // Recalcula quando a lista é renderizada novamente ou o card expande/recolhe.
    if (mutations.some(function (mutation) {
      return mutation.type === 'childList' ||
        (mutation.type === 'attributes' && mutation.attributeName === 'class');
    })) observeCurrentExercises();
  });

  function start() {
    observeCurrentExercises();
    mutationObserver.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class']
    });
    window.addEventListener('resize', scheduleAlignment, { passive: true });
    window.addEventListener('orientationchange', scheduleAlignment, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleAlignment);
    }
    scheduleAlignment();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
