/**
 * Standalone GSAP + ScrollTrigger + vanilla JS animation & interaction runtime
 * for NAZAARA Bridal Designer Studio.
 */
(function () {
  'use strict';

  var prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var supportsHover =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function evalKeyframes(frames, progress) {
    var p = clamp(progress, 0, 1);
    if (p <= frames[0][0]) return frames[0][1];
    var last = frames[frames.length - 1];
    if (p >= last[0]) return last[1];
    for (var i = 0; i < frames.length - 1; i++) {
      var a = frames[i];
      var b = frames[i + 1];
      if (p >= a[0] && p <= b[0]) {
        var span = b[0] - a[0];
        if (span <= 0) return b[1];
        return a[1] + ((b[1] - a[1]) * (p - a[0])) / span;
      }
    }
    return last[1];
  }

  function evalColorKeyframes(frames, progress) {
    var p = clamp(progress, 0, 1);
    if (p <= frames[0][0]) {
      var c0 = frames[0][1];
      return 'rgba(' + c0[0] + ',' + c0[1] + ',' + c0[2] + ',' + c0[3] + ')';
    }
    var last = frames[frames.length - 1];
    if (p >= last[0]) {
      var cl = last[1];
      return 'rgba(' + cl[0] + ',' + cl[1] + ',' + cl[2] + ',' + cl[3] + ')';
    }
    for (var i = 0; i < frames.length - 1; i++) {
      var a = frames[i];
      var b = frames[i + 1];
      if (p >= a[0] && p <= b[0]) {
        var span = b[0] - a[0];
        var t = span <= 0 ? 1 : (p - a[0]) / span;
        var r = Math.round(a[1][0] + (b[1][0] - a[1][0]) * t);
        var g = Math.round(a[1][1] + (b[1][1] - a[1][1]) * t);
        var bl = Math.round(a[1][2] + (b[1][2] - a[1][2]) * t);
        var al = +(a[1][3] + (b[1][3] - a[1][3]) * t).toFixed(3);
        return 'rgba(' + r + ',' + g + ',' + bl + ',' + al + ')';
      }
    }
    return 'rgba(224,224,224,1)';
  }

  /**
   * Creates a smoothed ScrollTrigger scrub tween driving a custom keyframe applyFn.
   */
  function createSmoothedScrub(gsap, triggerEl, opts, applyFn) {
    var state = { p: 0 };
    var initial = typeof opts.initial === 'number' ? opts.initial : 0;
    applyFn(initial);

    return gsap.to(state, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: triggerEl,
        start: opts.start || 'top bottom',
        end: opts.end || 'bottom top',
        scrub: typeof opts.scrub === 'number' ? opts.scrub : 0.45,
        invalidateOnRefresh: true,
      },
      onUpdate: function () {
        applyFn(state.p);
      },
    });
  }

  /**
   * Splits an element's text content into inline-block character spans while preserving spaces.
   */
  function splitIntoChars(el) {
    if (!el || el.dataset.charsSplit === '1') {
      return el ? Array.prototype.slice.call(el.querySelectorAll('.split-char')) : [];
    }
    var text = el.textContent || '';
    el.dataset.charsSplit = '1';
    el.setAttribute('aria-label', text.trim());
    el.textContent = '';
    var line = document.createElement('span');
    line.className = 'split-chars-line';
    line.style.display = 'inline-block';
    line.style.whiteSpace = 'pre';
    var chars = [];
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var span = document.createElement('span');
      span.className = 'split-char';
      span.setAttribute('aria-hidden', 'true');
      span.innerHTML = ch === ' ' ? '&nbsp;' : ch.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      line.appendChild(span);
      chars.push(span);
    }
    el.appendChild(line);
    return chars;
  }

  /**
   * Wraps heading/title blocks in an overflow-hidden line mask for crisp masked slide reveals.
   */
  function wrapMaskedLines(container) {
    var targets = container.querySelectorAll('h1, h2, h3, h4, .heading-h1, .heading-h2, .heading-h3');
    var nodes = targets.length ? Array.prototype.slice.call(targets) : [container];
    var inners = [];
    nodes.forEach(function (node) {
      if (node.dataset.linesMasked === '1') return;
      node.dataset.linesMasked = '1';
      var mask = document.createElement('span');
      mask.className = 'split-line-mask';
      var inner = document.createElement('span');
      inner.className = 'split-line-inner';
      while (node.firstChild) {
        inner.appendChild(node.firstChild);
      }
      mask.appendChild(inner);
      node.appendChild(mask);
      inners.push(inner);
    });
    return inners;
  }

  function init() {
    var hasGsap = typeof window.gsap !== 'undefined';
    var hasST = typeof window.ScrollTrigger !== 'undefined';
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;

    if (hasGsap && hasST) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }

    initNavigationMenu(gsap);
    initNavbarScrollBehavior(gsap);
    initFaqAccordion(gsap);
    initContactForm();

    if (prefersReducedMotion) {
      return;
    }

    initSplitTextHovers(gsap);
    initButtonHovers(gsap);
    initMarquees(gsap);
    initCardHovers(gsap);

    if (hasGsap && hasST) {
      initHomeHero(gsap, ScrollTrigger);
      initInnerPageHero(gsap, ScrollTrigger);
      initTitleReveals(gsap, ScrollTrigger);
      initScrollIntoViewReveals(gsap, ScrollTrigger);
      initServiceCardParallax(gsap, ScrollTrigger);
      initHomeProjectsSticky(gsap, ScrollTrigger);
      initProjectFloatingCursor(gsap);
      initProcessSticky(gsap, ScrollTrigger);
      initTestimonialsSticky(gsap, ScrollTrigger);
      initHomeDualMarquee(gsap, ScrollTrigger);
      initAboutWhySticky(gsap, ScrollTrigger);
      initServiceHeroParallax(gsap, ScrollTrigger);
      initProjectPageHeroSticky(gsap, ScrollTrigger);

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          ScrollTrigger.refresh();
        });
      }
      window.addEventListener('load', function () {
        ScrollTrigger.refresh();
      });
    }
  }

  /* --------------------------------------------------------------------------
     1. Fullscreen Navigation Menu (open / close + vertical marquee)
  -------------------------------------------------------------------------- */
  function initNavigationMenu(gsap) {
    var menuBlock = document.querySelector('.nav-menu-block');
    if (!menuBlock) return;

    var openBtns = document.querySelectorAll('.nav-menu-open-button, .menu-button, .w-nav-button');
    var closeBtns = document.querySelectorAll('.nav-close-button');
    var navLinks = menuBlock.querySelectorAll('a');
    var isOpen = false;

    if (gsap && !prefersReducedMotion) {
      gsap.set(menuBlock, { yPercent: -100, force3D: true });
    }

    function openMenu(e) {
      if (e) e.preventDefault();
      if (isOpen) return;
      isOpen = true;
      var navbar = document.querySelector('.navbar');
      if (navbar) {
        if (gsap) gsap.set(navbar, { clearProps: 'transform' });
        else navbar.style.transform = '';
      }
      menuBlock.classList.add('is-open');
      menuBlock.style.display = 'block';
      menuBlock.scrollTop = 0;
      document.body.style.overflow = 'hidden';
      if (gsap && !prefersReducedMotion) {
        gsap.fromTo(
          menuBlock,
          { yPercent: -100 },
          { yPercent: 0, duration: 0.5, ease: 'power3.inOut', overwrite: true, force3D: true }
        );
      } else if (gsap) {
        gsap.set(menuBlock, { yPercent: 0 });
      }
    }

    function closeMenu(e) {
      if (e) e.preventDefault();
      if (!isOpen) return;
      isOpen = false;
      document.body.style.overflow = '';
      if (gsap && !prefersReducedMotion) {
        gsap.to(menuBlock, {
          yPercent: -100,
          duration: 0.45,
          ease: 'power3.inOut',
          overwrite: true,
          force3D: true,
          onComplete: function () {
            if (!isOpen) {
              menuBlock.classList.remove('is-open');
              menuBlock.style.display = 'none';
            }
          },
        });
      } else {
        menuBlock.classList.remove('is-open');
        menuBlock.style.display = 'none';
      }
    }

    openBtns.forEach(function (btn) {
      btn.addEventListener('click', openMenu);
    });
    closeBtns.forEach(function (btn) {
      btn.addEventListener('click', closeMenu);
    });
    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        document.body.style.overflow = '';
      });
    });
    window.addEventListener('pageshow', function () {
      isOpen = false;
      document.body.style.overflow = '';
      menuBlock.classList.remove('is-open');
      menuBlock.style.display = 'none';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        closeMenu();
      }
    });
  }

  /* --------------------------------------------------------------------------
     2. Navbar Background Transition & Hide/Show on Scroll
  -------------------------------------------------------------------------- */
  function initNavbarScrollBehavior(gsap) {
    var navbar = document.querySelector('.navbar');
    if (!navbar) return;

    var menuBlock = document.querySelector('.nav-menu-block');
    var isHome = !!document.querySelector('.hero-top-block');
    var lastY = Math.max(0, window.scrollY || 0);
    var navHidden = false;
    var ticking = false;

    function updateNavbar() {
      ticking = false;
      if (menuBlock && menuBlock.classList.contains('is-open')) {
        return;
      }

      var y = Math.max(0, window.scrollY || 0);
      var targetAlpha = clamp((y - 16) / 220, 0, 1) * 0.65;
      if (gsap && !prefersReducedMotion) {
        gsap.to(navbar, {
          backgroundColor: 'rgba(0, 0, 0, ' + targetAlpha.toFixed(3) + ')',
          duration: 0.55,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      } else {
        navbar.style.backgroundColor = 'rgba(0, 0, 0, ' + targetAlpha.toFixed(3) + ')';
      }

      var hideThreshold = isHome ? window.innerHeight * 0.85 : 140;
      var delta = y - lastY;
      if (Math.abs(delta) > 6) {
        if (delta > 0 && y > hideThreshold && !navHidden) {
          navHidden = true;
          if (gsap && !prefersReducedMotion) {
            gsap.to(navbar, { yPercent: -100, duration: 0.4, ease: 'power2.out', overwrite: 'auto', force3D: true });
          } else {
            navbar.style.transform = 'translateY(-100%)';
          }
        } else if ((delta < 0 || y <= hideThreshold) && navHidden) {
          navHidden = false;
          if (gsap && !prefersReducedMotion) {
            gsap.to(navbar, {
              yPercent: 0,
              duration: 0.4,
              ease: 'power2.out',
              overwrite: 'auto',
              force3D: true,
              onComplete: function () {
                if (!navHidden) {
                  gsap.set(navbar, { clearProps: 'transform' });
                }
              },
            });
          } else {
            navbar.style.transform = '';
          }
        }
        lastY = y;
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateNavbar);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    updateNavbar();
  }

  /* --------------------------------------------------------------------------
     3. Split-Text Hover Effects (.nav-link, .footer-nav-link, .nav-cta-button)
  -------------------------------------------------------------------------- */
  function initSplitTextHovers(gsap) {
    if (!gsap || !supportsHover) return;

    var rollLinks = document.querySelectorAll('.nav-link, .footer-nav-link');
    rollLinks.forEach(function (link) {
      var layers = link.querySelectorAll('.nav-text, .footer-nav-link-text');
      if (layers.length < 2) return;
      var charsTop = splitIntoChars(layers[0]);
      var charsBottom = splitIntoChars(layers[1]);
      var allChars = charsTop.concat(charsBottom);

      link.addEventListener('mouseenter', function () {
        gsap.killTweensOf(allChars);
        gsap.set(allChars, { yPercent: 0, force3D: true });
        gsap.to(allChars, {
          yPercent: -100,
          duration: 0.3,
          stagger: 0.015,
          ease: 'power2.out',
          force3D: true,
        });
      });

      link.addEventListener('mouseleave', function () {
        gsap.killTweensOf(allChars);
        gsap.to(allChars, {
          yPercent: 0,
          duration: 0.25,
          stagger: 0.01,
          ease: 'power2.out',
          force3D: true,
        });
      });
    });

    var ctaButtons = document.querySelectorAll('.nav-cta-button');
    ctaButtons.forEach(function (btn) {
      var texts = btn.querySelectorAll('.nav-cta-button-text');
      var underline = btn.querySelector('.button-underline');
      var charGroups = [];
      texts.forEach(function (t) {
        charGroups.push(splitIntoChars(t));
      });
      if (underline) {
        gsap.set(underline, { scaleX: 0, transformOrigin: '0% 50%' });
      }

      btn.addEventListener('mouseenter', function () {
        charGroups.forEach(function (chars) {
          gsap.to(chars, {
            yPercent: -100,
            duration: 0.35,
            stagger: 0.01,
            ease: 'power2.out',
            overwrite: true,
            force3D: true,
          });
        });
        if (underline) {
          gsap.to(underline, { scaleX: 1, duration: 0.35, ease: 'power2.out', overwrite: true });
        }
      });

      btn.addEventListener('mouseleave', function () {
        charGroups.forEach(function (chars) {
          gsap.to(chars, {
            yPercent: 0,
            duration: 0.3,
            stagger: 0.01,
            ease: 'power2.out',
            overwrite: true,
            force3D: true,
          });
        });
        if (underline) {
          gsap.to(underline, { scaleX: 0, duration: 0.3, ease: 'power2.out', overwrite: true });
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. Primary Button & Secondary Button Hovers
  -------------------------------------------------------------------------- */
  function initButtonHovers(gsap) {
    if (!gsap || !supportsHover) return;

    document.querySelectorAll('.primary-button').forEach(function (btn) {
      var text = btn.querySelector('.button-text');
      var hoverText = btn.querySelector('.button-hover-text');
      var hoverBlock = btn.querySelector('.button-hover-block');
      var iconBlack = btn.querySelector('.button-icon-black');
      var iconWhite = btn.querySelector('.button-icon-white');

      if (hoverText) gsap.set(hoverText, { yPercent: 100, force3D: true });
      if (hoverBlock) gsap.set(hoverBlock, { width: 0, height: 0 });
      if (iconWhite) gsap.set(iconWhite, { opacity: 0 });
      if (iconBlack) gsap.set(iconBlack, { opacity: 1 });

      btn.addEventListener('mouseenter', function () {
        if (text) gsap.to(text, { yPercent: -100, duration: 0.45, ease: 'power4.out', overwrite: true, force3D: true });
        if (hoverText) gsap.to(hoverText, { yPercent: 0, color: '#ffffff', duration: 0.45, ease: 'power4.out', overwrite: true, force3D: true });
        if (hoverBlock) gsap.to(hoverBlock, { width: '160%', height: '420%', duration: 0.75, ease: 'power2.out', overwrite: true });
        if (iconBlack) gsap.to(iconBlack, { opacity: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
        if (iconWhite) gsap.to(iconWhite, { opacity: 1, duration: 0.35, ease: 'power2.out', overwrite: true });
      });

      btn.addEventListener('mouseleave', function () {
        if (text) gsap.to(text, { yPercent: 0, duration: 0.4, ease: 'power2.out', overwrite: true, force3D: true });
        if (hoverText) gsap.to(hoverText, { yPercent: 100, color: '#000000', duration: 0.4, ease: 'power2.out', overwrite: true, force3D: true });
        if (hoverBlock) gsap.to(hoverBlock, { width: 0, height: 0, duration: 0.4, ease: 'power2.out', overwrite: true });
        if (iconBlack) gsap.to(iconBlack, { opacity: 1, duration: 0.35, ease: 'power2.out', overwrite: true });
        if (iconWhite) gsap.to(iconWhite, { opacity: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
      });
    });

    document.querySelectorAll('.button-primary').forEach(function (btn) {
      btn.addEventListener('mouseenter', function () {
        gsap.to(btn, { backgroundColor: '#000000', color: '#ffffff', duration: 0.3, ease: 'power2.out', overwrite: true });
      });
      btn.addEventListener('mouseleave', function () {
        gsap.to(btn, { backgroundColor: '#ffffff', color: '#000000', duration: 0.3, ease: 'power2.out', overwrite: true });
      });
    });
  }

  /* --------------------------------------------------------------------------
     5. FAQ Accordion (.faq-item)
  -------------------------------------------------------------------------- */
  function initFaqAccordion(gsap) {
    var items = document.querySelectorAll('.faq-item');
    items.forEach(function (item) {
      var toggle = item.querySelector('.faq-question-block, .w-dropdown-toggle');
      var answer = item.querySelector('.faq-answer-block');
      var icon = item.querySelector('.faq-icon');
      if (!toggle || !answer) return;

      answer.style.height = '0px';
      answer.style.overflow = 'hidden';
      toggle.setAttribute('aria-expanded', 'false');

      toggle.addEventListener('click', function () {
        var opening = !item.classList.contains('is-open');

        items.forEach(function (other) {
          if (other !== item && other.classList.contains('is-open')) {
            other.classList.remove('is-open');
            var otherToggle = other.querySelector('.faq-question-block, .w-dropdown-toggle');
            var otherAns = other.querySelector('.faq-answer-block');
            var otherIcon = other.querySelector('.faq-icon');
            if (otherToggle) otherToggle.setAttribute('aria-expanded', 'false');
            if (otherAns) {
              otherAns.classList.remove('w--open');
              if (gsap && !prefersReducedMotion) {
                gsap.to(otherAns, { height: 0, duration: 0.4, ease: 'power2.inOut', overwrite: true });
              } else {
                otherAns.style.height = '0px';
              }
            }
            if (otherIcon) {
              if (gsap && !prefersReducedMotion) {
                gsap.to(otherIcon, { rotation: 0, duration: 0.4, ease: 'power2.inOut', overwrite: true });
              } else {
                otherIcon.style.transform = '';
              }
            }
          }
        });

        item.classList.toggle('is-open', opening);
        toggle.setAttribute('aria-expanded', opening ? 'true' : 'false');
        answer.classList.toggle('w--open', opening);

        if (opening) {
          var targetHeight = answer.scrollHeight;
          if (gsap && !prefersReducedMotion) {
            gsap.fromTo(
              answer,
              { height: answer.offsetHeight },
              {
                height: targetHeight,
                duration: 0.45,
                ease: 'power2.inOut',
                overwrite: true,
                onComplete: function () {
                  if (item.classList.contains('is-open')) {
                    answer.style.height = 'auto';
                  }
                },
              }
            );
            if (icon) {
              gsap.to(icon, { rotation: 180, duration: 0.45, ease: 'power2.inOut', overwrite: true });
            }
          } else {
            answer.style.height = 'auto';
            if (icon) icon.style.transform = 'rotate(180deg)';
          }
        } else {
          if (gsap && !prefersReducedMotion) {
            gsap.fromTo(
              answer,
              { height: answer.offsetHeight },
              { height: 0, duration: 0.4, ease: 'power2.inOut', overwrite: true }
            );
            if (icon) {
              gsap.to(icon, { rotation: 0, duration: 0.4, ease: 'power2.inOut', overwrite: true });
            }
          } else {
            answer.style.height = '0px';
            if (icon) icon.style.transform = '';
          }
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     6. Continuous Infinite Marquees (Footer horizontal & Nav menu vertical)
  -------------------------------------------------------------------------- */
  function initMarquees(gsap) {
    if (!gsap) return;

    var footerTracks = document.querySelectorAll('.footer-marquee-wrapper');
    if (footerTracks.length) {
      gsap.fromTo(
        footerTracks,
        { xPercent: 0 },
        { xPercent: -100, duration: 14, ease: 'none', repeat: -1, force3D: true }
      );
    }

    var navTracks = document.querySelectorAll('.nav-link-project-marquee');
    if (navTracks.length) {
      gsap.fromTo(
        navTracks,
        { yPercent: 0 },
        { yPercent: -100, duration: 16, ease: 'none', repeat: -1, force3D: true }
      );
    }
  }

  /* --------------------------------------------------------------------------
     7. Card Hover Interactions (.team-card, .blog-card)
  -------------------------------------------------------------------------- */
  function initCardHovers(gsap) {
    if (!gsap || !supportsHover) return;

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      var cleanups = [];
      var cards = document.querySelectorAll('.team-card');
      cards.forEach(function (card) {
        var info = card.querySelector('.team-info-block');
        if (!info) return;
        gsap.set(info, { yPercent: 120, force3D: true });

        function onEnter() {
          gsap.to(info, { yPercent: 0, duration: 0.45, ease: 'power4.out', overwrite: true, force3D: true });
        }
        function onLeave() {
          gsap.to(info, { yPercent: 120, duration: 0.45, ease: 'power4.out', overwrite: true, force3D: true });
        }
        card.addEventListener('mouseenter', onEnter);
        card.addEventListener('mouseleave', onLeave);
        cleanups.push(function () {
          card.removeEventListener('mouseenter', onEnter);
          card.removeEventListener('mouseleave', onLeave);
        });
      });
      return function () {
        cleanups.forEach(function (fn) {
          fn();
        });
      };
    });

    document.querySelectorAll('.blog-card').forEach(function (card) {
      var img = card.querySelector('.blog-card-image');
      if (!img) return;
      card.addEventListener('mouseenter', function () {
        gsap.to(img, { scale: 1.07, duration: 0.5, ease: 'power3.out', overwrite: true, force3D: true });
      });
      card.addEventListener('mouseleave', function () {
        gsap.to(img, { scale: 1, duration: 0.5, ease: 'power3.out', overwrite: true, force3D: true });
      });
    });
  }

  /* --------------------------------------------------------------------------
     8. Contact Form Submission Handling
  -------------------------------------------------------------------------- */
  function initContactForm() {
    var forms = document.querySelectorAll('.w-form form');
    forms.forEach(function (form) {
      var wrapper = form.closest('.w-form');
      if (!wrapper) return;
      var doneEl = wrapper.querySelector('.w-form-done');
      var failEl = wrapper.querySelector('.w-form-fail');
      var submitBtn = form.querySelector('input[type="submit"], button[type="submit"]');
      var originalBtnText = submitBtn ? (submitBtn.tagName === 'INPUT' ? submitBtn.value : submitBtn.textContent) : '';

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          if (failEl) failEl.style.display = 'block';
          return;
        }
        var waitText = submitBtn && submitBtn.getAttribute('data-wait');
        if (submitBtn && waitText) {
          if (submitBtn.tagName === 'INPUT') submitBtn.value = waitText;
          else submitBtn.textContent = waitText;
          submitBtn.disabled = true;
        }

        var nameVal = (form.querySelector('[name="Your-Name"]') || {}).value || '';
        var phoneVal = (form.querySelector('[name="Phone"]') || {}).value || '';
        var emailVal = (form.querySelector('[name="email"]') || {}).value || '';
        var serviceVal = (form.querySelector('[name="Service"]') || {}).value || '';
        var dateVal = (form.querySelector('[name="Event-Date"]') || {}).value || '';
        var reqVal = (form.querySelector('[name="Requirements"]') || {}).value || '';
        var fileInput = form.querySelector('[name="Design-Reference"]');
        var fileName = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0].name : '';

        var lines = ['Hello Nazaara Bridal Designer Studio, I would like to submit an enquiry:'];
        if (nameVal.trim()) lines.push('Name: ' + nameVal.trim());
        if (phoneVal.trim()) lines.push('Phone: ' + phoneVal.trim());
        if (emailVal.trim()) lines.push('Email: ' + emailVal.trim());
        if (serviceVal.trim()) lines.push('Service: ' + serviceVal.trim());
        if (dateVal.trim()) lines.push('Occasion / Event Date: ' + dateVal.trim());
        if (reqVal.trim()) lines.push('Requirements: ' + reqVal.trim());
        if (fileName) lines.push('Design Reference File: ' + fileName + ' (will share here)');

        var waUrl = 'https://wa.me/919847441058?text=' + encodeURIComponent(lines.join('\n'));

        setTimeout(function () {
          form.style.display = 'none';
          if (failEl) failEl.style.display = 'none';
          if (doneEl) {
            var waLink = doneEl.querySelector('[data-wa-link]');
            if (waLink) waLink.setAttribute('href', waUrl);
            var summaryEl = doneEl.querySelector('[data-enquiry-summary]');
            if (summaryEl) {
              summaryEl.textContent =
                'Thank you' +
                (nameVal.trim() ? ', ' + nameVal.trim() : '') +
                '. Your enquiry' +
                (serviceVal.trim() ? ' for ' + serviceVal.trim() : '') +
                ' has been prepared. You can also share your details directly with our studio team on WhatsApp.';
            }
            doneEl.style.display = 'block';
          }
        }, 250);
      });

      if (doneEl) {
        var resetBtn = doneEl.querySelector('[data-enquiry-reset]');
        if (resetBtn) {
          resetBtn.addEventListener('click', function (e) {
            e.preventDefault();
            form.reset();
            if (submitBtn) {
              if (submitBtn.tagName === 'INPUT') submitBtn.value = originalBtnText;
              else submitBtn.textContent = originalBtnText;
              submitBtn.disabled = false;
            }
            doneEl.style.display = 'none';
            form.style.display = 'block';
          });
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     9. Home Hero Load & Responsive Scroll Scrub (.hero-top-block)
  -------------------------------------------------------------------------- */
  function initHomeHero(gsap, ScrollTrigger) {
    var heroTop = document.querySelector('.hero-top-block');
    if (!heroTop) return;

    var navBrand = document.querySelector('.nav-brand');
    var navBrandImg = document.querySelector('.nav-brand-image');
    var heroDesc = document.querySelector('.hero-description-block');
    var heroDescWrap = document.querySelector('.hero-description-wrapper');
    var heroBg = document.querySelector('.hero-bg-image-block');
    var heroCenter = document.querySelector('.hero-center-image-block');

    if (navBrandImg) {
      gsap.from(navBrandImg, { opacity: 0, yPercent: 80, duration: 0.9, ease: 'power3.out', force3D: true });
    }
    if (heroDesc) {
      gsap.fromTo(heroDesc, { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.25, ease: 'power3.out' });
    }

    var mm = gsap.matchMedia();

    // Desktop (>= 992px)
    mm.add('(min-width: 992px)', function () {
      if (heroCenter) {
        gsap.fromTo(
          heroCenter,
          { yPercent: 45 },
          { yPercent: 28, duration: 0.85, delay: 0.25, ease: 'power2.out', force3D: true }
        );
      }
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroTop,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });
      if (navBrand) {
        tl.fromTo(navBrand, { y: 105, width: '94%' }, { y: 0, width: '10%', duration: 0.8, ease: 'power2.out' }, 0);
      }
      if (heroDescWrap) {
        tl.fromTo(heroDescWrap, { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power1.out' }, 0);
      }
      if (heroCenter) {
        tl.fromTo(heroCenter, { yPercent: 28 }, { yPercent: -30, duration: 1.5, ease: 'power2.out', force3D: true }, 0);
      }
      if (heroBg) {
        tl.fromTo(heroBg, { scale: 1 }, { scale: 1.15, duration: 2, ease: 'power2.out', force3D: true }, 0);
      }
    });

    // Tablet (768px - 991px)
    mm.add('(min-width: 768px) and (max-width: 991px)', function () {
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroTop,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });
      if (navBrand) {
        tl.fromTo(navBrand, { y: 76, width: '92%' }, { y: 0, width: '20%', duration: 0.8, ease: 'power2.out' }, 0);
      }
      if (heroBg) {
        tl.fromTo(heroBg, { scale: 1 }, { scale: 1.12, duration: 2, ease: 'power2.out', force3D: true }, 0);
      }
    });

    // Mobile landscape (480px - 767px)
    mm.add('(min-width: 480px) and (max-width: 767px)', function () {
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroTop,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });
      if (navBrand) {
        tl.fromTo(navBrand, { y: 68, width: '91%' }, { y: 4, width: '24%', duration: 0.8, ease: 'power2.out' }, 0);
      }
      if (heroBg) {
        tl.fromTo(heroBg, { scale: 1 }, { scale: 1.1, duration: 2, ease: 'power2.out', force3D: true }, 0);
      }
    });

    // Mobile portrait (<= 479px)
    mm.add('(max-width: 479px)', function () {
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroTop,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });
      if (navBrand) {
        tl.fromTo(navBrand, { y: 68, width: '91%' }, { y: 4, width: '35%', duration: 0.8, ease: 'power2.out' }, 0);
      }
      if (heroBg) {
        tl.fromTo(heroBg, { scale: 1 }, { scale: 1.1, duration: 2, ease: 'power2.out', force3D: true }, 0);
      }
    });
  }

  /* --------------------------------------------------------------------------
     10. Inner Page Hero Reveal (.other-hero-title-block, .other-hero-bg-image-block)
  -------------------------------------------------------------------------- */
  function initInnerPageHero(gsap) {
    var titleBlocks = document.querySelectorAll('.other-hero-title-block');
    var bgBlocks = document.querySelectorAll('.other-hero-bg-image-block');

    titleBlocks.forEach(function (block) {
      var lines = wrapMaskedLines(block);
      if (!lines.length) return;
      gsap.from(lines, {
        opacity: 0,
        yPercent: -100,
        duration: 0.9,
        stagger: 0.08,
        ease: 'power3.out',
        force3D: true,
        scrollTrigger: {
          trigger: block,
          start: 'top 95%',
          once: true,
        },
      });
    });

    bgBlocks.forEach(function (bg) {
      gsap.fromTo(
        bg,
        { scale: 1.08 },
        {
          scale: 1,
          duration: 1.1,
          ease: 'power2.out',
          force3D: true,
          scrollTrigger: {
            trigger: bg,
            start: 'top 95%',
            once: true,
          },
        }
      );
    });
  }

  /* --------------------------------------------------------------------------
     11. Section Title Masked Line Reveals (.section-title-text-animation)
  -------------------------------------------------------------------------- */
  function initTitleReveals(gsap) {
    document.querySelectorAll('.section-title-text-animation').forEach(function (el) {
      var lines = wrapMaskedLines(el);
      if (!lines.length) return;
      gsap.from(lines, {
        opacity: 0,
        yPercent: -100,
        duration: 0.85,
        stagger: 0.08,
        ease: 'power3.out',
        force3D: true,
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
        },
      });
    });
  }

  /* --------------------------------------------------------------------------
     12. Scroll-Into-View Reveals (slideInBottom & shrinkIn)
  -------------------------------------------------------------------------- */
  function initScrollIntoViewReveals(gsap) {
    var slideSelectors = [
      '.footer-top-block',
      '.team-card',
      '.values-left-block',
      '.story-description-block',
      '.contact-content-block',
      '.blog-details-content-wrapper',
    ];
    document.querySelectorAll(slideSelectors.join(',')).forEach(function (el) {
      gsap.from(el, {
        y: 60,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        force3D: true,
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
        },
      });
    });

    var shrinkSelectors = [
      '.project-mobile-card-center-image-block',
      '.project-mobile-card-description-block',
    ];
    document.querySelectorAll(shrinkSelectors.join(',')).forEach(function (el) {
      gsap.from(el, {
        scale: 1.12,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        force3D: true,
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
        },
      });
    });
  }

  /* --------------------------------------------------------------------------
     13. Service Card Image Parallax (.home-service)
  -------------------------------------------------------------------------- */
  function initServiceCardParallax(gsap) {
    var section = document.querySelector('.home-service');
    if (!section) return;

    var specs = [
      ['._01', 0.4],
      ['._02', 0.5],
      ['._03', 0.65],
      ['._04', 0.75],
      ['._05', 0.9],
    ];
    var targets = specs
      .map(function (s) {
        return {
          el: section.querySelector('.service-card-image-block' + s[0]),
          endAt: s[1],
        };
      })
      .filter(function (item) {
        return !!item.el;
      });

    if (!targets.length) return;

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      createSmoothedScrub(
        gsap,
        section,
        { start: 'top bottom', end: 'bottom top', scrub: 0.5 },
        function (progress) {
          targets.forEach(function (item) {
            var y = evalKeyframes(
              [
                [0, 60],
                [item.endAt, -40],
              ],
              progress
            );
            gsap.set(item.el, { y: y, force3D: true });
          });
        }
      );
    });
  }

  /* --------------------------------------------------------------------------
     14. Home Projects Sticky Split-Screen (.project-content-wrapper)
  -------------------------------------------------------------------------- */
  function initHomeProjectsSticky(gsap) {
    var wrapper = document.querySelector('.project-content-wrapper');
    if (!wrapper) return;

    var smallWrapper = wrapper.querySelector('.project-small-image-wrapper');
    var largeImgs = [
      wrapper.querySelector('.project-large-image-block._01'),
      wrapper.querySelector('.project-large-image-block._02'),
      wrapper.querySelector('.project-large-image-block._03'),
      wrapper.querySelector('.project-large-image-block._04'),
      wrapper.querySelector('.project-large-image-block._05'),
      wrapper.querySelector('.project-large-image-block._06'),
    ];
    var changeNums = wrapper.querySelectorAll('.project-change-number-block');
    var titles = wrapper.querySelectorAll('.home-project-title');

    var smallYFrames = [
      [0.1, 20],
      [0.9, -68],
    ];
    var stepYFrames = [
      [0.2, 0],
      [0.3, -100],
      [0.45, -200],
      [0.6, -300],
      [0.75, -400],
      [0.85, -500],
    ];
    var largeSpecs = [
      { op: [[0, 1], [0.2, 1], [0.3, 0]], sc: [[0, 1.08], [0.2, 1.08], [0.3, 1]] },
      { op: [[0, 0], [0.2, 0], [0.3, 1], [0.45, 0]], sc: [[0, 1], [0.2, 1], [0.3, 1.08], [0.45, 1]] },
      { op: [[0, 0], [0.3, 0], [0.45, 1], [0.6, 0]], sc: [[0, 1], [0.3, 1], [0.45, 1.08], [0.6, 1]] },
      { op: [[0, 0], [0.45, 0], [0.6, 1], [0.75, 0]], sc: [[0, 1], [0.45, 1], [0.6, 1.08], [0.75, 1]] },
      { op: [[0, 0], [0.6, 0], [0.75, 1], [0.85, 0]], sc: [[0, 1], [0.6, 1], [0.75, 1.08], [0.85, 1]] },
      { op: [[0, 0], [0.75, 0], [0.85, 1], [0.9, 1]], sc: [[0, 1], [0.75, 1], [0.85, 1.08], [0.9, 1]] },
    ];

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      createSmoothedScrub(
        gsap,
        wrapper,
        { start: 'top bottom', end: 'bottom top', scrub: 0.4 },
        function (progress) {
          if (smallWrapper) {
            gsap.set(smallWrapper, { yPercent: evalKeyframes(smallYFrames, progress), force3D: true });
          }
          var stepY = evalKeyframes(stepYFrames, progress);
          if (changeNums.length) gsap.set(changeNums, { yPercent: stepY, force3D: true });
          if (titles.length) gsap.set(titles, { yPercent: stepY, force3D: true });

          largeImgs.forEach(function (el, idx) {
            if (!el) return;
            var sp = largeSpecs[idx];
            gsap.set(el, {
              opacity: evalKeyframes(sp.op, progress),
              scale: evalKeyframes(sp.sc, progress),
              force3D: true,
            });
          });
        }
      );
    });
  }

  /* --------------------------------------------------------------------------
     15. Floating "View Project" Cursor (.project-small-image-block)
  -------------------------------------------------------------------------- */
  function initProjectFloatingCursor(gsap) {
    if (!supportsHover) return;
    var cursorInner = document.querySelector('.project-small-image-card-carsor-inner');
    var smallCards = document.querySelectorAll('.project-small-image-block');
    if (!cursorInner || !smallCards.length) return;

    gsap.set(cursorInner, { opacity: 0, force3D: true });
    var active = false;

    window.addEventListener(
      'mousemove',
      function (e) {
        if (!active) return;
        var nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
        var ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
        gsap.to(cursorInner, {
          x: nx * window.innerWidth,
          y: ny * window.innerHeight,
          duration: 0.16,
          ease: 'power2.out',
          overwrite: 'auto',
          force3D: true,
        });
      },
      { passive: true }
    );

    smallCards.forEach(function (card) {
      card.addEventListener('mouseenter', function (e) {
        active = true;
        var nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
        var ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
        gsap.set(cursorInner, { x: nx * window.innerWidth, y: ny * window.innerHeight });
        gsap.to(cursorInner, { opacity: 1, duration: 0.15, ease: 'power1.out', overwrite: 'auto' });
      });
      card.addEventListener('mouseleave', function () {
        active = false;
        gsap.to(cursorInner, { opacity: 0, duration: 0.15, ease: 'power1.out', overwrite: 'auto' });
      });
    });

    document.addEventListener('mouseleave', function () {
      active = false;
      gsap.to(cursorInner, { opacity: 0, duration: 0.15, overwrite: 'auto' });
    });
  }

  /* --------------------------------------------------------------------------
     16. Process 4-Card Sticky Stack (.process-content-wrapper)
  -------------------------------------------------------------------------- */
  function initProcessSticky(gsap) {
    var wrapper = document.querySelector('.process-content-wrapper');
    if (!wrapper) return;

    var card2 = wrapper.querySelector('.process-card._02');
    var card3 = wrapper.querySelector('.process-card._03');
    var card4 = wrapper.querySelector('.process-card._04');
    var allCards = wrapper.querySelectorAll('.process-card');

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      createSmoothedScrub(
        gsap,
        wrapper,
        { start: 'top bottom', end: 'bottom top', scrub: 0.4 },
        function (progress) {
          if (card2) gsap.set(card2, { yPercent: evalKeyframes([[0.15, 160], [0.48, 0]], progress), force3D: true });
          if (card3) gsap.set(card3, { yPercent: evalKeyframes([[0.22, 160], [0.64, 0]], progress), force3D: true });
          if (card4) gsap.set(card4, { yPercent: evalKeyframes([[0.28, 160], [0.8, 0]], progress), force3D: true });
        }
      );
    });

    mm.add('(max-width: 991px)', function () {
      allCards.forEach(function (card) {
        gsap.from(card, {
          y: 40,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          force3D: true,
          scrollTrigger: {
            trigger: card,
            start: 'top 92%',
            once: true,
          },
        });
      });
    });
  }

  /* --------------------------------------------------------------------------
     17. Testimonials Sticky Split-Screen (.testimonial-content-block)
  -------------------------------------------------------------------------- */
  function initTestimonialsSticky(gsap) {
    var block = document.querySelector('.testimonial-content-block');
    if (!block) return;

    var img1 = block.querySelector('.testimonial-image._01');
    var img2 = block.querySelector('.testimonial-image._02');
    var numBlock = block.querySelector('.testimonial-change-number-block');
    var cards = block.querySelectorAll('.testimonial-card');

    var cardYFrames = [
      [0.3, 0],
      [0.45, -100],
      [0.5, -100],
      [0.7, -200],
    ];
    var numYFrames = [
      [0.45, 0],
      [0.5, -100],
      [0.65, -100],
      [0.7, -200],
    ];

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      createSmoothedScrub(
        gsap,
        block,
        { start: 'top bottom', end: 'bottom top', scrub: 0.4 },
        function (progress) {
          var cardY = evalKeyframes(cardYFrames, progress);
          if (cards.length) gsap.set(cards, { yPercent: cardY, force3D: true });
          if (numBlock) gsap.set(numBlock, { yPercent: evalKeyframes(numYFrames, progress), force3D: true });
          if (img1) {
            gsap.set(img1, {
              opacity: evalKeyframes([[0.45, 1], [0.5, 0]], progress),
              scale: evalKeyframes([[0.3, 1.08], [0.5, 1]], progress),
              force3D: true,
            });
          }
          if (img2) {
            gsap.set(img2, {
              opacity: evalKeyframes([[0.65, 1], [0.7, 0]], progress),
              scale: evalKeyframes([[0.5, 1.08], [0.7, 1]], progress),
              force3D: true,
            });
          }
        }
      );
    });
  }

  /* --------------------------------------------------------------------------
     18. Home Dual-Direction Marquee (.marquee-inner-block.top & .bottom)
  -------------------------------------------------------------------------- */
  function initHomeDualMarquee(gsap) {
    var topTrack = document.querySelector('.marquee-inner-block.top');
    var bottomTrack = document.querySelector('.marquee-inner-block.bottom');
    if (!topTrack && !bottomTrack) return;

    var triggerEl = (topTrack || bottomTrack).closest('section') || (topTrack || bottomTrack).parentElement;

    createSmoothedScrub(
      gsap,
      triggerEl,
      { start: 'top bottom', end: 'bottom top', scrub: 0.5 },
      function (progress) {
        if (topTrack) gsap.set(topTrack, { xPercent: evalKeyframes([[0, 0], [1, -40]], progress), force3D: true });
        if (bottomTrack) gsap.set(bottomTrack, { xPercent: evalKeyframes([[0, 0], [1, 40]], progress), force3D: true });
      }
    );
  }

  /* --------------------------------------------------------------------------
     19. About Page Why Choose Us Sticky List (.why-content-wrapper)
  -------------------------------------------------------------------------- */
  function initAboutWhySticky(gsap) {
    var wrapper = document.querySelector('.why-content-wrapper');
    if (!wrapper) return;

    var listTrack = wrapper.querySelector('.why-lists-wrapper');
    var items = [
      wrapper.querySelector('.why-list._01'),
      wrapper.querySelector('.why-list._02'),
      wrapper.querySelector('.why-list._03'),
      wrapper.querySelector('.why-list._04'),
      wrapper.querySelector('.why-list._05'),
    ];

    var active = [255, 255, 255, 1];
    var inactive = [102, 102, 102, 1];

    var colorSpecs = [
      [[0.3, active], [0.39, active], [0.42, inactive]],
      [[0.38, inactive], [0.42, active], [0.49, active], [0.52, inactive]],
      [[0.48, inactive], [0.52, active], [0.59, active], [0.62, inactive]],
      [[0.58, inactive], [0.62, active], [0.69, active], [0.72, inactive]],
      [[0.68, inactive], [0.72, active]],
    ];

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      createSmoothedScrub(
        gsap,
        wrapper,
        { start: 'top bottom', end: 'bottom top', scrub: 0.45 },
        function (progress) {
          if (listTrack) {
            gsap.set(listTrack, { yPercent: evalKeyframes([[0.3, 60], [0.85, -80]], progress), force3D: true });
          }
          items.forEach(function (el, idx) {
            if (!el) return;
            el.style.color = evalColorKeyframes(colorSpecs[idx], progress);
          });
        }
      );

      return function () {
        items.forEach(function (el) {
          if (el) el.style.color = '';
        });
      };
    });
  }

  /* --------------------------------------------------------------------------
     20. Service Page Hero Small Image Parallax (.service-hero)
  -------------------------------------------------------------------------- */
  function initServiceHeroParallax(gsap) {
    var hero = document.querySelector('.service-hero');
    var smallImg = hero && hero.querySelector('.service-hero-small-image-block');
    if (!hero || !smallImg) return;

    createSmoothedScrub(
      gsap,
      hero,
      { start: 'top top', end: 'bottom top', scrub: 0.5, initial: 0 },
      function (progress) {
        gsap.set(smallImg, { yPercent: evalKeyframes([[0, 35], [1, -15]], progress), force3D: true });
      }
    );
  }

  /* --------------------------------------------------------------------------
     21. Project Page 6-Slide Sticky Hero Showcase (.project-hero)
  -------------------------------------------------------------------------- */
  function initProjectPageHeroSticky(gsap) {
    var hero = document.querySelector('.project-hero');
    if (!hero) return;

    var bgWrappers = [
      hero.querySelector('.project-hero-bg-image-wrapper._01'),
      hero.querySelector('.project-hero-bg-image-wrapper._02'),
      hero.querySelector('.project-hero-bg-image-wrapper._03'),
      hero.querySelector('.project-hero-bg-image-wrapper._04'),
      hero.querySelector('.project-hero-bg-image-wrapper._05'),
      hero.querySelector('.project-hero-bg-image-wrapper._06'),
    ];
    var items = hero.querySelectorAll('.project-collection-item');
    var smallImgs = hero.querySelectorAll('.project-hero-small-image');
    var changeNums = hero.querySelectorAll('.project-change-number-block');

    var bgYSpecs = [
      [[0, 0], [1, 0]],
      [[0.1, 100], [0.22, 0]],
      [[0.26, 100], [0.38, 0]],
      [[0.42, 100], [0.54, 0]],
      [[0.58, 100], [0.7, 0]],
      [[0.74, 100], [0.86, 0]],
    ];
    var slideStepFrames = [
      [0.12, 0],
      [0.2, -100],
      [0.28, -100],
      [0.36, -200],
      [0.44, -200],
      [0.52, -300],
      [0.6, -300],
      [0.68, -400],
      [0.76, -400],
      [0.84, -500],
    ];
    var smallScaleFrames = [
      [0, 1.06],
      [0.12, 1.06],
      [0.2, 1],
      [0.28, 1.06],
      [0.36, 1],
      [0.44, 1.06],
      [0.52, 1],
      [0.6, 1.06],
      [0.68, 1],
      [0.76, 1.06],
      [0.84, 1],
    ];

    createSmoothedScrub(
      gsap,
      hero,
      { start: 'top top', end: 'bottom bottom', scrub: 0.45, initial: 0 },
      function (progress) {
        bgWrappers.forEach(function (el, idx) {
          if (!el) return;
          gsap.set(el, { yPercent: evalKeyframes(bgYSpecs[idx], progress), force3D: true });
        });
        var stepY = evalKeyframes(slideStepFrames, progress);
        if (items.length) gsap.set(items, { yPercent: stepY, force3D: true });
        if (changeNums.length) gsap.set(changeNums, { yPercent: stepY, force3D: true });
        if (smallImgs.length) {
          gsap.set(smallImgs, { scale: evalKeyframes(smallScaleFrames, progress), force3D: true });
        }
      }
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
