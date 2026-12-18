---
layout: page
permalink: /code/
title: code
description: A repository of code I've written for my research.
nav: true
nav_order: 3
---

## My Profile

{% if site.data.repositories.github_users %}
<div class="repositories-profile">
  {% for user in site.data.repositories.github_users %}
    {% include repository/repo_user.html username=user %}
  {% endfor %}
</div>
{% endif %}

## Research Code

{% if site.data.repositories.github_repos %}
<div class="repositories-grid">
  {% for repo in site.data.repositories.github_repos %}
    {% include repository/repo.html repository=repo %}
  {% endfor %}
</div>
{% endif %}

<script defer src="{{ '/assets/js/repositories.js' | relative_url }}"></script>
