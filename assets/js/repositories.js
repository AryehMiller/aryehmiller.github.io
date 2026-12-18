(function () {
  var CACHE_PREFIX = 'gh_repos_v2:';
  var CACHE_TTL_MS = 15 * 60 * 1000;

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

  function fetchJSON(url, cacheKey) {
    var cached = readCache(cacheKey);
    if (cached) return Promise.resolve(cached);

    return fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('GitHub API status ' + res.status);
        return res.json();
      })
      .then(function (data) {
        writeCache(cacheKey, data);
        return data;
      });
  }

  function formatUpdated(isoString) {
    if (!isoString) return '';
    var d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return 'Updated ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }

  function populateRepoRow(row, repo) {
    if (!repo) return;

    var descEl = row.querySelector('[data-repo-field="description"]');
    if (descEl && repo.description) {
      descEl.textContent = repo.description;
      descEl.hidden = false;
    }

    var langWrap = row.querySelector('[data-repo-field="language-wrap"]');
    var langEl = row.querySelector('[data-repo-field="language"]');
    var dotEl = row.querySelector('[data-repo-field="language-dot"]');
    if (langWrap && langEl && repo.language) {
      langEl.textContent = repo.language;
      if (dotEl) {
        dotEl.style.backgroundColor = LANGUAGE_COLORS[repo.language] || 'var(--global-theme-color)';
      }
      langWrap.hidden = false;
    }

    var starsEl = row.querySelector('[data-repo-field="stars"]');
    if (starsEl && typeof repo.stargazers_count === 'number') {
      starsEl.textContent = String(repo.stargazers_count);
    }

    var forksEl = row.querySelector('[data-repo-field="forks"]');
    if (forksEl && typeof repo.forks_count === 'number') {
      forksEl.textContent = String(repo.forks_count);
    }

    var statsEl = row.querySelector('[data-repo-field="stats"]');
    if (statsEl) {
      statsEl.hidden = false;
    }

    var updatedEl = row.querySelector('[data-repo-field="updated"]');
    var updatedText = formatUpdated(repo.pushed_at || repo.updated_at);
    if (updatedEl && updatedText) {
      updatedEl.textContent = updatedText;
      updatedEl.hidden = false;
    }
  }

  function initRepositories() {
    var repoRows = Array.prototype.slice.call(document.querySelectorAll('[data-github-repo]'));
    if (!repoRows.length) return;

    var ownerCounts = {};
    repoRows.forEach(function (row) {
      var fullName = row.getAttribute('data-github-repo');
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
        'user_repos:' + key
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
      repoRows.forEach(function (row) {
        var fullName = row.getAttribute('data-github-repo');
        if (!fullName) return;

        var key = fullName.toLowerCase();
        if (reposByFullName[key]) {
          populateRepoRow(row, reposByFullName[key]);
          return;
        }

        var parts = fullName.split('/');
        if (parts.length !== 2) return;

        fetchJSON(
          'https://api.github.com/repos/' + encodeURIComponent(parts[0]) + '/' + encodeURIComponent(parts[1]),
          'repo:' + key
        )
          .then(function (repo) {
            populateRepoRow(row, repo);
          })
          .catch(function () {});
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRepositories);
  } else {
    initRepositories();
  }
})();
