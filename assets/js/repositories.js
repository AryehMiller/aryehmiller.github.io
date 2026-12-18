(function () {
  var CACHE_PREFIX = 'gh_cards_v1:';
  var CACHE_TTL_MS = 15 * 60 * 1000;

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

  function populateUserCard(card, user) {
    if (!user) return;

    var nameEl = card.querySelector('[data-user-field="name"]');
    if (nameEl && user.name) {
      nameEl.textContent = user.name;
    }

    var bioEl = card.querySelector('[data-user-field="bio"]');
    if (bioEl && user.bio) {
      bioEl.textContent = user.bio;
      bioEl.hidden = false;
    }

    var avatarEl = card.querySelector('.repo-user-avatar');
    var fallbackIcon = card.querySelector('.repo-user-fallback-icon');
    if (avatarEl && user.avatar_url) {
      avatarEl.src = user.avatar_url;
      avatarEl.onload = function () {
        avatarEl.hidden = false;
        if (fallbackIcon) fallbackIcon.hidden = true;
      };
    }

    var statsEl = card.querySelector('[data-user-field="stats"]');
    var reposEl = card.querySelector('[data-user-field="repos"]');
    var followersEl = card.querySelector('[data-user-field="followers"]');
    var followingEl = card.querySelector('[data-user-field="following"]');

    if (reposEl && typeof user.public_repos === 'number') {
      reposEl.textContent = String(user.public_repos);
    }
    if (followersEl && typeof user.followers === 'number') {
      followersEl.textContent = String(user.followers);
    }
    if (followingEl && typeof user.following === 'number') {
      followingEl.textContent = String(user.following);
    }
    if (statsEl) {
      statsEl.hidden = false;
    }
  }

  function populateRepoCard(card, repo) {
    if (!repo) return;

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

  function initRepositories() {
    var userCards = Array.prototype.slice.call(document.querySelectorAll('[data-github-user]'));
    var repoCards = Array.prototype.slice.call(document.querySelectorAll('[data-github-repo]'));

    if (!userCards.length && !repoCards.length) return;

    var reposByFullName = {};
    var userRepoPromises = [];

    userCards.forEach(function (card) {
      var username = card.getAttribute('data-github-user');
      if (!username) return;

      fetchJSON(
        'https://api.github.com/users/' + encodeURIComponent(username),
        'user:' + username.toLowerCase()
      )
        .then(function (user) {
          populateUserCard(card, user);
        })
        .catch(function () {});

      var p = fetchJSON(
        'https://api.github.com/users/' + encodeURIComponent(username) + '/repos?per_page=100',
        'user_repos:' + username.toLowerCase()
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

      userRepoPromises.push(p);
    });

    Promise.all(userRepoPromises).then(function () {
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

        fetchJSON(
          'https://api.github.com/repos/' + encodeURIComponent(parts[0]) + '/' + encodeURIComponent(parts[1]),
          'repo:' + key
        )
          .then(function (repo) {
            populateRepoCard(card, repo);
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
