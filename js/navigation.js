(function () {
  var toggle = document.getElementById('nav-toggle');
  if (toggle) {
    var nav = toggle.closest('nav');
    toggle.hidden = false;
    function closeMenu() {
      toggle.setAttribute('aria-expanded', 'false');
    }
    toggle.addEventListener('click', function () {
      toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
    });
    function closeOutside(event) {
      if (!nav.contains(event.target)) closeMenu();
    }
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    nav.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        toggle.focus();
      }
    });
  }

  var search = document.querySelector('.nav-search');
  if (!search) return;
  var input = document.getElementById('search-input');
  if (input) {
    document.querySelectorAll('.nav-search').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        input.focus();
      });
    });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key !== '/' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    var target = event.target;
    if (target.isContentEditable || target.closest?.('input, textarea, select, [role="textbox"]')) return;
    event.preventDefault();
    search.click();
  });
})();
