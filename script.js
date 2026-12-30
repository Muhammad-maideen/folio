/**
 * Mohammed Maideen Portfolio - Interactive JavaScript Engine & GSAP Animations
 */

document.addEventListener('DOMContentLoaded', () => {

    // 1. Lenis Smooth Scrolling Integration
    let lenis = null;
    if (typeof Lenis !== 'undefined') {
        try {
            lenis = new Lenis({
                duration: 1.2,
                easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                orientation: 'vertical',
                gestureOrientation: 'vertical',
                smoothWheel: true,
                wheelMultiplier: 1,
                touchMultiplier: 2,
                infinite: false
            });

            // If GSAP is not available, run standalone requestAnimationFrame
            if (typeof gsap === 'undefined') {
                function raf(time) {
                    lenis.raf(time);
                    requestAnimationFrame(raf);
                }
                requestAnimationFrame(raf);
            }
        } catch (e) {
            console.warn('Lenis init warning:', e);
        }
    }

    // 2. Preloader Handler - Cursor Scroll-Down GSAP Zoom Animation & Home Landing
    const preloader = document.getElementById('preloader');
    const preloaderImg = document.querySelector('.preloader-fullscreen-img');

    if (preloader && preloaderImg) {
        let isZooming = false;
        let preloaderHidden = false;

        // Force browser scroll position to top (Home section) on load
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
        window.scrollTo(0, 0);

        // Pause Lenis smooth scrolling while preloader is active so wheel events do not scroll the page
        if (lenis) {
            lenis.scrollTo(0, { immediate: true });
            lenis.stop();
        }

        const triggerZoomIntro = () => {
            if (isZooming) return;
            isZooming = true;

            // Keep viewport firmly locked at top (Home section)
            window.scrollTo(0, 0);
            if (lenis) {
                lenis.scrollTo(0, { immediate: true });
            }

            const onCompleteHandler = () => {
                preloaderHidden = true;
                preloader.classList.add('loaded');
                preloader.style.display = 'none';

                // Ensure we land exactly at Home (top) section
                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                if (lenis) {
                    lenis.scrollTo(0, { immediate: true });
                    lenis.start(); // Resume smooth scrolling for the site
                }

                if (typeof ScrollTrigger !== 'undefined') {
                    requestAnimationFrame(() => {
                        if (typeof window.rebuildProjectStackCards === 'function') {
                            window.rebuildProjectStackCards();
                        }
                        ScrollTrigger.refresh(true);
                    });
                }
                if (typeof window.playHeroEntrance === 'function') {
                    window.playHeroEntrance();
                }
            };

            if (typeof gsap !== 'undefined') {
                const tl = gsap.timeline({
                    onComplete: onCompleteHandler
                });

                // Smooth all-sides zoom animated in GSAP from small to full-screen
                tl.to(preloaderImg, {
                    scale: 1.25,
                    duration: 0.45,
                    ease: 'power2.inOut'
                })
                    .set(preloader, { pointerEvents: 'none' }, '-=0.2')
                    .to(preloader, {
                        opacity: 0,
                        duration: 0.25,
                        ease: 'power2.out'
                    }, '-=0.2'); // Seamless fade out as it reaches fullscreen
            } else {
                preloader.style.transition = 'opacity 0.3s ease';
                preloader.style.opacity = '0';
                setTimeout(onCompleteHandler, 300);
            }
        };

        // 1. Mouse wheel / trackpad: intercept and prevent default background page scroll
        window.addEventListener('wheel', (e) => {
            if (!preloaderHidden) {
                e.preventDefault();
                if (e.deltaY > 0) {
                    triggerZoomIntro();
                }
            }
        }, { passive: false });

        // 2. Mobile touch swipe gesture: intercept and prevent default background page scroll
        let touchStartY = 0;
        window.addEventListener('touchstart', (e) => {
            if (!preloaderHidden && e.touches && e.touches.length > 0) {
                touchStartY = e.touches[0].clientY;
            }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (!preloaderHidden) {
                e.preventDefault();
                if (e.touches && e.touches.length > 0) {
                    const touchDiff = touchStartY - e.touches[0].clientY;
                    if (Math.abs(touchDiff) > 20) {
                        triggerZoomIntro();
                    }
                }
            }
        }, { passive: false });

        // 3. Arrow Down / PageDown / Space / Enter key
        window.addEventListener('keydown', (e) => {
            if (!preloaderHidden && ['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
                e.preventDefault();
                triggerZoomIntro();
            }
        });

        // 4. Click / tap anywhere as instant trigger
        preloader.addEventListener('click', triggerZoomIntro);

        // 5. Instant dismiss for reduced motion, or fast fallback for snappy LCP
        const prefersReducedPreloader = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => {
            if (!isZooming) {
                triggerZoomIntro();
            }
        }, prefersReducedPreloader ? 50 : 150);
    }

    // 3. Sticky Navbar & Scroll-to-Top Button
    const navbar = document.querySelector('.navbar');
    const scrollTopBtns = document.querySelectorAll('.scroll-top-btn');
    const floatingScrollBtn = document.querySelector('.floating-scroll-top');

    window.addEventListener('scroll', () => {
        const scrollPos = window.scrollY;

        if (navbar) {
            if (scrollPos > 80) {
                navbar.classList.add('sticked');
            } else {
                navbar.classList.remove('sticked');
            }
        }

        if (floatingScrollBtn) {
            if (scrollPos > 400) {
                floatingScrollBtn.classList.add('active');
            } else {
                floatingScrollBtn.classList.remove('active');
            }
        }
    }, { passive: true });

    scrollTopBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (lenis) {
                lenis.scrollTo(0, { duration: 1.2 });
            } else {
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            }
        });
    });

    // 4. Side Offcanvas Menu Toggle
    const sideDrawer = document.querySelector('.side');
    const sideMenuBtns = document.querySelectorAll('.side-menu a, .side-menu-trigger');
    const closeSideBtns = document.querySelectorAll('.close-side, .side-backdrop-overlay');
    const sideBackdrop = document.querySelector('.side-backdrop-overlay');
    let lastSideTrigger = null;

    function openSideMenu(e) {
        if (e) e.preventDefault();
        lastSideTrigger = e && e.currentTarget ? e.currentTarget : document.activeElement;
        if (sideDrawer) {
            sideDrawer.classList.add('on');
            sideDrawer.setAttribute('aria-hidden', 'false');
        }
        if (sideBackdrop) sideBackdrop.classList.add('active');
        sideMenuBtns.forEach(btn => btn.setAttribute('aria-expanded', 'true'));
        document.body.style.overflow = 'hidden';
        const closeBtn = sideDrawer ? sideDrawer.querySelector('.close-side') : null;
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
    }

    function closeSideMenu(e, restoreFocus = false) {
        if (e) e.preventDefault();
        const wasOpen = sideDrawer && sideDrawer.classList.contains('on');
        if (sideDrawer) {
            sideDrawer.classList.remove('on');
            sideDrawer.setAttribute('aria-hidden', 'true');
        }
        if (sideBackdrop) sideBackdrop.classList.remove('active');
        sideMenuBtns.forEach(btn => btn.setAttribute('aria-expanded', 'false'));
        if (wasOpen) {
            document.body.style.overflow = '';
            if (restoreFocus && lastSideTrigger && typeof lastSideTrigger.focus === 'function') {
                lastSideTrigger.focus();
            }
        }
    }

    sideMenuBtns.forEach(btn => {
        btn.addEventListener('click', openSideMenu);
    });

    closeSideBtns.forEach(btn => {
        btn.addEventListener('click', (e) => closeSideMenu(e, true));
    });

    // Close side drawer when clicking internal anchor links
    document.querySelectorAll('.side a[href^="#"], .navbar a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            closeSideMenu(null, false);
            if (targetId && targetId !== '#') {
                const targetEl = document.querySelector(targetId);
                if (targetEl) {
                    e.preventDefault();
                    if (lenis) {
                        lenis.scrollTo(targetEl, { offset: -60, duration: 1.2 });
                    } else {
                        targetEl.scrollIntoView({ behavior: 'smooth' });
                    }
                }
            }
        });
    });

    // Escape key closes side drawer if open
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sideDrawer && sideDrawer.classList.contains('on')) {
            closeSideMenu(null, true);
        }
    });

    // 8. Number Counter Animation on Viewport
    const counters = document.querySelectorAll('.count-number, .stat-value');
    if ('IntersectionObserver' in window && counters.length > 0) {
        const counterObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const target = entry.target;
                    const finalVal = parseInt(target.getAttribute('data-count') || target.innerText.replace(/[^0-9]/g, ''));
                    const suffix = target.getAttribute('data-suffix') || target.innerText.replace(/[0-9]/g, '');

                    if (!isNaN(finalVal) && finalVal > 0) {
                        let current = 0;
                        const duration = 1500;
                        const stepTime = 20;
                        const steps = duration / stepTime;
                        const increment = Math.ceil(finalVal / steps);

                        const timer = setInterval(() => {
                            current += increment;
                            if (current >= finalVal) {
                                current = finalVal;
                                clearInterval(timer);
                            }
                            target.innerText = current + suffix;
                        }, stepTime);
                    }
                    observer.unobserve(target);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach(c => counterObserver.observe(c));
    }

    // 9. Interactive 3D Tilt on Cards (pointer devices only, rAF-throttled)
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const tiltCards = document.querySelectorAll('.portfolio-style-one, .project-card, .services-style-one-item, .pricing-style-one-item');
        tiltCards.forEach(card => {
            let tiltRaf = null;
            card.addEventListener('mousemove', (e) => {
                if (tiltRaf) cancelAnimationFrame(tiltRaf);
                const clientX = e.clientX;
                const clientY = e.clientY;
                tiltRaf = requestAnimationFrame(() => {
                    const rect = card.getBoundingClientRect();
                    const x = clientX - rect.left;
                    const y = clientY - rect.top;
                    const centerX = rect.width / 2;
                    const centerY = rect.height / 2;
                    const rotateX = ((y - centerY) / centerY) * -5;
                    const rotateY = ((x - centerX) / centerX) * 5;
                    card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -6px, 0)`;
                });
            });

            card.addEventListener('mouseleave', () => {
                if (tiltRaf) cancelAnimationFrame(tiltRaf);
                card.style.transform = '';
            });
        });
    }

    // 10. GSAP & ScrollTrigger Animations (Smooth 60fps AOS across all sections)
    function initGSAPAnimations() {
        if (typeof gsap === 'undefined') return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (typeof ScrollTrigger !== 'undefined') {
            gsap.registerPlugin(ScrollTrigger);
            ScrollTrigger.config({ ignoreMobileResize: true });

            if (lenis) {
                lenis.on('scroll', ScrollTrigger.update);
                gsap.ticker.add((time) => {
                    lenis.raf(time * 1000);
                });
                gsap.ticker.lagSmoothing(0);
            }
        }

        // A. Hero Banner Entrance (keeps opacity: 1 for immediate LCP paint)
        let heroPlayed = false;
        const heroEls = document.querySelectorAll('.banner-style-one-area h2, .banner-style-one-area .content p, .banner-style-one-area p.quotes, .banner-style-one-area .hero-actions');
        if (!prefersReducedMotion && heroEls.length) {
            gsap.set(heroEls, { y: 16, force3D: true });
        }
        window.playHeroEntrance = () => {
            if (!heroEls.length) return;
            if (heroPlayed || prefersReducedMotion) {
                gsap.set(heroEls, { clearProps: 'transform,opacity' });
                return;
            }
            heroPlayed = true;
            gsap.to(heroEls, {
                y: 0,
                duration: 0.5,
                stagger: 0.06,
                ease: 'power3.out',
                force3D: true,
                clearProps: 'transform,opacity'
            });
        };
        if (!preloader || preloader.style.display === 'none') {
            window.playHeroEntrance();
        }

        // B. Giant "MAIDEEN" Text Scrub Reveal on Scroll
        const rynoxTrigger = document.querySelector('.text-scroll-items');
        const rynoxText = document.querySelector('.text-move-item');
        if (rynoxTrigger && rynoxText && typeof ScrollTrigger !== 'undefined') {
            gsap.timeline({
                scrollTrigger: {
                    trigger: rynoxTrigger,
                    start: 'top 90%',
                    end: 'bottom 20%',
                    scrub: 1.2
                }
            }).fromTo(rynoxText,
                { scale: 0.88, opacity: 0.75 },
                { scale: 1, opacity: 1, ease: 'power1.out' }
            );
        }

        // C. Paragraph Text Reveal Fill on Scroll
        const scrollTexts = document.querySelectorAll('.text-scroll-animation .text');
        const prefersReducedText = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (scrollTexts.length > 0 && typeof ScrollTrigger !== 'undefined' && !prefersReducedText) {
            scrollTexts.forEach(txt => {
                gsap.fromTo(txt,
                    {
                        backgroundSize: '0% 100%, 100% 100%'
                    },
                    {
                        backgroundSize: '100% 100%, 100% 100%',
                        ease: 'none',
                        scrollTrigger: {
                            trigger: txt,
                            start: 'top 88%',
                            end: 'bottom 45%',
                            scrub: 0.8
                        }
                    }
                );
            });
        } else if (scrollTexts.length > 0) {
            scrollTexts.forEach(txt => {
                txt.style.backgroundSize = '100% 100%, 100% 100%';
            });
        }

        // D. Split-Text Headings Reveal
        document.querySelectorAll('.split-text').forEach(heading => {
            const text = heading.innerText;
            if (!heading.dataset.splitDone) {
                heading.dataset.splitDone = 'true';
                heading.innerHTML = text.split(' ').map(w =>
                    `<span class="split-word"><span class="split-word-inner">${w}</span></span>`
                ).join(' ');
            }

            const splitWords = heading.querySelectorAll('.split-word-inner');
            if (typeof ScrollTrigger !== 'undefined' && !prefersReducedMotion && splitWords.length) {
                gsap.from(splitWords, {
                    y: '100%',
                    opacity: 0,
                    duration: 0.72,
                    stagger: 0.03,
                    ease: 'power3.out',
                    force3D: true,
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                        trigger: heading,
                        start: 'top 88%',
                        once: true
                    }
                });
            }
        });

        // E. Fade-In Upwards on Scroll (.fade-amin-item)
        document.querySelectorAll('.fade-amin-item').forEach(item => {
            if (typeof ScrollTrigger !== 'undefined') {
                gsap.from(item, {
                    opacity: 0,
                    y: 45,
                    duration: 1,
                    ease: 'power2.out',
                    scrollTrigger: {
                        trigger: item,
                        start: 'top 85%',
                        once: true
                    }
                });
            }
        });

        // F. Traveling "Latest Work" Title (Smoothly travels down behind cards)
        const projectWrapper = document.querySelector('.title-sticky-wrapper');
        const stickyHeading = document.querySelector('.large-heading.title-sticky');
        if (projectWrapper && stickyHeading && typeof ScrollTrigger !== 'undefined') {
            const mm = gsap.matchMedia();

            // Desktop & Laptop (width >= 992px)
            mm.add("(min-width: 992px)", () => {
                const getMaxTravel = () => {
                    const cardsContainer = projectWrapper.querySelector('.cards-container');
                    const cardsH = cardsContainer ? cardsContainer.offsetHeight : projectWrapper.offsetHeight;
                    const headingH = stickyHeading.offsetHeight;
                    return Math.min(220, Math.max(110, (cardsH - headingH) * 0.14));
                };

                const tween = gsap.to(stickyHeading, {
                    y: () => getMaxTravel(),
                    ease: "none",
                    scrollTrigger: {
                        trigger: projectWrapper,
                        start: "top top+=80",
                        end: "top+=640 top",
                        scrub: 1,
                        invalidateOnRefresh: true
                    }
                });

                return () => {
                    tween.kill();
                    gsap.set(stickyHeading, { clearProps: "all" });
                };
            });

            // Tablet & Mobile (width < 992px)
            mm.add("(max-width: 991px)", () => {
                const getMaxTravelMobile = () => {
                    const cardsContainer = projectWrapper.querySelector('.cards-container');
                    const cardsH = cardsContainer ? cardsContainer.offsetHeight : projectWrapper.offsetHeight;
                    return Math.min(130, Math.max(70, (cardsH - stickyHeading.offsetHeight) * 0.1));
                };

                const tween = gsap.to(stickyHeading, {
                    y: () => getMaxTravelMobile(),
                    ease: "none",
                    scrollTrigger: {
                        trigger: projectWrapper,
                        start: "top top+=70",
                        end: "top+=440 top",
                        scrub: 0.9,
                        invalidateOnRefresh: true
                    }
                });

                return () => {
                    tween.kill();
                    gsap.set(stickyHeading, { clearProps: "all" });
                };
            });
        }

        // G. Sticky Stacking Project Cards + Scroll Reveal Entrance
        let projectStackTweens = [];
        let projectRevealTweens = [];

        function getStackLayoutConfig() {
            const w = window.innerWidth;
            if (w >= 992) {
                return { cols: 2, baseTop: 92, stepTop: 14, maxOffsetSteps: 4, minScale: 0.94 };
            }
            if (w >= 768) {
                return { cols: 2, baseTop: 84, stepTop: 12, maxOffsetSteps: 4, minScale: 0.94 };
            }
            return { cols: 1, baseTop: 74, stepTop: 8, maxOffsetSteps: 4, minScale: 0.95 };
        }

        function rebuildProjectStackCards() {
            projectStackTweens.forEach(t => {
                if (t.scrollTrigger) t.scrollTrigger.kill();
                t.kill();
            });
            projectStackTweens = [];

            projectRevealTweens.forEach(t => {
                if (t.scrollTrigger) t.scrollTrigger.kill();
                t.kill();
            });
            projectRevealTweens = [];

            const allCards = Array.from(document.querySelectorAll('.project-item'));
            if (allCards.length) {
                gsap.set(allCards, { clearProps: 'transform,opacity' });
            }
            const portfolioStyleEls = document.querySelectorAll('.portfolio-style-one');
            if (portfolioStyleEls.length) {
                gsap.set(portfolioStyleEls, { clearProps: 'transform,opacity' });
            }

            const visibleCards = allCards.filter(
                item => !item.classList.contains('filter-hidden') && item.style.display !== 'none'
            );

            const cfg = getStackLayoutConfig();
            const rows = [];
            for (let i = 0; i < visibleCards.length; i += cfg.cols) {
                rows.push(visibleCards.slice(i, i + cfg.cols));
            }

            rows.forEach((rowCards, rIdx) => {
                const stackTop = cfg.baseTop + Math.min(rIdx, cfg.maxOffsetSteps) * cfg.stepTop;
                const stackZ = 10 + rIdx;
                rowCards.forEach(card => {
                    card.style.setProperty('--stack-top', stackTop + 'px');
                    card.style.setProperty('--stack-z', String(stackZ));
                });
            });

            if (typeof ScrollTrigger === 'undefined' || prefersReducedMotion) {
                return;
            }

            // Smooth AOS scroll-reveal entrance per row on inner .portfolio-style-one cards
            rows.forEach(rowCards => {
                const unrevealedCols = rowCards.filter(col => !col.dataset.cardRevealed);
                if (!unrevealedCols.length) return;
                const innerCards = unrevealedCols
                    .map(col => col.querySelector('.portfolio-style-one, .project-flip-card'))
                    .filter(Boolean);
                if (!innerCards.length) return;

                const revealTween = gsap.fromTo(
                    innerCards,
                    { opacity: 0, y: 42 },
                    {
                        opacity: 1,
                        y: 0,
                        duration: 0.65,
                        stagger: 0.1,
                        ease: 'power3.out',
                        force3D: true,
                        clearProps: 'transform,opacity',
                        scrollTrigger: {
                            trigger: rowCards[0],
                            start: 'top 90%',
                            once: true,
                            onEnter: () => {
                                unrevealedCols.forEach(col => {
                                    col.dataset.cardRevealed = 'true';
                                });
                            }
                        }
                    }
                );
                projectRevealTweens.push(revealTween);
            });

            // Lightweight GPU-only sticky stack depth on desktop (>= 992px)
            if (window.innerWidth < 992 || window.innerHeight <= 540) {
                return;
            }

            rows.forEach((rowCards, rIdx) => {
                if (rIdx >= rows.length - 1) return;
                const nextRowTrigger = rows[rIdx + 1][0];
                const nextStackTop = cfg.baseTop + Math.min(rIdx + 1, cfg.maxOffsetSteps) * cfg.stepTop;

                const tween = gsap.fromTo(
                    rowCards,
                    { scale: 1, opacity: 1 },
                    {
                        scale: cfg.minScale,
                        opacity: 0.82,
                        ease: 'none',
                        force3D: true,
                        immediateRender: false,
                        scrollTrigger: {
                            trigger: nextRowTrigger,
                            start: 'top 76%',
                            end: () => 'top ' + (nextStackTop + 12) + 'px',
                            scrub: 0.35,
                            invalidateOnRefresh: true
                        }
                    }
                );
                projectStackTweens.push(tween);
            });
        }

        window.rebuildProjectStackCards = rebuildProjectStackCards;
        rebuildProjectStackCards();

        // Refresh ScrollTrigger when lazy-loaded project thumbnails decode
        let projectImgTimer = null;
        document.querySelectorAll('#projects .thumb img').forEach(img => {
            if (!img.complete) {
                img.addEventListener('load', () => {
                    clearTimeout(projectImgTimer);
                    projectImgTimer = setTimeout(() => {
                        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
                    }, 120);
                }, { once: true });
            }
        });

        let lastWindowWidth = window.innerWidth;
        let lastStackMode = window.innerWidth >= 992 ? 'desktop' : (window.innerWidth >= 768 ? 'tablet' : 'mobile');
        let stackResizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(stackResizeTimer);
            stackResizeTimer = setTimeout(() => {
                const w = window.innerWidth;
                if (Math.abs(w - lastWindowWidth) < 20) return;
                lastWindowWidth = w;
                const currentMode = w >= 992 ? 'desktop' : (w >= 768 ? 'tablet' : 'mobile');
                if (currentMode !== lastStackMode || window.innerHeight <= 540) {
                    lastStackMode = currentMode;
                    rebuildProjectStackCards();
                }
                if (typeof ScrollTrigger !== 'undefined') {
                    ScrollTrigger.refresh();
                }
            }, 180);
        });

        // H. Services Cards Stagger & Site-Wide Smooth AOS Section Reveals
        if (!prefersReducedMotion && typeof ScrollTrigger !== 'undefined') {
            const aosReveal = (targets, triggerEl, opts = {}) => {
                const els = typeof targets === 'string' ? document.querySelectorAll(targets) : targets;
                const trigger = typeof triggerEl === 'string' ? document.querySelector(triggerEl) : triggerEl;
                if (!els || !els.length || !trigger) return;

                gsap.fromTo(
                    els,
                    {
                        opacity: 0,
                        y: opts.y !== undefined ? opts.y : 34,
                        scale: opts.scale !== undefined ? opts.scale : 1
                    },
                    {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        duration: opts.duration || 0.7,
                        stagger: opts.stagger || 0,
                        ease: 'power3.out',
                        force3D: true,
                        clearProps: 'transform,opacity',
                        scrollTrigger: {
                            trigger,
                            start: opts.start || 'top 88%',
                            once: true
                        }
                    }
                );
            };

            // About Section AOS
            aosReveal('.about-author-thumb', '#about', { y: 36, scale: 0.96, duration: 0.8 });
            aosReveal('.about-main-content .sub-title, .about-hero-title, .about-bio-text, .about-actions-group', '.about-main-content', { y: 30, stagger: 0.09 });
            aosReveal('.stat-counter-card', '.about-stats-col', { y: 28, stagger: 0.12 });
            aosReveal('.tools-playground-header', '.tools-playground-block', { y: 24 });

            // Services Section AOS
            aosReveal('.services-style-one-item', '.services-style-one-items', { y: 38, stagger: 0.12, duration: 0.72 });

            // Experience Section AOS
            aosReveal('#experience .site-heading', '#experience', { y: 26 });
            document.querySelectorAll('.timeline-item-row').forEach(row => {
                aosReveal(row, row, { y: 34, duration: 0.72 });
            });

            // Latest Work Filter Bar AOS
            aosReveal('.project-filter-nav', '.cards-container', { y: 24, duration: 0.65 });

            // Contact / Hire Section AOS
            aosReveal('#contact .site-heading', '#contact', { y: 30 });
            aosReveal('#contactInquiryForm', '#contactInquiryForm', { y: 34, duration: 0.75 });
            aosReveal('.footer-contact-wrapper', '.footer-contact-wrapper', { y: 26, duration: 0.65 });
            aosReveal('.footer-bottom-bar', '.footer-bottom-bar', { y: 20, duration: 0.6, start: 'top 95%' });
        }
    }

    // 10. Project Category Filtering
    const filterButtons = document.querySelectorAll('.project-filter-nav .filter-btn');
    const projectItems = document.querySelectorAll('.project-item');

    if (filterButtons.length && projectItems.length) {
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.getAttribute('data-filter');

                filterButtons.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('active');
                btn.setAttribute('aria-pressed', 'true');

                projectItems.forEach(item => {
                    const cat = item.getAttribute('data-category');
                    if (filter === 'all' || cat === filter) {
                        item.classList.remove('filter-hidden');
                        item.style.display = '';
                    } else {
                        item.classList.add('filter-hidden');
                        item.style.display = 'none';
                    }
                });

                if (typeof window.rebuildProjectStackCards === 'function') {
                    window.rebuildProjectStackCards();
                }
                if (typeof ScrollTrigger !== 'undefined') {
                    requestAnimationFrame(() => {
                        if (typeof window.rebuildProjectStackCards === 'function') {
                            window.rebuildProjectStackCards();
                        }
                        ScrollTrigger.refresh(true);
                    });
                }
            });
        });
    }

    // 11. Copy Email to Clipboard
    const copyEmailButtons = document.querySelectorAll('.btn-copy-email');
    if (copyEmailButtons.length) {
        copyEmailButtons.forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();

                const email = btn.getAttribute('data-email') || 'mohammedmaideen1020@gmail.com';
                const originalHTML = btn.innerHTML;
                const originalTitle = btn.getAttribute('title') || 'Copy email address';

                const hasIcon = originalHTML.includes('<i');

                const showFeedback = (success) => {
                    if (success) {
                        btn.classList.add('copied');
                        btn.setAttribute('title', 'Email copied!');
                        const textSpan = btn.querySelector('.btn-copy-text');
                        if (textSpan) {
                            btn.innerHTML = hasIcon
                                ? '<i class="fas fa-check"></i> <span class="btn-copy-text">Copied!</span>'
                                : '<span class="btn-copy-text">Copied!</span>';
                        } else {
                            btn.innerHTML = '<i class="fas fa-check"></i>';
                        }
                        let toast = document.getElementById('copyEmailToast');
                        if (!toast) {
                            toast = document.createElement('div');
                            toast.id = 'copyEmailToast';
                            toast.className = 'copy-toast';
                            toast.setAttribute('role', 'status');
                            toast.setAttribute('aria-live', 'polite');
                            document.body.appendChild(toast);
                        }
                        toast.textContent = 'Email copied!';
                        toast.classList.add('is-visible');
                        clearTimeout(toast._hideTimer);
                        toast._hideTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
                    } else {
                        btn.setAttribute('title', 'Failed to copy');
                        const textSpan = btn.querySelector('.btn-copy-text');
                        if (textSpan) {
                            btn.innerHTML = hasIcon
                                ? '<i class="fas fa-exclamation-triangle"></i> <span class="btn-copy-text">Failed</span>'
                                : '<span class="btn-copy-text">Failed</span>';
                        } else {
                            btn.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
                        }
                    }

                    setTimeout(() => {
                        btn.classList.remove('copied');
                        btn.setAttribute('title', originalTitle);
                        btn.innerHTML = originalHTML;
                    }, 2200);
                };

                // Try modern Clipboard API first
                if (navigator.clipboard && window.isSecureContext) {
                    try {
                        await navigator.clipboard.writeText(email);
                        showFeedback(true);
                        return;
                    } catch (err) {
                        console.warn('Clipboard writeText failed, attempting execCommand fallback:', err);
                    }
                }

                // Fallback for non-secure contexts (file:// or plain HTTP)
                try {
                    const tempInput = document.createElement('textarea');
                    tempInput.value = email;
                    tempInput.style.position = 'fixed';
                    tempInput.style.left = '-9999px';
                    tempInput.style.top = '0';
                    tempInput.setAttribute('readonly', '');
                    document.body.appendChild(tempInput);
                    tempInput.select();
                    const successful = document.execCommand('copy');
                    document.body.removeChild(tempInput);
                    showFeedback(successful);
                } catch (err) {
                    console.error('Copy fallback error:', err);
                    showFeedback(false);
                }
            });
        });
    }

    // 12. Interactive Falling & Throwable Tools Pills Playground (Matter.js)
    function initToolsPhysicsPlayground() {
        const stage = document.getElementById('toolsPhysicsStage');
        if (!stage) return;

        const pills = Array.from(stage.querySelectorAll('.tool-pill'));
        if (!pills.length) return;

        const replayBtn = document.getElementById('replayToolsPills');
        const floorEl = stage.querySelector('.tools-ruled-floor');
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (prefersReduced || typeof Matter === 'undefined') {
            stage.classList.add('is-static');
            pills.forEach(p => p.classList.add('is-ready'));
            return;
        }

        const { Engine, Bodies, Body, Composite, Constraint } = Matter;
        const engine = Engine.create({
            gravity: { x: 0, y: 0.78 }
        });

        let W = stage.clientWidth || 320;
        let H = stage.clientHeight || 280;
        let floorH = floorEl ? floorEl.offsetHeight : 20;
        let floorY = H - floorH;
        const wallThick = 120;

        let walls = [];
        let pillItems = []; // { el, body, w, h }
        let dropTimers = [];
        let hasDropped = false;
        let rafId = null;
        let lastTime = performance.now();
        let dragState = null;

        function buildWalls() {
            if (walls.length) {
                Composite.remove(engine.world, walls);
            }
            W = stage.clientWidth || 320;
            H = stage.clientHeight || 280;
            floorH = floorEl ? floorEl.offsetHeight : 20;
            floorY = H - floorH;

            const wallOpts = { isStatic: true, friction: 0.45, restitution: 0.4 };
            const floor = Bodies.rectangle(W / 2, floorY + wallThick / 2, W + 240, wallThick, wallOpts);
            const ceiling = Bodies.rectangle(W / 2, -wallThick / 2, W + 240, wallThick, wallOpts);
            const leftWall = Bodies.rectangle(-wallThick / 2, H / 2, wallThick, H * 3, wallOpts);
            const rightWall = Bodies.rectangle(W + wallThick / 2, H / 2, wallThick, H * 3, wallOpts);

            walls = [floor, ceiling, leftWall, rightWall];
            Composite.add(engine.world, walls);
        }

        function createPillBody(el, x, y, angle) {
            const w = Math.max(60, el.offsetWidth);
            const h = Math.max(30, el.offsetHeight);
            const body = Bodies.rectangle(x, y, w, h, {
                chamfer: { radius: h / 2 },
                restitution: 0.35,
                friction: 0.36,
                frictionAir: 0.024,
                density: 0.0022
            });
            Body.setAngle(body, angle);
            return { el, body, w, h };
        }

        function clearDropTimers() {
            dropTimers.forEach(id => clearTimeout(id));
            dropTimers = [];
        }

        function startLoop() {
            if (rafId !== null) return;
            lastTime = performance.now();
            const tick = (now) => {
                if (!document.hidden) {
                    const dt = Math.min(now - lastTime, 32);
                    Engine.update(engine, dt);
                    for (let i = 0; i < pillItems.length; i++) {
                        const item = pillItems[i];
                        const x = item.body.position.x - item.w / 2;
                        const y = item.body.position.y - item.h / 2;
                        item.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${item.body.angle.toFixed(4)}rad)`;
                    }
                }
                lastTime = now;
                rafId = requestAnimationFrame(tick);
            };
            rafId = requestAnimationFrame(tick);
        }

        function dropPills() {
            clearDropTimers();
            if (dragState) {
                Composite.remove(engine.world, dragState.constraint);
                dragState.pill.classList.remove('is-dragging');
                dragState = null;
            }

            pillItems.forEach(item => Composite.remove(engine.world, item.body));
            pillItems = [];
            buildWalls();

            const cols = W < 576 ? 3 : (W < 992 ? 4 : 6);
            pills.forEach((el, idx) => {
                el.classList.remove('is-ready');
                const delay = idx * 65;
                const timerId = setTimeout(() => {
                    const w = Math.max(60, el.offsetWidth);
                    const h = Math.max(30, el.offsetHeight);
                    const col = idx % cols;
                    const slotWidth = Math.max(40, (W - 24) / cols);
                    const rawX = 12 + slotWidth * (col + 0.5) + (Math.random() - 0.5) * Math.min(28, slotWidth * 0.3);
                    const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, rawX));
                    const y = h / 2 + 4;
                    const angle = (Math.random() - 0.5) * 0.32;

                    const item = createPillBody(el, x, y, angle);
                    Body.setVelocity(item.body, {
                        x: (Math.random() - 0.5) * 1.4,
                        y: 0.8 + Math.random() * 0.7
                    });
                    Body.setAngularVelocity(item.body, (Math.random() - 0.5) * 0.025);

                    Composite.add(engine.world, item.body);
                    pillItems.push(item);
                    el.classList.add('is-ready');
                }, delay);
                dropTimers.push(timerId);
            });

            startLoop();
        }

        function stageCoords(clientX, clientY) {
            const rect = stage.getBoundingClientRect();
            return {
                x: Math.max(12, Math.min(W - 12, clientX - rect.left)),
                y: Math.max(12, Math.min(floorY - 12, clientY - rect.top))
            };
        }

        pills.forEach(pill => {
            pill.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                const item = pillItems.find(p => p.el === pill);
                if (!item) return;

                e.preventDefault();
                if (pill.setPointerCapture) {
                    try { pill.setPointerCapture(e.pointerId); } catch (_) { }
                }

                const pt = stageCoords(e.clientX, e.clientY);
                const dx = pt.x - item.body.position.x;
                const dy = pt.y - item.body.position.y;
                const cos = Math.cos(-item.body.angle);
                const sin = Math.sin(-item.body.angle);
                const localPt = {
                    x: dx * cos - dy * sin,
                    y: dx * sin + dy * cos
                };

                const constraint = Constraint.create({
                    pointA: { x: pt.x, y: pt.y },
                    bodyB: item.body,
                    pointB: localPt,
                    stiffness: 0.24,
                    damping: 0.14,
                    length: 0
                });

                Composite.add(engine.world, constraint);
                pill.classList.add('is-dragging');
                dragState = {
                    pill,
                    body: item.body,
                    pointerId: e.pointerId,
                    constraint,
                    samples: [{ x: pt.x, y: pt.y, t: performance.now() }]
                };
            });
        });

        window.addEventListener('pointermove', (e) => {
            if (!dragState || e.pointerId !== dragState.pointerId) return;
            const pt = stageCoords(e.clientX, e.clientY);
            dragState.constraint.pointA.x = pt.x;
            dragState.constraint.pointA.y = pt.y;

            const now = performance.now();
            dragState.samples.push({ x: pt.x, y: pt.y, t: now });
            while (dragState.samples.length > 2 && now - dragState.samples[0].t > 85) {
                dragState.samples.shift();
            }
        });

        function releaseDraggedPill(e) {
            if (!dragState || e.pointerId !== dragState.pointerId) return;
            Composite.remove(engine.world, dragState.constraint);

            const samples = dragState.samples;
            if (samples.length >= 2) {
                const first = samples[0];
                const last = samples[samples.length - 1];
                const dtMs = Math.max(12, last.t - first.t);
                const rawVx = ((last.x - first.x) / dtMs) * 16.67;
                const rawVy = ((last.y - first.y) / dtMs) * 16.67;
                const maxSpeed = 24;
                const vx = Math.max(-maxSpeed, Math.min(maxSpeed, rawVx));
                const vy = Math.max(-maxSpeed, Math.min(maxSpeed, rawVy));
                Body.setVelocity(dragState.body, { x: vx, y: vy });
            }

            dragState.pill.classList.remove('is-dragging');
            dragState = null;
        }

        window.addEventListener('pointerup', releaseDraggedPill);
        window.addEventListener('pointercancel', releaseDraggedPill);

        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                hasDropped = true;
                dropPills();
            });
        }

        let resizeTimer = null;
        let prevWidth = stage.clientWidth;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (!hasDropped) return;
                const newWidth = stage.clientWidth;
                if (Math.abs(newWidth - prevWidth) < 4) return;
                prevWidth = newWidth;

                buildWalls();
                const updated = [];
                pillItems.forEach(item => {
                    const clampedX = Math.max(item.w / 2 + 6, Math.min(W - item.w / 2 - 6, item.body.position.x));
                    const clampedY = Math.max(item.h / 2 + 4, Math.min(floorY - item.h / 2 - 2, item.body.position.y));
                    const angle = item.body.angle;
                    Composite.remove(engine.world, item.body);
                    const fresh = createPillBody(item.el, clampedX, clampedY, angle);
                    Composite.add(engine.world, fresh.body);
                    updated.push(fresh);
                });
                pillItems = updated;
            }, 160);
        });

        function triggerDropOnCenter() {
            if (hasDropped) return;
            const rect = stage.getBoundingClientRect();
            const stageCenter = rect.top + rect.height / 2;
            if (rect.height > 0 && stageCenter <= window.innerHeight * 0.62 && rect.bottom > 60) {
                hasDropped = true;
                window.removeEventListener('scroll', triggerDropOnCenter);
                if (observer) observer.disconnect();
                dropPills();
            }
        }

        let observer = null;
        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !hasDropped) {
                        hasDropped = true;
                        window.removeEventListener('scroll', triggerDropOnCenter);
                        observer.disconnect();
                        dropPills();
                    }
                });
            }, {
                rootMargin: '-24% 0px -24% 0px',
                threshold: 0.2
            });
            observer.observe(stage);
        }

        window.addEventListener('scroll', triggerDropOnCenter, { passive: true });
        triggerDropOnCenter();
    }

    // Lazy-load Matter.js (81.5 KB) only when #toolsPhysicsStage approaches the viewport
    (function lazyInitToolsPhysics() {
        const toolsStageEl = document.getElementById('toolsPhysicsStage');
        if (!toolsStageEl) return;

        let loaded = false;
        const boot = () => {
            if (loaded) return;
            loaded = true;
            if (typeof Matter !== 'undefined') {
                initToolsPhysicsPlayground();
                return;
            }
            const s = document.createElement('script');
            s.src = 'assets/vendor/matter.min.js';
            s.defer = true;
            s.onload = () => initToolsPhysicsPlayground();
            s.onerror = () => initToolsPhysicsPlayground();
            document.body.appendChild(s);
        };

        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    io.disconnect();
                    boot();
                }
            }, { rootMargin: '600px 0px' });
            io.observe(toolsStageEl);
        } else {
            boot();
        }
    })();

    // 13. Company Interview & Hiring Form (SMTP API)
    const contactForm = document.getElementById('contactInquiryForm');
    const contactStatus = document.getElementById('contactFormStatus');
    const contactSubmitBtn = document.getElementById('contactSubmitBtn');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('contactName');
            const emailInput = document.getElementById('contactEmail');
            const companyInput = document.getElementById('contactCompany');
            const topicInput = document.getElementById('contactTopic');
            const workModeInput = document.getElementById('contactWorkMode');
            const slotInput = document.getElementById('contactInterviewSlot');
            const messageInput = document.getElementById('contactMessage');
            const websiteInput = document.getElementById('contactWebsite');

            const name = nameInput ? nameInput.value.trim() : '';
            const senderEmail = emailInput ? emailInput.value.trim() : '';
            const company = (companyInput ? companyInput.value.trim() : '') || 'General Inquiry';
            const topic = topicInput ? topicInput.value : 'Frontend Developer (React.js)';
            const workMode = workModeInput ? workModeInput.value : 'Remote';
            const interviewSlot = slotInput ? slotInput.value.trim() : '';
            const message = messageInput ? messageInput.value.trim() : '';
            const website = websiteInput ? websiteInput.value : '';

            if (!name || !senderEmail || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
                if (contactStatus) {
                    contactStatus.textContent = 'Please enter your name, email address, and message.';
                    contactStatus.classList.add('is-error');
                }
                return;
            }

            const originalBtnHtml = contactSubmitBtn ? contactSubmitBtn.innerHTML : '';
            if (contactSubmitBtn) {
                contactSubmitBtn.disabled = true;
                contactSubmitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> <span>Sending...</span>';
            }
            if (contactStatus) {
                contactStatus.classList.remove('is-error');
                contactStatus.textContent = 'Sending interview invitation...';
            }

            const isLocalPreview = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
            const apiEndpoint = isLocalPreview && window.location.port !== '3000'
                ? 'http://localhost:3000/api/contact'
                : '/api/contact';

            try {
                const res = await fetch(apiEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name,
                        email: senderEmail,
                        company,
                        topic,
                        workMode,
                        interviewSlot,
                        message,
                        website
                    })
                });

                const contentType = res.headers.get('content-type') || '';
                const data = contentType.includes('application/json') ? await res.json() : null;

                if (res.ok && data && data.ok) {
                    if (contactStatus) {
                        contactStatus.classList.remove('is-error');
                        contactStatus.textContent = data.message || 'Interview invitation sent successfully! Thank you for reaching out.';
                    }
                    contactForm.reset();
                } else {
                    const msg = (data && data.error) || 'SMTP endpoint is unavailable right now.';
                    if (contactStatus) {
                        contactStatus.classList.add('is-error');
                        contactStatus.textContent = res.status === 404 || res.status === 405
                            ? 'Run "npm start" (localhost:3000) or deploy on Vercel to send via SMTP.'
                            : msg;
                    }
                }
            } catch (err) {
                if (contactStatus) {
                    contactStatus.classList.add('is-error');
                    contactStatus.textContent = isLocalPreview
                        ? 'Local SMTP server is not running. Run "npm start" in your terminal and try again.'
                        : 'Network error. Please try again or email mohammedmaideen1020@gmail.com.';
                }
            } finally {
                if (contactSubmitBtn) {
                    contactSubmitBtn.disabled = false;
                    contactSubmitBtn.innerHTML = originalBtnHtml;
                }
            }
        });
    }

    // Initialize GSAP
    if (typeof gsap !== 'undefined') {
        initGSAPAnimations();
    } else {
        // Fallback waiting for GSAP scripts
        window.addEventListener('load', initGSAPAnimations);
    }

    // Refresh ScrollTrigger once all fonts, images, and resources are fully rendered
    window.addEventListener('load', () => {
        if (typeof ScrollTrigger !== 'undefined') {
            ScrollTrigger.refresh();
        }
    });
});


