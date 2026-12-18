---
layout: page
permalink: /code/
title: code
description: A repository of code I've written for my research.
nav: true
nav_order: 3
---

{% if site.data.repositories.github_repos %}
<ul class="repo-list">
  {% for repo in site.data.repositories.github_repos %}
    {% include repository/repo.html repository=repo %}
  {% endfor %}
</ul>
{% endif %}

<script defer src="{{ '/assets/js/repositories.js' | relative_url }}"></script>
