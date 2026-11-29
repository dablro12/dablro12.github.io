(() => {
  'use strict';

  // 1. Dynamic copyright year (preserving mixed-case name)
  const copyrightEl = document.getElementById('copyright');
  if (copyrightEl) {
    const year = Math.max(2026, new Date().getFullYear());
    copyrightEl.textContent = `\u00A9 ${year} Daehyeon (Eiden) Choe`;
  }

  // 2. Active-section scrollspy for masthead navigation
  const navLinks = Array.from(document.querySelectorAll('.masthead nav a[href^="#"]'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      return section ? { id, link, section } : null;
    })
    .filter(Boolean);

  function setActiveNav(activeId) {
    sections.forEach(({ id, link }) => {
      const isCurrent = id === activeId;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if (sections.length > 0) {
    if ('IntersectionObserver' in window) {
      const visibleSections = new Set();
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleSections.add(entry.target.id);
            } else {
              visibleSections.delete(entry.target.id);
            }
          });

          if (visibleSections.size > 0) {
            const firstVisible = sections.find(({ id }) => visibleSections.has(id));
            if (firstVisible) {
              setActiveNav(firstVisible.id);
            }
          }
        },
        {
          rootMargin: '-96px 0px -55% 0px',
          threshold: 0
        }
      );

      sections.forEach(({ section }) => observer.observe(section));
    }

    // Ensure bottom-most section highlights when scrolled to page end
    window.addEventListener(
      'scroll',
      () => {
        const atBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (atBottom) {
          setActiveNav(sections[sections.length - 1].id);
        }
      },
      { passive: true }
    );
  }

  // 3. Research category filter pills & orphan grid cell balancing
  const filterButtons = Array.from(document.querySelectorAll('.filter-pill[data-filter]'));
  const projectCards = Array.from(document.querySelectorAll('#project-grid .project'));

  function updateGridBalance() {
    projectCards.forEach((card) => card.classList.remove('project-wide'));
    const visibleRegular = projectCards.filter(
      (card) => !card.hidden && !card.classList.contains('featured')
    );
    if (visibleRegular.length % 2 === 1) {
      visibleRegular[visibleRegular.length - 1].classList.add('project-wide');
    }
  }

  if (filterButtons.length > 0 && projectCards.length > 0) {
    // Sync filter pill counts directly from cards in DOM
    filterButtons.forEach((btn) => {
      const filter = btn.dataset.filter;
      const countEl = btn.querySelector('.filter-count');
      if (!countEl) return;
      const count =
        filter === 'all'
          ? projectCards.length
          : projectCards.filter((card) => card.dataset.category === filter).length;
      countEl.textContent = String(count);
    });

    updateGridBalance();

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.dataset.filter;

        filterButtons.forEach((other) => {
          const active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        projectCards.forEach((card) => {
          const matches = selected === 'all' || card.dataset.category === selected;
          card.hidden = !matches;
        });

        updateGridBalance();
      });
    });
  }

  // 4. Per-card figure switcher tabs
  const switchers = Array.from(document.querySelectorAll('.figure-switcher'));
  switchers.forEach((switcher) => {
    const media = switcher.closest('.project-media');
    if (!media) return;

    const imageContainer = media.querySelector('.project-image');
    const img = media.querySelector('.project-image img');
    const tabs = Array.from(switcher.querySelectorAll('.figure-tab'));
    if (!imageContainer || !img || tabs.length === 0) return;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const { src, alt, caption, fit } = tab.dataset;
        if (src) img.src = src;
        if (alt) img.alt = alt;
        if (caption) img.dataset.caption = caption;

        imageContainer.classList.toggle('is-diagram', fit === 'contain' || fit === 'diagram');

        tabs.forEach((other) => {
          const active = other === tab;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
    });
  });

  // 5. Accessible Lightbox modal for project figures & certificates
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  if (lightbox && lightboxImg && lightboxCaption && lightboxClose) {
    let lastTrigger = null;

    function openLightbox(trigger, src, alt, caption) {
      if (!src) return;

      lastTrigger = trigger;
      lightboxImg.src = src;
      lightboxImg.alt = alt || caption || '';
      lightboxCaption.textContent = caption || alt || '';

      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      lightboxClose.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove('lightbox-open');
      lightboxImg.removeAttribute('src');
      if (lastTrigger) {
        lastTrigger.focus();
        lastTrigger = null;
      }
    }

    document.addEventListener('click', (event) => {
      const figTrigger = event.target.closest('.lightbox-trigger');
      if (figTrigger) {
        const img = figTrigger.querySelector('img');
        if (!img) return;
        openLightbox(
          figTrigger,
          img.currentSrc || img.src,
          img.alt || '',
          img.dataset.caption || img.alt || ''
        );
        return;
      }

      const certBtn = event.target.closest('.cert-view-btn[data-lightbox-src]');
      if (certBtn) {
        const { lightboxSrc, lightboxCaption: caption } = certBtn.dataset;
        openLightbox(certBtn, lightboxSrc, caption || certBtn.textContent.trim(), caption || '');
      }
    });

    lightboxClose.addEventListener('click', closeLightbox);

    lightbox.addEventListener('click', (event) => {
      if (event.target.dataset && event.target.dataset.close === 'true') {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') {
        closeLightbox();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        lightboxClose.focus();
      }
    });
  }
})();