// =====================================================
// SPLIT STICKY PROJECTS SCROLL-SPY & FILTER SYNC
// =====================================================
(function initSplitStickyProjects() {
    const cards = Array.from(document.querySelectorAll('.projects-cards-right .project-item'));
    const numEl = document.getElementById('activeProjectNumber');
    const titleEl = document.getElementById('activeProjectTitle');
    const tagsEl = document.getElementById('activeProjectTags');
    const btnEl = document.getElementById('activeProjectBtn');
    const progressEl = document.getElementById('projectsProgressFill');

    if (!cards.length || !numEl || !titleEl || !tagsEl || !btnEl || !progressEl) return;

    function getVisibleCards() {
        return cards.filter((card) => card.style.display !== 'none' && !card.classList.contains('is-hidden'));
    }

    function setActiveProject(card) {
        if (!card) return;
        const visible = getVisibleCards();
        const idx = visible.indexOf(card);
        const displayNum = card.getAttribute('data-index') || String(idx + 1).padStart(2, '0');
        const title = card.getAttribute('data-title') || '';
        const url = card.getAttribute('data-url') || '#';
        const tags = (card.getAttribute('data-tags') || '').split(',').filter(Boolean);

        numEl.textContent = displayNum;
        titleEl.textContent = title;
        btnEl.setAttribute('href', url);

        tagsEl.innerHTML = '';
        tags.forEach((tag) => {
            const li = document.createElement('li');
            li.textContent = tag.trim();
            tagsEl.appendChild(li);
        });

        if (visible.length > 0 && idx >= 0) {
            const pct = Math.max(8, Math.round(((idx + 1) / visible.length) * 100));
            progressEl.style.width = pct + '%';
        }
    }

    function updateActiveOnScroll() {
        const visible = getVisibleCards();
        if (!visible.length) return;
        const targetY = window.innerHeight * 0.38;
        let closest = visible[0];
        let minDist = Infinity;

        visible.forEach((card) => {
            const rect = card.getBoundingClientRect();
            const center = rect.top + rect.height / 2;
            const dist = Math.abs(center - targetY);
            if (dist < minDist) {
                minDist = dist;
                closest = card;
            }
        });

        setActiveProject(closest);
    }

    if (window.gsap && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        cards.forEach((card) => {
            ScrollTrigger.create({
                trigger: card,
                start: 'top 55%',
                end: 'bottom 45%',
                onEnter: () => setActiveProject(card),
                onEnterBack: () => setActiveProject(card)
            });
        });
    }

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveProject(entry.target);
                }
            });
        }, {
            rootMargin: '-30% 0px -45% 0px',
            threshold: 0.01
        });
        cards.forEach((card) => observer.observe(card));
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                updateActiveOnScroll();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });

    document.querySelectorAll('.project-filter-nav .filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            setTimeout(() => {
                const visible = getVisibleCards();
                if (visible.length) setActiveProject(visible[0]);
            }, 60);
        });
    });

    setActiveProject(cards[0]);
})();

