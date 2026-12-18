(function () {
  var CACHE_PREFIX = 'gh_cards_v3:';
  var CACHE_TTL_MS = 15 * 60 * 1000;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var LANGUAGE_COLORS = {
    Python: '#3572A5',
    R: '#198CE7',
    Shell: '#89e051',
    'Jupyter Notebook': '#DA5B0B',
    HTML: '#e34c26',
    CSS: '#563d7c',
    SCSS: '#c6538c',
    JavaScript: '#f1e05a',
    TypeScript: '#3178c6',
    C: '#555555',
    'C++': '#f34b7d',
    Rust: '#dea584',
    Julia: '#a270ba',
    Perl: '#0298c3',
    Ruby: '#701516',
    Java: '#b07219',
    Go: '#00ADD8',
    TeX: '#3D6117',
    Makefile: '#427819',
    Snakemake: '#419179',
    Nextflow: '#3ac486'
  };

  function readCache(key) {
    try {
      var raw = sessionStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || Date.now() - parsed.ts > CACHE_TTL_MS) return null;
      return parsed.data;
    } catch (_) {
      return null;
    }
  }

  function writeCache(key, data) {
    try {
      sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data: data }));
    } catch (_) {
      // Ignore storage quota or private-mode errors
    }
  }

  function fetchJSON(url, cacheKey, headers) {
    var cached = readCache(cacheKey);
    if (cached) return Promise.resolve(cached);

    var opts = headers ? { headers: headers } : {};
    return fetch(url, opts)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        writeCache(cacheKey, data);
        return data;
      });
  }

  function populateRepoCard(card, repo) {
    if (!repo) return;

    var ts = Date.parse(repo.pushed_at || repo.updated_at || '');
    if (!isNaN(ts)) {
      card.setAttribute('data-repo-pushed', String(ts));
    }

    var descEl = card.querySelector('[data-repo-field="description"]');
    if (descEl && repo.description) {
      descEl.textContent = repo.description;
    }

    var langWrap = card.querySelector('[data-repo-field="language-wrap"]');
    var langEl = card.querySelector('[data-repo-field="language"]');
    var dotEl = card.querySelector('[data-repo-field="language-dot"]');
    if (langWrap && langEl && repo.language) {
      langEl.textContent = repo.language;
      if (dotEl) {
        dotEl.style.backgroundColor = LANGUAGE_COLORS[repo.language] || 'var(--global-theme-color)';
      }
      langWrap.hidden = false;
    }

    var starsEl = card.querySelector('[data-repo-field="stars"]');
    if (starsEl && typeof repo.stargazers_count === 'number') {
      starsEl.textContent = String(repo.stargazers_count);
    }

    var forksEl = card.querySelector('[data-repo-field="forks"]');
    if (forksEl && typeof repo.forks_count === 'number') {
      forksEl.textContent = String(repo.forks_count);
    }

    var metaEl = card.querySelector('[data-repo-field="meta"]');
    if (metaEl) {
      metaEl.hidden = false;
    }
  }

  function sortRepoGrids() {
    var containers = Array.prototype.slice.call(document.querySelectorAll('.repositories-list, .repositories-grid'));
    containers.forEach(function (container) {
      var cards = Array.prototype.slice.call(container.querySelectorAll('[data-github-repo]'));
      var hasAnyTimestamp = cards.some(function (c) {
        return c.hasAttribute('data-repo-pushed');
      });
      if (!hasAnyTimestamp) return;

      cards
        .map(function (card, idx) {
          var raw = card.getAttribute('data-repo-pushed');
          var ts = raw ? Number(raw) : -1;
          return { card: card, ts: isNaN(ts) ? -1 : ts, idx: idx };
        })
        .sort(function (a, b) {
          if (b.ts !== a.ts) return b.ts - a.ts;
          return a.idx - b.idx;
        })
        .forEach(function (entry) {
          container.appendChild(entry.card);
        });
    });
  }

  function formatDateLabel(dateStr) {
    var parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    var month = MONTHS[parseInt(parts[1], 10) - 1] || parts[1];
    var day = parseInt(parts[2], 10);
    return month + ' ' + day + ', ' + parts[0];
  }

  function renderActivityGraph(container, username, data) {
    var graphEl = container.querySelector('[data-activity-field="graph"]');
    var footerEl = container.querySelector('[data-activity-field="footer"]');
    var totalEl = container.querySelector('[data-activity-field="total"]');
    if (!graphEl || !data || !Array.isArray(data.contributions) || !data.contributions.length) {
      renderActivityFallback(container, username);
      return;
    }

    var contributions = data.contributions;
    var firstParts = contributions[0].date.split('-');
    var firstDate = new Date(Date.UTC(+firstParts[0], +firstParts[1] - 1, +firstParts[2]));
    var firstDow = firstDate.getUTCDay();

    var cell = 11;
    var gap = 3;
    var step = cell + gap;
    var topPad = 16;
    var numCols = Math.ceil((firstDow + contributions.length) / 7);
    var width = numCols * step - gap;
    var height = topPad + 7 * step - gap;

    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('class', 'github-activity-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'GitHub contribution activity');

    var totalCount = 0;
    var lastMonthLabelCol = -4;

    contributions.forEach(function (item, idx) {
      var pos = firstDow + idx;
      var col = Math.floor(pos / 7);
      var row = pos % 7;

      var count = typeof item.count === 'number' ? item.count : 0;
      totalCount += count;

      var level = typeof item.level === 'number' ? Math.max(0, Math.min(4, item.level)) : 0;

      var p = item.date.split('-');
      var dayOfMonth = parseInt(p[2], 10);
      var monthIdx = parseInt(p[1], 10) - 1;
      if ((dayOfMonth === 1 || (idx === 0 && dayOfMonth <= 7)) && col - lastMonthLabelCol >= 3) {
        var label = document.createElementNS(SVG_NS, 'text');
        label.setAttribute('x', String(col * step));
        label.setAttribute('y', '10');
        label.setAttribute('class', 'gh-month-label');
        label.textContent = MONTHS[monthIdx] || '';
        svg.appendChild(label);
        lastMonthLabelCol = col;
      }

      var rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(col * step));
      rect.setAttribute('y', String(topPad + row * step));
      rect.setAttribute('width', String(cell));
      rect.setAttribute('height', String(cell));
      rect.setAttribute('rx', '2');
      rect.setAttribute('ry', '2');
      rect.setAttribute('class', 'gh-day gh-level-' + level);

      var title = document.createElementNS(SVG_NS, 'title');
      var noun = count === 1 ? 'contribution' : 'contributions';
      title.textContent = (count === 0 ? 'No' : String(count)) + ' ' + noun + ' on ' + formatDateLabel(item.date);
      rect.appendChild(title);

      svg.appendChild(rect);
    });

    graphEl.textContent = '';
    graphEl.appendChild(svg);

    if (totalEl) {
      totalEl.textContent = totalCount.toLocaleString() + ' contributions in the last year';
    }
    if (footerEl) {
      footerEl.hidden = false;
    }
  }

  function renderActivityFallback(container, username) {
    var graphEl = container.querySelector('[data-activity-field="graph"]');
    if (!graphEl) return;
    var img = document.createElement('img');
    img.src = 'https://ghchart.rshah.org/' + encodeURIComponent(username);
    img.alt = username + ' GitHub contribution activity';
    img.className = 'github-activity-fallback';
    graphEl.textContent = '';
    graphEl.appendChild(img);
  }

  function initActivity() {
    var activityCards = Array.prototype.slice.call(document.querySelectorAll('[data-github-activity]'));
    activityCards.forEach(function (container) {
      var username = container.getAttribute('data-github-activity');
      if (!username) return;

      fetchJSON(
        'https://github-contributions-api.jogruber.de/v4/' + encodeURIComponent(username) + '?y=last',
        'activity:' + username.toLowerCase()
      )
        .then(function (data) {
          renderActivityGraph(container, username, data);
        })
        .catch(function () {
          renderActivityFallback(container, username);
        });
    });
  }

  function initRepositories() {
    initActivity();

    var repoCards = Array.prototype.slice.call(document.querySelectorAll('[data-github-repo]'));
    if (!repoCards.length) return;

    var ghHeaders = { Accept: 'application/vnd.github+json' };
    var ownerCounts = {};

    repoCards.forEach(function (card) {
      var fullName = card.getAttribute('data-github-repo');
      if (!fullName) return;
      var owner = fullName.split('/')[0];
      if (owner) {
        var key = owner.toLowerCase();
        ownerCounts[key] = ownerCounts[key] || { owner: owner, count: 0 };
        ownerCounts[key].count += 1;
      }
    });

    var reposByFullName = {};
    var batchPromises = [];

    Object.keys(ownerCounts).forEach(function (key) {
      if (ownerCounts[key].count < 2) return;
      var owner = ownerCounts[key].owner;
      var p = fetchJSON(
        'https://api.github.com/users/' + encodeURIComponent(owner) + '/repos?per_page=100',
        'user_repos:' + key,
        ghHeaders
      )
        .then(function (repos) {
          if (Array.isArray(repos)) {
            repos.forEach(function (repo) {
              if (repo && repo.full_name) {
                reposByFullName[repo.full_name.toLowerCase()] = repo;
              }
            });
          }
        })
        .catch(function () {});
      batchPromises.push(p);
    });

    Promise.all(batchPromises).then(function () {
      var individualPromises = [];

      repoCards.forEach(function (card) {
        var fullName = card.getAttribute('data-github-repo');
        if (!fullName) return;

        var key = fullName.toLowerCase();
        if (reposByFullName[key]) {
          populateRepoCard(card, reposByFullName[key]);
          return;
        }

        var parts = fullName.split('/');
        if (parts.length !== 2) return;

        var p = fetchJSON(
          'https://api.github.com/repos/' + encodeURIComponent(parts[0]) + '/' + encodeURIComponent(parts[1]),
          'repo:' + key,
          ghHeaders
        )
          .then(function (repo) {
            populateRepoCard(card, repo);
          })
          .catch(function () {});
        individualPromises.push(p);
      });

      Promise.all(individualPromises).then(sortRepoGrids);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRepositories);
  } else {
    initRepositories();
  }
})();
