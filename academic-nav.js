(() => {
  // Keep the section index in sync with direct links and manual scrolling.
  const sectionLinks = [...document.querySelectorAll('.section-drip-nav a')];
  const sections = sectionLinks.map(link => document.querySelector(link.hash));
  function markSection() {
    const atEnd = document.documentElement.scrollHeight > innerHeight + 2 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let active = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= 120) active = index;
    });
    if (atEnd) {
      // Several short sections can share the same final scroll position.
      const target = sections.findIndex(section => '#' + section.id === location.hash);
      active = target >= 0 && sections[target].getBoundingClientRect().top >= 0
        ? target : sections.length - 1;
    }
    sectionLinks.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', markSection, {passive: true});
  window.addEventListener('resize', markSection);
  window.addEventListener('hashchange', markSection);
  markSection();
})();
