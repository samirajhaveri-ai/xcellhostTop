/* Observe the visible part of a supplied document inside the site's tall iframe. */
(function () {
  const outer = window.frameElement ? parent : window;
  const observers = new Set();
  let frame = 0;
  function update() {
    frame = 0;
    const offset = window.frameElement ? frameElement.getBoundingClientRect().top : 0;
    const active = !outer.document.hidden;
    observers.forEach(observer => {
      const entries = [];
      observer.targets.forEach((previous, target) => {
        const rect = target.getBoundingClientRect();
        const top = rect.top + offset, bottom = rect.bottom + offset;
        const intersecting = active && bottom > 0 && top < outer.innerHeight && rect.width > 0;
        if (previous !== intersecting) {
          observer.targets.set(target, intersecting);
          entries.push({ target, isIntersecting: intersecting, intersectionRatio: intersecting ? 1 : 0 });
        }
      });
      if (entries.length) observer.callback(entries, observer);
    });
  }
  function schedule() { if (!frame) frame = outer.requestAnimationFrame(update); }
  window.SuppliedViewportObserver = class {
    constructor(callback) { this.callback = callback; this.targets = new Map(); observers.add(this); }
    observe(target) { if (target) { this.targets.set(target, undefined); observers.add(this); schedule(); } }
    unobserve(target) { this.targets.delete(target); }
    disconnect() { this.targets.clear(); observers.delete(this); }
  };
  function resize() {
    document.documentElement.style.setProperty('--page-vh', outer.innerHeight / 100 + 'px');
    schedule();
  }
  outer.addEventListener('scroll', schedule, { passive: true });
  outer.addEventListener('resize', resize, { passive: true });
  outer.document.addEventListener('visibilitychange', schedule);
  const resizeObserver = new ResizeObserver(schedule);
  resizeObserver.observe(document.querySelector('main'));
  document.fonts.ready.then(resize);
  resize();
  window.addEventListener('pagehide', () => {
    outer.removeEventListener('scroll', schedule);
    outer.removeEventListener('resize', resize);
    outer.document.removeEventListener('visibilitychange', schedule);
    resizeObserver.disconnect();
    observers.clear();
    outer.cancelAnimationFrame(frame);
  }, { once: true });
})();