// Animate LATEST WORK title on scroll (y: 90, opacity: 0, filter: blur(12px))
document.addEventListener('DOMContentLoaded', () => {
    const gridTitle = document.querySelector('.projects-grid-title');
    if (gridTitle && window.gsap && window.ScrollTrigger) {
        gsap.fromTo(
            gridTitle,
            { y: 90, opacity: 0, filter: 'blur(12px)' },
            {
                y: 0,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 0.9,
                ease: 'power3.out',
                clearProps: 'transform,filter',
                scrollTrigger: {
                    trigger: gridTitle,
                    start: 'top 88%',
                    once: true
                }
            }
        );
    }
});

// Mobile Owl-Style 1-Card Project Carousel (Left/Right buttons + Filter sync)
document.addEventListener('DOMContentLoaded', () => {
    const track = document.querySelector('.projects-cards-right');
    const prevBtn = document.getElementById('projectsPrevBtn');
    const nextBtn = document.getElementById('projectsNextBtn');
    const counterEl = document.getElementById('projectsMobileCounter');
    if (!track || !prevBtn || !nextBtn || !counterEl) return;

    let currentIdx = 0;

    function getVisibleSlides() {
        return Array.from(track.querySelectorAll('.project-item')).filter(
            (el) => !el.classList.contains('filter-hidden') && el.style.display !== 'none'
        );
    }

    function updateCounter(visible) {
        const total = visible.length;
        if (!total) {
            counterEl.textContent = '00 / 00';
            return;
        }
        const safeIdx = Math.max(0, Math.min(currentIdx, total - 1));
        currentIdx = safeIdx;
        counterEl.textContent = `${String(safeIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }

    function goToSlide(idx) {
        const visible = getVisibleSlides();
        if (!visible.length) return;
        const total = visible.length;
        currentIdx = ((idx % total) + total) % total;
        const target = visible[currentIdx];
        track.scrollTo({
            left: target.offsetLeft - track.offsetLeft,
            behavior: 'smooth'
        });
        updateCounter(visible);
    }

    prevBtn.addEventListener('click', () => goToSlide(currentIdx - 1));
    nextBtn.addEventListener('click', () => goToSlide(currentIdx + 1));

    let scrollSyncTimer = null;
    track.addEventListener('scroll', () => {
        clearTimeout(scrollSyncTimer);
        scrollSyncTimer = setTimeout(() => {
            const visible = getVisibleSlides();
            if (!visible.length) return;
            const trackLeft = track.scrollLeft + track.offsetLeft;
            let bestIdx = 0;
            let minDiff = Infinity;
            visible.forEach((slide, i) => {
                const diff = Math.abs(slide.offsetLeft - trackLeft);
                if (diff < minDiff) {
                    minDiff = diff;
                    bestIdx = i;
                }
            });
            currentIdx = bestIdx;
            updateCounter(visible);
        }, 80);
    }, { passive: true });

    document.querySelectorAll('.project-filter-nav .filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            setTimeout(() => {
                currentIdx = 0;
                track.scrollTo({ left: 0, behavior: 'auto' });
                updateCounter(getVisibleSlides());
            }, 40);
        });
    });

    updateCounter(getVisibleSlides());
});

// Floating Collapsible Resume Pill
document.addEventListener('DOMContentLoaded', () => {
    const pill = document.getElementById('floatingResumePill');
    const closeBtn = document.getElementById('resumePillClose');
    const reopenBtn = document.getElementById('resumePillReopen');
    const downloadLink = document.getElementById('resumePillDownload');
    if (!pill || !closeBtn || !downloadLink) return;

    closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        pill.classList.add('is-collapsed');
    });

    if (reopenBtn) {
        reopenBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            pill.classList.remove('is-collapsed');
        });
    }

    pill.addEventListener('click', (e) => {
        if (pill.classList.contains('is-collapsed')) {
            e.preventDefault();
            pill.classList.remove('is-collapsed');
        }
    });

    downloadLink.addEventListener('click', (e) => {
        if (pill.classList.contains('is-collapsed')) {
            e.preventDefault();
            pill.classList.remove('is-collapsed');
        }
    });
});
