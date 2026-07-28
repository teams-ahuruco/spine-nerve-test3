(function () {
  'use strict';

  const icon = (name, size, cls) => window.SNG_ICONS.svg(name, size, cls);
  const { blogPosts, spineRegions, clinics } = window.SNG_DATA;

  const state = {
    activeTab: 'blog',
    mobileMenuOpen: false,
    blogSearch: '',
    activePostId: null,
    userLikes: {},
    likes: Object.fromEntries(blogPosts.map(p => [p.id, p.likes])),
    visibleCount: 3,
    selectedRegion: 'lumbar',
    activeClinic: 'accra',
    playingVideos: {},
    testimonialsExpanded: false,
    careGuidesExpanded: false
  };
  let revealObserver = null;

  function defaultCardCount() {
    return window.matchMedia('(min-width: 768px)').matches ? 6 : 3;
  }

  function resetVisibleCount() {
    state.visibleCount = defaultCardCount();
  }

  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function setActiveTab(tab) {
    state.activeTab = tab;
    document.getElementById('panel-blog').classList.toggle('hidden', tab !== 'blog');
    document.getElementById('panel-anatomy').classList.toggle('hidden', tab !== 'anatomy');
    document.getElementById('tab-blog').className = tab === 'blog'
      ? 'px-5 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all tab-active'
      : 'px-5 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all tab-inactive';
    document.getElementById('tab-anatomy').className = tab === 'anatomy'
      ? 'px-5 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all tab-active'
      : 'px-5 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all tab-inactive';
  }

  function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    const toggle = document.getElementById('menu-toggle');
    state.mobileMenuOpen = !state.mobileMenuOpen;
    menu.classList.toggle('is-open', state.mobileMenuOpen);
    document.body.classList.toggle('mobile-menu-open', state.mobileMenuOpen);
    document.getElementById('menu-icon-open').classList.toggle('hidden', state.mobileMenuOpen);
    document.getElementById('menu-icon-close').classList.toggle('hidden', !state.mobileMenuOpen);
    if (toggle) toggle.setAttribute('aria-expanded', String(state.mobileMenuOpen));
  }

  function closeMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    state.mobileMenuOpen = false;
    document.getElementById('mobile-menu').classList.remove('is-open');
    document.body.classList.remove('mobile-menu-open');
    document.getElementById('menu-icon-open').classList.remove('hidden');
    document.getElementById('menu-icon-close').classList.add('hidden');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function getFilteredPosts() {
    const q = state.blogSearch.toLowerCase();
    return blogPosts.filter(p =>
      !q || p.title.toLowerCase().includes(q) ||
      p.excerpt.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  function renderBlogGrid() {
    const posts = getFilteredPosts();
    const grid = document.getElementById('blog-grid');
    const empty = document.getElementById('blog-empty');
    const moreBtn = document.getElementById('blog-more-btn');
    const moreBtnLabel = moreBtn.querySelector('span');

    if (posts.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      moreBtn.classList.add('hidden');
      return;
    }

    empty.classList.add('hidden');
    const visible = posts.slice(0, state.visibleCount);
    grid.innerHTML = visible.map(post => `
      <div class="space-y-2 group cursor-pointer flex flex-col justify-between" data-post-id="${post.id}">
        <div class="space-y-2">
          <div class="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 shadow-sm border border-gray-150 transition-all duration-300 group-hover:shadow-md">
            <img src="${esc(post.image)}" alt="${esc(post.title)}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102" referrerpolicy="no-referrer" loading="lazy"/>
            <span class="absolute top-2.5 left-2.5 bg-brand-blue/90 backdrop-blur-sm px-2.5 py-0.5 rounded-full text-[8px] font-bold text-white uppercase tracking-wider">${esc(post.category)}</span>
          </div>
          <div class="space-y-1.5 px-1">
            <div class="flex items-center gap-2.5 text-[10px] text-gray-400 font-medium font-mono">
              <span class="flex items-center gap-1">${icon('calendar', 11)} ${esc(post.publishDate)}</span>
              <span class="w-1 h-1 bg-gray-300 rounded-full"></span>
              <span class="flex items-center gap-1">${icon('clock', 11)} ${esc(post.readTime)}</span>
            </div>
            <h4 class="font-display font-semibold text-sm text-brand-blue tracking-tight leading-snug group-hover:text-brand-green transition-colors line-clamp-2">${esc(post.title)}</h4>
            <p class="text-gray-500 text-xs leading-relaxed line-clamp-2">${esc(post.excerpt)}</p>
          </div>
        </div>
        <div class="px-1 flex items-center gap-1 text-[10px] font-bold text-brand-green self-start">
          <span>Read Article</span>${icon('chevronRight', 11, 'transition-transform group-hover:translate-x-0.5')}
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('[data-post-id]').forEach(el => {
      el.addEventListener('click', () => openBlogModal(el.dataset.postId));
    });

    const defaultCount = defaultCardCount();
    const canToggleList = posts.length > defaultCount;
    const isExpanded = state.visibleCount >= posts.length;

    moreBtn.classList.toggle('hidden', !canToggleList);
    if (canToggleList && moreBtnLabel) {
      moreBtnLabel.textContent = isExpanded ? 'View Less Articles' : 'View More Articles';
    }

    registerScrollRevealTargets(grid);
  }

  function renderContentBlock(el) {
    switch (el.type) {
      case 'p': return `<p>${esc(el.text)}</p>`;
      case 'h3': return `<h3 class="font-display font-bold text-lg text-brand-blue pt-3 border-b border-gray-100 pb-1">${esc(el.text)}</h3>`;
      case 'quote': return `<div class="border-l-4 border-brand-green bg-[#FAFDFB] p-4 rounded-r-xl italic font-medium text-slate-800 my-4 text-xs sm:text-sm">${esc(el.text)}</div>`;
      case 'list': return `<ul class="space-y-2 pl-5 list-disc my-3 text-xs sm:text-sm">${el.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
      default: return '';
    }
  }

  function openBlogModal(postId) {
    const post = blogPosts.find(p => p.id === postId);
    if (!post) return;
    state.activePostId = postId;
    document.title = `${post.title} | Spine & Nerve Ghana`;

    const related = blogPosts.filter(p => p.id !== postId).slice(0, 2);
    const liked = state.userLikes[postId];

    document.getElementById('blog-modal-body').innerHTML = `
      <div class="flex items-center justify-between border-b border-gray-100 px-6 py-4 bg-[#FAFDFB]">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-white bg-brand-blue px-2.5 py-0.5 rounded-full uppercase tracking-wider">${esc(post.category)}</span>
          <span class="text-xs font-mono text-gray-400">${esc(post.readTime)}</span>
        </div>
        <button type="button" id="close-blog-modal" class="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-slate-800 transition-colors" aria-label="Close article">${icon('x', 16)}</button>
      </div>
      <div class="overflow-y-auto p-6 md:p-8 space-y-6">
        <h2 class="font-display text-2xl md:text-3xl font-extrabold text-brand-blue tracking-tight leading-tight">${esc(post.title)}</h2>
        <div class="flex items-center justify-between border-y border-gray-100 py-3.5">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full border border-brand-green/35 bg-brand-accent-light flex items-center justify-center text-brand-blue" aria-label="${esc(post.author.name)} profile icon">
              ${icon('user', 18)}
            </div>
            <div>
              <p class="text-xs font-bold text-brand-blue leading-none">${esc(post.author.name)}</p>
              <p class="text-[10px] text-gray-500 font-mono mt-0.5">${esc(post.author.role)} • Spine &amp; Nerve Ghana</p>
            </div>
          </div>
          <div class="flex items-center gap-2.5 text-gray-400 text-xs font-mono">${icon('calendar', 13)}<span>${esc(post.publishDate)}</span></div>
        </div>
        <div class="rounded-2xl overflow-hidden h-56 md:h-72 bg-slate-50 border border-gray-100">
          <img src="${esc(post.image)}" alt="${esc(post.title)}" class="w-full h-full object-cover" referrerpolicy="no-referrer"/>
        </div>
        <div class="space-y-4 text-slate-700 text-sm leading-relaxed">${post.content.map(renderContentBlock).join('')}</div>
        <div class="border-t border-gray-100 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-8">
          <div class="flex items-center gap-3">
            <button type="button" id="like-btn" class="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${liked ? 'bg-brand-green/10 text-brand-green border-brand-green' : 'bg-white text-gray-500 border-gray-200 hover:text-brand-blue hover:bg-slate-50'}">
              ${icon('thumbsUp', 13, liked ? 'fill-brand-green' : '')}<span>${state.likes[postId]} Likes</span>
            </button>
            <button type="button" id="share-btn" class="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white text-gray-500 border border-gray-200 hover:text-brand-blue hover:bg-slate-50 transition-colors">${icon('share2', 13)}<span>Share</span></button>
          </div>
          <a href="#appointment-booking" id="modal-book-link" class="bg-brand-blue hover:bg-brand-blue/95 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all text-center flex items-center justify-center gap-1.5"><span>Request Spine Consultation</span>${icon('arrowRight', 13)}</a>
        </div>
        <div class="border-t border-gray-150 pt-8 mt-4 space-y-4">
          <h4 class="font-display font-bold text-sm text-brand-blue">Related Publications</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4" id="related-posts">
            ${related.map(r => `
              <div class="p-4 border border-gray-100 hover:border-brand-green/35 rounded-xl bg-slate-50/50 cursor-pointer hover:bg-white hover:shadow-sm transition-all text-left flex gap-3 items-center" data-related-id="${r.id}">
                <img src="${esc(r.image)}" alt="${esc(r.title)}" class="w-12 h-12 rounded-lg object-cover shrink-0" referrerpolicy="no-referrer"/>
                <div class="min-w-0">
                  <p class="text-[10px] text-brand-green font-mono font-bold uppercase tracking-wider">${esc(r.category)}</p>
                  <h5 class="font-display font-bold text-xs text-brand-blue truncate mt-0.5">${esc(r.title)}</h5>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('blog-modal').classList.remove('hidden');
    document.body.classList.add('modal-open');

    document.getElementById('close-blog-modal').addEventListener('click', closeBlogModal);
    document.getElementById('like-btn').addEventListener('click', () => toggleLike(postId));
    document.getElementById('share-btn').addEventListener('click', () => alert('Link copied to clipboard!'));
    document.getElementById('modal-book-link').addEventListener('click', closeBlogModal);
    document.querySelectorAll('[data-related-id]').forEach(el => {
      el.addEventListener('click', () => openBlogModal(el.dataset.relatedId));
    });
  }

  function closeBlogModal() {
    document.getElementById('blog-modal').classList.add('hidden');
    document.body.classList.remove('modal-open');
    state.activePostId = null;
    document.title = 'Back Pain & Neck Pain Treatment in Accra, Ghana | Non Surgical Spine Care';
  }

  function toggleLike(postId) {
    if (state.userLikes[postId]) {
      state.likes[postId]--;
      delete state.userLikes[postId];
    } else {
      state.likes[postId]++;
      state.userLikes[postId] = true;
    }
    openBlogModal(postId);
  }

  function renderAnatomy() {
    const region = spineRegions.find(r => r.id === state.selectedRegion) || spineRegions[0];
    const iconMap = { cervical: 'layers', lumbar: 'activity', peripheral: 'sparkles' };

    document.getElementById('anatomy-buttons').innerHTML = spineRegions.map(r => {
      const active = r.id === state.selectedRegion;
      return `
        <button type="button" data-region="${r.id}" class="w-full text-left p-5 rounded-2xl border transition-all relative overflow-hidden flex items-center justify-between cursor-pointer ${active ? 'bg-brand-blue border-brand-blue text-white shadow-lg' : 'bg-white hover:bg-gray-50 border-gray-150 text-gray-700'}">
          <div class="flex items-center gap-3">
            <div class="p-2 rounded-xl ${active ? 'bg-brand-green text-brand-blue' : 'bg-gray-100 text-brand-blue'}">${icon(iconMap[r.id], 20)}</div>
            <div>
              <h4 class="font-display font-bold text-base leading-tight ${active ? 'text-white' : 'text-brand-blue'}">${esc(r.name)}</h4>
              <p class="text-xs mt-1 font-mono ${active ? 'text-brand-green/80' : 'text-gray-400'}">${esc(r.medicalTerm)}</p>
            </div>
          </div>
          <div class="transition-transform duration-300 ${active ? 'rotate-90 text-brand-green' : 'text-gray-300'}">${icon('chevronDown', 18, '-rotate-90')}</div>
        </button>
      `;
    }).join('');

    document.getElementById('anatomy-buttons').querySelectorAll('[data-region]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedRegion = btn.dataset.region;
        renderAnatomy();
      });
    });

    document.getElementById('anatomy-detail').innerHTML = `
      <div class="bg-white border border-gray-100 shadow-xl rounded-3xl p-5 md:p-6 flex flex-col justify-between h-full panel-in">
        <div class="space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 pb-4 gap-3">
            <div>
              <span class="text-xs font-mono font-bold text-brand-green uppercase bg-brand-green/10 px-3 py-1 rounded-full">${esc(region.medicalTerm)}</span>
              <h3 class="font-display text-2xl md:text-3xl font-extrabold text-brand-blue mt-2">${esc(region.title)}</h3>
            </div>
            <div class="flex items-center gap-1.5 text-xs text-brand-blue font-semibold bg-brand-accent-light px-3 py-1.5 rounded-xl self-start md:self-auto uppercase">${icon('activity', 14, 'text-brand-green shrink-0 animate-pulse')} Live Treatment Focus</div>
          </div>
          <p class="text-gray-600 text-sm md:text-base leading-relaxed">${esc(region.description)}</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div class="space-y-2 bg-brand-accent-light/40 border border-brand-green/10 p-4 rounded-xl">
              <h4 class="font-display font-bold text-sm text-brand-blue uppercase tracking-wider flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-brand-green"></span>Key Benefits For You</h4>
              <ul class="space-y-2.5">${region.symptoms.map(s => `<li class="flex items-start gap-2.5 text-xs md:text-sm text-gray-700 font-medium"><span class="text-brand-green shrink-0 mt-0.5">${icon('checkCircle2', 15)}</span><span>${esc(s)}</span></li>`).join('')}</ul>
            </div>
            <div class="space-y-3 bg-brand-blue/[0.02] border border-brand-blue/10 p-5 rounded-2xl flex flex-col justify-between">
              <div>
                <h4 class="font-display font-bold text-sm text-brand-blue uppercase tracking-wider flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-brand-blue"></span>How Our Treatment Helps</h4>
                <p class="text-gray-600 text-xs md:text-sm leading-relaxed mt-2.5">${esc(region.decompressionImpact)}</p>
              </div>
              <div class="pt-4 mt-auto"><a href="#appointment-booking" class="inline-flex items-center gap-2 text-xs font-bold text-brand-blue border-b-2 border-brand-green pb-0.5 hover:text-brand-green transition-all">Ask Our Doctors About This Treatment →</a></div>
            </div>
          </div>
        </div>
        <div class="border-t border-gray-150 pt-6 mt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <span>No mechanical cracking or popping.</span>
          <span class="font-bold text-brand-blue">Proven Gentle Treatments</span>
        </div>
      </div>
    `;

    registerScrollRevealTargets(document.getElementById('anatomical-selector'));
  }

  function renderClinic() {
    const clinic = clinics.find(c => c.id === state.activeClinic) || clinics[0];

    document.querySelectorAll('[data-clinic-tab]').forEach(btn => {
      const active = btn.dataset.clinicTab === state.activeClinic;
      btn.className = `px-5 py-2.5 rounded-xl text-xs font-bold font-display transition-all duration-350 relative ${active ? 'location-tab-active' : 'text-gray-500 hover:text-brand-blue'}`;
    });

    document.getElementById('clinic-card').innerHTML = `
      <div class="bg-white border border-gray-150/80 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4 panel-in">
        <div class="space-y-4">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-1.5 bg-brand-green/10 border border-brand-green/20 px-2.5 py-1 rounded-full text-[10px] font-bold text-brand-green uppercase tracking-wider font-mono">${icon('shieldCheck', 11)}<span>Verified Ghana Branch</span></div>
            <h3 class="font-display font-bold text-lg sm:text-xl text-brand-blue tracking-tight">${esc(clinic.name)}</h3>
          </div>
          <div class="space-y-1 pb-4 border-b border-gray-100">
            <p class="text-[10px] uppercase font-bold text-gray-400 tracking-wider font-mono flex items-center gap-1.5">${icon('mapPin', 12, 'text-brand-green')}<span>Physical Address</span></p>
            <p class="text-xs text-brand-blue font-medium leading-relaxed pl-4">${esc(clinic.address)}</p>
            <p class="text-[11px] text-gray-500 italic pl-4">${esc(clinic.landmark)}</p>
          </div>
          <div class="space-y-1 pb-4 border-b border-gray-100">
            <p class="text-[10px] uppercase font-bold text-gray-400 tracking-wider font-mono flex items-center gap-1.5">${icon('clock', 12, 'text-brand-green')}<span>Opening Hours</span></p>
            <div class="space-y-1 pl-4">${clinic.hours.map(h => `<p class="text-xs text-brand-blue font-medium">${esc(h)}</p>`).join('')}</div>
          </div>
          <div class="space-y-1">
            <p class="text-[10px] uppercase font-bold text-gray-400 tracking-wider font-mono flex items-center gap-1.5">${icon('phone', 12, 'text-brand-green')}<span>Direct Clinic Hotline</span></p>
            <div class="pl-4"><a href="tel:${clinic.phoneRaw}" class="text-sm font-bold text-brand-green hover:underline flex items-center gap-1">${esc(clinic.phone)}</a></div>
          </div>
        </div>
        <div class="pt-3">
          <a href="${esc(clinic.directionsUrl)}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue/90 text-white text-xs font-bold py-3 px-5 rounded-2xl shadow-sm transition-all duration-300 hover:-translate-y-0.5">${icon('navigation', 14, 'fill-white')}<span>Get Directions on Google Maps</span>${icon('arrowRight', 14)}</a>
        </div>
      </div>
    `;

    registerScrollRevealTargets(document.getElementById('locations'));
  }


  function renderTestimonialsToggle() {
    const extras = Array.from(document.querySelectorAll('[data-testimonial-extra]'));
    const toggleBtn = document.getElementById('testimonials-toggle-btn');
    const toggleLabel = document.getElementById('testimonials-toggle-label');

    if (!toggleBtn) return;
    if (!extras.length) {
      toggleBtn.classList.add('hidden');
      return;
    }

    // Base grid shows 3; on desktop default to 6 total (3 extras), mobile keeps 3.
    const baseVisible = 3;
    const extrasShownByDefault = Math.max(0, defaultCardCount() - baseVisible);

    extras.forEach((card, index) => {
      const showByDefault = index < extrasShownByDefault;
      card.classList.toggle('hidden', !(state.testimonialsExpanded || showByDefault));
    });

    const hasMoreThanDefault = extras.length > extrasShownByDefault;
    toggleBtn.classList.toggle('hidden', !hasMoreThanDefault);

    if (toggleLabel) {
      toggleLabel.textContent = state.testimonialsExpanded ? 'View Less Videos' : 'View More Videos';
    }
  }

  function initTestimonialsToggle() {
    const toggleBtn = document.getElementById('testimonials-toggle-btn');
    if (!toggleBtn) return;

    toggleBtn.addEventListener('click', () => {
      state.testimonialsExpanded = !state.testimonialsExpanded;
      renderTestimonialsToggle();
      registerScrollRevealTargets(document.getElementById('testimonials'));
    });

    window.addEventListener('resize', () => {
      renderTestimonialsToggle();
    });

    renderTestimonialsToggle();
  }

  function renderCareGuidesToggle() {
    const extras = Array.from(document.querySelectorAll('[data-guide-extra]'));
    const toggleBtn = document.getElementById('care-guides-toggle-btn');
    const toggleLabel = document.getElementById('care-guides-toggle-label');

    if (!toggleBtn) return;
    if (!extras.length) {
      toggleBtn.classList.add('hidden');
      return;
    }

    extras.forEach((card) => {
      card.classList.toggle('hidden', !state.careGuidesExpanded);
    });

    toggleBtn.classList.remove('hidden');
    if (toggleLabel) {
      toggleLabel.textContent = state.careGuidesExpanded ? 'View Less Guides' : 'View More Guides';
    }
  }

  function initCareGuidesToggle() {
    const toggleBtn = document.getElementById('care-guides-toggle-btn');
    if (!toggleBtn) return;

    toggleBtn.addEventListener('click', () => {
      state.careGuidesExpanded = !state.careGuidesExpanded;
      renderCareGuidesToggle();
      registerScrollRevealTargets(document.getElementById('care-guides'));
    });

    renderCareGuidesToggle();
  }

  async function sendAppointmentEmail(data, bookingId, locationLabel, conditionLabel) {
    // Key stays server-side only (Vercel/Netlify/local .env → /api/appointments)
    if (!window.location.protocol.startsWith('http')) {
      throw new Error(
        'Bookings require the live site (or local server). Open the Vercel URL instead of a local HTML file.'
      );
    }

    const response = await fetch('/api/appointments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        bookingId,
        fullName: data.fullName,
        phone: data.phone,
        email: data.email,
        preferredLocation: locationLabel,
        preferredDate: data.preferredDate,
        conditionType: conditionLabel,
        message: data.message || 'N/A'
      })
    });

    let result = {};
    try {
      result = await response.json();
    } catch (_) {
      result = {};
    }

    if (!response.ok) {
      throw new Error(result.error || 'Failed to send appointment email.');
    }

    return result;
  }

  function initBooking() {
    const form = document.getElementById('booking-form');
    const container = document.getElementById('booking-container');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      if (!data.fullName || !data.phone || !data.email || !data.preferredDate) return;

      const submitBtn = form.querySelector('[type=submit]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<svg class="animate-spin h-5 w-5 text-white icon" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg> Scheduling Consultation...`;

      try {
        const bookingId = 'SN-' + Math.floor(100000 + Math.random() * 900000);
        const locationLabel = data.preferredLocation === 'Accra-East-Legon' ? 'Accra, 50 Mensah Wood Ave' : 'Takoradi, Anaji Hills';
        const conditionLabel = { 'spinal-decompression': 'Back Pain, Neck Pain & Pinched Nerves', 'neuropathy': 'Numbness, Tingling & Neuropathy', 'general-evaluation': 'Sciatica, Disc Issues & General Checkup' }[data.conditionType] || data.conditionType;

        await sendAppointmentEmail(data, bookingId, locationLabel, conditionLabel);

        container.innerHTML = `
          <div class="bg-white border border-gray-100 shadow-2xl rounded-3xl max-w-2xl mx-auto overflow-hidden panel-in">
            <div class="bg-brand-blue text-white p-8 text-center relative">
              <div class="inline-flex items-center justify-center p-3 bg-brand-green/20 text-brand-green rounded-full mb-4">${icon('checkCircle', 36)}</div>
              <h3 class="font-display text-2xl md:text-3xl font-extrabold">Appointment Reserved!</h3>
              <p class="text-xs text-gray-300 uppercase tracking-widest font-mono mt-1 font-bold">Consultation Ticket ID: ${bookingId}</p>
            </div>
            <div class="p-6 md:p-8 space-y-6">
              <div class="bg-brand-accent-light/60 border border-brand-green/20 rounded-2xl p-5 space-y-4">
                <h4 class="font-display font-bold text-sm text-brand-blue uppercase tracking-wider">Patient Entry Pass Details</h4>
                <div class="grid grid-cols-2 gap-y-4 gap-x-2 text-xs md:text-sm">
                  <div><span class="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Patient Name</span><p class="font-bold text-brand-dark mt-0.5">${esc(data.fullName)}</p></div>
                  <div><span class="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Clinic Location</span><p class="font-bold text-brand-dark mt-0.5">${esc(locationLabel)}</p></div>
                  <div><span class="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Scheduled Date</span><p class="font-bold text-brand-dark mt-0.5 flex items-center gap-1">${icon('calendar', 14, 'text-brand-green')} ${esc(data.preferredDate)}</p></div>
                  <div><span class="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Treatment Need</span><p class="font-bold text-brand-dark mt-0.5">${esc(conditionLabel)}</p></div>
                </div>
              </div>
              <div class="space-y-3">
                <h5 class="font-display font-bold text-xs text-brand-blue uppercase tracking-wider flex items-center gap-1.5">${icon('clock', 14, 'text-brand-green')} Next Steps for Your Visit</h5>
                <ul class="text-xs text-gray-600 gap-2 flex flex-col pl-1">
                  <li class="flex gap-2 items-start bg-slate-50 p-2.5 rounded-lg border border-slate-100"><span class="text-brand-green text-sm shrink-0">✔</span><span><strong>Bring Your Scans:</strong> Please bring any recent MRI reports or X-rays if you have them.</span></li>
                  <li class="flex gap-2 items-start bg-slate-50 p-2.5 rounded-lg border border-slate-100"><span class="text-brand-green text-sm shrink-0">✔</span><span><strong>Phone Confirmation:</strong> Our friendly team will call you to confirm your appointment time.</span></li>
                  <li class="flex gap-2 items-start bg-slate-50 p-2.5 rounded-lg border border-slate-100"><span class="text-brand-green text-sm shrink-0">✔</span><span><strong>Arrive 10m Early:</strong> This gives you plenty of time to fill out new patient forms comfortably.</span></li>
                </ul>
              </div>
              <div class="flex justify-center border-t border-gray-100 pt-6">
                <button type="button" id="book-another" class="bg-brand-blue hover:bg-brand-blue/90 text-white font-display font-semibold text-xs uppercase tracking-wider px-6 py-3 rounded-xl transition-all shadow-md cursor-pointer">Book Another Session</button>
              </div>
            </div>
          </div>
        `;

        document.getElementById('book-another').addEventListener('click', () => location.reload());
      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Confirm Appointment Request';
        const raw = error && error.message ? error.message : String(error);
        const tip =
          window.location.protocol === 'file:'
            ? '\n\nOpen the live Vercel site to submit bookings.'
            : '';
        alert(`We could not email your booking right now.\n\n${raw}${tip}`);
      }
    });
  }

  async function sendNewsletterEmail(email) {
    if (!window.location.protocol.startsWith('http')) {
      throw new Error(
        'Newsletter signup requires the live site (or local server). Open the Vercel URL instead of a local HTML file.'
      );
    }

    const response = await fetch('/api/newsletter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ email })
    });

    let result = {};
    try {
      result = await response.json();
    } catch (_) {
      result = {};
    }

    if (!response.ok) {
      throw new Error(result.error || 'Failed to send newsletter signup.');
    }

    return result;
  }

  function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;

    const btn = form.querySelector('button[type="submit"]');
    const input = form.querySelector('input[type="email"]');
    const defaultBtnClass =
      'w-full py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 bg-brand-green hover:bg-brand-green/90 text-brand-blue font-bold shadow-md';
    const successBtnClass =
      'w-full py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 bg-brand-green text-brand-blue';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!btn || !input) return;

      const email = input.value.trim();
      if (!email) return;

      const originalLabel = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = 'Sending...';

      try {
        await sendNewsletterEmail(email);
        input.value = '';
        btn.innerHTML = `${icon('check', 12)} Subscribed!`;
        btn.className = successBtnClass;
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = originalLabel;
          btn.className = defaultBtnClass;
        }, 4000);
      } catch (error) {
        btn.disabled = false;
        btn.innerHTML = originalLabel;
        btn.className = defaultBtnClass;
        alert(error.message || 'Could not complete newsletter signup. Please try again.');
      }
    });
  }

  function animateCounter(el) {
    if (!el) return;

    const target = Number(el.dataset.countTarget || 0);
    const suffix = el.dataset.countSuffix || '';
    const durationMs = 2200;
    const startTime = performance.now();
    const existingRaf = Number(el.dataset.countRaf || 0);

    if (existingRaf) cancelAnimationFrame(existingRaf);
    el.textContent = `0${suffix}`;

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);

      el.textContent = `${value}${suffix}`;
      if (progress < 1) {
        el.dataset.countRaf = String(requestAnimationFrame(frame));
      } else {
        el.dataset.countRaf = '0';
      }
    }

    el.dataset.countRaf = String(requestAnimationFrame(frame));
  }

  function initStatsCounters() {
    const counters = Array.from(document.querySelectorAll('[data-count-target]'));
    if (!counters.length) return;

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (entry.target.dataset.countInView !== 'true') {
            entry.target.dataset.countInView = 'true';
            animateCounter(entry.target);
          }
          return;
        }
        entry.target.dataset.countInView = 'false';
      });
    }, {
      threshold: 0.35
    });

    counters.forEach(el => observer.observe(el));
  }

  function isInViewport(el) {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const inTop = rect.top < vh * 0.92;
    const inBottom = rect.bottom > vh * 0.12;
    return inTop && inBottom;
  }

  function initScrollRevealObserver() {
    if (revealObserver || !('IntersectionObserver' in window)) return;

    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, {
      threshold: 0.2,
      rootMargin: '0px 0px -8% 0px'
    });
  }

  function pickRevealMotionClass(el, idx) {
    if (el.matches('nav .max-w-7xl > div')) return 'reveal-from-top';
    if (el.matches('#about .lg\\:col-span-6:first-child')) return 'reveal-from-left';
    if (el.matches('#about .lg\\:col-span-6:last-child')) return 'reveal-from-right';
    if (el.matches('#about .star-rating, #about [href="#appointment-booking"], #about [href="#blog"]')) return 'reveal-pop';
    if (el.matches('#different .max-w-7xl > div > div')) return idx % 2 === 0 ? 'reveal-from-left' : 'reveal-from-right';
    if (el.matches('#solutions .grid > div')) return ['reveal-from-left', 'reveal-from-bottom', 'reveal-from-right'][idx % 3];
    if (el.matches('#care-guides .grid > a')) return ['reveal-from-left', 'reveal-from-bottom', 'reveal-from-right'][idx % 3];
    if (el.matches('#testimonials .grid > div')) return 'reveal-fade-only';
    if (el.matches('#locations [data-clinic-tab], #blog [id^="tab-"]')) return 'reveal-pop';
    if (el.matches('#booking-form > div, #booking-form button[type="submit"]')) return 'reveal-from-bottom';
    if (el.matches('#booking-form input, #booking-form select, #booking-form textarea')) return 'reveal-pop';
    if (el.matches('footer .md\\:col-span-5, footer .md\\:col-span-3, footer .md\\:col-span-4')) return ['reveal-from-left', 'reveal-from-bottom', 'reveal-from-right'][idx % 3];
    if (el.matches('[data-post-id]')) {
      const motions = ['reveal-from-bottom', 'reveal-from-left', 'reveal-from-right'];
      return motions[idx % motions.length];
    }
    if (el.matches('#anatomy-buttons > button')) return 'reveal-from-left';
    if (el.matches('#anatomy-detail > div')) return 'reveal-from-right';
    if (el.matches('#clinic-card > div')) return 'reveal-from-right';
    if (el.matches('#booking-container > div')) return 'reveal-pop';
    if (el.matches('#blog-more-wrap')) return 'reveal-from-bottom';
    if (el.matches('footer > div')) return 'reveal-from-bottom';
    return idx % 2 === 0 ? 'reveal-from-bottom' : 'reveal-pop';
  }

  function registerScrollRevealTargets(root = document) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    initScrollRevealObserver();
    if (!revealObserver) return;

    const selector = [
      'nav .max-w-7xl > div',
      '#about .max-w-7xl > .lg\\:col-span-6',
      '#about .star-rating',
      '#about [href="#blog"]',
      '#about [href="#appointment-booking"]',
      '#different .max-w-7xl > div > div',
      '#blog .text-center.max-w-2xl',
      '#blog-section-root',
      '[data-post-id]',
      '#blog-more-wrap',
      '#blog .max-w-5xl > div',
      '#clinic-card > div',
      '#locations .max-w-7xl > .flex',
      '#locations [data-clinic-tab]',
      '#anatomy-buttons > button',
      '#anatomy-detail > div',
      '#solutions .text-center.max-w-2xl',
      '#solutions .grid > div',
      '#care-guides .text-center.max-w-2xl',
      '#care-guides .grid > a',
      '#testimonials .text-center.max-w-xl',
      '#testimonials .grid > div',
      '#booking-container > div',
      '#booking-form > div',
      '#booking-form button[type="submit"]',
      '#booking-form input',
      '#booking-form select',
      '#booking-form textarea',
      'footer .md\\:col-span-5',
      'footer .md\\:col-span-3',
      'footer .md\\:col-span-4',
      'footer > div'
    ].join(', ');

    root.querySelectorAll(selector).forEach((el, idx) => {
      if (el.classList.contains('reveal-on-scroll')) return;
      el.classList.add('reveal-on-scroll');
      el.classList.add(pickRevealMotionClass(el, idx));
      el.style.transitionDelay = `${Math.min(idx * 45, 240)}ms`;
      if (isInViewport(el)) el.classList.add('is-visible');
      revealObserver.observe(el);
    });
  }

  function scrollToSection(id) {
    const go = () => {
      const el = document.getElementById(id);
      if (!el) return false;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };
    if (!go()) {
      setTimeout(go, 100);
    }
    setTimeout(go, 400);
  }

  function handleDeepLinks() {
    const params = new URLSearchParams(window.location.search);
    const path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    const hash = (window.location.hash || '').replace(/^#/, '');
    const lastSeg = path.split('/').filter(Boolean).pop() || '';

    const oldPostSlugs = {
      'back-pain-and-remote-work-setting-up-a-spine-friendly-home-office': 'back-pain-remote-work',
      'understanding-knee-osteoarthritis-2': 'understanding-knee-osteoarthritis',
      'understanding-knee-osteoarthritis': 'understanding-knee-osteoarthritis',
      'understanding-peripheral-neuropathy-causessymptoms-and-treatment-options': 'understanding-peripheral-neuropathy',
      'discover-lasting-relief-at-spine-nerve-center-ghanayour-non-invasive-drug-free-solution-to-chronic-pain': 'discover-lasting-relief',
      'home-remedies-for-back-pain-effective-strategies-to-relieve-discomfort': 'home-remedies-back-pain',
      'beyond-the-crash-how-whiplash-can-haunt-you-for-years': 'beyond-the-crash-whiplash',
      'the-impact-of-posture-on-aging-back-pain-and-neck-pain-aguide-to-proper-sitting-and-sleeping-posture': 'posture-aging-back-neck-pain'
    };

    const sectionMap = {
      about: { id: 'about', tab: 'anatomy' },
      different: { id: 'different', tab: 'anatomy' },
      treatment: { id: 'solutions', tab: 'anatomy' },
      blog: { id: 'blog', tab: 'blog' },
      testimonials: { id: 'testimonials' },
      locations: { id: 'locations' },
      location: { id: 'locations' },
      directions: { id: 'locations' },
      'get-directions': { id: 'locations' },
      contact: { id: 'appointment-booking' },
      book: { id: 'appointment-booking' },
      appointment: { id: 'appointment-booking' },
      'appointment-booking': { id: 'appointment-booking' },
      'book-appointment': { id: 'appointment-booking' },
      'back-neck-pain-treatment': { id: 'solutions', tab: 'anatomy' },
      'goodbye-back-pain': { id: 'solutions', tab: 'anatomy' },
      'privacy-policy': { id: 'about' },
      privacy: { id: 'about' },
      faqs: { id: 'blog', tab: 'blog' },
      solutions: { id: 'solutions' },
      'care-guides': { id: 'care-guides' }
    };

    let postId = params.get('post');
    let sectionKey = params.get('section');

    if (!postId && oldPostSlugs[lastSeg]) {
      postId = oldPostSlugs[lastSeg];
    }
    if (!postId && blogPosts.some((p) => p.id === lastSeg)) {
      postId = lastSeg;
    }
    if (!sectionKey && sectionMap[lastSeg]) {
      sectionKey = lastSeg;
    }
    if (!sectionKey && !postId && hash && sectionMap[hash]) {
      sectionKey = hash;
    }

    if (postId && blogPosts.some((p) => p.id === postId)) {
      setActiveTab('blog');
      scrollToSection('blog');
      setTimeout(() => openBlogModal(postId), 350);
      const post = blogPosts.find((p) => p.id === postId);
      if (post) {
        document.title = `${post.title} | Spine & Nerve Ghana`;
      }
      return;
    }

    if (sectionKey && sectionMap[sectionKey]) {
      const target = sectionMap[sectionKey];
      if (target.tab) setActiveTab(target.tab);
      scrollToSection(target.id);
    }
  }

  function init() {
    document.body.classList.add('js-enhanced');
    document.getElementById('footer-year').textContent = new Date().getFullYear();

    document.getElementById('menu-toggle').addEventListener('click', toggleMobileMenu);
    document.querySelectorAll('[data-nav-close]').forEach(el => el.addEventListener('click', closeMobileMenu));
    document.querySelectorAll('[data-set-tab]').forEach(el => {
      el.addEventListener('click', (e) => {
        setActiveTab(el.dataset.setTab);
        closeMobileMenu();
        if (el.dataset.setTab === 'anatomy' || el.dataset.setTab === 'blog') {
          document.getElementById('blog').scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    document.getElementById('tab-blog').addEventListener('click', () => setActiveTab('blog'));
    document.getElementById('tab-anatomy').addEventListener('click', () => setActiveTab('anatomy'));

    document.getElementById('blog-search').addEventListener('input', (e) => {
      state.blogSearch = e.target.value;
      resetVisibleCount();
      document.getElementById('blog-search-clear').classList.toggle('hidden', !state.blogSearch);
      renderBlogGrid();
    });
    document.getElementById('blog-search-clear').addEventListener('click', () => {
      state.blogSearch = '';
      document.getElementById('blog-search').value = '';
      document.getElementById('blog-search-clear').classList.add('hidden');
      resetVisibleCount();
      renderBlogGrid();
    });
    document.getElementById('blog-reset-filters').addEventListener('click', () => {
      state.blogSearch = '';
      document.getElementById('blog-search').value = '';
      resetVisibleCount();
      renderBlogGrid();
    });
    document.getElementById('blog-more-btn').addEventListener('click', () => {
      const posts = getFilteredPosts();
      const isExpanded = state.visibleCount >= posts.length;
      state.visibleCount = isExpanded
        ? defaultCardCount()
        : Math.min(state.visibleCount + defaultCardCount(), posts.length);
      renderBlogGrid();
    });

    window.addEventListener('resize', () => {
      const posts = getFilteredPosts();
      const defaultCount = defaultCardCount();
      const isFullyExpanded = state.visibleCount >= posts.length;
      if (!isFullyExpanded && (state.visibleCount === 3 || state.visibleCount === 6) && state.visibleCount !== defaultCount) {
        resetVisibleCount();
        renderBlogGrid();
      }
    });

    document.getElementById('blog-modal').addEventListener('click', (e) => {
      if (e.target.id === 'blog-modal') closeBlogModal();
    });

    document.querySelectorAll('[data-clinic-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeClinic = btn.dataset.clinicTab;
        renderClinic();
      });
    });

    resetVisibleCount();
    renderBlogGrid();
    renderAnatomy();
    renderClinic();
    registerScrollRevealTargets(document);
    initTestimonialsToggle();
    initCareGuidesToggle();
    initStatsCounters();
    initBooking();
    initNewsletter();
    setActiveTab('blog');
    handleDeepLinks();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
