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
                    ScrollTrigger.refresh();
                }
            };

            if (typeof gsap !== 'undefined') {
                const tl = gsap.timeline({
                    onComplete: onCompleteHandler
                });

                // Smooth all-sides zoom animated in GSAP from small to full-screen
                tl.to(preloaderImg, {
                    scale: 1.25,
                    duration: 1.8,
                    ease: 'power2.inOut'
                })
                    .to(preloader, {
                        opacity: 0,
                        duration: 0.8,
                        ease: 'power2.out'
                    }, '-=0.5'); // Seamless fade out as it reaches fullscreen
            } else {
                preloader.style.transition = 'opacity 0.8s ease';
                preloader.style.opacity = '0';
                setTimeout(onCompleteHandler, 800);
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

        // 5. Instant dismiss for reduced motion, or gentle fallback after 2.5 seconds
        const prefersReducedPreloader = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => {
            if (!isZooming) {
                triggerZoomIntro();
            }
        }, prefersReducedPreloader ? 150 : 2500);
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

    // 9. Interactive 3D Tilt on Cards (pointer devices only)
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const tiltCards = document.querySelectorAll('.portfolio-style-one, .project-card, .services-style-one-item, .pricing-style-one-item');
        tiltCards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                const rotateX = ((y - centerY) / centerY) * -7;
                const rotateY = ((x - centerX) / centerX) * 7;

                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
            });
        });
    }

    // 10. GSAP & ScrollTrigger Animations
    function initGSAPAnimations() {
        if (typeof gsap === 'undefined') return;

        if (typeof ScrollTrigger !== 'undefined') {
            gsap.registerPlugin(ScrollTrigger);

            if (lenis) {
                lenis.on('scroll', ScrollTrigger.update);
                gsap.ticker.add((time) => {
                    lenis.raf(time * 1000);
                });
                gsap.ticker.lagSmoothing(0);
            }
        }

        // A. Hero Banner Entrance
        gsap.from('.banner-style-one-area h2', {
            opacity: 0,
            y: 50,
            duration: 1.2,
            ease: 'power3.out',
            delay: 0.2
        });

        gsap.from('.banner-style-one-area p', {
            opacity: 0,
            y: 30,
            duration: 1,
            stagger: 0.15,
            ease: 'power2.out',
            delay: 0.5
        });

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

            if (typeof ScrollTrigger !== 'undefined') {
                gsap.from(heading.querySelectorAll('.split-word-inner'), {
                    y: '100%',
                    opacity: 0,
                    duration: 0.8,
                    stagger: 0.03,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: heading,
                        start: 'top 85%',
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

        // F0. PROJECTS - Al-Riz Biriyani Multi-Screen GSAP Scroll Showcase
        function initAlRizShowcaseAnimations() {
            const showcaseSection = document.getElementById('projects-showcase');
            const pinWrapper = document.getElementById('showcasePinWrapper');
            const viewport = document.getElementById('showcaseViewport');
            if (!showcaseSection || !pinWrapper || !viewport || typeof ScrollTrigger === 'undefined') return;

            const SHOWCASE_SCREENS = [
                {
                    counter: '01 / 05',
                    badge: 'Home Layout',
                    title: 'Biryani Brings Back Memories',
                    url: 'alrizbiriyani.com/home',
                    imgSrc: 'assets/img/showcase/alriz-home.jpg',
                    desc: 'Hero dum biriyani showcase, House Specials 5-column visual strip, angled dish gallery, and Signature Platters with quick add & customize actions.'
                },
                {
                    counter: '02 / 05',
                    badge: 'About Layout',
                    title: 'The House of Al-Riz',
                    url: 'alrizbiriyani.com/about',
                    imgSrc: 'assets/img/showcase/alriz-about.jpg',
                    desc: 'Kitchen craft storytelling with dry-roasted spice visuals, batch timings, and Pollachi’s Favourites interactive dish carousel.'
                },
                {
                    counter: '03 / 05',
                    badge: 'Menu Layout',
                    title: 'Our Kitchen Menu — Flavours That Stay With You',
                    url: 'alrizbiriyani.com/menu',
                    imgSrc: 'assets/img/showcase/alriz-menu.jpg',
                    desc: 'Interactive flip menu book preview paired with highlight cards for Chicken Biryani, Tawa Parotta, Crispy Chicken 65, and Clay-Pot Phirni.'
                },
                {
                    counter: '04 / 05',
                    badge: 'Book Orders Layout',
                    title: 'Category-Wise Order Booking',
                    url: 'alrizbiriyani.com/book-orders',
                    imgSrc: 'assets/img/showcase/alriz-orders.jpg',
                    desc: 'Searchable 6-category ordering flow (Biriyani, Parotta & Kothu, 65 Chilly & Chukka, Gravy, Dosa/Idly/Appam, Egg Specials) with live cart.'
                },
                {
                    counter: '05 / 05',
                    badge: 'Contact Layout',
                    title: 'Reach Al-Riz — Party & Bulk Orders',
                    url: 'alrizbiriyani.com/contact',
                    imgSrc: 'assets/img/showcase/alriz-contact.jpg',
                    desc: 'Pollachi location details, direct order helpline, dum batch hours, and instant Party & Bulk Orders inquiry form.'
                }
            ];

            const counterEl = document.getElementById('showcaseCounter');
            const badgeEl = document.getElementById('showcaseBadge');
            const titleEl = document.getElementById('showcaseTitle');
            const descEl = document.getElementById('showcaseDesc');
            const narrativeBox = document.getElementById('showcaseNarrativeBox');
            const urlEl = document.getElementById('showcaseUrl');
            const progressEl = document.getElementById('showcaseProgressFill');
            const browserFrame = document.getElementById('showcaseBrowserFrame');
            const phoneFrame = document.getElementById('showcasePhoneFrame');
            const phoneViewport = document.getElementById('showcasePhoneViewport');

            const slides = Array.from(viewport.querySelectorAll('.showcase-slide'));
            const phoneSlides = phoneViewport ? Array.from(phoneViewport.querySelectorAll('.phone-slide')) : [];
            const tabs = Array.from(showcaseSection.querySelectorAll('.showcase-tab'));
            const bentoCards = Array.from(showcaseSection.querySelectorAll('.showcase-bento-card'));
            const expandBtn = document.getElementById('showcaseExpandBtn');
            const inspectBtns = Array.from(showcaseSection.querySelectorAll('.bento-inspect-btn'));

            // Lightbox elements
            const lightbox = document.getElementById('showcaseLightbox');
            const lightboxImg = document.getElementById('lightboxImg');
            const lightboxTitle = document.getElementById('lightboxTitle');
            const lightboxCounter = document.getElementById('lightboxCounter');
            const lightboxBody = document.getElementById('lightboxBody');
            const lightboxPrev = document.getElementById('lightboxPrev');
            const lightboxNext = document.getElementById('lightboxNext');
            const lightboxClose = document.getElementById('lightboxClose');

            let currentIdx = -1;
            let lightboxIdx = 0;
            let autoPanTween = null;
            let desktopTimeline = null;
            let desktopSegmentProgress = [];
            let refreshTimer = null;

            function getMaxPan(img, container) {
                if (!img || !container) return 0;
                return Math.max(0, img.offsetHeight - container.clientHeight);
            }

            function stopAutoPan() {
                if (autoPanTween) {
                    autoPanTween.kill();
                    autoPanTween = null;
                }
            }

            function syncTextAndControls(idx, animateText = false) {
                if (idx < 0 || idx >= SHOWCASE_SCREENS.length) return;
                if (idx === currentIdx) return;

                currentIdx = idx;
                const data = SHOWCASE_SCREENS[idx];

                if (counterEl) counterEl.textContent = data.counter;
                if (badgeEl) badgeEl.textContent = data.badge;
                if (titleEl) titleEl.textContent = data.title;
                if (descEl) descEl.textContent = data.desc;
                if (urlEl) urlEl.textContent = data.url;

                if (animateText && narrativeBox && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    gsap.fromTo(
                        narrativeBox,
                        { y: 10, opacity: 0.35 },
                        { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out', overwrite: 'auto' }
                    );
                }

                tabs.forEach((tab, i) => {
                    const active = i === idx;
                    tab.classList.toggle('active', active);
                    tab.setAttribute('aria-selected', active ? 'true' : 'false');
                });

                bentoCards.forEach((card, i) => {
                    card.classList.toggle('is-active', i === idx);
                });
            }

            function setShowcaseUI(idx, options = {}) {
                const { animateSlide = false, startAutoPan = false } = options;
                if (idx < 0 || idx >= SHOWCASE_SCREENS.length) return;

                const changed = idx !== currentIdx;
                syncTextAndControls(idx, changed && animateSlide);

                if (changed) {
                    slides.forEach((slide, i) => {
                        const active = i === idx;
                        slide.classList.toggle('is-active', active);
                        if (animateSlide) {
                            if (active) {
                                gsap.fromTo(
                                    slide,
                                    { opacity: 0, clipPath: 'inset(10% 0% 0% 0%)', y: 18, scale: 1.02 },
                                    { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0, scale: 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' }
                                );
                            } else {
                                gsap.to(slide, { opacity: 0, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
                            }
                        } else {
                            gsap.set(slide, { opacity: active ? 1 : 0, clipPath: 'inset(0% 0% 0% 0%)', y: 0, scale: 1 });
                        }
                    });

                    phoneSlides.forEach((pSlide, i) => {
                        const active = i === idx;
                        pSlide.classList.toggle('is-active', active);
                        gsap.set(pSlide, { opacity: active ? 1 : 0 });
                    });
                }

                if (startAutoPan) {
                    stopAutoPan();
                    const activeSlide = slides[idx];
                    const img = activeSlide ? activeSlide.querySelector('.showcase-img') : null;
                    slides.forEach((s, i) => {
                        if (i !== idx) {
                            const otherImg = s.querySelector('.showcase-img');
                            if (otherImg) gsap.set(otherImg, { y: 0, scale: 1 });
                        }
                    });
                    if (img) {
                        gsap.set(img, { y: 0, scale: 1 });
                        const maxPan = getMaxPan(img, viewport);
                        if (maxPan > 32) {
                            autoPanTween = gsap.to(img, {
                                y: -maxPan,
                                duration: Math.min(6, Math.max(2.6, maxPan / 120)),
                                ease: 'sine.inOut',
                                repeat: -1,
                                yoyo: true,
                                delay: 0.35
                            });
                        } else {
                            autoPanTween = gsap.to(img, {
                                scale: 1.07,
                                y: -maxPan,
                                duration: 4.2,
                                ease: 'sine.inOut',
                                repeat: -1,
                                yoyo: true,
                                delay: 0.35
                            });
                        }
                    }
                }
            }

            // Initial UI state
            setShowcaseUI(0, { animateSlide: false, startAutoPan: window.innerWidth < 992 });

            // Recompute ScrollTrigger whenever any showcase image finishes decoding
            showcaseSection.querySelectorAll('img').forEach(img => {
                if (!img.complete) {
                    img.addEventListener('load', () => {
                        clearTimeout(refreshTimer);
                        refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 80);
                    }, { once: true });
                }
            });

            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            if (!reducedMotion) {
                const mmShowcase = gsap.matchMedia();

                // Desktop (>= 992px): Pinned Dual-Device Scrubbed GSAP Timeline across all 5 screens
                mmShowcase.add('(min-width: 992px)', () => {
                    stopAutoPan();
                    desktopSegmentProgress = [];

                    slides.forEach((s, i) => {
                        s.classList.toggle('is-active', i === 0);
                        gsap.set(s, {
                            opacity: i === 0 ? 1 : 0,
                            clipPath: 'inset(0% 0% 0% 0%)',
                            y: 0,
                            scale: 1,
                            zIndex: i === 0 ? 2 : 1
                        });
                        const img = s.querySelector('.showcase-img');
                        if (img) gsap.set(img, { y: 0, scale: 1 });
                    });

                    phoneSlides.forEach((ps, i) => {
                        ps.classList.toggle('is-active', i === 0);
                        gsap.set(ps, { opacity: i === 0 ? 1 : 0, y: 0, scale: 1, zIndex: i === 0 ? 2 : 1 });
                        const pImg = ps.querySelector('.phone-screen-img');
                        if (pImg) gsap.set(pImg, { y: 0, scale: 1 });
                    });

                    const headerReveal = gsap.from('.showcase-header > div', {
                        opacity: 0,
                        y: 32,
                        duration: 0.8,
                        stagger: 0.12,
                        ease: 'power3.out',
                        scrollTrigger: {
                            trigger: showcaseSection,
                            start: 'top 82%',
                            once: true
                        }
                    });

                    currentIdx = -1;
                    syncTextAndControls(0, false);

                    const total = SHOWCASE_SCREENS.length;
                    const transitionDur = 0.36;
                    const panDur = 0.9;

                    desktopTimeline = gsap.timeline();

                    const segmentStarts = [];
                    for (let i = 0; i < total; i++) {
                        const segStart = desktopTimeline.duration();
                        segmentStarts.push(segStart);

                        const slide = slides[i];
                        const img = slide ? slide.querySelector('.showcase-img') : null;
                        const pSlide = phoneSlides[i];
                        const pImg = pSlide ? pSlide.querySelector('.phone-screen-img') : null;

                        if (i > 0 && slide) {
                            const prevSlide = slides[i - 1];
                            const prevPhone = phoneSlides[i - 1];

                            desktopTimeline.set(slide, { zIndex: 3 }, segStart);
                            desktopTimeline.fromTo(
                                slide,
                                { opacity: 0, clipPath: 'inset(14% 0% 0% 0%)', y: 24, scale: 1.03 },
                                { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0, scale: 1, duration: transitionDur, ease: 'power2.out' },
                                segStart
                            );
                            if (prevSlide) {
                                desktopTimeline.to(
                                    prevSlide,
                                    { opacity: 0, scale: 0.96, duration: transitionDur, ease: 'power2.out' },
                                    segStart
                                );
                                desktopTimeline.set(prevSlide, { zIndex: 1 }, segStart + transitionDur);
                            }

                            if (pSlide) {
                                desktopTimeline.set(pSlide, { zIndex: 3 }, segStart);
                                desktopTimeline.fromTo(
                                    pSlide,
                                    { opacity: 0, y: 18, scale: 1.05 },
                                    { opacity: 1, y: 0, scale: 1, duration: transitionDur, ease: 'power2.out' },
                                    segStart
                                );
                            }
                            if (prevPhone) {
                                desktopTimeline.to(
                                    prevPhone,
                                    { opacity: 0, y: -12, duration: transitionDur * 0.85, ease: 'power2.out' },
                                    segStart
                                );
                                desktopTimeline.set(prevPhone, { zIndex: 1 }, segStart + transitionDur);
                            }
                        }

                        const panStart = i === 0 ? segStart : segStart + transitionDur * 0.7;

                        if (img) {
                            desktopTimeline.to(
                                img,
                                {
                                    y: () => -getMaxPan(img, viewport),
                                    scale: () => (getMaxPan(img, viewport) < 40 ? 1.08 : 1),
                                    duration: panDur,
                                    ease: 'none'
                                },
                                panStart
                            );
                        }

                        if (pImg && phoneViewport) {
                            desktopTimeline.to(
                                pImg,
                                {
                                    y: () => -getMaxPan(pImg, phoneViewport),
                                    scale: () => (getMaxPan(pImg, phoneViewport) < 40 ? 1.08 : 1),
                                    duration: panDur,
                                    ease: 'none'
                                },
                                panStart
                            );
                        }

                        // Small breathing pause at the end of each screen
                        desktopTimeline.to({}, { duration: 0.14 });
                    }

                    const totalDur = desktopTimeline.duration() || 1;
                    desktopSegmentProgress = segmentStarts.map((t, i) => ({
                        start: i === 0 ? 0 : Math.min(0.95, t / totalDur),
                        focus: Math.min(0.98, (t + (i === 0 ? 0.15 : transitionDur + 0.08)) / totalDur)
                    }));

                    // Subtle depth parallax on floating phone mockup during the full pin
                    if (phoneFrame) {
                        desktopTimeline.fromTo(
                            phoneFrame,
                            { y: 14, rotateY: -6 },
                            { y: -16, rotateY: 2, duration: totalDur, ease: 'none' },
                            0
                        );
                    }

                    ScrollTrigger.create({
                        animation: desktopTimeline,
                        trigger: pinWrapper,
                        start: 'top top+=74',
                        end: '+=3000',
                        pin: true,
                        pinSpacing: true,
                        scrub: 0.85,
                        anticipatePin: 1,
                        invalidateOnRefresh: true,
                        onUpdate: (self) => {
                            const p = Math.max(0, Math.min(0.9999, self.progress));
                            if (progressEl) {
                                progressEl.style.width = `${12 + p * 88}%`;
                            }
                            let activeIdx = 0;
                            for (let i = desktopSegmentProgress.length - 1; i >= 0; i--) {
                                if (p >= desktopSegmentProgress[i].start) {
                                    activeIdx = i;
                                    break;
                                }
                            }
                            syncTextAndControls(activeIdx, true);
                            slides.forEach((s, i) => s.classList.toggle('is-active', i === activeIdx));
                            phoneSlides.forEach((ps, i) => ps.classList.toggle('is-active', i === activeIdx));
                        }
                    });

                    // Bento 5-Card Grid Staggered 3D Entrance + Scroll-Pan
                    const bentoEntrance = gsap.from(bentoCards, {
                        opacity: 0,
                        y: 44,
                        rotateX: 8,
                        scale: 0.95,
                        duration: 0.8,
                        stagger: 0.09,
                        ease: 'power3.out',
                        scrollTrigger: {
                            trigger: '#showcaseBentoGrid',
                            start: 'top 85%',
                            once: true
                        }
                    });

                    const bentoPans = [];
                    bentoCards.forEach(card => {
                        const thumb = card.querySelector('.bento-thumb');
                        const img = card.querySelector('.bento-thumb img');
                        if (thumb && img) {
                            const panTween = gsap.fromTo(
                                img,
                                { y: 0, scale: 1 },
                                {
                                    y: () => -getMaxPan(img, thumb) * 0.65,
                                    scale: () => (getMaxPan(img, thumb) < 25 ? 1.06 : 1),
                                    ease: 'none',
                                    scrollTrigger: {
                                        trigger: '#showcaseBentoGrid',
                                        start: 'top bottom',
                                        end: 'bottom top',
                                        scrub: 0.8,
                                        invalidateOnRefresh: true
                                    }
                                }
                            );
                            bentoPans.push(panTween);
                        }
                    });

                    return () => {
                        headerReveal.kill();
                        if (desktopTimeline) {
                            if (desktopTimeline.scrollTrigger) desktopTimeline.scrollTrigger.kill();
                            desktopTimeline.kill();
                            desktopTimeline = null;
                        }
                        bentoEntrance.kill();
                        bentoPans.forEach(t => {
                            if (t.scrollTrigger) t.scrollTrigger.kill();
                            t.kill();
                        });
                        if (phoneFrame) gsap.set(phoneFrame, { clearProps: 'transform' });
                        if (browserFrame) gsap.set(browserFrame, { clearProps: 'transform' });
                        slides.forEach(s => {
                            gsap.set(s, { clearProps: 'transform,opacity,clipPath,zIndex' });
                            const img = s.querySelector('.showcase-img');
                            if (img) gsap.set(img, { clearProps: 'transform' });
                        });
                        phoneSlides.forEach(ps => {
                            gsap.set(ps, { clearProps: 'transform,opacity,zIndex' });
                            const pImg = ps.querySelector('.phone-screen-img');
                            if (pImg) gsap.set(pImg, { clearProps: 'transform' });
                        });
                        bentoCards.forEach(c => {
                            gsap.set(c, { clearProps: 'transform,opacity' });
                            const img = c.querySelector('.bento-thumb img');
                            if (img) gsap.set(img, { clearProps: 'transform' });
                        });
                    };
                });

                // Tablet & Mobile (< 992px): Responsive GSAP Card Reveal + Scrubbed Inner Pan + Scroll-Synced Progress
                mmShowcase.add('(max-width: 991px)', () => {
                    const activeStartIdx = Math.max(0, currentIdx);
                    if (progressEl) {
                        progressEl.style.width = `${((activeStartIdx + 1) / SHOWCASE_SCREENS.length) * 100}%`;
                    }
                    setShowcaseUI(activeStartIdx, { animateSlide: false, startAutoPan: true });

                    const mobileTweens = [];
                    const mobileHeader = gsap.from('.showcase-header > div', {
                        opacity: 0,
                        y: 24,
                        duration: 0.65,
                        stagger: 0.1,
                        ease: 'power2.out',
                        scrollTrigger: {
                            trigger: showcaseSection,
                            start: 'top 86%',
                            once: true
                        }
                    });
                    mobileTweens.push(mobileHeader);

                    bentoCards.forEach((card, idx) => {
                        const reveal = gsap.from(card, {
                            opacity: 0,
                            y: 34,
                            scale: 0.96,
                            duration: 0.65,
                            delay: (idx % 2) * 0.08,
                            ease: 'power2.out',
                            scrollTrigger: {
                                trigger: card,
                                start: 'top 88%',
                                once: true
                            }
                        });
                        mobileTweens.push(reveal);

                        const thumb = card.querySelector('.bento-thumb');
                        const img = card.querySelector('.bento-thumb img');
                        if (thumb && img) {
                            const pan = gsap.fromTo(
                                img,
                                { y: 0, scale: 1 },
                                {
                                    y: () => -getMaxPan(img, thumb) * 0.72,
                                    scale: () => (getMaxPan(img, thumb) < 25 ? 1.07 : 1),
                                    ease: 'none',
                                    scrollTrigger: {
                                        trigger: card,
                                        start: 'top bottom',
                                        end: 'bottom top',
                                        scrub: 0.65,
                                        invalidateOnRefresh: true
                                    }
                                }
                            );
                            mobileTweens.push(pan);
                        }

                        const syncTrigger = ScrollTrigger.create({
                            trigger: card,
                            start: 'top 62%',
                            end: 'bottom 38%',
                            onEnter: () => {
                                if (progressEl) {
                                    progressEl.style.width = `${((idx + 1) / SHOWCASE_SCREENS.length) * 100}%`;
                                }
                                setShowcaseUI(idx, { animateSlide: true, startAutoPan: true });
                            },
                            onEnterBack: () => {
                                if (progressEl) {
                                    progressEl.style.width = `${((idx + 1) / SHOWCASE_SCREENS.length) * 100}%`;
                                }
                                setShowcaseUI(idx, { animateSlide: true, startAutoPan: true });
                            }
                        });
                        mobileTweens.push(syncTrigger);
                    });

                    return () => {
                        stopAutoPan();
                        mobileTweens.forEach(item => {
                            if (item.scrollTrigger) item.scrollTrigger.kill();
                            item.kill();
                        });
                        bentoCards.forEach(c => {
                            gsap.set(c, { clearProps: 'transform,opacity' });
                            const img = c.querySelector('.bento-thumb img');
                            if (img) gsap.set(img, { clearProps: 'transform' });
                        });
                    };
                });
            }

            // Click handlers for Tabs & Bento Cards
            function handleScreenSelect(idx) {
                if (window.innerWidth >= 992 && desktopTimeline && desktopTimeline.scrollTrigger) {
                    const st = desktopTimeline.scrollTrigger;
                    const seg = desktopSegmentProgress[idx] || { focus: idx / SHOWCASE_SCREENS.length };
                    const targetScroll = st.start + (st.end - st.start) * seg.focus;
                    if (lenis) {
                        lenis.scrollTo(targetScroll, { duration: 1.0 });
                    } else {
                        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
                    }
                } else {
                    if (progressEl) {
                        progressEl.style.width = `${((idx + 1) / SHOWCASE_SCREENS.length) * 100}%`;
                    }
                    setShowcaseUI(idx, { animateSlide: !reducedMotion, startAutoPan: !reducedMotion });
                    if (lenis) {
                        lenis.scrollTo(pinWrapper, { offset: -75, duration: 0.8 });
                    } else {
                        pinWrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            }

            tabs.forEach((tab, idx) => {
                tab.addEventListener('click', () => handleScreenSelect(idx));
            });

            bentoCards.forEach((card, idx) => {
                card.addEventListener('click', () => handleScreenSelect(idx));
            });

            // Lightbox Full-Layout Inspector Controls
            function renderLightbox(idx) {
                lightboxIdx = (idx + SHOWCASE_SCREENS.length) % SHOWCASE_SCREENS.length;
                const data = SHOWCASE_SCREENS[lightboxIdx];
                if (lightboxImg) {
                    lightboxImg.src = data.imgSrc;
                    lightboxImg.alt = data.title;
                }
                if (lightboxTitle) lightboxTitle.textContent = `${data.badge} — ${data.title}`;
                if (lightboxCounter) lightboxCounter.textContent = data.counter;
                if (lightboxBody) lightboxBody.scrollTop = 0;
            }

            let lastLightboxTrigger = null;

            function openLightbox(idx) {
                if (!lightbox) return;
                lastLightboxTrigger = document.activeElement;
                renderLightbox(typeof idx === 'number' ? idx : Math.max(0, currentIdx));
                lightbox.classList.add('active');
                lightbox.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
                if (lenis) lenis.stop();
                if (lightboxClose && typeof lightboxClose.focus === 'function') lightboxClose.focus();
            }

            function closeLightbox() {
                if (!lightbox || !lightbox.classList.contains('active')) return;
                lightbox.classList.remove('active');
                lightbox.setAttribute('aria-hidden', 'true');
                document.body.style.overflow = '';
                if (lenis) lenis.start();
                if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
                    lastLightboxTrigger.focus();
                }
            }

            if (expandBtn) {
                expandBtn.addEventListener('click', () => openLightbox(Math.max(0, currentIdx)));
            }

            inspectBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const idx = parseInt(btn.getAttribute('data-inspect'), 10);
                    openLightbox(isNaN(idx) ? 0 : idx);
                });
            });

            if (lightboxPrev) lightboxPrev.addEventListener('click', () => renderLightbox(lightboxIdx - 1));
            if (lightboxNext) lightboxNext.addEventListener('click', () => renderLightbox(lightboxIdx + 1));
            if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
            if (lightbox) {
                lightbox.addEventListener('click', (e) => {
                    if (e.target === lightbox) closeLightbox();
                });
            }

            document.addEventListener('keydown', (e) => {
                if (!lightbox || !lightbox.classList.contains('active')) return;
                if (e.key === 'Escape') closeLightbox();
                else if (e.key === 'ArrowLeft') renderLightbox(lightboxIdx - 1);
                else if (e.key === 'ArrowRight') renderLightbox(lightboxIdx + 1);
            });
        }

        initAlRizShowcaseAnimations();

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
                    return Math.min(180, Math.max(90, (cardsH - headingH) * 0.12));
                };

                const tween = gsap.to(stickyHeading, {
                    y: () => getMaxTravel(),
                    ease: "none",
                    scrollTrigger: {
                        trigger: projectWrapper,
                        start: "top top+=80",
                        end: "top+=450 top",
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
                    return Math.min(110, Math.max(60, (cardsH - stickyHeading.offsetHeight) * 0.08));
                };

                const tween = gsap.to(stickyHeading, {
                    y: () => getMaxTravelMobile(),
                    ease: "none",
                    scrollTrigger: {
                        trigger: projectWrapper,
                        start: "top top+=70",
                        end: "top+=350 top",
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

        // G. Sticky Stacking Project Cards (Cards stay pinned while following cards slide over them)
        let projectStackTweens = [];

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

            const allCards = Array.from(document.querySelectorAll('.project-item'));
            gsap.set(allCards, { clearProps: 'transform,filter,opacity' });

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

            if (
                typeof ScrollTrigger === 'undefined' ||
                window.innerHeight <= 540 ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ) {
                return;
            }

            rows.forEach((rowCards, rIdx) => {
                if (rIdx >= rows.length - 1) return;
                const nextRowTrigger = rows[rIdx + 1][0];
                const nextStackTop = cfg.baseTop + Math.min(rIdx + 1, cfg.maxOffsetSteps) * cfg.stepTop;

                const tween = gsap.fromTo(
                    rowCards,
                    { scale: 1, filter: 'brightness(1)' },
                    {
                        scale: cfg.minScale,
                        filter: 'brightness(0.65)',
                        ease: 'none',
                        scrollTrigger: {
                            trigger: nextRowTrigger,
                            start: 'top 72%',
                            end: () => 'top ' + (nextStackTop + 12) + 'px',
                            scrub: 0.45,
                            invalidateOnRefresh: true
                        }
                    }
                );
                projectStackTweens.push(tween);
            });
        }

        window.rebuildProjectStackCards = rebuildProjectStackCards;
        rebuildProjectStackCards();

        let lastStackMode = window.innerWidth >= 992 ? 'desktop' : (window.innerWidth >= 768 ? 'tablet' : 'mobile');
        let stackResizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(stackResizeTimer);
            stackResizeTimer = setTimeout(() => {
                const currentMode = window.innerWidth >= 992 ? 'desktop' : (window.innerWidth >= 768 ? 'tablet' : 'mobile');
                if (currentMode !== lastStackMode || window.innerHeight <= 540) {
                    lastStackMode = currentMode;
                    rebuildProjectStackCards();
                }
                if (typeof ScrollTrigger !== 'undefined') {
                    ScrollTrigger.refresh();
                }
            }, 150);
        });

        // H. Services & Project Cards Stagger
        const serviceItems = document.querySelectorAll('.services-style-one-item');
        if (serviceItems.length > 0 && typeof ScrollTrigger !== 'undefined') {
            gsap.from(serviceItems, {
                opacity: 0,
                y: 40,
                duration: 0.9,
                stagger: 0.15,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: '.services-style-one-items',
                    start: 'top 85%',
                    once: true
                }
            });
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
                    ScrollTrigger.refresh();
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
                        btn.setAttribute('title', 'Copied to clipboard!');
                        const textSpan = btn.querySelector('.btn-copy-text');
                        if (textSpan) {
                            btn.innerHTML = hasIcon
                                ? '<i class="fas fa-check"></i> <span class="btn-copy-text">Copied!</span>'
                                : '<span class="btn-copy-text">Copied!</span>';
                        } else {
                            btn.innerHTML = '<i class="fas fa-check"></i>';
                        }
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

    initToolsPhysicsPlayground();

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
            const company = companyInput ? companyInput.value.trim() : '';
            const topic = topicInput ? topicInput.value : 'Frontend Developer (React.js)';
            const workMode = workModeInput ? workModeInput.value : 'Remote';
            const interviewSlot = slotInput ? slotInput.value.trim() : '';
            const message = messageInput ? messageInput.value.trim() : '';
            const website = websiteInput ? websiteInput.value : '';

            if (!name || !senderEmail || !company || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
                if (contactStatus) {
                    contactStatus.textContent = 'Please enter your name, work email, company name, and interview details.';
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
