/* Router + event wiring. */
(function () {
  const app = document.getElementById('app');
  function route() {
    const h = (location.hash || '#home').slice(1);
    if (GPExam.active()) { if (h !== 'exam') location.hash = '#exam'; return; }
    if (h === 'exam') { location.hash = '#home'; return; }
    GPViews.render(h);
  }
  app.addEventListener('click', e => { GPExam.active() ? GPExam.click(e) : GPViews.click(e); });
  document.getElementById('modal-root').addEventListener('click', e => { if (GPExam.active()) GPExam.click(e); });
  app.addEventListener('input', e => { if (GPExam.active()) GPExam.input(e); });
  app.addEventListener('change', e => { if (!GPExam.active()) GPViews.change(e); });
  window.addEventListener('hashchange', route);
  route();
})();
