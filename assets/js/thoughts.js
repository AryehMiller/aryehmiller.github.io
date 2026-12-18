(function () {
  function initThoughts() {
    var pills = Array.prototype.slice.call(document.querySelectorAll('.thought-pill'));
    var searchInput = document.querySelector('.thoughts-search');
    var items = Array.prototype.slice.call(document.querySelectorAll('.thought-item'));
    var emptyMsg = document.querySelector('.thoughts-empty');

    if (!items.length) return;

    var activeCategory = 'all';

    function applyFilter() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var visibleCount = 0;

      items.forEach(function (item) {
        var rawCats = item.getAttribute('data-categories') || '';
        var cats = rawCats.split(',').filter(Boolean);
        var searchText = item.getAttribute('data-search') || '';

        var matchesCat = activeCategory === 'all' || cats.indexOf(activeCategory) !== -1;
        var matchesQuery = !query || searchText.indexOf(query) !== -1;
        var visible = matchesCat && matchesQuery;

        item.hidden = !visible;
        if (visible) visibleCount += 1;
      });

      if (emptyMsg) {
        emptyMsg.hidden = visibleCount > 0;
      }
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeCategory = pill.getAttribute('data-filter') || 'all';
        pills.forEach(function (p) {
          var isActive = p === pill;
          p.classList.toggle('active', isActive);
          p.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && searchInput.value) {
          searchInput.value = '';
          applyFilter();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThoughts);
  } else {
    initThoughts();
  }
})();
