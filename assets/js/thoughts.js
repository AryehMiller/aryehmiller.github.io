(function () {
  function initThoughts() {
    var searchInput = document.querySelector('.thoughts-search');
    var items = Array.prototype.slice.call(document.querySelectorAll('.thought-item'));
    var emptyMsg = document.querySelector('.thoughts-empty');

    if (!searchInput || !items.length) return;

    function applyFilter() {
      var query = searchInput.value.trim().toLowerCase();
      var terms = query ? query.split(/\s+/).filter(Boolean) : [];
      var visibleCount = 0;

      items.forEach(function (item) {
        var searchText = item.getAttribute('data-search') || '';
        var matches = terms.every(function (term) {
          return searchText.indexOf(term) !== -1;
        });

        item.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      if (emptyMsg) {
        emptyMsg.hidden = visibleCount > 0;
      }
    }

    searchInput.addEventListener('input', applyFilter);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        applyFilter();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThoughts);
  } else {
    initThoughts();
  }
})();
