    (function () {
      'use strict';
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      /* ======================================================================
         CORE DOM REFS, SHARED STATE, TOAST, REVEALS, ROUTER & PRELOADER
         ====================================================================== */
      const navEl = document.getElementById('nav');
      const menuBtn = document.getElementById('menu');
      const scrollProgressEl = document.getElementById('scroll-progress');
      const curtain = document.getElementById('route-curtain');
      const curtainName = document.getElementById('route-curtain-name');
      const toastEl = document.getElementById('toast');

      const resizeCallbacks = [];
      const views = {
        home: document.getElementById('view-home'),
        nepolive: document.getElementById('view-nepolive'),
        team: document.getElementById('view-team'),
        blog: document.getElementById('view-blog'),
        admin: document.getElementById('view-admin')
      };

      const routeTitles = {
        home: 'Glo Nepa — Technology, built in Kathmandu',
        nepolive: 'NepoLive — Live Video Commerce by Glo Nepa',
        team: 'Team & Engineering — Glo Nepa Group Pvt. Ltd.',
        blog: 'Journal — Glo Nepa Group Pvt. Ltd.',
        admin: 'Admin Console — Glo Nepa Group Pvt. Ltd.'
      };

      const routeCurtainLabels = {
        home: 'Glo Nepa',
        nepolive: 'NepoLive',
        team: 'Team & Craft',
        blog: 'Glo Nepa Journal',
        admin: 'Admin Console'
      };

      let activeRoute = 'home';
      let isTransitioning = false;
      let toastTimer = null;
      let curtainTimerIn = null;
      let curtainTimerOut = null;

      /* Shared Application State (synced live across Home, Blog & Admin Console) */
      const COMPANY_DOMAIN = 'glonepa.com';
      const companyDirectory = {
        'asha@glonepa.com': { name: 'Asha Rai', role: 'Frontend Engineer' },
        'asha.rai@glonepa.com': { name: 'Asha Rai', role: 'Frontend Engineer' },
        'milan@glonepa.com': { name: 'Milan Shrestha', role: 'Backend Engineer' },
        'milan.shrestha@glonepa.com': { name: 'Milan Shrestha', role: 'Backend Engineer' },
        'nima@glonepa.com': { name: 'Nima Gurung', role: 'Product Engineer' },
        'nima.gurung@glonepa.com': { name: 'Nima Gurung', role: 'Product Engineer' },
        'hello@glonepa.com': { name: 'Glo Nepa Studio', role: 'Official Account' }
      };

      let subscribedEmail = null;
      let teamSession = null; // { email, name, role }

      const meetings = [
        {
          id: 'm-101',
          name: 'Suman Karki',
          email: 'suman@everestgear.com.np',
          topic: 'NepoLive seller / partnership',
          date: '2026-12-21',
          time: '11:30',
          status: 'pending',
          createdAt: '2 hours ago',
          approvedBy: null,
          followUps: []
        },
        {
          id: 'm-102',
          name: 'Anisha Maharjan',
          email: 'anisha@medcarektm.org',
          topic: 'Existing product',
          date: '2026-12-22',
          time: '14:30',
          status: 'approved',
          createdAt: 'Yesterday',
          approvedBy: 'Nima Gurung',
          followUps: []
        },
        {
          id: 'm-103',
          name: 'Dipesh Bhattarai',
          email: 'dipesh@cloudcraft.np',
          topic: 'AI Model Token Hub early access',
          date: '2026-12-23',
          time: '10:00',
          status: 'followup',
          createdAt: '3 days ago',
          approvedBy: 'Milan Shrestha',
          followUps: [
            {
              id: 'fu-301',
              type: 'Send proposal',
              targetDate: '2026-12-20',
              note: 'Shared NPR/USD sandbox rate sheet and awaiting estimated monthly token volume before provisioning keys.',
              by: 'Milan Shrestha',
              at: '1 day ago'
            }
          ]
        }
      ];

      const qaItems = [
        {
          id: 'q-101',
          topic: 'Payments',
          author: 'Rohan Adhikari',
          email: 'rohan@adhikari.dev',
          time: '2 days ago',
          title: 'Do you retry webhook verification automatically if a wallet gateway times out during a flash sale?',
          body: 'We occasionally see delayed callbacks from local wallets right after peak drop traffic. Curious how your ledger handles pending states.',
          replies: [
            {
              id: 'r-201',
              author: 'Milan Shrestha',
              role: 'Backend Engineer',
              email: 'milan@glonepa.com',
              time: '1 day ago',
              text: 'Yes—every checkout creates an idempotent payment intent first. A background reconciliation job polls the gateway lookup API every few minutes until the intent settles as confirmed, expired, or refunded so an order is never charged twice.'
            }
          ]
        },
        {
          id: 'q-102',
          topic: 'Architecture',
          author: 'Prisha Tamang',
          email: 'prisha@tamanglabs.np',
          time: '5 hours ago',
          title: 'Will the AI Model Token Hub support per-team spend caps before billing rolls over each month?',
          body: 'We run separate staging and client keys and would love hard monthly token limits.',
          replies: []
        }
      ];

      const subscribers = [
        { email: 'rohan@adhikari.dev', name: 'Rohan Adhikari', source: 'Newsletter', joined: 'Dec 15, 2026' },
        { email: 'prisha@tamanglabs.np', name: 'Prisha Tamang', source: 'Newsletter', joined: 'Dec 17, 2026' },
        { email: 'bikash.r@studio.np', name: 'Bikash Rai', source: 'Newsletter', joined: 'Dec 18, 2026' }
      ];

      function escapeHTML(str) {
        return String(str || '').replace(/[&<>"']/g, ch => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch]));
      }

      function readStoredArray(key) {
        try {
          const value = JSON.parse(localStorage.getItem(key) || 'null');
          return Array.isArray(value) ? value : null;
        } catch {
          return null;
        }
      }

      function writeStoredArray(key, value) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch {
          return false;
        }
      }

      const savedQaItems = readStoredArray('gn-blog-questions');
      if (savedQaItems) {
        qaItems.splice(0, qaItems.length, ...savedQaItems.filter(item =>
          item && typeof item.id === 'string' && Array.isArray(item.replies)
        ));
      }
      const customBlogPosts = (readStoredArray('gn-custom-blog-posts') || []).filter(post =>
        post && typeof post.slug === 'string' && typeof post.title === 'string' &&
        typeof post.body === 'string' && typeof post.excerpt === 'string'
      );

      function formatNameFromEmail(email) {
        const local = String(email || '').split('@')[0] || 'Reader';
        return local
          .split(/[._+-]+/)
          .filter(Boolean)
          .map(part => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');
      }

      function isCompanyEmail(email) {
        return /^[a-z0-9._%+-]+@glonepa\.com$/i.test(String(email || '').trim());
      }

      function getInitials(name) {
        const parts = String(name || 'GN').trim().split(/\s+/).filter(Boolean);
        if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        return String(parts[0] || 'GN').slice(0, 2).toUpperCase();
      }

      function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
      }

      let renderBlogAuthBarFn = () => {};
      let renderBlogQAFn = () => {};
      let renderCustomBlogPostsFn = () => {};
      let renderAdminFn = () => {};
      let closeTeamAuthModalFn = () => {};
      let closeTeamMeetingModalFn = () => {};

      const teamRoster = [
        { email: 'asha@glonepa.com', name: 'Asha Rai', role: 'Frontend Engineer' },
        { email: 'milan@glonepa.com', name: 'Milan Shrestha', role: 'Backend Engineer' },
        { email: 'nima@glonepa.com', name: 'Nima Gurung', role: 'Product Engineer' },
        { email: 'hello@glonepa.com', name: 'Glo Nepa Studio', role: 'Shared Room' }
      ];

      const teamMeetings = [
        {
          id: 'tm-201',
          title: 'NepoLive Checkout & Webhook Sync',
          type: 'Architecture Review',
          date: '2026-12-19',
          time: '10:30',
          duration: 30,
          format: 'Video call · Google Meet',
          room: 'https://meet.google.com/gnp-live-ktm',
          agenda: 'Audit idempotency edge cases on Fonepay QR callbacks and finalize retry window before the holiday flash sale.',
          organizer: 'Milan Shrestha',
          status: 'scheduled',
          attendees: [
            { email: 'milan@glonepa.com', name: 'Milan Shrestha', present: true },
            { email: 'nima@glonepa.com', name: 'Nima Gurung', present: false }
          ],
          elapsedSeconds: 0,
          summary: '',
          actionItems: [],
          notes: []
        },
        {
          id: 'tm-202',
          title: 'Mobile Layout & Token Card Audit',
          type: 'Design Review',
          date: '2026-12-18',
          time: '15:00',
          duration: 45,
          format: 'Kathmandu HQ · Studio Room',
          room: 'Main Studio Table · 2nd Floor',
          agenda: 'Walk through 360px phone breakpoints across Home, NepoLive, Blog, and the Admin Console.',
          organizer: 'Asha Rai',
          status: 'scheduled',
          attendees: [
            { email: 'asha@glonepa.com', name: 'Asha Rai', present: true },
            { email: 'nima@glonepa.com', name: 'Nima Gurung', present: false }
          ],
          elapsedSeconds: 0,
          summary: '',
          actionItems: [],
          notes: []
        },
        {
          id: 'tm-203',
          title: 'AI Model Token Hub Billing Model',
          type: 'Release Planning',
          date: '2026-12-16',
          time: '11:30',
          duration: 60,
          format: 'Video call · Google Meet',
          room: 'https://meet.google.com/gnp-hub-2026',
          agenda: 'Lock NPR/USD top-up tiers, monthly hard caps, and sandbox key onboarding copy.',
          organizer: 'Nima Gurung',
          status: 'completed',
          attendees: [
            { email: 'asha@glonepa.com', name: 'Asha Rai', present: true },
            { email: 'milan@glonepa.com', name: 'Milan Shrestha', present: true },
            { email: 'nima@glonepa.com', name: 'Nima Gurung', present: true }
          ],
          elapsedSeconds: 3120,
          summary: 'Agreed to launch with pay-as-you-go NPR packs, soft alerts at 80%, and hard monthly project caps.',
          actionItems: [
            { id: 'ai-1', text: 'Draft rate-card JSON schema for token packs', owner: 'Milan Shrestha', done: true },
            { id: 'ai-2', text: 'Build quota meter progress states for dashboard', owner: 'Asha Rai', done: false }
          ],
          notes: [
            {
              id: 'tn-1',
              type: 'Follow-up note',
              targetDate: '2026-12-22',
              note: 'Review early-access invite batch after rate-card sheet is verified.',
              by: 'Nima Gurung',
              at: '2 days ago'
            }
          ]
        }
      ];

      /* ======================================================================
         PRELOADER, SCROLL REVEALS, PROGRESS & SPA VIEW ROUTING
         ====================================================================== */
      let revealObserver = null;

      function runPreloader() {
        const preloader = document.getElementById('gn-preloader');
        const ringFg = document.getElementById('preloader-ring-fg');
        const barFill = document.getElementById('preloader-bar-fill');
        const pctEl = document.getElementById('preloader-pct');

        const finish = () => {
          document.body.classList.add('hero-ready');
          if (preloader) preloader.classList.add('is-done');
        };

        if (!preloader || reducedMotion) {
          finish();
          return;
        }

        const circumference = 326;
        const duration = 760;
        const start = performance.now();

        function step(now) {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const pct = Math.round(eased * 100);
          if (ringFg) ringFg.style.strokeDashoffset = String(circumference - (circumference * eased));
          if (barFill) barFill.style.width = `${pct}%`;
          if (pctEl) pctEl.textContent = String(pct).padStart(2, '0');
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setTimeout(finish, 120);
          }
        }

        requestAnimationFrame(step);
        setTimeout(finish, 1800);
      }

      function observeVisibleReveals() {
        const activeView = views[activeRoute];
        if (!activeView) return;
        const targets = activeView.querySelectorAll('.reveal:not(.in)');
        if (!targets.length) return;

        if (reducedMotion || typeof IntersectionObserver === 'undefined') {
          targets.forEach(el => el.classList.add('in'));
          return;
        }

        if (!revealObserver) {
          revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.add('in');
                revealObserver.unobserve(entry.target);
              }
            });
          }, { threshold: 0.08, rootMargin: '0px 0px -28px 0px' });
        }

        const vh = window.innerHeight || 800;
        targets.forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.top < vh * 0.98) {
            el.classList.add('in');
          } else {
            revealObserver.observe(el);
          }
        });
      }

      function updateScrollUI() {
        const y = window.scrollY || window.pageYOffset || 0;
        if (navEl) navEl.classList.toggle('scrolled', y > 12);

        if (scrollProgressEl) {
          const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          scrollProgressEl.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll)).toFixed(4)})`;
        }

        const activeView = views[activeRoute];
        if (!activeView || reducedMotion || window.innerWidth <= 780) return;
        const vh = window.innerHeight || 800;
        activeView.querySelectorAll('[data-parallax]').forEach(el => {
          const strength = Number(el.dataset.parallax || 0);
          if (!strength) return;
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -120 || rect.top > vh + 120) return;
          const offset = (((rect.top + rect.height * 0.5) - vh * 0.5) / vh) * strength;
          el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        });
      }

      function updateNavActiveLinks(route, scrollTarget) {
        document.querySelectorAll('.nav-links a').forEach(link => {
          const linkRoute = link.dataset.route;
          const linkScroll = link.dataset.scroll || null;
          let isCurrent = false;
          if (route === 'home' && scrollTarget) {
            isCurrent = linkRoute === 'home' && linkScroll === scrollTarget;
          } else if (route !== 'home') {
            isCurrent = linkRoute === route && !linkScroll;
          }
          if (isCurrent) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        });

        document.querySelectorAll('.view-switcher button[data-route]').forEach(btn => {
          const active = btn.dataset.route === route;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });
      }

      function applyRouteDOM(route, scrollTarget, skipHistory) {
        const nextRoute = views[route] ? route : 'home';
        activeRoute = nextRoute;

        Object.entries(views).forEach(([key, el]) => {
          if (el) el.classList.toggle('is-active', key === nextRoute);
        });

        document.title = routeTitles[nextRoute] || routeTitles.home;
        updateNavActiveLinks(nextRoute, scrollTarget || null);

        if (!skipHistory) {
          try {
            const hashVal = `#${scrollTarget || nextRoute}`;
            if (location.hash !== hashVal) {
              history.replaceState(null, '', hashVal);
            }
          } catch {
            // Ignore history restrictions in sandboxed preview iframes
          }
        }

        if (nextRoute === 'admin') renderAdminFn();

        if (scrollTarget) {
          setTimeout(() => {
            const targetEl = document.getElementById(scrollTarget);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
            }
          }, 40);
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }

        requestAnimationFrame(() => {
          resizeCallbacks.forEach(fn => {
            try { fn(); } catch { /* ignore */ }
          });
          observeVisibleReveals();
          updateScrollUI();
        });
      }

      function navigateTo(route, scrollTarget) {
        const nextRoute = views[route] ? route : 'home';
        if (navEl) navEl.classList.remove('open');
        if (menuBtn) {
          menuBtn.setAttribute('aria-expanded', 'false');
          menuBtn.setAttribute('aria-label', 'Open menu');
        }

        if (nextRoute === activeRoute) {
          updateNavActiveLinks(nextRoute, scrollTarget || null);
          if (scrollTarget) {
            const targetEl = document.getElementById(scrollTarget);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
            }
          } else {
            window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
          }
          return;
        }

        if (isTransitioning) return;
        if (reducedMotion || !curtain) {
          applyRouteDOM(nextRoute, scrollTarget || null);
          return;
        }

        isTransitioning = true;
        clearTimeout(curtainTimerIn);
        clearTimeout(curtainTimerOut);
        if (curtainName) curtainName.textContent = routeCurtainLabels[nextRoute] || 'Glo Nepa';
        curtain.classList.remove('is-leaving');
        void curtain.offsetWidth;
        curtain.classList.add('is-entering');

        curtainTimerIn = setTimeout(() => {
          applyRouteDOM(nextRoute, scrollTarget || null);
          curtain.classList.remove('is-entering');
          curtain.classList.add('is-leaving');

          curtainTimerOut = setTimeout(() => {
            curtain.classList.remove('is-leaving');
            isTransitioning = false;
          }, 420);
        }, 300);
      }

      /* ======================================================================
         NAV MENU, ROUTER LINKS, SVG GLOBE FALLBACK & LIVE KATHMANDU CLOCK
         ====================================================================== */
      function initNavAndClock() {
        if (menuBtn && navEl) {
          menuBtn.addEventListener('click', () => {
            const open = navEl.classList.toggle('open');
            menuBtn.setAttribute('aria-expanded', String(open));
            menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
          });
          document.addEventListener('click', e => {
            if (!navEl.classList.contains('open')) return;
            if (e.target instanceof Node && !navEl.contains(e.target)) {
              navEl.classList.remove('open');
              menuBtn.setAttribute('aria-expanded', 'false');
              menuBtn.setAttribute('aria-label', 'Open menu');
            }
          });
        }

        document.addEventListener('click', e => {
          const trigger = e.target instanceof Element ? e.target.closest('[data-route]') : null;
          if (!trigger) return;
          if (trigger.getAttribute('target') === '_blank') return;
          e.preventDefault();
          navigateTo(trigger.dataset.route || 'home', trigger.dataset.scroll || null);
        });

        window.addEventListener('hashchange', () => {
          const raw = location.hash.replace('#', '').split('/')[0];
          if (raw === 'nepolive' || raw === 'team' || raw === 'blog' || raw === 'admin') {
            applyRouteDOM(raw, null, true);
          } else if (raw && document.getElementById(raw)) {
            applyRouteDOM('home', raw, true);
          } else {
            applyRouteDOM('home', null, true);
          }
        });

        // Interactive fallback hub labels if WebGL is unavailable
        const globeStatus = document.getElementById('globe-status');
        document.querySelectorAll('.globe-route-point').forEach(pt => {
          pt.addEventListener('click', () => {
            if (globeStatus && pt.dataset.hub) {
              globeStatus.textContent = pt.dataset.hub;
            }
          });
        });

        const clockEl = document.getElementById('clock');
        const phoneClockEl = document.getElementById('phone-clock');
        let timeFormatter = null;
        try {
          timeFormatter = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Kathmandu',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          });
        } catch {
          timeFormatter = null;
        }

        function updateClocks() {
          let hhmmss = '--:--:--';
          try {
            if (timeFormatter) {
              hhmmss = timeFormatter.format(new Date());
            } else {
              const now = new Date();
              const ktm = new Date(now.getTime() + (now.getTimezoneOffset() + 345) * 60000);
              hhmmss = [ktm.getHours(), ktm.getMinutes(), ktm.getSeconds()]
                .map(n => String(n).padStart(2, '0'))
                .join(':');
            }
          } catch {
            hhmmss = '12:00:00';
          }
          if (clockEl) clockEl.textContent = hhmmss;
          if (phoneClockEl) phoneClockEl.textContent = hhmmss.slice(0, 5);
        }

        updateClocks();
        setInterval(updateClocks, 1000);
      }

      /* ======================================================================
         SERVICES: INTERACTIVE CAPABILITY WEB & ACCORDION
         ====================================================================== */
      function initServiceWebAndAccordion() {
        const web = document.getElementById('service-web');
        const webStatus = document.getElementById('web-status');
        const serviceItems = [...document.querySelectorAll('.service')];

        const serviceMeta = {
          'service-01': 'Product engineering · Web platforms & APIs',
          'service-02': 'Mobile apps · iOS, Android & real-time video',
          'service-03': 'Cloud & infrastructure · CI/CD & observability',
          'service-04': 'Design & research · Systems & prototypes',
          'service-05': 'Data & automation · Reconciliation & pipelines'
        };

        function setNear(id) {
          document.querySelectorAll('#service-web [data-service]').forEach(el => {
            el.classList.toggle('is-near', Boolean(id && el.dataset.service === id));
          });
          if (webStatus) {
            webStatus.textContent = id && serviceMeta[id]
              ? serviceMeta[id]
              : 'Hover or select a service to inspect';
          }
        }

        function setAccordionOpen(targetId, forceOpen) {
          serviceItems.forEach(item => {
            const btn = item.querySelector('.service-toggle');
            const controls = btn ? btn.getAttribute('aria-controls') : '';
            const shouldOpen = controls === targetId
              ? (typeof forceOpen === 'boolean' ? forceOpen : !item.classList.contains('open'))
              : false;
            item.classList.toggle('open', shouldOpen);
            if (btn) btn.setAttribute('aria-expanded', String(shouldOpen));
          });
        }

        if (web) {
          web.addEventListener('pointermove', e => {
            const r = web.getBoundingClientRect();
            const px = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
            const py = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
            web.style.setProperty('--pointer-x', `${px.toFixed(1)}%`);
            web.style.setProperty('--pointer-y', `${py.toFixed(1)}%`);
          }, { passive: true });
          web.addEventListener('pointerleave', () => setNear(null));

          web.querySelectorAll('.web-node').forEach(node => {
            const id = node.dataset.service;
            node.addEventListener('pointerenter', () => setNear(id));
            node.addEventListener('focus', () => setNear(id));
            node.addEventListener('click', () => {
              setNear(id);
              setAccordionOpen(id, true);
              const panel = document.getElementById(id);
              if (panel) {
                panel.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
              }
            });
          });
        }

        serviceItems.forEach(item => {
          const btn = item.querySelector('.service-toggle');
          if (!btn) return;
          const id = btn.getAttribute('aria-controls');
          btn.addEventListener('click', () => {
            const willOpen = !item.classList.contains('open');
            setAccordionOpen(id, willOpen);
            setNear(willOpen ? id : null);
          });
          item.addEventListener('pointerenter', () => setNear(id));
        });
      }

      /* ======================================================================
         BOOKING FORM, STORE BUTTONS, PREMIUM CURSOR & LIVE MAP PREVIEW
         ====================================================================== */
      function initBookingForm() {
        const form = document.getElementById('booking-form');
        const dateInput = document.getElementById('booking-date');
        const statusEl = document.getElementById('booking-status');
        if (dateInput) {
          const todayIso = new Date().toISOString().split('T')[0];
          dateInput.min = todayIso;
        }
        if (!form) return;

        form.addEventListener('submit', e => {
          e.preventDefault();
          const data = new FormData(form);
          const name = String(data.get('name') || '').trim();
          const email = String(data.get('email') || '').trim();
          const topic = String(data.get('topic') || '').trim();
          const date = String(data.get('date') || '').trim();
          const time = String(data.get('time') || '').trim();
          if (!name || !email || !topic || !date || !time) return;

          meetings.unshift({
            id: `m-${Date.now()}`,
            name,
            email,
            topic,
            date,
            time,
            status: 'pending',
            createdAt: 'Just now',
            approvedBy: null,
            followUps: []
          });
          renderAdminFn();

          if (statusEl) {
            statusEl.textContent = `✓ Request received for ${date} at ${time} NPT. We’ll confirm by email at ${email}.`;
          }
          showToast('Meeting request submitted and added to Admin Console.');
          form.reset();
          if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];
        });
      }

      function initStoreButtons() {
        document.querySelectorAll('.store-btn[data-store]').forEach(btn => {
          btn.addEventListener('click', () => {
            showToast(`NepoLive on ${btn.dataset.store} — beta download coming soon.`);
          });
        });
      }

      function initPremiumCursor() {
        if (!finePointer || reducedMotion) return;
        const dot = document.getElementById('cx-dot');
        const ring = document.getElementById('cx-ring');
        const label = document.getElementById('cx-label');
        if (!dot || !ring || !label) return;

        let targetX = -100, targetY = -100;
        let ringX = -100, ringY = -100;
        let visible = false;

        document.addEventListener('pointermove', e => {
          targetX = e.clientX;
          targetY = e.clientY;
          if (!visible) {
            visible = true;
            dot.classList.add('is-active');
            ring.classList.add('is-active');
          }
          dot.style.left = `${targetX}px`;
          dot.style.top = `${targetY}px`;

          const cursorHost = e.target instanceof Element ? e.target.closest('[data-cursor]') : null;
          if (cursorHost && cursorHost.dataset.cursor) {
            label.textContent = cursorHost.dataset.cursor;
            ring.classList.add('is-labeled');
            dot.classList.add('is-hidden');
          } else {
            ring.classList.remove('is-labeled');
            dot.classList.remove('is-hidden');
          }
        }, { passive: true });

        document.addEventListener('pointerleave', () => {
          visible = false;
          dot.classList.remove('is-active');
          ring.classList.remove('is-active');
        });

        function tick() {
          ringX += (targetX - ringX) * 0.16;
          ringY += (targetY - ringY) * 0.16;
          ring.style.left = `${ringX.toFixed(1)}px`;
          ring.style.top = `${ringY.toFixed(1)}px`;
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }

      function initBookingMapCard() {
        const card = document.getElementById('booking-map-card');
        const iframe = document.getElementById('booking-map-iframe');
        if (!card || !iframe) return;
        iframe.addEventListener('load', () => {
          card.classList.add('is-loaded');
        });
      }

      /* ======================================================================
         NEPOLIVE PAGE: INTERACTIVE 3D PHONE WALKTHROUGH & LIVE CHAT
         ====================================================================== */
      function initNepoLiveWalkthrough() {
        const viewNlp = document.getElementById('view-nepolive');
        const stage = document.getElementById('nl-stage');
        const phone = document.getElementById('nlp-phone');
        const glare = document.getElementById('nlp-glare');
        const screen = document.getElementById('nlp-screen');
        const scenes = [...document.querySelectorAll('#view-nepolive .nlp-scene')];
        const cards = [...document.querySelectorAll('#nlp-feature-cards .nlp-feature-card')];
        const bagCountEl = document.getElementById('nlp-bag-count');
        const countdownEl = document.getElementById('nlp-countdown');
        const liveChat = document.getElementById('nlp-live-chat');
        if (!viewNlp || !scenes.length || !cards.length) return;

        let activeScene = 0;
        let autoTimer = null;
        let bagCount = 0;

        function scheduleNext() {
          clearInterval(autoTimer);
          if (reducedMotion) return;
          autoTimer = setInterval(() => {
            if (activeRoute === 'nepolive') {
              activateScene(activeScene + 1);
            }
          }, 5500);
        }

        function activateScene(index) {
          activeScene = ((index % scenes.length) + scenes.length) % scenes.length;
          viewNlp.dataset.activeScene = String(activeScene);
          scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === activeScene));
          cards.forEach((card, i) => {
            const active = i === activeScene;
            card.classList.remove('is-active');
            card.setAttribute('aria-pressed', String(active));
            if (active) {
              const fill = card.querySelector('.nlp-progress i');
              if (fill) void fill.offsetWidth;
              card.classList.add('is-active');
            }
          });
          scheduleNext();
        }

        // Subtle 3D tilt and screen glare following the pointer
        if (finePointer && !reducedMotion && stage && phone) {
          stage.addEventListener('pointermove', e => {
            const r = phone.getBoundingClientRect();
            const px = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)));
            const py = Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)));
            phone.style.setProperty('--tilt-y', `${((px - 0.5) * 10).toFixed(2)}deg`);
            phone.style.setProperty('--tilt-x', `${((0.5 - py) * 8).toFixed(2)}deg`);
            if (glare) {
              glare.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
              glare.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
            }
          }, { passive: true });
          stage.addEventListener('pointerleave', () => {
            phone.style.setProperty('--tilt-x', '0deg');
            phone.style.setProperty('--tilt-y', '0deg');
          });
        }

        // Swipe & double-tap heart burst inside the phone screen
        if (screen) {
          let touchStartX = null;
          let lastTap = 0;

          screen.addEventListener('touchstart', e => {
            if (e.touches.length) touchStartX = e.touches[0].clientX;
          }, { passive: true });

          screen.addEventListener('touchend', e => {
            if (touchStartX === null || !e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - touchStartX;
            touchStartX = null;
            if (Math.abs(dx) > 42) {
              activateScene(activeScene + (dx < 0 ? 1 : -1));
            }
          }, { passive: true });

          function triggerHeartBurst(clientX, clientY) {
            const r = screen.getBoundingClientRect();
            const heart = document.createElement('span');
            heart.className = 'nlp-burst-heart';
            heart.textContent = '♥';
            heart.style.left = `${clientX - r.left}px`;
            heart.style.top = `${clientY - r.top}px`;
            screen.appendChild(heart);
            setTimeout(() => heart.remove(), 750);

            const activeLike = scenes[activeScene].querySelector('.nlp-like-btn');
            if (activeLike && !activeLike.classList.contains('liked')) {
              activeLike.classList.add('liked');
            }
          }

          screen.addEventListener('dblclick', e => {
            if (e.target instanceof Element && e.target.closest('button')) return;
            triggerHeartBurst(e.clientX, e.clientY);
          });

          screen.addEventListener('touchend', e => {
            if (e.target instanceof Element && e.target.closest('button')) return;
            const now = Date.now();
            if (now - lastTap < 280 && e.changedTouches.length) {
              triggerHeartBurst(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }
            lastTap = now;
          }, { passive: true });
        }

        // Interactive like buttons, cart dock buttons, and payment chips
        viewNlp.querySelectorAll('.nlp-like-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const liked = btn.classList.toggle('liked');
            showToast(liked ? 'Saved clip to likes.' : 'Removed like.');
          });
        });

        viewNlp.querySelectorAll('.nlp-buy-btn').forEach(btn => {
          const initialText = btn.textContent || 'Add';
          btn.addEventListener('click', () => {
            const added = btn.classList.toggle('added');
            btn.textContent = added ? 'Added ✓' : initialText;
            bagCount = Math.max(0, bagCount + (added ? 1 : -1));
            if (bagCountEl) bagCountEl.textContent = String(bagCount);
            showToast(added ? 'Item pinned to NepoLive bag.' : 'Removed item from bag.');
          });
        });

        viewNlp.querySelectorAll('.nlp-pay-chip').forEach(chip => {
          chip.addEventListener('click', () => {
            viewNlp.querySelectorAll('.nlp-pay-chip').forEach(c => c.classList.toggle('is-selected', c === chip));
            showToast(`Selected ${chip.textContent} for checkout.`);
          });
        });

        // Live flash-drop countdown timer
        if (countdownEl) {
          let secs = 299;
          setInterval(() => {
            secs = secs > 0 ? secs - 1 : 299;
            const m = String(Math.floor(secs / 60)).padStart(2, '0');
            const s = String(secs % 60).padStart(2, '0');
            countdownEl.textContent = `${m}:${s}`;
          }, 1000);
        }

        // Live stream chat ticker
        const messages = [
          ['sita_k', 'Size M available?'],
          ['bikash.r', 'Just ordered 2!'],
          ['anu_pkr', 'Pokhara delivery kati din?'],
          ['rohan.t', 'Does COD work in Chitwan?'],
          ['mina_b', 'Show the navy shade please!'],
          ['kiran.s', 'Grabbed the flash price!'],
          ['priti_l', 'True to size?'],
          ['dipen.m', 'Checking out with Khalti now']
        ];

        if (liveChat && !reducedMotion) {
          let msgIdx = 3;
          setInterval(() => {
            if (activeRoute !== 'nepolive') return;
            const pair = messages[msgIdx++ % messages.length];
            const p = document.createElement('p');
            p.innerHTML = `<b>${escapeHTML(pair[0])}</b> ${escapeHTML(pair[1])}`;
            liveChat.appendChild(p);
            if (liveChat.children.length > 3 && liveChat.firstElementChild) {
              liveChat.firstElementChild.remove();
            }
          }, 1900);
        }

        const prevBtn = document.getElementById('nlp-prev-scene');
        const nextBtn = document.getElementById('nlp-next-scene');
        if (prevBtn) prevBtn.addEventListener('click', () => activateScene(activeScene - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => activateScene(activeScene + 1));
        cards.forEach((card, i) => card.addEventListener('click', () => activateScene(i)));
        activateScene(0);
      }

      /* ======================================================================
         TEAM PAGE: ROLE FILTERS & PROFILE MODAL (with Skill Rings)
         ====================================================================== */
      document.querySelectorAll('.team-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const filter = btn.dataset.filter;
          document.querySelectorAll('.team-filter-btn').forEach(b => b.classList.toggle('is-active', b === btn));
          document.querySelectorAll('.dev-team-row').forEach(row => {
            row.classList.toggle('is-hidden', filter !== 'all' && row.dataset.role !== filter);
          });
        });
      });

      const profiles = {
        asha: { name: 'Asha Rai', role: 'Sample profile / Frontend engineer', bio: 'Builds clear, responsive interfaces and fluid interactions that feel natural on every screen size.', focus: 'Frontend systems, accessibility, mobile web', tools: 'TypeScript, React, CSS', work: 'NepoLive storefront and seller flows', skills: [['Motion & UI', 94], ['Architecture', 88], ['Delivery', 92]] },
        milan: { name: 'Milan Shrestha', role: 'Sample profile / Backend engineer', bio: 'Designs dependable services, high-throughput APIs, and local payment flows behind everyday product experiences.', focus: 'APIs, payments, data systems', tools: 'Node.js, PostgreSQL, cloud services', work: 'Wallet transactions and merchant APIs', skills: [['APIs', 96], ['Security', 90], ['Scale', 92]] },
        nima: { name: 'Nima Gurung', role: 'Sample profile / Product engineer', bio: 'Connects product decisions directly to working software, from first interactive prototype through production release.', focus: 'Prototyping, full stack, product delivery', tools: 'JavaScript, web platforms, APIs', work: 'Seller workflows and operations dashboards', skills: [['Product', 93], ['Full Stack', 89], ['Speed', 95]] }
      };
      const profileModal = document.getElementById('profile-modal');
      function closeProfileModal() {
        if (!profileModal) return;
        profileModal.classList.remove('is-open');
        profileModal.setAttribute('aria-hidden', 'true');
      }
      document.querySelectorAll('[data-profile]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = profiles[btn.dataset.profile];
          if (!p || !profileModal) return;
          document.getElementById('pm-role').textContent = p.role;
          document.getElementById('pm-name').textContent = p.name;
          document.getElementById('pm-bio').textContent = p.bio;
          document.getElementById('pm-focus').textContent = p.focus;
          document.getElementById('pm-tools').textContent = p.tools;
          document.getElementById('pm-work').textContent = p.work;
          p.skills.forEach(([label, pct], i) => {
            const lbl = document.getElementById(`pm-sk-${i}`);
            const arc = profileModal.querySelector(`circle.arc[data-ring="${i}"]`);
            if (lbl) lbl.textContent = label;
            if (arc) {
              arc.style.strokeDashoffset = '138';
              requestAnimationFrame(() => requestAnimationFrame(() => {
                arc.style.strokeDashoffset = String(138 - (138 * pct) / 100);
              }));
            }
          });
          profileModal.classList.add('is-open');
          profileModal.setAttribute('aria-hidden', 'false');
        });
      });
      const pmClose = document.getElementById('pm-close');
      if (pmClose) pmClose.addEventListener('click', closeProfileModal);
      if (profileModal) profileModal.addEventListener('click', e => { if (e.target === profileModal) closeProfileModal(); });

      /* ======================================================================
         BLOG PAGE: FILTERS, SEARCH, ARTICLE READER MODAL, NEWSLETTER & Q&A
         ====================================================================== */
      const articles = {
        'low-bandwidth-live': {
          category: 'Engineering · Streaming Systems',
          date: 'DEC 10, 2026',
          author: 'Glo Nepa Engineering Team',
          readTime: '6 min read',
          title: 'Building low-bandwidth live video commerce for Nepal',
          paragraphs: [
            'When a shopper opens a live drop on NepoLive inside a bus near Kalanki or on mobile data in Pokhara, video buffering is guaranteed to fluctuate. Our first rule while engineering the feed was simple: never let the video stream block a purchase.',
            'We separated the live player from the commerce state channel completely. Product prices, flash-drop countdowns, remaining stock counts, and wallet checkout events travel over compact JSON payloads that weigh less than a single video frame.'
          ],
          subheading: 'Adaptive HLS ladders built for real phones',
          more: [
            'Instead of locking every stream to heavy 1080p bitrates, we publish tuned rungs that step gracefully down on spotty towers while keeping creator voices crisp and product thumbnails pre-cached in the foreground.',
            'Because checkout drawers render natively above the stream, users can confirm an order via eSewa, Khalti, Fonepay QR, or COD even if the video pauses for two seconds.'
          ],
          quote: 'Reliability in commerce means the Buy button never spins waiting for a high-res thumbnail.'
        },
        'ai-token-hub': {
          category: 'Architecture · Developer Infrastructure',
          date: 'NOV 24, 2026',
          author: 'Milan Shrestha',
          readTime: '5 min read',
          title: 'Designing the AI Model Token Hub for local teams',
          paragraphs: [
            'Building AI-powered products in Nepal often starts with the same friction: foreign corporate cards, five separate billing dashboards, and no unified way to cap token spend per client project.',
            'Our upcoming AI Model Token Hub gives teams one clean API router, live token volume metering, and local NPR/USD top-ups across reasoning, multimodal, and embedding providers.'
          ],
          subheading: 'Guardrails first, keys second',
          more: [
            'Every project gets its own scoped key, rate limit, and automatic fallback provider so an upstream outage never stalls a production assistant.',
            'We are onboarding early-access teams throughout 2026—reach out via the booking form on our home page to reserve a sandbox key.'
          ],
          quote: 'Developer billing should be legible in one glance and settle in the currency your team actually operates in.'
        },
        'idempotent-payments': {
          category: 'Payments · Core Fintech',
          date: 'OCT 18, 2026',
          author: 'Milan Shrestha',
          readTime: '7 min read',
          title: 'Idempotent payment webhooks with eSewa, Khalti & Fonepay',
          paragraphs: [
            'During a flash drop, duplicate callbacks and client tab refreshes happen constantly. Without strict idempotency keys, a slow network response can look like a failed order or accidentally double-reserve inventory.',
            'We treat every payment attempt as an append-only state machine in PostgreSQL: initiated, awaiting verification, confirmed, refunded, or expired. Each external gateway reference carries a unique database constraint.'
          ],
          subheading: 'Reconciliation without midnight spreadsheets',
          more: [
            'Background workers verify unsettled intents every few minutes against provider lookup APIs and emit clean audit rows that finance teams can export directly.'
          ],
          quote: 'Good payment code is boring, deterministic, and impossible to charge twice.'
        },
        'typography-motion': {
          category: 'Design · Systems',
          date: 'SEP 29, 2026',
          author: 'Asha Rai',
          readTime: '4 min read',
          title: 'Why Kathmandu deserves deliberate typography & motion',
          paragraphs: [
            'Too many regional software tools treat polish as an afterthought—cramming tiny boxes, mismatched blues, and harsh bounces onto screens people stare at all day.',
            'At Glo Nepa we restrict our visual language to four anchored tokens: deep navy #041562, slate #3a4e8c, steel #6e85b7, and quiet neutral #eeeeee, pairing Poppins for effortless legibility with monospace metadata.'
          ],
          subheading: 'Motion that stays GPU-friendly',
          more: [
            'Every reveal, orbital ring, and card tilt sticks strictly to transform and opacity—so animations feel deliberate without making mid-range phones warm.'
          ],
          quote: 'Restraint signals trust faster than any gradient ever will.'
        },
        'province-tracking': {
          category: 'Engineering · Logistics',
          date: 'AUG 14, 2026',
          author: 'Nima Gurung',
          readTime: '5 min read',
          title: 'Shipping 7-province parcel tracking without guesswork',
          paragraphs: [
            'Across hills, highways, and regional hubs, parcel updates rarely arrive in perfect chronological order. Showing raw courier status strings confuses buyers and floods seller DMs.',
            'We normalize every hub scan into four human milestones—Packed, Dispatched, At Destination Hub, and Out for Delivery—complete with clear COD verification reminders.'
          ],
          subheading: 'Honest ETAs beat optimistic promises',
          more: [
            'When weather delays a highway corridor, the timeline explains why immediately instead of going quiet for 48 hours.'
          ],
          quote: 'A clear update builds more loyalty than saving two hours of transit.'
        },
        'weekly-cadence': {
          category: 'Studio · Culture',
          date: 'JUL 22, 2026',
          author: 'Glo Nepa Studio',
          readTime: '4 min read',
          title: 'Inside our weekly build cadence at Glo Nepa',
          paragraphs: [
            'Large agencies love multi-week discovery decks. We would rather put a working slice on your phone within five days so feedback happens on real software.',
            'Every Friday ends with a live walkthrough, updated staging link, and short human-readable release note covering what shipped, what broke, and what lands next.'
          ],
          subheading: 'Small pods, direct context',
          more: [
            'Engineers speak directly with founders, clinic receptionists, and shop owners—keeping product decisions grounded in real operating realities.'
          ],
          quote: 'Working software settles debates ten times faster than slide decks.'
        }
      };

      function initBlog() {
        const filterBtns = [...document.querySelectorAll('.blog-filter-btn')];
        const searchInput = document.getElementById('blog-search');
        let cards = [...document.querySelectorAll('#blog-grid .blog-card')];
        const emptyMsg = document.getElementById('blog-empty');
        let currentCat = 'all';

        function applyBlogFilter() {
          const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
          let visibleCount = 0;
          cards.forEach(card => {
            const matchCat = currentCat === 'all' || card.dataset.blogCat === currentCat;
            const hay = `${card.textContent} ${card.dataset.search || ''}`.toLowerCase();
            const matchQ = !q || hay.includes(q);
            const show = matchCat && matchQ;
            card.classList.toggle('is-hidden', !show);
            if (show) visibleCount++;
          });
          if (emptyMsg) emptyMsg.classList.toggle('is-visible', visibleCount === 0);
        }

        function renderCustomBlogPosts() {
          const grid = document.getElementById('blog-grid');
          if (!grid) return;
          grid.querySelectorAll('[data-custom-blog="true"]').forEach(card => card.remove());
          customBlogPosts.forEach(post => {
            const paragraphs = post.body.split(/\n\s*\n/).map(text => text.trim()).filter(Boolean);
            const wordCount = post.body.trim().split(/\s+/).filter(Boolean).length;
            articles[post.slug] = {
              category: post.category,
              date: post.date,
              author: post.author,
              readTime: `${Math.max(1, Math.ceil(wordCount / 220))} min read`,
              title: post.title,
              paragraphs: paragraphs.length ? paragraphs : [post.body],
              subheading: 'From the studio',
              more: [],
              quote: post.excerpt
            };
            grid.insertAdjacentHTML('beforeend', `
              <button type="button" class="blog-card" data-custom-blog="true" data-blog-cat="${escapeHTML(post.categorySlug)}" data-search="${escapeHTML(`${post.title} ${post.category} ${post.excerpt}`)}" data-article="${escapeHTML(post.slug)}" data-cursor="READ ↗">
                <div class="blog-card-cover tone-slate">
                  <span class="blog-card-cat">${escapeHTML(post.category)}</span>
                  <span class="blog-card-time">${Math.max(1, Math.ceil(wordCount / 220))} MIN</span>
                </div>
                <div class="blog-card-body">
                  <h3>${escapeHTML(post.title)}</h3>
                  <p>${escapeHTML(post.excerpt)}</p>
                  <div class="blog-card-foot"><span>${escapeHTML(post.date)}</span><strong>Read →</strong></div>
                </div>
              </button>
            `);
          });
          cards = [...document.querySelectorAll('#blog-grid .blog-card')];
          applyBlogFilter();
        }

        renderCustomBlogPostsFn = renderCustomBlogPosts;
        renderCustomBlogPosts();

        filterBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            currentCat = btn.dataset.blogCat;
            filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
            applyBlogFilter();
          });
        });
        if (searchInput) searchInput.addEventListener('input', applyBlogFilter);

        const am = document.getElementById('article-modal');
        const amScroll = document.getElementById('article-modal-scroll');
        const amProg = document.getElementById('article-progress-fill');
        let currentArticleSlug = '';

        function closeArticleModal() {
          if (!am) return;
          am.classList.remove('is-open');
          am.setAttribute('aria-hidden', 'true');
        }

        document.addEventListener('click', e => {
          const trigger = e.target instanceof Element ? e.target.closest('[data-article]') : null;
          if (trigger) {
            const slug = trigger.dataset.article;
            const post = articles[slug];
            if (!post || !am) return;
            currentArticleSlug = slug;
            document.getElementById('am-category').textContent = post.category;
            document.getElementById('am-date').textContent = post.date;
            document.getElementById('am-title').textContent = post.title;
            document.getElementById('am-byline').innerHTML = `<span>By ${escapeHTML(post.author)}</span><span>·</span><span>${escapeHTML(post.readTime)}</span>`;
            const bodyEl = document.getElementById('am-body');
            bodyEl.innerHTML =
              post.paragraphs.map(p => `<p>${escapeHTML(p)}</p>`).join('') +
              `<blockquote>“${escapeHTML(post.quote)}”</blockquote>` +
              `<h3>${escapeHTML(post.subheading)}</h3>` +
              post.more.map(p => `<p>${escapeHTML(p)}</p>`).join('');
            if (amScroll) amScroll.scrollTop = 0;
            if (amProg) amProg.style.width = '0%';
            am.classList.add('is-open');
            am.setAttribute('aria-hidden', 'false');
          }
        });

        if (amScroll) {
          amScroll.addEventListener('scroll', () => {
            if (!amProg) return;
            const max = Math.max(1, amScroll.scrollHeight - amScroll.clientHeight);
            amProg.style.width = `${Math.min(100, (amScroll.scrollTop / max) * 100)}%`;
          }, { passive: true });
        }

        const amClose = document.getElementById('am-close-btn');
        if (amClose) amClose.addEventListener('click', closeArticleModal);
        if (am) am.addEventListener('click', e => { if (e.target === am) closeArticleModal(); });

        const amCopy = document.getElementById('am-copy-btn');
        if (amCopy) {
          amCopy.addEventListener('click', () => {
            try {
              const temp = document.createElement('textarea');
              temp.value = `${location.href.split('#')[0]}#blog/${currentArticleSlug}`;
              temp.style.position = 'fixed';
              temp.style.opacity = '0';
              document.body.appendChild(temp);
              temp.select();
              document.execCommand('copy');
              temp.remove();
              showToast('Article link copied to clipboard.');
            } catch {
              showToast('Could not copy link in this browser.');
            }
          });
        }

        document.addEventListener('keydown', e => {
          if (e.key === 'Escape') {
            closeProfileModal();
            closeArticleModal();
            closeTeamAuthModalFn();
            closeTeamMeetingModalFn();
          }
        });

        /* Blog Newsletter Gate + Reader Q&A + @glonepa.com Team Reply Flow */
        let qaFilter = 'all';
        let openReplyId = null;
        let pendingReplyId = null;
        let freshQuestionId = null;
        let pendingAuthEmail = '';
        let pendingAuthName = '';
        let generatedOtp = '';

        const nlCard = document.getElementById('blog-newsletter-card');
        const nlForm = document.getElementById('blog-newsletter-form');
        const nlStatus = document.getElementById('blog-newsletter-status');

        const qaLockState = document.getElementById('qa-lock-state');
        const qaUnlockedState = document.getElementById('qa-unlocked-state');
        const qaSubEmailLabel = document.getElementById('qa-sub-email-label');
        const qaAuthorInput = document.getElementById('qa-author-input');
        const qaQuestionForm = document.getElementById('qa-question-form');
        const qaList = document.getElementById('qa-list');
        const qaCountLabel = document.getElementById('qa-count-label');
        const qaFilterBtns = [...document.querySelectorAll('.qa-filter-btn')];
        const teamAuthBar = document.getElementById('team-auth-bar');

        const taModal = document.getElementById('team-auth-modal');
        const taEmailForm = document.getElementById('ta-email-form');
        const taOtpForm = document.getElementById('ta-otp-form');
        const taEmailInput = document.getElementById('ta-email-input');
        const taNameInput = document.getElementById('ta-name-input');
        const taEmailError = document.getElementById('ta-email-error');
        const taOtpInput = document.getElementById('ta-otp-input');
        const taOtpError = document.getElementById('ta-otp-error');
        const taOtpEmailLabel = document.getElementById('ta-otp-email-label');
        const taOtpCodeDisplay = document.getElementById('ta-otp-code-display');

        function renderSubscriberGate() {
          if (!qaLockState || !qaUnlockedState) return;
          if (subscribedEmail) {
            qaLockState.hidden = true;
            qaUnlockedState.hidden = false;
            if (qaSubEmailLabel) qaSubEmailLabel.textContent = `Subscribed · ${subscribedEmail}`;
            if (qaAuthorInput && !qaAuthorInput.value.trim()) {
              qaAuthorInput.value = formatNameFromEmail(subscribedEmail);
            }
          } else {
            qaLockState.hidden = false;
            qaUnlockedState.hidden = true;
          }
        }

        function renderTeamAuthBar() {
          if (!teamAuthBar) return;
          if (teamSession) {
            teamAuthBar.innerHTML = `
              <div class="team-session-pill">
                <i></i>
                <span class="mono">${escapeHTML(teamSession.email)}</span>
                <button type="button" class="team-admin-jump-btn" id="team-admin-jump-btn">Admin panel ↗</button>
                <button type="button" class="team-signout-btn" id="team-signout-btn">Sign out</button>
              </div>
            `;
            const jumpBtn = document.getElementById('team-admin-jump-btn');
            if (jumpBtn) jumpBtn.addEventListener('click', () => navigateTo('admin'));
            const outBtn = document.getElementById('team-signout-btn');
            if (outBtn) {
              outBtn.addEventListener('click', () => {
                teamSession = null;
                openReplyId = null;
                renderTeamAuthBar();
                renderQA();
                renderAdminFn();
                showToast('Signed out of Glo Nepa team session.');
              });
            }
          } else {
            teamAuthBar.innerHTML = `
              <button type="button" class="team-auth-btn" id="open-team-signin-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span>Team sign in (@${COMPANY_DOMAIN})</span>
              </button>
            `;
            const openBtn = document.getElementById('open-team-signin-btn');
            if (openBtn) openBtn.addEventListener('click', () => openTeamAuthModal(null));
          }
        }

        function renderQA() {
          if (!qaList) return;
          const filtered = qaItems.filter(item => {
            if (qaFilter === 'answered') return item.replies.length > 0;
            if (qaFilter === 'open') return item.replies.length === 0;
            return true;
          });

          if (qaCountLabel) {
            const total = qaItems.length;
            const label = total === 1 ? '1 Question' : `${total} Questions`;
            qaCountLabel.textContent = qaFilter === 'all' ? label : `${filtered.length} of ${label}`;
          }

          if (!filtered.length) {
            qaList.innerHTML = `<div class="qa-empty">No questions match this filter right now.</div>`;
            return;
          }

          qaList.innerHTML = filtered.map(item => {
            const answered = item.replies.length > 0;
            const repliesHtml = answered
              ? `<div class="qa-replies">${item.replies.map(r => {
                  return `
                    <div class="qa-reply">
                      <div class="qa-reply-head">
                        <div class="qa-reply-author">
                          <span class="qa-team-badge">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                            Team
                          </span>
                          <span class="qa-reply-name">${escapeHTML(r.author)}</span>
                          <span class="qa-reply-email">${escapeHTML(r.email)}</span>
                        </div>
                        <div class="qa-reply-actions">
                          <span class="qa-reply-time">${escapeHTML(r.time)}</span>
                        </div>
                      </div>
                      <p class="qa-reply-text">${escapeHTML(r.text)}</p>
                    </div>
                  `;
                }).join('')}</div>`
              : '';

            return `
              <article class="qa-item${freshQuestionId === item.id ? ' is-fresh' : ''}" id="qa-${escapeHTML(item.id)}">
                <div class="qa-item-top">
                  <div class="qa-item-meta">
                    <span class="qa-topic-pill">${escapeHTML(item.topic)}</span>
                    <span class="qa-author">${escapeHTML(item.author)}</span>
                    <span class="qa-sub-tag">· Verified subscriber · ${escapeHTML(item.time)}</span>
                  </div>
                  <span class="qa-status-pill ${answered ? 'is-answered' : 'is-open'}">${answered ? 'Answered' : 'Awaiting reply'}</span>
                </div>
                <h3 class="qa-question-title">${escapeHTML(item.title)}</h3>
                ${item.body ? `<p class="qa-question-body">${escapeHTML(item.body)}</p>` : ''}
                ${repliesHtml}
                <div class="qa-item-foot">
                  <span class="mono" style="color:var(--faint);font-size:11.5px">${item.replies.length} ${item.replies.length === 1 ? 'reply' : 'replies'}</span>
                </div>
              </article>
            `;
          }).join('');
        }

        qaFilterBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            qaFilter = btn.dataset.qaFilter;
            qaFilterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
            renderQA();
          });
        });

        const scrollSubBtn = document.getElementById('qa-scroll-subscribe-btn');
        if (scrollSubBtn) {
          scrollSubBtn.addEventListener('click', () => {
            if (nlCard) {
              nlCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
              nlCard.classList.add('is-highlighted');
              setTimeout(() => {
                const inp = nlForm ? nlForm.querySelector('input[name="email"]') : null;
                if (inp) inp.focus();
              }, 360);
              setTimeout(() => nlCard.classList.remove('is-highlighted'), 2200);
            }
          });
        }

        const changeSubBtn = document.getElementById('qa-change-sub-btn');
        if (changeSubBtn) {
          changeSubBtn.addEventListener('click', () => {
            subscribedEmail = null;
            renderSubscriberGate();
            if (nlStatus) nlStatus.textContent = '';
            if (nlCard) nlCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
            setTimeout(() => {
              const inp = nlForm ? nlForm.querySelector('input[name="email"]') : null;
              if (inp) inp.focus();
            }, 320);
          });
        }

        if (qaQuestionForm) {
          qaQuestionForm.addEventListener('submit', e => {
            e.preventDefault();
            if (!subscribedEmail) {
              showToast('Please subscribe to the newsletter first to ask a question.');
              renderSubscriberGate();
              return;
            }
            const data = new FormData(qaQuestionForm);
            const author = String(data.get('author') || '').trim();
            const topic = String(data.get('topic') || 'Engineering').trim();
            const title = String(data.get('title') || '').trim();
            const body = String(data.get('body') || '').trim();
            if (!author || !title) return;

            const newId = `q-${Date.now()}`;
            qaItems.unshift({
              id: newId,
              topic,
              author,
              email: subscribedEmail,
              time: 'Just now',
              title,
              body,
              replies: []
            });
            writeStoredArray('gn-blog-questions', qaItems);
            freshQuestionId = newId;
            qaFilter = 'all';
            qaFilterBtns.forEach(b => b.classList.toggle('is-active', b.dataset.qaFilter === 'all'));
            qaQuestionForm.reset();
            if (qaAuthorInput) qaAuthorInput.value = author;
            renderQA();
            renderAdminFn();
            showToast('Your question has been posted and queued in Admin Console.');
            setTimeout(() => {
              const card = document.getElementById(`qa-${newId}`);
              if (card) card.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
            }, 80);
            setTimeout(() => {
              if (freshQuestionId === newId) {
                freshQuestionId = null;
                renderQA();
              }
            }, 2600);
          });
        }

        function showEmailError(msg) {
          if (!taEmailError) return;
          taEmailError.textContent = msg;
          taEmailError.classList.toggle('is-visible', Boolean(msg));
        }

        function showOtpError(msg) {
          if (!taOtpError) return;
          taOtpError.textContent = msg;
          taOtpError.classList.toggle('is-visible', Boolean(msg));
        }

        function openTeamAuthModal(replyTargetId) {
          if (!taModal) return;
          pendingReplyId = replyTargetId || null;
          showEmailError('');
          showOtpError('');
          if (taEmailForm) taEmailForm.hidden = false;
          if (taOtpForm) taOtpForm.hidden = true;
          if (taEmailInput) taEmailInput.value = '';
          if (taNameInput) taNameInput.value = '';
          if (taOtpInput) taOtpInput.value = '';
          taModal.classList.add('is-open');
          taModal.setAttribute('aria-hidden', 'false');
          setTimeout(() => { if (taEmailInput) taEmailInput.focus(); }, 60);
        }

        function closeTeamAuthModal() {
          if (!taModal) return;
          taModal.classList.remove('is-open');
          taModal.setAttribute('aria-hidden', 'true');
        }

        const taCloseBtn = document.getElementById('ta-close-btn');
        if (taCloseBtn) taCloseBtn.addEventListener('click', closeTeamAuthModal);
        if (taModal) taModal.addEventListener('click', e => { if (e.target === taModal) closeTeamAuthModal(); });

        const taBackBtn = document.getElementById('ta-back-btn');
        if (taBackBtn) {
          taBackBtn.addEventListener('click', () => {
            showOtpError('');
            if (taOtpForm) taOtpForm.hidden = true;
            if (taEmailForm) taEmailForm.hidden = false;
            if (taEmailInput) taEmailInput.focus();
          });
        }

        const taOtpFillBtn = document.getElementById('ta-otp-fill-btn');
        if (taOtpFillBtn) {
          taOtpFillBtn.addEventListener('click', () => {
            if (taOtpInput) taOtpInput.value = generatedOtp;
            showOtpError('');
            if (taOtpInput) taOtpInput.focus();
          });
        }

        if (taEmailForm) {
          taEmailForm.addEventListener('submit', e => {
            e.preventDefault();
            const email = (taEmailInput ? taEmailInput.value : '').trim().toLowerCase();
            const manualName = (taNameInput ? taNameInput.value : '').trim();
            if (!email) {
              showEmailError(`Please enter your @${COMPANY_DOMAIN} email address.`);
              return;
            }
            if (!isCompanyEmail(email)) {
              showEmailError(`Access restricted: only company emails ending in @${COMPANY_DOMAIN} can sign in to reply.`);
              return;
            }
            showEmailError('');
            pendingAuthEmail = email;
            pendingAuthName = manualName || (companyDirectory[email] ? companyDirectory[email].name : '') || formatNameFromEmail(email);
            generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
            if (taOtpEmailLabel) taOtpEmailLabel.textContent = pendingAuthEmail;
            if (taOtpCodeDisplay) taOtpCodeDisplay.textContent = generatedOtp;
            if (taOtpInput) taOtpInput.value = '';
            taEmailForm.hidden = true;
            if (taOtpForm) taOtpForm.hidden = false;
            showToast(`Preview verification code ready for ${pendingAuthEmail}.`);
            setTimeout(() => { if (taOtpInput) taOtpInput.focus(); }, 60);
          });
        }

        if (taOtpForm) {
          taOtpForm.addEventListener('submit', e => {
            e.preventDefault();
            const entered = (taOtpInput ? taOtpInput.value : '').trim();
            if (entered !== generatedOtp) {
              showOtpError('That verification code does not match. Check the 6-digit code shown above.');
              return;
            }
            const dirMatch = companyDirectory[pendingAuthEmail];
            teamSession = {
              email: pendingAuthEmail,
              name: pendingAuthName || (dirMatch ? dirMatch.name : formatNameFromEmail(pendingAuthEmail)),
              role: dirMatch ? dirMatch.role : 'Glo Nepa Team'
            };
            if (pendingReplyId) {
              openReplyId = pendingReplyId;
              pendingReplyId = null;
            }
            closeTeamAuthModal();
            renderTeamAuthBar();
            renderQA();
            renderAdminFn();
            showToast(`Signed in as ${teamSession.email} — reply & Admin Console unlocked.`);
          });
        }

        if (nlForm) {
          nlForm.addEventListener('submit', e => {
            e.preventDefault();
            const email = String(new FormData(nlForm).get('email') || '').trim().toLowerCase();
            if (!email) return;
            subscribedEmail = email;
            if (!subscribers.some(s => s.email === email)) {
              subscribers.unshift({
                email,
                name: formatNameFromEmail(email),
                source: 'Newsletter',
                joined: 'Just now'
              });
            }
            renderSubscriberGate();
            renderAdminFn();
            if (nlStatus) {
              nlStatus.textContent = isCompanyEmail(email)
                ? `✓ Subscribed ${email} — Q&A unlocked below. Sign in with your @${COMPANY_DOMAIN} email to reply or open Admin.`
                : `✓ Subscribed ${email} — Reader Q&A below is now unlocked so you can ask questions.`;
            }
            showToast('Subscribed! You can now ask questions below.');
            nlForm.reset();
          });
        }

        renderBlogAuthBarFn = renderTeamAuthBar;
        renderBlogQAFn = renderQA;
        closeTeamAuthModalFn = closeTeamAuthModal;

        renderSubscriberGate();
        renderTeamAuthBar();
        renderQA();
      }

      /* ======================================================================
         ADMIN CONSOLE: @glonepa.com SIGN-IN, CLIENT & TEAM MEETINGS, BLOG Q&A
         ====================================================================== */
      function initAdmin() {
        const authGate = document.getElementById('admin-auth-gate');
        const dashboard = document.getElementById('admin-dashboard');

        const admEmailForm = document.getElementById('adm-email-form');
        const admOtpForm = document.getElementById('adm-otp-form');
        const admEmailInput = document.getElementById('adm-email-input');
        const admNameInput = document.getElementById('adm-name-input');
        const admEmailError = document.getElementById('adm-email-error');
        const admOtpInput = document.getElementById('adm-otp-input');
        const admOtpError = document.getElementById('adm-otp-error');
        const admOtpEmailLabel = document.getElementById('adm-otp-email-label');
        const admOtpCodeDisplay = document.getElementById('adm-otp-code-display');

        const userAvatar = document.getElementById('adm-user-avatar');
        const userName = document.getElementById('adm-user-name');
        const userEmail = document.getElementById('adm-user-email');
        const signoutBtn = document.getElementById('adm-signout-btn');
        const headerSchedBtn = document.getElementById('adm-header-schedule-btn');

        const kpiMeetingsTotal = document.getElementById('adm-kpi-meetings-total');
        const kpiMeetingsPending = document.getElementById('adm-kpi-meetings-pending');
        const kpiTeamTotal = document.getElementById('adm-kpi-team-total');
        const kpiTeamSummary = document.getElementById('adm-kpi-team-summary');
        const kpiFollowups = document.getElementById('adm-kpi-followups');
        const kpiQaOpen = document.getElementById('adm-kpi-qa-open');
        const kpiQaSummary = document.getElementById('adm-kpi-qa-summary');

        const tabCountMeetings = document.getElementById('adm-tab-count-meetings');
        const tabCountTeam = document.getElementById('adm-tab-count-team');
        const tabCountBlog = document.getElementById('adm-tab-count-blog');
        const tabCountSubs = document.getElementById('adm-tab-count-subs');

        const tabBtns = [...document.querySelectorAll('[data-admin-tab]')];
        const panels = {
          meetings: document.getElementById('admin-panel-meetings'),
          team: document.getElementById('admin-panel-team'),
          blog: document.getElementById('admin-panel-blog'),
          subscribers: document.getElementById('admin-panel-subscribers')
        };

        // Client meetings refs
        const meetingFilterBtns = [...document.querySelectorAll('[data-adm-meeting-filter]')];
        const meetingSearch = document.getElementById('adm-meeting-search');
        const meetingsList = document.getElementById('adm-meetings-list');

        // Team meetings & scheduler refs
        const tmFilterBtns = [...document.querySelectorAll('[data-adm-tm-filter]')];
        const tmSearch = document.getElementById('adm-team-search');
        const tmList = document.getElementById('adm-team-meetings-list');
        const toggleSchedBtn = document.getElementById('adm-toggle-sched-btn');
        const closeSchedBtn = document.getElementById('adm-close-sched-btn');
        const cancelSchedBtn = document.getElementById('adm-cancel-sched-btn');
        const schedCard = document.getElementById('adm-team-sched-card');
        const schedForm = document.getElementById('adm-team-sched-form');
        const schedTitle = document.getElementById('adm-sched-title');
        const schedType = document.getElementById('adm-sched-type');
        const schedAttendees = document.getElementById('adm-sched-attendees');
        const schedExtraEmail = document.getElementById('adm-sched-extra-email');
        const selectAllBtn = document.getElementById('adm-select-all-btn');
        const schedDate = document.getElementById('adm-sched-date');
        const schedRoom = document.getElementById('adm-sched-room');
        const genLinkBtn = document.getElementById('adm-gen-link-btn');
        const schedError = document.getElementById('adm-sched-error');

        // Live Meeting Runner modal refs
        const tmModal = document.getElementById('team-meeting-modal');
        const tmModalType = document.getElementById('tm-modal-type');
        const tmModalStatus = document.getElementById('tm-modal-status');
        const tmModalTitle = document.getElementById('tm-modal-title');
        const tmModalMeta = document.getElementById('tm-modal-meta');
        const tmTimerDisplay = document.getElementById('tm-timer-display');
        const tmTimerToggleBtn = document.getElementById('tm-timer-toggle-btn');
        const tmCloseBtn = document.getElementById('tm-close-btn');
        const tmRoomText = document.getElementById('tm-room-text');
        const tmCopyRoomBtn = document.getElementById('tm-copy-room-btn');
        const tmAgendaText = document.getElementById('tm-agenda-text');
        const tmAttendList = document.getElementById('tm-attend-list');
        const tmActionsList = document.getElementById('tm-actions-list');
        const tmAddActionForm = document.getElementById('tm-add-action-form');
        const tmActionInput = document.getElementById('tm-action-input');
        const tmActionOwner = document.getElementById('tm-action-owner');
        const tmMinutesSummary = document.getElementById('tm-minutes-summary');
        const tmSaveDraftBtn = document.getElementById('tm-save-draft-btn');
        const tmCompleteBtn = document.getElementById('tm-complete-btn');

        // Blog Q&A & Subscribers refs
        const qaFilterBtns = [...document.querySelectorAll('[data-adm-qa-filter]')];
        const qaList = document.getElementById('adm-qa-list');
        const blogPostForm = document.getElementById('adm-blog-post-form');
        const blogPostStatus = document.getElementById('adm-blog-post-status');
        const subsTbody = document.getElementById('adm-subs-tbody');

        let activeTab = 'meetings';
        let meetingFilter = 'all';
        let openFollowUpId = null;

        let tmFilter = 'all';
        let openTmReschedId = null;
        let openTmNoteId = null;
        let runningTmId = null;
        let tmTimerInterval = null;
        let tmTimerPaused = false;

        let admQaFilter = 'all';
        let admOpenReplyId = null;
        let admPendingEmail = '';
        let admPendingName = '';
        let admGeneratedOtp = '';

        const statusLabels = {
          pending: 'Pending',
          approved: 'Approved',
          followup: 'Follow-Up',
          declined: 'Declined'
        };

        const tmStatusLabels = {
          scheduled: 'Scheduled',
          live: 'In progress',
          completed: 'Completed',
          cancelled: 'Cancelled'
        };

        function setAdmError(el, msg) {
          if (!el) return;
          el.textContent = msg;
          el.classList.toggle('is-visible', Boolean(msg));
        }

        function formatElapsed(totalSeconds) {
          const secs = Math.max(0, Math.floor(totalSeconds || 0));
          const hrs = Math.floor(secs / 3600);
          const mins = Math.floor((secs % 3600) / 60);
          const rem = secs % 60;
          if (hrs > 0) {
            return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
          }
          return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
        }

        function safeCopy(text, okMsg) {
          try {
            const temp = document.createElement('textarea');
            temp.value = text;
            temp.style.position = 'fixed';
            temp.style.opacity = '0';
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            temp.remove();
            showToast(okMsg);
          } catch {
            showToast('Could not copy automatically in this browser.');
          }
        }

        function renderAttendeeSelector(preselectedEmails) {
          if (!schedAttendees) return;
          const selectedSet = new Set(preselectedEmails || []);
          schedAttendees.innerHTML = teamRoster.map(member => {
            const checked = selectedSet.has(member.email);
            return `
              <label class="adm-attendee-option${checked ? ' is-selected' : ''}">
                <input type="checkbox" name="attendees" value="${escapeHTML(member.email)}"${checked ? ' checked' : ''}>
                <span>${escapeHTML(member.name)}</span>
                <small>${escapeHTML(member.role.split(' ')[0])}</small>
              </label>
            `;
          }).join('');
        }

        if (schedDate) {
          const todayIso = new Date().toISOString().split('T')[0];
          schedDate.min = todayIso;
          if (!schedDate.value) schedDate.value = todayIso;
        }
        renderAttendeeSelector(teamSession ? [teamSession.email] : []);

        if (schedAttendees) {
          schedAttendees.addEventListener('change', e => {
            const input = e.target instanceof HTMLInputElement ? e.target : null;
            if (!input || input.type !== 'checkbox') return;
            const pill = input.closest('.adm-attendee-option');
            if (pill) pill.classList.toggle('is-selected', input.checked);
          });
        }

        if (selectAllBtn && schedAttendees) {
          selectAllBtn.addEventListener('click', () => {
            const boxes = [...schedAttendees.querySelectorAll('input[type="checkbox"]')];
            const allChecked = boxes.every(b => b.checked);
            boxes.forEach(b => {
              b.checked = !allChecked;
              const pill = b.closest('.adm-attendee-option');
              if (pill) pill.classList.toggle('is-selected', b.checked);
            });
            selectAllBtn.textContent = allChecked ? 'Select all' : 'Clear all';
          });
        }

        function openScheduler(prefillMemberEmail) {
          if (!schedCard) return;
          activeTab = 'team';
          renderAdmin();
          schedCard.hidden = false;
          setAdmError(schedError, '');
          if (schedDate && !schedDate.value) {
            schedDate.value = new Date().toISOString().split('T')[0];
          }
          if (prefillMemberEmail) {
            const member = teamRoster.find(m => m.email === prefillMemberEmail);
            const selected = [prefillMemberEmail];
            if (teamSession && teamSession.email !== prefillMemberEmail) {
              selected.push(teamSession.email);
            }
            renderAttendeeSelector(selected);
            if (schedTitle && member) schedTitle.value = `1:1 Check-in with ${member.name}`;
            if (schedType) schedType.value = '1:1 Check-in';
          } else {
            const defaults = teamSession ? [teamSession.email] : ['asha@glonepa.com'];
            renderAttendeeSelector(defaults);
          }
          setTimeout(() => {
            schedCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
            if (schedTitle) schedTitle.focus();
          }, 60);
        }

        function closeScheduler() {
          if (!schedCard) return;
          schedCard.hidden = true;
          setAdmError(schedError, '');
        }

        function renderAdminKPIs() {
          const totalClient = meetings.length;
          const pendingClient = meetings.filter(m => m.status === 'pending').length;
          const totalTeam = teamMeetings.length;
          const liveTeam = teamMeetings.filter(m => m.status === 'live').length;
          const schedTeam = teamMeetings.filter(m => m.status === 'scheduled').length;
          const clientFollowups = meetings.reduce((sum, m) => sum + m.followUps.length, 0);
          const teamNotesCount = teamMeetings.reduce((sum, m) => sum + m.notes.length + m.actionItems.length, 0);
          const openQaCount = qaItems.filter(q => q.replies.length === 0).length;
          const answeredQaCount = qaItems.length - openQaCount;

          if (kpiMeetingsTotal) kpiMeetingsTotal.textContent = String(totalClient);
          if (kpiMeetingsPending) kpiMeetingsPending.textContent = `${pendingClient} pending approval`;
          if (kpiTeamTotal) kpiTeamTotal.textContent = String(totalTeam);
          if (kpiTeamSummary) {
            kpiTeamSummary.textContent = liveTeam > 0
              ? `${liveTeam} live · ${schedTeam} scheduled`
              : `${schedTeam} upcoming`;
          }
          if (kpiFollowups) kpiFollowups.textContent = String(clientFollowups + teamNotesCount);
          if (kpiQaOpen) kpiQaOpen.textContent = String(openQaCount);
          if (kpiQaSummary) kpiQaSummary.textContent = `${answeredQaCount} answered ${answeredQaCount === 1 ? 'thread' : 'threads'}`;

          if (tabCountMeetings) tabCountMeetings.textContent = String(totalClient);
          if (tabCountTeam) tabCountTeam.textContent = String(totalTeam);
          if (tabCountBlog) tabCountBlog.textContent = String(qaItems.length);
          if (tabCountSubs) tabCountSubs.textContent = String(subscribers.length);
        }

        function renderAdminMeetings() {
          if (!meetingsList) return;
          const q = (meetingSearch ? meetingSearch.value : '').trim().toLowerCase();
          const filtered = meetings.filter(m => {
            const matchStatus = meetingFilter === 'all' || m.status === meetingFilter;
            const hay = `${m.name} ${m.email} ${m.topic} ${m.date}`.toLowerCase();
            return matchStatus && (!q || hay.includes(q));
          });

          if (!filtered.length) {
            meetingsList.innerHTML = `<div class="qa-empty">No client meetings match this filter yet.</div>`;
            return;
          }

          meetingsList.innerHTML = filtered.map(m => {
            const followUpOpen = openFollowUpId === m.id;
            const statusClass = `is-${m.status}`;
            const statusLabel = statusLabels[m.status] || 'Pending';
            const followUpsHtml = m.followUps.length
              ? `<div class="adm-followup-log">${m.followUps.map(f => `
                  <div class="adm-followup-entry">
                    <span class="mono">${escapeHTML(f.type)} · ${escapeHTML(f.by)} · ${escapeHTML(f.at)}${f.targetDate ? ` · Next: ${escapeHTML(f.targetDate)}` : ''}</span>
                    ${escapeHTML(f.note)}
                  </div>
                `).join('')}</div>`
              : '';

            const mailHref = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Glo Nepa — ${m.topic} (${m.date} ${m.time} NPT)`)}`;
            const approveBtn = m.status === 'approved'
              ? `<button type="button" class="adm-btn" disabled style="opacity:.65;cursor:default">Approved ✓</button>`
              : `<button type="button" class="adm-btn adm-btn-primary" data-adm-approve="${escapeHTML(m.id)}">Approve meeting</button>`;
            const declineBtn = m.status === 'declined'
              ? `<button type="button" class="adm-btn" data-adm-reopen="${escapeHTML(m.id)}">Restore to pending</button>`
              : `<button type="button" class="adm-btn adm-btn-danger" data-adm-decline="${escapeHTML(m.id)}">Decline</button>`;

            return `
              <article class="adm-meeting" id="adm-meeting-${escapeHTML(m.id)}">
                <div class="adm-meeting-top">
                  <div class="adm-client-info">
                    <h3>${escapeHTML(m.name)}</h3>
                    <p>${escapeHTML(m.email)} · Requested ${escapeHTML(m.createdAt)}</p>
                  </div>
                  <div class="adm-badges">
                    <span class="qa-topic-pill">${escapeHTML(m.topic)}</span>
                    <span class="adm-status-pill ${statusClass}">${escapeHTML(statusLabel)}</span>
                  </div>
                </div>
                <div class="adm-meeting-details">
                  <span>Preferred slot: <strong>${escapeHTML(m.date)} · ${escapeHTML(m.time)} NPT</strong></span>
                  ${m.approvedBy ? `<span>Reviewed by: <strong>${escapeHTML(m.approvedBy)}</strong></span>` : ''}
                  <span>Follow-ups: <strong>${m.followUps.length}</strong></span>
                </div>
                ${followUpsHtml}
                <div class="adm-actions">
                  ${approveBtn}
                  <button type="button" class="adm-btn" data-adm-toggle-fu="${escapeHTML(m.id)}">${followUpOpen ? 'Close follow-up' : 'Follow up'}</button>
                  ${declineBtn}
                  <a class="adm-btn" href="${mailHref}">Email client ↗</a>
                </div>
                <form class="adm-followup-form" data-adm-fu-form="${escapeHTML(m.id)}" ${followUpOpen ? '' : 'hidden'}>
                  <div class="adm-followup-grid">
                    <label>Follow-up action
                      <select name="type">
                        <option value="Confirm call link">Confirm call link</option>
                        <option value="Send proposal">Send proposal</option>
                        <option value="Request reschedule">Request reschedule</option>
                        <option value="General follow-up">General follow-up</option>
                      </select>
                    </label>
                    <label>Next follow-up date (optional)
                      <input type="date" name="targetDate">
                    </label>
                  </div>
                  <label>Internal note / message summary
                    <textarea name="note" placeholder="Write the follow-up update or next step for ${escapeHTML(m.name)}…" maxlength="500" required></textarea>
                  </label>
                  <div class="adm-followup-actions">
                    <button type="button" class="adm-btn" data-adm-cancel-fu>Cancel</button>
                    <button type="submit" class="adm-btn adm-btn-primary">Save follow-up ↗</button>
                  </div>
                </form>
              </article>
            `;
          }).join('');

          if (openFollowUpId) {
            const ta = meetingsList.querySelector(`[data-adm-fu-form="${openFollowUpId}"] textarea`);
            if (ta) ta.focus();
          }
        }

        function renderAdminTeamMeetings() {
          if (!tmList) return;
          const q = (tmSearch ? tmSearch.value : '').trim().toLowerCase();
          const filtered = teamMeetings.filter(tm => {
            const matchStatus = tmFilter === 'all' || tm.status === tmFilter;
            const memberNames = tm.attendees.map(a => `${a.name} ${a.email}`).join(' ');
            const hay = `${tm.title} ${tm.type} ${tm.agenda} ${tm.format} ${memberNames}`.toLowerCase();
            return matchStatus && (!q || hay.includes(q));
          });

          if (!filtered.length) {
            tmList.innerHTML = `<div class="qa-empty">No internal team meetings match this filter yet. Click <strong>+ Schedule meeting</strong> to create one.</div>`;
            return;
          }

          tmList.innerHTML = filtered.map(tm => {
            const statusClass = `is-${tm.status}`;
            const statusLabel = tmStatusLabels[tm.status] || 'Scheduled';
            const reschedOpen = openTmReschedId === tm.id;
            const noteOpen = openTmNoteId === tm.id;
            const safeRoomUrl = /^https?:\/\//i.test(tm.room || '') ? tm.room : '';

            const attendeeTagsHtml = tm.attendees.map(a =>
              `<span class="adm-member-tag${a.present ? ' is-present' : ''}">${a.present ? '✓ ' : ''}${escapeHTML(a.name)}</span>`
            ).join('');

            const minutesHtml = (tm.summary || tm.actionItems.length)
              ? `
                <div class="adm-minutes-box">
                  <span class="mono">Meeting minutes${tm.elapsedSeconds ? ` · ${escapeHTML(formatElapsed(tm.elapsedSeconds))} logged` : ''}</span>
                  ${tm.summary ? `<p>${escapeHTML(tm.summary)}</p>` : ''}
                  ${tm.actionItems.length
                    ? `<div class="adm-mini-actions">${tm.actionItems.map(ai => `
                        <div class="adm-mini-action${ai.done ? ' is-done' : ''}">
                          <span>${ai.done ? '☑' : '☐'} ${escapeHTML(ai.text)}</span>
                          <small>${escapeHTML(ai.owner)}</small>
                        </div>
                      `).join('')}</div>`
                    : ''}
                </div>
              `
              : '';

            const notesLogHtml = tm.notes.length
              ? `<div class="adm-followup-log">${tm.notes.map(n => `
                  <div class="adm-followup-entry">
                    <span class="mono">${escapeHTML(n.type)} · ${escapeHTML(n.by)} · ${escapeHTML(n.at)}${n.targetDate ? ` · Next: ${escapeHTML(n.targetDate)}` : ''}</span>
                    ${escapeHTML(n.note)}
                  </div>
                `).join('')}</div>`
              : '';

            let primaryBtn = '';
            if (tm.status === 'live') {
              primaryBtn = `<button type="button" class="adm-btn adm-btn-primary" data-tm-start="${escapeHTML(tm.id)}">Open live room ↗</button>`;
            } else if (tm.status === 'scheduled') {
              primaryBtn = `<button type="button" class="adm-btn adm-btn-primary" data-tm-start="${escapeHTML(tm.id)}">Start meeting ▶</button>`;
            } else if (tm.status === 'completed') {
              primaryBtn = `<button type="button" class="adm-btn" data-tm-view="${escapeHTML(tm.id)}">Edit minutes</button>`;
            }

            const cancelBtn = tm.status === 'cancelled'
              ? `<button type="button" class="adm-btn" data-tm-restore="${escapeHTML(tm.id)}">Restore</button>`
              : (tm.status !== 'completed'
                ? `<button type="button" class="adm-btn adm-btn-danger" data-tm-cancel="${escapeHTML(tm.id)}">Cancel</button>`
                : '');

            return `
              <article class="adm-meeting" id="adm-tm-${escapeHTML(tm.id)}">
                <div class="adm-meeting-top">
                  <div class="adm-client-info">
                    <h3>${escapeHTML(tm.title)}</h3>
                    <p>Organizer: ${escapeHTML(tm.organizer)} · ${escapeHTML(tm.format)}${tm.room ? ` · ${escapeHTML(tm.room)}` : ''}</p>
                  </div>
                  <div class="adm-badges">
                    <span class="qa-topic-pill">${escapeHTML(tm.type)}</span>
                    <span class="adm-status-pill ${statusClass}">${escapeHTML(statusLabel)}</span>
                  </div>
                </div>
                <div class="adm-meeting-details">
                  <span>Slot: <strong>${escapeHTML(tm.date)} · ${escapeHTML(tm.time)} NPT (${escapeHTML(String(tm.duration))} min)</strong></span>
                  <span>Attendees: <strong>${tm.attendees.length}</strong></span>
                  ${tm.actionItems.length ? `<span>Action items: <strong>${tm.actionItems.filter(a => a.done).length}/${tm.actionItems.length} done</strong></span>` : ''}
                </div>
                ${tm.agenda ? `<p style="margin:10px 0 0;color:var(--muted);font-size:13.5px;max-width:74ch">${escapeHTML(tm.agenda)}</p>` : ''}
                <div class="adm-member-tags">${attendeeTagsHtml}</div>
                ${minutesHtml}
                ${notesLogHtml}
                <div class="adm-actions">
                  ${primaryBtn}
                  ${tm.status !== 'cancelled' && tm.status !== 'completed' ? `<button type="button" class="adm-btn" data-tm-toggle-resched="${escapeHTML(tm.id)}">${reschedOpen ? 'Close reschedule' : 'Reschedule'}</button>` : ''}
                  <button type="button" class="adm-btn" data-tm-toggle-note="${escapeHTML(tm.id)}">${noteOpen ? 'Close note' : 'Add follow-up'}</button>
                  <button type="button" class="adm-btn" data-tm-copy-invite="${escapeHTML(tm.id)}">Copy invite</button>
                  ${safeRoomUrl ? `<a class="adm-btn" href="${escapeHTML(safeRoomUrl)}" target="_blank" rel="noopener noreferrer">Open link ↗</a>` : ''}
                  ${cancelBtn}
                </div>

                <!-- Inline Reschedule Form -->
                <form class="adm-resched-form" data-tm-resched-form="${escapeHTML(tm.id)}" ${reschedOpen ? '' : 'hidden'}>
                  <div class="adm-resched-grid">
                    <label>New date
                      <input type="date" name="date" value="${escapeHTML(tm.date)}" required>
                    </label>
                    <label>New time (NPT)
                      <select name="time">
                        ${['09:30','10:00','10:30','11:30','13:00','14:30','15:30','16:30','17:30'].map(slot =>
                          `<option value="${slot}"${tm.time === slot ? ' selected' : ''}>${slot}</option>`
                        ).join('')}
                      </select>
                    </label>
                    <label>Duration
                      <select name="duration">
                        ${[15,30,45,60,90].map(dur =>
                          `<option value="${dur}"${Number(tm.duration) === dur ? ' selected' : ''}>${dur} min</option>`
                        ).join('')}
                      </select>
                    </label>
                  </div>
                  <label>Reason (optional)
                    <input type="text" name="reason" placeholder="e.g., Shifted to let mobile QA finish">
                  </label>
                  <div class="adm-followup-actions">
                    <button type="button" class="adm-btn" data-tm-cancel-resched>Cancel</button>
                    <button type="submit" class="adm-btn adm-btn-primary">Save new time</button>
                  </div>
                </form>

                <!-- Inline Follow-Up / Note Form -->
                <form class="adm-followup-form" data-tm-note-form="${escapeHTML(tm.id)}" ${noteOpen ? '' : 'hidden'}>
                  <div class="adm-followup-grid">
                    <label>Update type
                      <select name="type">
                        <option value="Follow-up note">Follow-up note</option>
                        <option value="Decision logged">Decision logged</option>
                        <option value="Blocker update">Blocker update</option>
                        <option value="Pre-read shared">Pre-read shared</option>
                      </select>
                    </label>
                    <label>Target date (optional)
                      <input type="date" name="targetDate">
                    </label>
                  </div>
                  <label>Note
                    <textarea name="note" placeholder="Add follow-up context or post-meeting update…" maxlength="500" required></textarea>
                  </label>
                  <div class="adm-followup-actions">
                    <button type="button" class="adm-btn" data-tm-cancel-note>Cancel</button>
                    <button type="submit" class="adm-btn adm-btn-primary">Save note ↗</button>
                  </div>
                </form>
              </article>
            `;
          }).join('');
        }

        /* Live Team Meeting Runner Modal Controls */
        function stopTmTimer() {
          if (tmTimerInterval) {
            clearInterval(tmTimerInterval);
            tmTimerInterval = null;
          }
        }

        function startTmTimer(tm) {
          stopTmTimer();
          if (tmTimerDisplay) tmTimerDisplay.textContent = formatElapsed(tm.elapsedSeconds);
          if (tm.status !== 'live' || tmTimerPaused) return;
          tmTimerInterval = setInterval(() => {
            tm.elapsedSeconds = (tm.elapsedSeconds || 0) + 1;
            if (tmTimerDisplay) tmTimerDisplay.textContent = formatElapsed(tm.elapsedSeconds);
          }, 1000);
        }

        function renderTmAttendChecklist(tm) {
          if (!tmAttendList) return;
          tmAttendList.innerHTML = tm.attendees.map(a => `
            <button type="button" class="tm-attend-chip${a.present ? ' is-present' : ''}" data-tm-toggle-attend="${escapeHTML(a.email)}">
              <span>${a.present ? '✓' : '○'}</span>
              <span>${escapeHTML(a.name)}</span>
            </button>
          `).join('');
        }

        function renderTmActionItems(tm) {
          if (!tmActionsList) return;
          if (!tm.actionItems.length) {
            tmActionsList.innerHTML = `<p style="margin:0;color:var(--faint);font-size:12.5px">No action items logged yet. Add decisions or owners below.</p>`;
            return;
          }
          tmActionsList.innerHTML = tm.actionItems.map(ai => `
            <div class="tm-action-row">
              <label class="tm-action-check${ai.done ? ' is-done' : ''}">
                <input type="checkbox" data-tm-check-ai="${escapeHTML(ai.id)}"${ai.done ? ' checked' : ''}>
                <span>
                  ${escapeHTML(ai.text)}
                  <small>Owner: ${escapeHTML(ai.owner)}</small>
                </span>
              </label>
              <button type="button" class="qa-reply-delete" data-tm-del-ai="${escapeHTML(ai.id)}">Remove</button>
            </div>
          `).join('');
        }

        function openTeamMeetingModal(tmId, shouldStartLive) {
          const tm = teamMeetings.find(item => item.id === tmId);
          if (!tm || !tmModal || !teamSession) return;
          if (shouldStartLive && tm.status === 'scheduled') {
            tm.status = 'live';
            // Mark signed-in host present automatically
            const host = tm.attendees.find(a => a.email === teamSession.email);
            if (host) host.present = true;
            renderAdmin();
            showToast(`Started "${tm.title}". Timer is running.`);
          }
          runningTmId = tm.id;
          tmTimerPaused = tm.status !== 'live';

          if (tmModalType) tmModalType.textContent = tm.type;
          if (tmModalStatus) {
            tmModalStatus.textContent = tmStatusLabels[tm.status] || 'Scheduled';
            tmModalStatus.className = `adm-status-pill is-${tm.status}`;
          }
          if (tmModalTitle) tmModalTitle.textContent = tm.title;
          if (tmModalMeta) tmModalMeta.textContent = `${tm.date} · ${tm.time} NPT · ${tm.duration} min · ${tm.format}`;
          if (tmRoomText) tmRoomText.textContent = tm.room || tm.format;
          if (tmAgendaText) tmAgendaText.textContent = tm.agenda || 'No agenda notes added for this meeting.';
          if (tmMinutesSummary) tmMinutesSummary.value = tm.summary || '';
          if (tmActionInput) tmActionInput.value = '';
          if (tmActionOwner) {
            tmActionOwner.innerHTML = tm.attendees.map(a =>
              `<option value="${escapeHTML(a.name)}">${escapeHTML(a.name)}</option>`
            ).join('');
          }
          if (tmTimerToggleBtn) {
            tmTimerToggleBtn.hidden = tm.status !== 'live';
            tmTimerToggleBtn.textContent = tmTimerPaused ? 'Resume' : 'Pause';
          }
          if (tmCompleteBtn) {
            tmCompleteBtn.innerHTML = tm.status === 'completed'
              ? 'Save updated minutes <span>✓</span>'
              : 'End &amp; save minutes <span>✓</span>';
          }

          renderTmAttendChecklist(tm);
          renderTmActionItems(tm);
          startTmTimer(tm);

          tmModal.classList.add('is-open');
          tmModal.setAttribute('aria-hidden', 'false');
        }

        function closeTeamMeetingModal() {
          stopTmTimer();
          if (runningTmId && tmMinutesSummary) {
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (tm) tm.summary = tmMinutesSummary.value.trim();
          }
          runningTmId = null;
          if (tmModal) {
            tmModal.classList.remove('is-open');
            tmModal.setAttribute('aria-hidden', 'true');
          }
          renderAdmin();
        }

        function renderAdminQA() {
          if (!qaList || !teamSession) return;
          const filtered = qaItems.filter(item => {
            if (admQaFilter === 'open') return item.replies.length === 0;
            if (admQaFilter === 'answered') return item.replies.length > 0;
            return true;
          });

          if (!filtered.length) {
            qaList.innerHTML = `<div class="qa-empty">No blog questions match this filter right now.</div>`;
            return;
          }

          qaList.innerHTML = filtered.map(item => {
            const answered = item.replies.length > 0;
            const isOpen = admOpenReplyId === item.id;
            const repliesHtml = answered
              ? `<div class="qa-replies">${item.replies.map(r => {
                  const canDelete = r.email === teamSession.email;
                  return `
                    <div class="qa-reply">
                      <div class="qa-reply-head">
                        <div class="qa-reply-author">
                          <span class="qa-team-badge">Team</span>
                          <span class="qa-reply-name">${escapeHTML(r.author)}</span>
                          <span class="qa-reply-email">${escapeHTML(r.email)}</span>
                        </div>
                        <div class="qa-reply-actions">
                          <span class="qa-reply-time">${escapeHTML(r.time)}</span>
                          ${canDelete ? `<button type="button" class="qa-reply-delete" data-adm-del-q="${escapeHTML(item.id)}" data-adm-del-r="${escapeHTML(r.id)}">Remove</button>` : ''}
                        </div>
                      </div>
                      <p class="qa-reply-text">${escapeHTML(r.text)}</p>
                    </div>
                  `;
                }).join('')}</div>`
              : '';

            const replyFormHtml = isOpen
              ? `
                <form class="qa-reply-form" data-adm-reply-form="${escapeHTML(item.id)}">
                  <textarea name="reply" placeholder="Publish an official reply to the Blog as ${escapeHTML(teamSession.name)} (${escapeHTML(teamSession.email)})…" maxlength="800" required></textarea>
                  <div class="qa-reply-form-actions">
                    <button type="button" class="adm-btn" data-adm-cancel-reply>Cancel</button>
                    <button type="submit" class="adm-btn adm-btn-primary">Publish reply to Blog ↗</button>
                  </div>
                </form>
              `
              : '';

            return `
              <article class="qa-item">
                <div class="qa-item-top">
                  <div class="qa-item-meta">
                    <span class="qa-topic-pill">${escapeHTML(item.topic)}</span>
                    <span class="qa-author">${escapeHTML(item.author)}</span>
                    <span class="qa-sub-tag">· ${escapeHTML(item.time)}</span>
                  </div>
                  <span class="qa-status-pill ${answered ? 'is-answered' : 'is-open'}">${answered ? 'Answered' : 'Awaiting reply'}</span>
                </div>
                <h3 class="qa-question-title">${escapeHTML(item.title)}</h3>
                ${item.body ? `<p class="qa-question-body">${escapeHTML(item.body)}</p>` : ''}
                ${repliesHtml}
                <div class="qa-item-foot">
                  <span class="mono" style="color:var(--faint);font-size:11.5px">${item.replies.length} ${item.replies.length === 1 ? 'reply' : 'replies'}</span>
                  <button type="button" class="qa-reply-trigger" data-adm-toggle-reply="${escapeHTML(item.id)}">${isOpen ? 'Close reply box' : 'Reply to Blog ↵'}</button>
                </div>
                ${replyFormHtml}
              </article>
            `;
          }).join('');

          if (admOpenReplyId) {
            const ta = qaList.querySelector(`[data-adm-reply-form="${admOpenReplyId}"] textarea`);
            if (ta) ta.focus();
          }
        }

        function renderAdminSubscribers() {
          if (!subsTbody) return;
          if (!subscribers.length) {
            subsTbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:28px">No subscribers recorded yet.</td></tr>`;
            return;
          }
          subsTbody.innerHTML = subscribers.map(sub => {
            const qCount = qaItems.filter(q =>
              (q.email && q.email.toLowerCase() === sub.email.toLowerCase()) ||
              q.author.toLowerCase() === sub.name.toLowerCase()
            ).length;
            return `
              <tr>
                <td><strong>${escapeHTML(sub.name)}</strong></td>
                <td class="mono" style="text-transform:none;color:var(--slate)">${escapeHTML(sub.email)}</td>
                <td>${escapeHTML(sub.source)}</td>
                <td class="mono" style="color:var(--faint)">${escapeHTML(sub.joined)}</td>
                <td><strong>${qCount}</strong></td>
              </tr>
            `;
          }).join('');
        }

        function renderAdmin() {
          if (!authGate || !dashboard) return;
          if (!teamSession) {
            authGate.hidden = false;
            dashboard.hidden = true;
            return;
          }
          authGate.hidden = true;
          dashboard.hidden = false;

          if (userAvatar) userAvatar.textContent = getInitials(teamSession.name);
          if (userName) userName.textContent = `${teamSession.name} · ${teamSession.role}`;
          if (userEmail) userEmail.textContent = teamSession.email;

          tabBtns.forEach(btn => {
            const isMatch = btn.dataset.adminTab === activeTab;
            btn.classList.toggle('is-active', isMatch);
            btn.setAttribute('aria-selected', String(isMatch));
          });
          Object.entries(panels).forEach(([key, panel]) => {
            if (panel) panel.hidden = key !== activeTab;
          });

          renderAdminKPIs();
          renderAdminMeetings();
          renderAdminTeamMeetings();
          renderAdminQA();
          renderAdminSubscribers();
        }

        document.querySelectorAll('[data-fill-email]').forEach(chip => {
          chip.addEventListener('click', () => {
            if (admEmailInput) {
              admEmailInput.value = chip.dataset.fillEmail || '';
              admEmailInput.focus();
            }
            setAdmError(admEmailError, '');
          });
        });

        if (admEmailForm) {
          admEmailForm.addEventListener('submit', e => {
            e.preventDefault();
            const email = (admEmailInput ? admEmailInput.value : '').trim().toLowerCase();
            const manualName = (admNameInput ? admNameInput.value : '').trim();
            if (!email) {
              setAdmError(admEmailError, `Please enter your @${COMPANY_DOMAIN} email address.`);
              return;
            }
            if (!isCompanyEmail(email)) {
              setAdmError(admEmailError, `Access restricted: only company emails ending in @${COMPANY_DOMAIN} can access the Admin Console.`);
              return;
            }
            setAdmError(admEmailError, '');
            admPendingEmail = email;
            admPendingName = manualName || (companyDirectory[email] ? companyDirectory[email].name : '') || formatNameFromEmail(email);
            admGeneratedOtp = String(Math.floor(100000 + Math.random() * 900000));
            if (admOtpEmailLabel) admOtpEmailLabel.textContent = admPendingEmail;
            if (admOtpCodeDisplay) admOtpCodeDisplay.textContent = admGeneratedOtp;
            if (admOtpInput) admOtpInput.value = '';
            admEmailForm.hidden = true;
            if (admOtpForm) admOtpForm.hidden = false;
            showToast(`Preview verification code ready for ${admPendingEmail}.`);
            setTimeout(() => { if (admOtpInput) admOtpInput.focus(); }, 60);
          });
        }

        const admFillBtn = document.getElementById('adm-otp-fill-btn');
        if (admFillBtn) {
          admFillBtn.addEventListener('click', () => {
            if (admOtpInput) admOtpInput.value = admGeneratedOtp;
            setAdmError(admOtpError, '');
            if (admOtpInput) admOtpInput.focus();
          });
        }

        const admBackBtn = document.getElementById('adm-back-btn');
        if (admBackBtn) {
          admBackBtn.addEventListener('click', () => {
            setAdmError(admOtpError, '');
            if (admOtpForm) admOtpForm.hidden = true;
            if (admEmailForm) admEmailForm.hidden = false;
            if (admEmailInput) admEmailInput.focus();
          });
        }

        if (admOtpForm) {
          admOtpForm.addEventListener('submit', e => {
            e.preventDefault();
            const entered = (admOtpInput ? admOtpInput.value : '').trim();
            if (entered !== admGeneratedOtp) {
              setAdmError(admOtpError, 'That verification code does not match. Check the 6-digit code shown above.');
              return;
            }
            const dirMatch = companyDirectory[admPendingEmail];
            teamSession = {
              email: admPendingEmail,
              name: admPendingName || (dirMatch ? dirMatch.name : formatNameFromEmail(admPendingEmail)),
              role: dirMatch ? dirMatch.role : 'Glo Nepa Team'
            };
            if (admEmailForm) admEmailForm.hidden = false;
            admOtpForm.hidden = true;
            if (admEmailInput) admEmailInput.value = '';
            if (admNameInput) admNameInput.value = '';
            if (admOtpInput) admOtpInput.value = '';
            renderAttendeeSelector([teamSession.email]);
            renderAdmin();
            renderBlogAuthBarFn();
            renderBlogQAFn();
            showToast(`Welcome to Admin Console, ${teamSession.name}.`);
          });
        }

        if (signoutBtn) {
          signoutBtn.addEventListener('click', () => {
            closeTeamMeetingModal();
            teamSession = null;
            openFollowUpId = null;
            openTmReschedId = null;
            openTmNoteId = null;
            admOpenReplyId = null;
            closeScheduler();
            renderAdmin();
            renderBlogAuthBarFn();
            renderBlogQAFn();
            showToast('Signed out of Admin Console.');
          });
        }

        if (headerSchedBtn) headerSchedBtn.addEventListener('click', () => openScheduler(null));
        if (toggleSchedBtn) {
          toggleSchedBtn.addEventListener('click', () => {
            if (schedCard && schedCard.hidden) openScheduler(null);
            else closeScheduler();
          });
        }
        if (closeSchedBtn) closeSchedBtn.addEventListener('click', closeScheduler);
        if (cancelSchedBtn) cancelSchedBtn.addEventListener('click', closeScheduler);

        document.querySelectorAll('[data-quick-1on1]').forEach(btn => {
          btn.addEventListener('click', () => openScheduler(btn.dataset.quick1on1 || null));
        });

        if (genLinkBtn && schedRoom) {
          genLinkBtn.addEventListener('click', () => {
            const slug = Math.random().toString(36).slice(2, 6);
            const code = Math.random().toString(36).slice(2, 5);
            schedRoom.value = `https://meet.google.com/gnp-${slug}-${code}`;
            showToast('Preview meeting link generated.');
          });
        }

        if (schedForm) {
          schedForm.addEventListener('submit', e => {
            e.preventDefault();
            if (!teamSession) return;
            const data = new FormData(schedForm);
            const title = String(data.get('title') || '').trim();
            const type = String(data.get('type') || 'Sprint Sync').trim();
            const date = String(data.get('date') || '').trim();
            const time = String(data.get('time') || '10:30').trim();
            const duration = Number(data.get('duration') || 30);
            const format = String(data.get('format') || 'Video call · Google Meet').trim();
            const room = String(data.get('room') || '').trim();
            const agenda = String(data.get('agenda') || '').trim();

            if (!title) {
              setAdmError(schedError, 'Please enter a meeting title.');
              return;
            }
            if (!date) {
              setAdmError(schedError, 'Please choose a meeting date.');
              return;
            }

            const pickedEmails = [...schedForm.querySelectorAll('input[name="attendees"]:checked')].map(el => el.value.toLowerCase());
            const extraEmail = (schedExtraEmail ? schedExtraEmail.value : '').trim().toLowerCase();
            if (extraEmail) {
              if (!isCompanyEmail(extraEmail)) {
                setAdmError(schedError, `Extra attendee email must end in @${COMPANY_DOMAIN}.`);
                return;
              }
              if (!pickedEmails.includes(extraEmail)) pickedEmails.push(extraEmail);
            }
            if (!pickedEmails.length) {
              setAdmError(schedError, `Select at least one team member or enter a @${COMPANY_DOMAIN} email.`);
              return;
            }

            setAdmError(schedError, '');
            const attendees = pickedEmails.map(email => {
              const info = teamRoster.find(m => m.email === email) || companyDirectory[email];
              return {
                email,
                name: info ? info.name : formatNameFromEmail(email),
                present: email === teamSession.email
              };
            });

            teamMeetings.unshift({
              id: `tm-${Date.now()}`,
              title,
              type,
              date,
              time,
              duration,
              format,
              room: room || (format.startsWith('Video') ? '' : format),
              agenda,
              organizer: teamSession.name,
              status: 'scheduled',
              attendees,
              elapsedSeconds: 0,
              summary: '',
              actionItems: [],
              notes: []
            });

            schedForm.reset();
            if (schedDate) schedDate.value = new Date().toISOString().split('T')[0];
            if (selectAllBtn) selectAllBtn.textContent = 'Select all';
            renderAttendeeSelector([teamSession.email]);
            closeScheduler();
            tmFilter = 'all';
            tmFilterBtns.forEach(b => b.classList.toggle('is-active', b.dataset.admTmFilter === 'all'));
            renderAdmin();
            showToast(`Scheduled "${title}" for ${date} at ${time} NPT.`);
          });
        }

        tabBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            activeTab = btn.dataset.adminTab || 'meetings';
            renderAdmin();
          });
        });

        meetingFilterBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            meetingFilter = btn.dataset.admMeetingFilter || 'all';
            meetingFilterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
            renderAdminMeetings();
          });
        });
        if (meetingSearch) meetingSearch.addEventListener('input', renderAdminMeetings);

        if (meetingsList) {
          meetingsList.addEventListener('click', e => {
            const target = e.target instanceof Element ? e.target : null;
            if (!target || !teamSession) return;

            const approveBtn = target.closest('[data-adm-approve]');
            if (approveBtn) {
              const m = meetings.find(item => item.id === approveBtn.dataset.admApprove);
              if (!m) return;
              m.status = 'approved';
              m.approvedBy = teamSession.name;
              renderAdmin();
              showToast(`Approved meeting with ${m.name} (${m.date} · ${m.time} NPT).`);
              return;
            }

            const declineBtn = target.closest('[data-adm-decline]');
            if (declineBtn) {
              const m = meetings.find(item => item.id === declineBtn.dataset.admDecline);
              if (!m) return;
              m.status = 'declined';
              m.approvedBy = teamSession.name;
              renderAdmin();
              showToast(`Declined meeting request from ${m.name}.`);
              return;
            }

            const reopenBtn = target.closest('[data-adm-reopen]');
            if (reopenBtn) {
              const m = meetings.find(item => item.id === reopenBtn.dataset.admReopen);
              if (!m) return;
              m.status = 'pending';
              renderAdmin();
              showToast(`Restored ${m.name} back to pending review.`);
              return;
            }

            const toggleFu = target.closest('[data-adm-toggle-fu]');
            if (toggleFu) {
              const id = toggleFu.dataset.admToggleFu;
              openFollowUpId = openFollowUpId === id ? null : id;
              renderAdminMeetings();
              return;
            }

            if (target.closest('[data-adm-cancel-fu]')) {
              openFollowUpId = null;
              renderAdminMeetings();
            }
          });

          meetingsList.addEventListener('submit', e => {
            const form = e.target instanceof HTMLFormElement ? e.target.closest('[data-adm-fu-form]') : null;
            if (!form || !teamSession) return;
            e.preventDefault();
            const m = meetings.find(item => item.id === form.dataset.admFuForm);
            if (!m) return;
            const data = new FormData(form);
            const type = String(data.get('type') || 'General follow-up').trim();
            const targetDate = String(data.get('targetDate') || '').trim();
            const note = String(data.get('note') || '').trim();
            if (!note) return;

            m.followUps.push({
              id: `fu-${Date.now()}`,
              type,
              targetDate,
              note,
              by: teamSession.name,
              at: 'Just now'
            });
            m.status = 'followup';
            if (!m.approvedBy) m.approvedBy = teamSession.name;
            openFollowUpId = null;
            renderAdmin();
            showToast(`Follow-up saved for ${m.name}.`);
          });
        }

        /* Team Meetings Filters & Actions */
        tmFilterBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            tmFilter = btn.dataset.admTmFilter || 'all';
            tmFilterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
            renderAdminTeamMeetings();
          });
        });
        if (tmSearch) tmSearch.addEventListener('input', renderAdminTeamMeetings);

        if (tmList) {
          tmList.addEventListener('click', e => {
            const target = e.target instanceof Element ? e.target : null;
            if (!target || !teamSession) return;

            const startBtn = target.closest('[data-tm-start]');
            if (startBtn) {
              openTeamMeetingModal(startBtn.dataset.tmStart, true);
              return;
            }

            const viewBtn = target.closest('[data-tm-view]');
            if (viewBtn) {
              openTeamMeetingModal(viewBtn.dataset.tmView, false);
              return;
            }

            const reschedBtn = target.closest('[data-tm-toggle-resched]');
            if (reschedBtn) {
              const id = reschedBtn.dataset.tmToggleResched;
              openTmReschedId = openTmReschedId === id ? null : id;
              openTmNoteId = null;
              renderAdminTeamMeetings();
              return;
            }
            if (target.closest('[data-tm-cancel-resched]')) {
              openTmReschedId = null;
              renderAdminTeamMeetings();
              return;
            }

            const noteBtn = target.closest('[data-tm-toggle-note]');
            if (noteBtn) {
              const id = noteBtn.dataset.tmToggleNote;
              openTmNoteId = openTmNoteId === id ? null : id;
              openTmReschedId = null;
              renderAdminTeamMeetings();
              return;
            }
            if (target.closest('[data-tm-cancel-note]')) {
              openTmNoteId = null;
              renderAdminTeamMeetings();
              return;
            }

            const copyBtn = target.closest('[data-tm-copy-invite]');
            if (copyBtn) {
              const tm = teamMeetings.find(item => item.id === copyBtn.dataset.tmCopyInvite);
              if (!tm) return;
              const inviteText = `${tm.title} (${tm.type})\nWhen: ${tm.date} at ${tm.time} NPT (${tm.duration} min)\nWhere: ${tm.room || tm.format}\nAttendees: ${tm.attendees.map(a => a.email).join(', ')}${tm.agenda ? `\nAgenda: ${tm.agenda}` : ''}`;
              safeCopy(inviteText, 'Team meeting invite copied to clipboard.');
              return;
            }

            const cancelBtn = target.closest('[data-tm-cancel]');
            if (cancelBtn) {
              const tm = teamMeetings.find(item => item.id === cancelBtn.dataset.tmCancel);
              if (!tm) return;
              tm.status = 'cancelled';
              renderAdmin();
              showToast(`Cancelled "${tm.title}".`);
              return;
            }

            const restoreBtn = target.closest('[data-tm-restore]');
            if (restoreBtn) {
              const tm = teamMeetings.find(item => item.id === restoreBtn.dataset.tmRestore);
              if (!tm) return;
              tm.status = 'scheduled';
              renderAdmin();
              showToast(`Restored "${tm.title}" to scheduled.`);
            }
          });

          tmList.addEventListener('submit', e => {
            const form = e.target instanceof HTMLFormElement ? e.target : null;
            if (!form || !teamSession) return;

            if (form.dataset.tmReschedForm) {
              e.preventDefault();
              const tm = teamMeetings.find(item => item.id === form.dataset.tmReschedForm);
              if (!tm) return;
              const data = new FormData(form);
              const date = String(data.get('date') || tm.date).trim();
              const time = String(data.get('time') || tm.time).trim();
              const duration = Number(data.get('duration') || tm.duration);
              const reason = String(data.get('reason') || '').trim();
              tm.date = date;
              tm.time = time;
              tm.duration = duration;
              tm.status = 'scheduled';
              tm.notes.push({
                id: `tn-${Date.now()}`,
                type: 'Rescheduled',
                targetDate: date,
                note: reason ? `Moved to ${date} · ${time} NPT (${duration} min). ${reason}` : `Moved to ${date} · ${time} NPT (${duration} min).`,
                by: teamSession.name,
                at: 'Just now'
              });
              openTmReschedId = null;
              renderAdmin();
              showToast(`Rescheduled "${tm.title}" to ${date} · ${time} NPT.`);
              return;
            }

            if (form.dataset.tmNoteForm) {
              e.preventDefault();
              const tm = teamMeetings.find(item => item.id === form.dataset.tmNoteForm);
              if (!tm) return;
              const data = new FormData(form);
              const type = String(data.get('type') || 'Follow-up note').trim();
              const targetDate = String(data.get('targetDate') || '').trim();
              const note = String(data.get('note') || '').trim();
              if (!note) return;
              tm.notes.push({
                id: `tn-${Date.now()}`,
                type,
                targetDate,
                note,
                by: teamSession.name,
                at: 'Just now'
              });
              openTmNoteId = null;
              renderAdmin();
              showToast(`Note logged on "${tm.title}".`);
            }
          });
        }

        /* Live Runner Modal Event Listeners */
        if (tmCloseBtn) tmCloseBtn.addEventListener('click', closeTeamMeetingModal);
        if (tmSaveDraftBtn) {
          tmSaveDraftBtn.addEventListener('click', () => {
            showToast('Meeting progress saved.');
            closeTeamMeetingModal();
          });
        }
        if (tmModal) tmModal.addEventListener('click', e => { if (e.target === tmModal) closeTeamMeetingModal(); });

        if (tmTimerToggleBtn) {
          tmTimerToggleBtn.addEventListener('click', () => {
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (!tm) return;
            tmTimerPaused = !tmTimerPaused;
            tmTimerToggleBtn.textContent = tmTimerPaused ? 'Resume' : 'Pause';
            if (tmTimerPaused) stopTmTimer();
            else startTmTimer(tm);
          });
        }

        if (tmCopyRoomBtn) {
          tmCopyRoomBtn.addEventListener('click', () => {
            const text = tmRoomText ? tmRoomText.textContent.trim() : '';
            if (text) safeCopy(text, 'Room / meeting link copied.');
          });
        }

        if (tmMinutesSummary) {
          tmMinutesSummary.addEventListener('input', () => {
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (tm) tm.summary = tmMinutesSummary.value;
          });
        }

        if (tmAttendList) {
          tmAttendList.addEventListener('click', e => {
            const btn = e.target instanceof Element ? e.target.closest('[data-tm-toggle-attend]') : null;
            if (!btn || !runningTmId) return;
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (!tm) return;
            const member = tm.attendees.find(a => a.email === btn.dataset.tmToggleAttend);
            if (!member) return;
            member.present = !member.present;
            renderTmAttendChecklist(tm);
          });
        }

        if (tmAddActionForm) {
          tmAddActionForm.addEventListener('submit', e => {
            e.preventDefault();
            const tm = teamMeetings.find(item => item.id === runningTmId);
            const text = (tmActionInput ? tmActionInput.value : '').trim();
            const owner = tmActionOwner ? tmActionOwner.value : (teamSession ? teamSession.name : 'Team');
            if (!tm || !text) return;
            tm.actionItems.push({
              id: `ai-${Date.now()}`,
              text,
              owner,
              done: false
            });
            if (tmActionInput) tmActionInput.value = '';
            renderTmActionItems(tm);
            renderAdminKPIs();
          });
        }

        if (tmActionsList) {
          tmActionsList.addEventListener('change', e => {
            const cb = e.target instanceof HTMLInputElement ? e.target.closest('[data-tm-check-ai]') : null;
            if (!cb || !runningTmId) return;
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (!tm) return;
            const ai = tm.actionItems.find(item => item.id === cb.dataset.tmCheckAi);
            if (!ai) return;
            ai.done = cb.checked;
            renderTmActionItems(tm);
          });
          tmActionsList.addEventListener('click', e => {
            const del = e.target instanceof Element ? e.target.closest('[data-tm-del-ai]') : null;
            if (!del || !runningTmId) return;
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (!tm) return;
            const idx = tm.actionItems.findIndex(item => item.id === del.dataset.tmDelAi);
            if (idx > -1) {
              tm.actionItems.splice(idx, 1);
              renderTmActionItems(tm);
              renderAdminKPIs();
            }
          });
        }

        if (tmCompleteBtn) {
          tmCompleteBtn.addEventListener('click', () => {
            const tm = teamMeetings.find(item => item.id === runningTmId);
            if (!tm) return;
            if (tmMinutesSummary) tm.summary = tmMinutesSummary.value.trim();
            tm.status = 'completed';
            showToast(`Completed "${tm.title}" and saved minutes.`);
            closeTeamMeetingModal();
          });
        }

        qaFilterBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            admQaFilter = btn.dataset.admQaFilter || 'all';
            qaFilterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
            renderAdminQA();
          });
        });

        if (qaList) {
          qaList.addEventListener('click', e => {
            const target = e.target instanceof Element ? e.target : null;
            if (!target || !teamSession) return;

            const toggleBtn = target.closest('[data-adm-toggle-reply]');
            if (toggleBtn) {
              const qId = toggleBtn.dataset.admToggleReply;
              admOpenReplyId = admOpenReplyId === qId ? null : qId;
              renderAdminQA();
              return;
            }

            if (target.closest('[data-adm-cancel-reply]')) {
              admOpenReplyId = null;
              renderAdminQA();
              return;
            }

            const delBtn = target.closest('[data-adm-del-r]');
            if (delBtn) {
              const q = qaItems.find(item => item.id === delBtn.dataset.admDelQ);
              if (!q) return;
              const idx = q.replies.findIndex(r => r.id === delBtn.dataset.admDelR && r.email === teamSession.email);
              if (idx > -1) {
                q.replies.splice(idx, 1);
                writeStoredArray('gn-blog-questions', qaItems);
                renderAdmin();
                renderBlogQAFn();
                showToast('Team reply removed from Blog.');
              }
            }
          });

          qaList.addEventListener('submit', e => {
            const form = e.target instanceof HTMLFormElement ? e.target.closest('[data-adm-reply-form]') : null;
            if (!form || !teamSession) return;
            e.preventDefault();
            const ta = form.querySelector('textarea[name="reply"]');
            const text = String(ta ? ta.value : '').trim();
            if (!text) return;
            const q = qaItems.find(item => item.id === form.dataset.admReplyForm);
            if (!q) return;
            q.replies.push({
              id: `r-${Date.now()}`,
              author: teamSession.name,
              role: teamSession.role,
              email: teamSession.email,
              time: 'Just now',
              text
            });
            writeStoredArray('gn-blog-questions', qaItems);
            admOpenReplyId = null;
            renderAdmin();
            renderBlogQAFn();
            showToast('Official reply published to Blog Q&A.');
          });
        }

        if (blogPostForm) {
          blogPostForm.addEventListener('submit', e => {
            e.preventDefault();
            if (!teamSession) return;
            const data = new FormData(blogPostForm);
            const title = String(data.get('title') || '').trim();
            const category = String(data.get('category') || 'Engineering').trim();
            const excerpt = String(data.get('excerpt') || '').trim();
            const body = String(data.get('body') || '').trim();
            if (!title || !excerpt || !body) return;

            const baseSlug = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'blog-post';
            let slug = baseSlug;
            let suffix = 2;
            while (customBlogPosts.some(post => post.slug === slug)) slug = `${baseSlug}-${suffix++}`;
            const now = new Date();
            const post = {
              slug,
              title,
              category,
              categorySlug: category.toLowerCase(),
              excerpt,
              body,
              author: teamSession.name,
              date: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase()
            };
            customBlogPosts.unshift(post);
            if (!writeStoredArray('gn-custom-blog-posts', customBlogPosts)) {
              customBlogPosts.shift();
              if (blogPostStatus) blogPostStatus.textContent = 'Could not save this post in this browser. Check available storage and try again.';
              return;
            }
            blogPostForm.reset();
            if (blogPostStatus) blogPostStatus.textContent = 'Published. The post is now in the public blog archive.';
            renderCustomBlogPostsFn();
            showToast('Blog post published.');
          });
        }

        renderAdminFn = renderAdmin;
        closeTeamMeetingModalFn = closeTeamMeetingModal;
        renderAdmin();
      }

      /* ======================================================================
         BENTO CARD 3D TILT & AI MODEL TOKEN HUB LIVE TICKER
         ====================================================================== */
      function initBentoTiltAndTokenTicker() {
        if (finePointer && !reducedMotion) {
          document.querySelectorAll('.case').forEach(card => {
            const visual = card.querySelector('.case-visual');
            if (!visual) return;
            card.addEventListener('pointermove', e => {
              const r = visual.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width;
              const py = (e.clientY - r.top) / r.height;
              visual.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
              visual.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
              visual.style.setProperty('--card-ry', `${((px - 0.5) * 5.2).toFixed(2)}deg`);
              visual.style.setProperty('--card-rx', `${((0.5 - py) * 4.4).toFixed(2)}deg`);
            }, { passive: true });
            card.addEventListener('pointerleave', () => {
              visual.style.setProperty('--card-rx', '0deg');
              visual.style.setProperty('--card-ry', '0deg');
            });
          });
        }

        const tokenCounter = document.getElementById('token-counter');
        const tokenRps = document.getElementById('token-rps');
        if (tokenCounter && !reducedMotion) {
          let totalTokens = 12500000;
          setInterval(() => {
            if (activeRoute !== 'home') return;
            totalTokens += 180 + Math.floor(Math.random() * 640);
            tokenCounter.textContent = `${totalTokens.toLocaleString('en-US')} TOKENS`;
            if (tokenRps) {
              tokenRps.textContent = `${128 + Math.floor(Math.random() * 38)} req/s`;
            }
          }, 950);
        }
      }

      /* ======================================================================
         AMBIENT CANVASES (Home Topo · NepoLive · Team Network · Blog Meridian)
         ====================================================================== */
      function initHomeTopoCanvas() {
        const canvas = document.getElementById('home-topo-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let w = 0, h = 0, dpr = 1, t = 0;
        function resize() {
          const parent = canvas.parentElement;
          if (!parent) return;
          w = parent.clientWidth || window.innerWidth;
          h = parent.clientHeight || 640;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.max(1, Math.floor(w * dpr));
          canvas.height = Math.max(1, Math.floor(h * dpr));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeCallbacks.push(resize);
        resize();

        function drawFrame() {
          ctx.clearRect(0, 0, w, h);
          const lines = 7;
          for (let i = 0; i < lines; i++) {
            const baseY = h * (0.22 + i * 0.11);
            ctx.beginPath();
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(58, 78, 140, 0.10)' : 'rgba(110, 133, 183, 0.09)';
            ctx.lineWidth = i === 2 ? 1.5 : 1;
            for (let x = 0; x <= w; x += 26) {
              const wave = Math.sin(x * 0.0042 + t + i * 0.9) * 26 + Math.cos(x * 0.0024 - t * 0.65 + i) * 14;
              const y = baseY + wave;
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }

        drawFrame();
        if (reducedMotion) return;

        function animate() {
          if (activeRoute === 'home') {
            t += 0.007;
            drawFrame();
          }
          requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
      }

      function initNepoLiveCanvas() {
        const canvas = document.getElementById('nlp-bg-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let w = 0, h = 0, dpr = 1, t = 0;
        const frames = Array.from({ length: 14 }, (_, i) => ({
          x: (i * 0.073) % 1,
          y: (i * 0.19) % 1,
          s: 16 + (i % 4) * 9,
          vy: 0.00018 + (i % 5) * 0.00005,
          rot: (i * 0.4) % Math.PI
        }));

        function resize() {
          w = window.innerWidth;
          h = window.innerHeight;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.max(1, Math.floor(w * dpr));
          canvas.height = Math.max(1, Math.floor(h * dpr));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeCallbacks.push(resize);
        resize();

        function drawFrame() {
          ctx.clearRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(58, 78, 140, 0.14)';
          ctx.lineWidth = 1;
          frames.forEach(f => {
            const px = f.x * w;
            const py = f.y * h;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(f.rot + Math.sin(t + f.x * 5) * 0.08);
            ctx.strokeRect(-f.s / 2, -f.s * 0.72, f.s, f.s * 1.44);
            ctx.restore();
          });
        }

        drawFrame();
        if (reducedMotion) return;

        function animate() {
          if (activeRoute === 'nepolive') {
            t += 0.01;
            frames.forEach(f => {
              f.y -= f.vy;
              if (f.y < -0.1) f.y = 1.1;
            });
            drawFrame();
          }
          requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
      }

      function initTeamNetworkCanvas() {
        const canvas = document.getElementById('team-net-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let w = 0, h = 0, dpr = 1;
        let ptrX = -999, ptrY = -999;
        const nodes = Array.from({ length: 28 }, (_, i) => ({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.0005,
          vy: (Math.random() - 0.5) * 0.0005,
          r: 1.8 + (i % 3) * 0.8
        }));

        const wrap = canvas.parentElement;
        if (wrap) {
          wrap.addEventListener('pointermove', e => {
            const r = canvas.getBoundingClientRect();
            ptrX = e.clientX - r.left;
            ptrY = e.clientY - r.top;
          }, { passive: true });
          wrap.addEventListener('pointerleave', () => { ptrX = -999; ptrY = -999; });
        }

        function resize() {
          if (!wrap) return;
          w = wrap.clientWidth || window.innerWidth;
          h = wrap.clientHeight || 360;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.max(1, Math.floor(w * dpr));
          canvas.height = Math.max(1, Math.floor(h * dpr));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeCallbacks.push(resize);
        resize();

        function drawFrame() {
          ctx.clearRect(0, 0, w, h);
          for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            const ax = a.x * w, ay = a.y * h;
            for (let j = i + 1; j < nodes.length; j++) {
              const b = nodes[j];
              const bx = b.x * w, by = b.y * h;
              const dist = Math.hypot(ax - bx, ay - by);
              if (dist < 135) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(58, 78, 140, ${(1 - dist / 135) * 0.14})`;
                ctx.lineWidth = 1;
                ctx.moveTo(ax, ay);
                ctx.lineTo(bx, by);
                ctx.stroke();
              }
            }
            const pdist = Math.hypot(ax - ptrX, ay - ptrY);
            if (pdist < 150) {
              ctx.beginPath();
              ctx.strokeStyle = `rgba(4, 21, 98, ${(1 - pdist / 150) * 0.28})`;
              ctx.moveTo(ax, ay);
              ctx.lineTo(ptrX, ptrY);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.fillStyle = 'rgba(4, 21, 98, 0.35)';
            ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        drawFrame();
        if (reducedMotion) return;

        function animate() {
          if (activeRoute === 'team') {
            nodes.forEach(n => {
              n.x += n.vx;
              n.y += n.vy;
              if (n.x < 0 || n.x > 1) n.vx *= -1;
              if (n.y < 0 || n.y > 1) n.vy *= -1;
            });
            drawFrame();
          }
          requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
      }

      function initBlogCanvas() {
        const canvas = document.getElementById('blog-bg-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let w = 0, h = 0, dpr = 1, t = 0;
        function resize() {
          const parent = canvas.parentElement;
          if (!parent) return;
          w = parent.clientWidth || window.innerWidth;
          h = parent.clientHeight || 340;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.max(1, Math.floor(w * dpr));
          canvas.height = Math.max(1, Math.floor(h * dpr));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeCallbacks.push(resize);
        resize();

        function drawFrame() {
          ctx.clearRect(0, 0, w, h);
          for (let i = 0; i < 6; i++) {
            const xBase = w * (0.14 + i * 0.145);
            ctx.beginPath();
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(4, 21, 98, 0.08)' : 'rgba(110, 133, 183, 0.11)';
            ctx.lineWidth = 1;
            for (let y = 0; y <= h; y += 22) {
              const x = xBase + Math.sin(y * 0.011 + t + i * 0.7) * 20;
              if (y === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }

        drawFrame();
        if (reducedMotion) return;

        function animate() {
          if (activeRoute === 'blog') {
            t += 0.008;
            drawFrame();
          }
          requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
      }

      /* ======================================================================
         THREE.JS INTERACTIVE 3D KATHMANDU GLOBE (with safe SVG fallback)
         ====================================================================== */
      let globeInitialized = false;
      function initThreeGlobe() {
        if (globeInitialized || typeof THREE === 'undefined') return;
        const stage = document.getElementById('globe-stage');
        const canvas = document.getElementById('globe-3d-canvas');
        const labelsLayer = document.getElementById('globe-labels-layer');
        const statusEl = document.getElementById('globe-status');
        if (!stage || !canvas || !labelsLayer) return;

        globeInitialized = true;
        try {
          const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
          camera.position.set(0, -0.04, 5.1);

          const group = new THREE.Group();
          scene.add(group);

          const RADIUS = 1.48;

          function latLngToVec(lat, lng, r) {
            const phi = (90 - lat) * (Math.PI / 180);
            const theta = (lng + 180) * (Math.PI / 180);
            return new THREE.Vector3(
              -r * Math.sin(phi) * Math.cos(theta),
              r * Math.cos(phi),
              r * Math.sin(phi) * Math.sin(theta)
            );
          }

          // Translucent deep navy globe core
          const coreGeo = new THREE.SphereGeometry(RADIUS * 0.992, 42, 42);
          const coreMat = new THREE.MeshBasicMaterial({
            color: 0x051552,
            transparent: true,
            opacity: 0.9
          });
          group.add(new THREE.Mesh(coreGeo, coreMat));

          // Subtle Fresnel atmospheric rim glow
          const atmoGeo = new THREE.SphereGeometry(RADIUS * 1.12, 36, 36);
          const atmoMat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.BackSide,
            uniforms: { glowColor: { value: new THREE.Color(0x6e85b7) } },
            vertexShader: `
              varying vec3 vNormal;
              void main() {
                vNormal = normalize(normalMatrix * normal);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: `
              uniform vec3 glowColor;
              varying vec3 vNormal;
              void main() {
                float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
                gl_FragColor = vec4(glowColor, clamp(intensity, 0.0, 0.72));
              }
            `
          });
          scene.add(new THREE.Mesh(atmoGeo, atmoMat));

          // Fibonacci lattice surface points
          const count = 900;
          const posArr = new Float32Array(count * 3);
          const golden = Math.PI * (3 - Math.sqrt(5));
          for (let i = 0; i < count; i++) {
            const y = 1 - (i / (count - 1)) * 2;
            const radiusAtY = Math.sqrt(1 - y * y);
            const theta = golden * i;
            posArr[i * 3] = Math.cos(theta) * radiusAtY * RADIUS;
            posArr[i * 3 + 1] = y * RADIUS;
            posArr[i * 3 + 2] = Math.sin(theta) * radiusAtY * RADIUS;
          }
          const ptsGeo = new THREE.BufferGeometry();
          ptsGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
          const ptsMat = new THREE.PointsMaterial({
            color: 0xc7d7f7,
            size: 0.026,
            transparent: true,
            opacity: 0.65
          });
          group.add(new THREE.Points(ptsGeo, ptsMat));

          // Dual orbital rings
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0x9fd0ff,
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide
          });
          const ring1 = new THREE.Mesh(new THREE.RingGeometry(RADIUS * 1.18, RADIUS * 1.188, 96), ringMat);
          ring1.rotation.x = Math.PI * 0.42;
          ring1.rotation.y = Math.PI * 0.14;
          group.add(ring1);

          const ring2 = new THREE.Mesh(new THREE.RingGeometry(RADIUS * 1.28, RADIUS * 1.286, 96), ringMat);
          ring2.rotation.x = Math.PI * 0.56;
          ring2.rotation.z = Math.PI * 0.2;
          group.add(ring2);

          // Hub network originating from Kathmandu
          const hubs = [
            { code: 'KTM', label: 'Kathmandu · HQ', lat: 27.7172, lng: 85.3240, origin: true },
            { code: 'LDN', label: 'London · EU Clients', lat: 51.5072, lng: -0.1276 },
            { code: 'DXB', label: 'Dubai · Payments', lat: 25.2048, lng: 55.2708 },
            { code: 'TYO', label: 'Tokyo · Engineering', lat: 35.6762, lng: 139.6503 },
            { code: 'SYD', label: 'Sydney · APAC', lat: -33.8688, lng: 151.2093 },
            { code: 'SFO', label: 'San Francisco · Cloud', lat: 37.7749, lng: -122.4194 }
          ];

          labelsLayer.innerHTML = '';
          const pinItems = [];
          const pulses = [];
          const originPos = latLngToVec(hubs[0].lat, hubs[0].lng, RADIUS);

          hubs.forEach((hub, idx) => {
            const vec = latLngToVec(hub.lat, hub.lng, RADIUS);
            const marker = new THREE.Mesh(
              new THREE.SphereGeometry(hub.origin ? 0.048 : 0.032, 14, 14),
              new THREE.MeshBasicMaterial({ color: hub.origin ? 0xffffff : 0x9fd0ff })
            );
            marker.position.copy(vec);
            group.add(marker);

            const el = document.createElement('span');
            el.className = `globe-hub-pin${hub.origin ? ' is-origin' : ''}`;
            el.innerHTML = `<i></i>${escapeHTML(hub.code)}`;
            labelsLayer.appendChild(el);
            pinItems.push({ el, pos: vec.clone().multiplyScalar(1.045), hub });

            if (!hub.origin) {
              const mid = originPos.clone().add(vec).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS * 1.38);
              const curve = new THREE.QuadraticBezierCurve3(originPos, mid, vec);
              const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(44));
              const arcMat = new THREE.LineBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.45 });
              group.add(new THREE.Line(arcGeo, arcMat));

              const pulseMesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.024, 10, 10),
                new THREE.MeshBasicMaterial({ color: 0xffffff })
              );
              group.add(pulseMesh);
              pulses.push({ mesh: pulseMesh, curve, offset: idx * 0.21, speed: 0.0042 + (idx % 3) * 0.0008 });
            }
          });

          // Initial orientation centered toward Kathmandu
          let targetRotY = -2.95;
          let targetRotX = 0.34;
          group.rotation.y = targetRotY;
          group.rotation.x = targetRotX;

          // Pointer drag-to-orbit with smooth inertia
          let dragging = false;
          let lastX = 0, lastY = 0;

          stage.addEventListener('pointerdown', e => {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            if (statusEl) statusEl.textContent = 'Orbiting Kathmandu network';
          });
          window.addEventListener('pointermove', e => {
            if (!dragging) return;
            targetRotY += (e.clientX - lastX) * 0.0065;
            targetRotX = Math.max(-0.9, Math.min(0.95, targetRotX + (e.clientY - lastY) * 0.0055));
            lastX = e.clientX;
            lastY = e.clientY;
          }, { passive: true });
          const endDrag = () => {
            if (!dragging) return;
            dragging = false;
            if (statusEl) statusEl.textContent = 'Routes originating from Kathmandu';
          };
          window.addEventListener('pointerup', endDrag);
          stage.addEventListener('pointerleave', endDrag);

          function resize() {
            const w = stage.clientWidth || 480;
            const h = stage.clientHeight || 430;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          }
          resizeCallbacks.push(resize);
          resize();

          stage.classList.add('has-webgl');

          const tempWorld = new THREE.Vector3();
          const tempProj = new THREE.Vector3();

          function renderFrame() {
            if (activeRoute !== 'home') {
              requestAnimationFrame(renderFrame);
              return;
            }
            if (!dragging && !reducedMotion) {
              targetRotY += 0.0018;
            }
            group.rotation.y += (targetRotY - group.rotation.y) * 0.08;
            group.rotation.x += (targetRotX - group.rotation.x) * 0.08;

            pulses.forEach(p => {
              if (!reducedMotion) p.offset = (p.offset + p.speed) % 1;
              p.curve.getPoint(p.offset, p.mesh.position);
            });

            renderer.render(scene, camera);

            const cw = stage.clientWidth || 480;
            const ch = stage.clientHeight || 430;
            group.updateMatrixWorld();

            pinItems.forEach(item => {
              tempWorld.copy(item.pos).applyMatrix4(group.matrixWorld);
              const visible = tempWorld.z > 0.15;
              if (!visible) {
                item.el.style.opacity = '0';
                return;
              }
              tempProj.copy(tempWorld).project(camera);
              const x = (tempProj.x * 0.5 + 0.5) * cw;
              const y = (-tempProj.y * 0.5 + 0.5) * ch;
              item.el.style.opacity = String(Math.min(1, (tempWorld.z - 0.15) * 1.4).toFixed(2));
              item.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
            });

            requestAnimationFrame(renderFrame);
          }

          requestAnimationFrame(renderFrame);
        } catch {
          // Gracefully keep SVG fallback visible if WebGL fails
          stage.classList.remove('has-webgl');
        }
      }

      /* ======================================================================
         BOOT SEQUENCE
         ====================================================================== */
      function boot() {
        runPreloader();
        initNavAndClock();
        initServiceWebAndAccordion();
        initBookingForm();
        initStoreButtons();
        initPremiumCursor();
        initBookingMapCard();
        initNepoLiveWalkthrough();
        initBlog();
        initAdmin();
        initBentoTiltAndTokenTicker();
        initHomeTopoCanvas();
        initNepoLiveCanvas();
        initTeamNetworkCanvas();
        initBlogCanvas();

        const rawHash = location.hash.replace('#', '').split('/')[0];
        if (rawHash === 'nepolive' || rawHash === 'team' || rawHash === 'blog' || rawHash === 'admin') {
          applyRouteDOM(rawHash, null);
        } else if (rawHash && document.getElementById(rawHash)) {
          applyRouteDOM('home', rawHash);
        } else {
          applyRouteDOM('home', null);
        }

        window.addEventListener('scroll', updateScrollUI, { passive: true });
        window.addEventListener('resize', () => {
          resizeCallbacks.forEach(fn => {
            try { fn(); } catch { /* ignore */ }
          });
          updateScrollUI();
        });

        // Attempt 3D globe immediately if Three.js loaded, and again on window load
        initThreeGlobe();
        window.addEventListener('load', () => {
          initThreeGlobe();
          observeVisibleReveals();
          updateScrollUI();
        });
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    })();
