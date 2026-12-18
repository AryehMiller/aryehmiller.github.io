---
layout: page
permalink: /code/
title: code
description: A repository of code I've written for my research.
nav: true
nav_order: 3
---

{% if site.data.repositories.github_users %}
  {% assign primary_user = site.data.repositories.github_users | first %}
  {% include repository/repo_activity.html username=primary_user %}
{% endif %}

{% if site.data.repositories.github_repos %}
<div class="repositories-list">
  {% for repo in site.data.repositories.github_repos %}
    {% include repository/repo.html repository=repo %}
  {% endfor %}
</div>
{% endif %}

<script defer src="{{ '/assets/js/repositories.js' | relative_url }}?v={{ site.time | date: '%s' }}"></script>
