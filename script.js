/* Sandy Kurnia Ramadhan: portfolio behaviour.
   No dependencies. Everything degrades to a working page without JS. */

(function () {
    'use strict';

    /* ---------------------------------------------------------- nav menu -- */

    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('nav');

    function closeNav() {
        if (!toggle || !nav) return;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Buka menu');
        nav.classList.remove('is-open');
        document.documentElement.classList.remove('nav-open');
    }

    function openNav() {
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', 'Tutup menu');
        nav.classList.add('is-open');
        document.documentElement.classList.add('nav-open');
    }

    if (toggle && nav) {
        toggle.addEventListener('click', function () {
            if (toggle.getAttribute('aria-expanded') === 'true') closeNav();
            else openNav();
        });

        nav.addEventListener('click', function (e) {
            if (e.target.closest('a')) closeNav();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeNav();
        });

        document.addEventListener('click', function (e) {
            if (!nav.classList.contains('is-open')) return;
            if (nav.contains(e.target) || toggle.contains(e.target)) return;
            closeNav();
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 780) closeNav();
        });
    }

    /* --------------------------------------------------------- scrollspy -- */

    var links = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
    var targets = links
        .map(function (link) {
            return document.getElementById(link.getAttribute('data-nav'));
        })
        .filter(Boolean);

    if ('IntersectionObserver' in window && targets.length) {
        var visible = Object.create(null);

        var spy = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    visible[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
                });

                var bestId = null;
                var bestRatio = 0;
                Object.keys(visible).forEach(function (id) {
                    if (visible[id] > bestRatio) {
                        bestRatio = visible[id];
                        bestId = id;
                    }
                });

                links.forEach(function (link) {
                    var on = bestId && link.getAttribute('data-nav') === bestId;
                    link.classList.toggle('is-current', !!on);
                    if (on) link.setAttribute('aria-current', 'true');
                    else link.removeAttribute('aria-current');
                });
            },
            { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] }
        );

        targets.forEach(function (t) {
            spy.observe(t);
        });
    }

    /* --------------------------------------------------------- scroll-in -- */

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Tagged in JS, so with scripting off nothing is ever hidden. */
    var revealGroups = [
        ['.section__head'],
        ['.filters'],
        ['.ledger .entry'],
        ['.awards .award'],
        ['.certs .cert'],
        ['.timeline .timeline__row'],
        ['.orgs'],
        ['.skills .skills__row'],
        ['.contact__side', '.form'],
        ['.spec-table tr'],
        ['.case__shot', '.case__block', '.case__facts']
    ];

    var revealSet = [];

    revealGroups.forEach(function (group) {
        group.forEach(function (selector) {
            Array.prototype.slice.call(document.querySelectorAll(selector)).forEach(function (el, i) {
                el.classList.add('reveal');
                el.style.setProperty('--i', Math.min(i, 6));
                revealSet.push(el);
            });
        });
    });

    if ('IntersectionObserver' in window && revealSet.length) {
        var revealer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-in');
                    revealer.unobserve(entry.target);
                });
            },
            { rootMargin: '0px 0px -12% 0px', threshold: 0 }
        );

        revealSet.forEach(function (el) {
            revealer.observe(el);
        });
    } else {
        revealSet.forEach(function (el) {
            el.classList.add('is-in');
        });
    }

    /* ------------------------------------------------------------ tilt -- */

    var tiltBox = document.querySelector('.plate');

    if (tiltBox && !reduced && window.matchMedia('(hover: hover)').matches) {
        var frame = 0;

        tiltBox.addEventListener('pointermove', function (e) {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(function () {
                var r = tiltBox.getBoundingClientRect();
                var x = (e.clientX - r.left) / r.width - 0.5;
                var y = (e.clientY - r.top) / r.height - 0.5;
                tiltBox.classList.add('is-tilting');
                tiltBox.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
                tiltBox.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
                tiltBox.style.setProperty('--rz', '18px');
                tiltBox.style.setProperty('--gx', (50 + x * 100).toFixed(2) + '%');
                tiltBox.style.setProperty('--gy', (50 + y * 100).toFixed(2) + '%');
            });
        });

        tiltBox.addEventListener('pointerleave', function () {
            cancelAnimationFrame(frame);
            tiltBox.classList.remove('is-tilting');
            tiltBox.style.setProperty('--ry', '0deg');
            tiltBox.style.setProperty('--rx', '0deg');
            tiltBox.style.setProperty('--rz', '0px');
        });
    }

    /* ------------------------------------------------------------ filter -- */

    var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
    var entries = Array.prototype.slice.call(document.querySelectorAll('.entry'));
    var status = document.getElementById('filterStatus');

    var labels = {
        semua: 'Semua',
        web: 'Web',
        mobile: 'Mobile',
        desktop: 'Desktop',
        eksperimen: 'Eksperimen'
    };

    // FLIP: baris yang tersisa bergerak dari posisi lama ke posisi baru,
    // supaya perpindahannya terbaca, bukan cuma muncul hilang.
    var FILTER_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
    var filterToken = 0;

    function canAnimate(el) {
        return !reduced && typeof el.animate === 'function';
    }

    function applyFilter(key, instant) {
        var match = function (entry) {
            return key === 'semua' || entry.getAttribute('data-kind') === key;
        };

        var toHide = [], toShow = [], toKeep = [], shown = 0;
        entries.forEach(function (entry) {
            var ok = match(entry);
            if (ok) shown += 1;
            if (entry.hidden && ok) toShow.push(entry);
            else if (!entry.hidden && !ok) toHide.push(entry);
            else if (!entry.hidden && ok) toKeep.push(entry);
        });

        if (instant || !canAnimate(entries[0]) || (!toHide.length && !toShow.length)) {
            entries.forEach(function (entry) { entry.hidden = !match(entry); });
            return shown;
        }

        var token = ++filterToken;
        var before = new Map();
        toKeep.forEach(function (entry) {
            before.set(entry, entry.getBoundingClientRect());
        });

        // Jangan pernah bergantung pada janji animasi saja. Kalau tab berpindah
        // latar, animasi membeku dan baris yang harusnya hilang tidak pernah
        // disembunyikan. Timer ini menjamin keadaan akhir tetap tercapai.
        var sudah = false;

        function terapkan() {
            if (sudah || token !== filterToken) return;
            sudah = true;

            toHide.forEach(function (entry) {
                entry.getAnimations().forEach(function (a) { a.cancel(); });
                entry.hidden = true;
            });
            toShow.forEach(function (entry) {
                entry.getAnimations().forEach(function (a) { a.cancel(); });
                entry.hidden = false;
            });

            // FLIP: baris yang tetap bergerak dari posisi lama ke posisi baru
            toKeep.forEach(function (entry) {
                var b = before.get(entry);
                var a = entry.getBoundingClientRect();
                var dx = b.left - a.left, dy = b.top - a.top;
                if (!dx && !dy) return;
                entry.animate(
                    [{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'translate(0, 0)' }],
                    { duration: 460, easing: FILTER_EASE }
                );
            });

            // baris yang baru masuk: stagger singkat
            toShow.forEach(function (entry, i) {
                entry.animate(
                    [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
                    { duration: 420, delay: i * 55, easing: FILTER_EASE, fill: 'backwards' }
                );
            });
        }

        if (toHide.length) {
            var keluar = toHide.map(function (entry) {
                return entry.animate(
                    [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-10px)' }],
                    { duration: 200, easing: 'ease-in', fill: 'forwards' }
                ).finished.catch(function () {});
            });
            Promise.all(keluar).then(terapkan);
        }

        // batas waktu: sedikit lebih lama dari animasi keluar
        setTimeout(terapkan, toHide.length ? 240 : 0);

        return shown;
    }

    if (chips.length && entries.length) {
        chips.forEach(function (chip) {
            chip.addEventListener('click', function () {
                var key = chip.getAttribute('data-filter');

                chips.forEach(function (c) {
                    var on = c === chip;
                    c.classList.toggle('is-on', on);
                    c.setAttribute('aria-pressed', on ? 'true' : 'false');
                });

                var shown = applyFilter(key, false);

                if (status) {
                    status.textContent =
                        shown === 0
                            ? 'Belum ada proyek di kategori ini.'
                            : 'Menampilkan ' + shown + ' proyek ' + (labels[key] || key).toLowerCase() + '.';
                }
            });
        });
    }

    /* -------------------------------------------------------------- form -- */

    var form = document.getElementById('contactForm');
    var sendBtn = document.getElementById('sendBtn');
    var formStatus = document.getElementById('formStatus');

    if (form) {
        var rules = [
            {
                id: 'nama',
                err: 'err-nama',
                test: function (v) {
                    return v.trim().length >= 2;
                },
                message: 'Tulis nama Anda, minimal 2 karakter.'
            },
            {
                id: 'surel',
                err: 'err-surel',
                test: function (v) {
                    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
                },
                message: 'Alamat email belum benar. Contoh: nama@domain.com'
            },
            {
                id: 'subjek',
                err: 'err-subjek',
                test: function (v) {
                    return v.trim().length >= 3;
                },
                message: 'Tulis subjek singkat, minimal 3 karakter.'
            },
            {
                id: 'pesan',
                err: 'err-pesan',
                test: function (v) {
                    return v.trim().length >= 10;
                },
                message: 'Pesan terlalu pendek. Minimal 10 karakter.'
            }
        ];

        function setError(rule, show) {
            var input = document.getElementById(rule.id);
            var box = document.getElementById(rule.err);
            var field = input.closest('.field');

            field.classList.toggle('is-invalid', show);
            input.setAttribute('aria-invalid', show ? 'true' : 'false');

            if (!box) return;
            box.hidden = !show;
            box.textContent = show ? rule.message : '';
        }

        function validate() {
            var firstBad = null;

            rules.forEach(function (rule) {
                var input = document.getElementById(rule.id);
                var ok = rule.test(input.value);
                setError(rule, !ok);
                if (!ok && !firstBad) firstBad = input;
            });

            if (firstBad) {
                firstBad.focus();
                return false;
            }
            return true;
        }

        rules.forEach(function (rule) {
            var input = document.getElementById(rule.id);
            if (!input) return;
            input.addEventListener('blur', function () {
                if (input.value.trim() === '') return;
                setError(rule, !rule.test(input.value));
            });
            input.addEventListener('input', function () {
                var field = input.closest('.field');
                if (!field.classList.contains('is-invalid')) return;
                setError(rule, !rule.test(input.value));
            });
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();

            if (formStatus) {
                formStatus.textContent = '';
                formStatus.className = 'form__status mono';
            }

            if (!validate()) {
                if (formStatus) {
                    formStatus.textContent = 'Ada kolom yang perlu diperbaiki sebelum dikirim.';
                    formStatus.className = 'form__status mono is-err';
                }
                return;
            }

            if (sendBtn) {
                sendBtn.setAttribute('aria-busy', 'true');
                sendBtn.disabled = true;
            }
            if (formStatus) formStatus.textContent = 'Mengirim…';

            fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            })
                .then(function (response) {
                    if (response.ok) {
                        form.reset();
                        if (formStatus) {
                            formStatus.textContent =
                                'Terkirim. Terima kasih. Saya balas ke email yang Anda tulis.';
                            formStatus.className = 'form__status mono is-ok';
                        }
                    } else {
                        return response.json().then(function (data) {
                            var detail =
                                data && data.errors
                                    ? data.errors
                                        .map(function (err) {
                                            return err.message;
                                        })
                                        .join(' ')
                                    : '';
                            throw new Error(detail || 'server');
                        });
                    }
                })
                .catch(function () {
                    if (formStatus) {
                        formStatus.textContent =
                            'Gagal terkirim. Periksa koneksi Anda, atau email langsung ke sandybkng@gmail.com.';
                        formStatus.className = 'form__status mono is-err';
                    }
                })
                .then(function () {
                    if (sendBtn) {
                        sendBtn.removeAttribute('aria-busy');
                        sendBtn.disabled = false;
                    }
                });
        });
    }

    /* --------------------------------------------------------- salin + toast -- */

    var toastEl = document.getElementById('toast');
    var toastTimer = 0;

    function toast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.hidden = false;
        requestAnimationFrame(function () { toastEl.classList.add('is-on'); });
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toastEl.classList.remove('is-on');
            setTimeout(function () { toastEl.hidden = true; }, 320);
        }, 2200);
    }

    function copyText(text, done) {
        var fallback = function () {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.top = '-1000px';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); done(); } catch (e) { /* diam */ }
            document.body.removeChild(ta);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, fallback);
        } else {
            fallback();
        }
    }

    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var value = btn.getAttribute('data-copy');
            var label = btn.querySelector('.copy__label');
            copyText(value, function () {
                toast('Email disalin ke papan klip.');
                if (label) {
                    label.textContent = 'Tersalin';
                    btn.classList.add('is-done');
                    setTimeout(function () {
                        label.textContent = 'Salin';
                        btn.classList.remove('is-done');
                    }, 2000);
                }
            });
        });
    });

    /* ------------------------------------------------------ garis progres -- */

    var bar = document.getElementById('progressBar');

    if (bar) {
        var barRaf = 0;
        var paintBar = function () {
            barRaf = 0;
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
            bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
        };
        var askBar = function () { if (!barRaf) barRaf = requestAnimationFrame(paintBar); };

        window.addEventListener('scroll', askBar, { passive: true });
        window.addEventListener('resize', askBar);
        window.addEventListener('load', askBar);
        paintBar();
    }

    /* ------------------------------------------------------- jam setempat -- */

    var jam = document.getElementById('jamWib');

    if (jam && 'Intl' in window) {
        var formatter = new Intl.DateTimeFormat('id-ID', {
            timeZone: 'Asia/Jakarta',
            hourCycle: 'h23',
            hour: '2-digit',
            minute: '2-digit'
        });

        var tickJam = function () {
            var now = new Date();
            jam.textContent = formatter.format(now);
            jam.setAttribute('datetime', now.toISOString());
        };

        tickJam();
        setInterval(tickJam, 15000);
    }

    /* --------------------------------------------------- command palette -- */

    (function palette() {
        var root = document.getElementById('cmdk');
        if (!root) return;

        var input = document.getElementById('cmdkInput');
        var list = document.getElementById('cmdkList');
        var empty = document.getElementById('cmdkEmpty');
        var openBtn = document.getElementById('cmdkOpen');
        var closeBtn = document.getElementById('cmdkClose');
        var keyHint = document.getElementById('cmdkKey');
        if (!input || !list) return;

        var cv = 'dist/CV_Sandy_Kurnia_Ramadhan.pdf';

        function goto(hash) {
            if (reduced) {
                var t = document.querySelector(hash);
                if (t) t.scrollIntoView();
            } else {
                location.hash = hash;
            }
        }

        var items = [
            { group: 'Bagian', label: 'Karya', note: '6 proyek', run: function () { goto('#karya'); } },
            { group: 'Bagian', label: 'Penghargaan', note: 'CTF dan IDCloudCamp', run: function () { goto('#penghargaan'); } },
            { group: 'Bagian', label: 'Rekam jejak', note: '2023 sampai 2027', run: function () { goto('#rekam-jejak'); } },
            { group: 'Bagian', label: 'Kemampuan', note: 'Bahasa dan alat', run: function () { goto('#kemampuan'); } },
            { group: 'Bagian', label: 'Kontak', note: 'Formulir dan email', run: function () { goto('#kontak'); } },

            { group: 'Proyek', label: 'Finlock', note: 'Laravel, pencatatan keuangan', run: function () { location.href = 'work/finlock.html'; } },
            { group: 'Proyek', label: 'Zona Bakat', note: 'Kotlin, kursus daring', run: function () { location.href = 'work/zona-bakat.html'; } },
            { group: 'Proyek', label: 'Batik Sawit Nusantara', note: 'HTML CSS, profil rumah batik', run: function () { location.href = 'work/batik-sawit-nusantara.html'; } },
            { group: 'Proyek', label: 'Sumatera Career Center', note: 'Java, papan lowongan', run: function () { location.href = 'work/sumatera-career-center.html'; } },
            { group: 'Proyek', label: 'Widjaya Hotel', note: 'PHP, reservasi hotel', run: function () { location.href = 'work/widjaya-hotel.html'; } },
            { group: 'Proyek', label: 'Bunga di Malam Hari', note: 'Animasi CSS murni', run: function () { location.href = 'work/flowers.html'; } },

            { group: 'Aksi', label: 'Unduh CV', note: 'PDF, 2 halaman', run: function () { window.location.assign(cv); } },
            { group: 'Aksi', label: 'Salin email', note: 'sandybkng@gmail.com', run: function () { copyText('sandybkng@gmail.com', function () { toast('Email disalin ke papan klip.'); }); } },
            { group: 'Aksi', label: 'Kirim pesan', note: 'Buka formulir kontak', run: function () { goto('#kontak'); setTimeout(function () { var f = document.getElementById('nama'); if (f) f.focus(); }, 700); } },
            { group: 'Aksi', label: 'Buka GitHub', note: 'github.com/SANDYKURNIIA', run: function () { window.open('https://github.com/SANDYKURNIIA', '_blank', 'noopener'); } }
        ];

        var active = 0;
        var view = [];
        var lastFocus = null;

        if (/Mac|iPhone|iPad/i.test(navigator.platform || '')) {
            if (keyHint) keyHint.textContent = '⌘ K';
        }

        function render(query) {
            var q = (query || '').trim().toLowerCase();

            view = items.filter(function (item) {
                if (!q) return true;
                return (item.label + ' ' + item.note + ' ' + item.group).toLowerCase().indexOf(q) !== -1;
            });

            active = 0;
            list.innerHTML = '';

            if (empty) empty.hidden = view.length !== 0;

            var lastGroup = null;
            view.forEach(function (item, i) {
                if (item.group !== lastGroup) {
                    lastGroup = item.group;
                    var head = document.createElement('li');
                    head.className = 'cmdk__group mono';
                    head.setAttribute('role', 'presentation');
                    head.textContent = item.group;
                    list.appendChild(head);
                }

                var li = document.createElement('li');
                li.className = 'cmdk__item';
                li.id = 'cmdk-opt-' + i;
                li.setAttribute('role', 'option');
                li.setAttribute('aria-selected', i === 0 ? 'true' : 'false');

                var title = document.createElement('span');
                title.className = 'cmdk__item-label';
                title.textContent = item.label;

                var note = document.createElement('span');
                note.className = 'cmdk__item-note mono';
                note.textContent = item.note;

                li.appendChild(title);
                li.appendChild(note);
                li.addEventListener('mouseenter', function () { setActive(i); });
                li.addEventListener('click', function () { run(i); });
                list.appendChild(li);
            });

            paint();
        }

        function paint() {
            var nodes = list.querySelectorAll('.cmdk__item');
            nodes.forEach(function (node, i) {
                var on = i === active;
                node.classList.toggle('is-active', on);
                node.setAttribute('aria-selected', on ? 'true' : 'false');
                if (on) {
                    node.scrollIntoView({ block: 'nearest' });
                    input.setAttribute('aria-activedescendant', node.id);
                }
            });
            if (!view.length) input.removeAttribute('aria-activedescendant');
        }

        function setActive(i) {
            if (!view.length) return;
            active = (i + view.length) % view.length;
            paint();
        }

        function run(i) {
            var item = view[i];
            if (!item) return;
            close();
            item.run();
        }

        function open() {
            if (!root.hidden) return;
            lastFocus = document.activeElement;
            root.hidden = false;
            document.documentElement.classList.add('cmdk-open');
            input.value = '';
            render('');
            input.focus();
        }

        function close() {
            if (root.hidden) return;
            root.hidden = true;
            document.documentElement.classList.remove('cmdk-open');
            input.removeAttribute('aria-activedescendant');
            if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
        }

        input.addEventListener('input', function () { render(input.value); });

        input.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
            else if (e.key === 'Enter') { e.preventDefault(); run(active); }
            else if (e.key === 'Escape') { e.preventDefault(); close(); }
            else if (e.key === 'Tab') {
                // jebak fokus di dalam dialog
                e.preventDefault();
                var focusables = [input, closeBtn].filter(Boolean);
                var i = focusables.indexOf(document.activeElement);
                var next = focusables[(i + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length];
                if (next) next.focus();
            }
        });

        document.addEventListener('keydown', function (e) {
            var k = (e.key || '').toLowerCase();
            if ((e.ctrlKey || e.metaKey) && k === 'k') {
                e.preventDefault();
                if (root.hidden) open(); else close();
            }
        });

        if (openBtn) openBtn.addEventListener('click', open);
        if (closeBtn) closeBtn.addEventListener('click', close);

        root.addEventListener('click', function (e) {
            if (e.target === root) close();
        });

        // sentuh: jangan biarkan klik di luar ikut menutup saat panel sedang dibuka
        root.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') close();
        });
    })();

    /* ------------------------------------------------------ dekode judul -- */

    // Judul didekode sekali saat halaman dibuka, tidak pernah berulang.
    // Alasannya: tesis situs ini membangun lalu membongkar, dan teks yang
    // resolve dari kekacauan menyampaikan itu tanpa satu pun kata tambahan.
    //
    // Lebar diukur sebelum diganggu dan dikunci selama animasi, supaya
    // pergantian glyph tidak menggeser paragraf di bawahnya (CLS).
    (function decodeJudul() {
        if (reduced) return;

        // Di layar HP judul dilewati. Alasannya bukan selera: judul adalah
        // elemen terbesar yang pertama terlihat, dan menggantinya dengan
        // huruf acak membuat halaman terbaca rusak kalau animasinya belum
        // selesai saat pembaca mulai memindai. Di layar kecil, teks langsung
        // tampil; di layar lebar, animasinya punya ruang untuk terbaca.
        if (window.matchMedia('(max-width: 780px)').matches) return;
        if (window.matchMedia('print').matches) return;

        var h1 = document.getElementById('judul');
        if (!h1) return;

        var spans = Array.prototype.slice.call(h1.querySelectorAll('.line > span'));
        if (!spans.length) return;

        var asli = spans.map(function (span) { return span.textContent; });

        // Mencetak di tengah animasi akan menghasilkan huruf acak di kertas.
        // Sebelum dialog cetak dibuka, semua baris dipaksa ke teks akhirnya.
        function selesaikanSemua() {
            spans.forEach(function (span, i) {
                span.textContent = asli[i];
                span.style.minWidth = '';
            });
            selesai = spans.length;
        }

        window.addEventListener('beforeprint', selesaikanSemua);

        // nama yang dibaca pembaca layar harus teks akhir, bukan glyph acak
        h1.setAttribute('aria-label', asli.join(' ').replace(/\s+/g, ' '));

        // kunci lebar tiap baris pada ukuran teks akhirnya
        var lebar = spans.map(function (span) {
            var w = span.getBoundingClientRect().width;
            span.style.minWidth = w.toFixed(2) + 'px';
            return w;
        });

        var GLYPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=<>/';
        var DURASI = 620;   // ms untuk menyelesaikan satu baris
        var JEDA = 90;      // ms jeda antar baris
        var selesai = 0;

        // satu kata beraksen: titik berat kalimat, bukan aksen di mana-mana
        var KATA_AKSEN = 'membobolnya.';

        function beriAksen() {
            spans.forEach(function (span) {
                if (span.textContent.indexOf(KATA_AKSEN) === -1) return;
                span.innerHTML = span.innerHTML === ''
                    ? ''
                    : span.textContent
                        .replace(KATA_AKSEN, '\u0000' + KATA_AKSEN + '\u0001')
                        .replace('\u0000', '<em>')
                        .replace('\u0001', '</em>');
            });
        }

        function pulaskan(i) {
            selesai += 1;
            if (selesai === spans.length) {
                spans.forEach(function (span) { span.style.minWidth = ''; });
                beriAksen();
            }
        }

        spans.forEach(function (span, i) {
            var target = asli[i];
            var n = target.length;
            var mulai = i * JEDA;
            var t0 = 0;

            function langkah(now) {
                if (!t0) t0 = now;
                var p = (now - t0 - mulai) / DURASI;

                if (p >= 1) {
                    span.textContent = target;
                    pulaskan(i);
                    return;
                }

                var out = '';
                for (var k = 0; k < n; k++) {
                    // huruf paling kiri selesai lebih dulu
                    var batas = (k + 1) / n;
                    out += p >= batas
                        ? target.charAt(k)
                        : GLYPH.charAt((Math.floor(now / 70) * 31 + k * 17 + i) % GLYPH.length);
                }

                span.textContent = out;
                requestAnimationFrame(langkah);
            }

            requestAnimationFrame(langkah);
        });
    })();
    /* ------------------------------------------------- isi kata saat gulir -- */

    // Paragraf rekam jejak menyala kata demi kata saat melewati bidang baca.
    // Tidak dipakai pada lede beranda: paragraf itu harus terbaca utuh seketika.
    (function isiKata() {
        if (reduced) return;

        var paragraf = Array.prototype.slice.call(document.querySelectorAll('.timeline__note'));
        if (!paragraf.length) return;

        var blok = [];

        // Bungkus kata HANYA pada simpul teks. Simpul <a> dibiarkan utuh,
        // dan pemisah antarkata tetap jadi simpul teks biasa, supaya spasi
        // tidak hilang (tanpa spasi, satu paragraf jadi satu baris tak
        // terputus dan memaksa halaman melebar di layar HP).
        function bungkusKata(simpul, spans) {
            Array.prototype.slice.call(simpul.childNodes).forEach(function (n) {
                if (n.nodeType === 3) {
                    var teks = n.nodeValue;
                    if (!teks || !teks.trim()) return;

                    var frag = document.createDocumentFragment();

                    teks.split(/(\s+)/).forEach(function (bagian) {
                        if (bagian === '') return;

                        if (/^\s+$/.test(bagian)) {
                            frag.appendChild(document.createTextNode(bagian));
                            return;
                        }

                        var w = document.createElement('span');
                        w.className = 'w';
                        w.textContent = bagian;
                        frag.appendChild(w);
                        spans.push(w);
                    });

                    simpul.replaceChild(frag, n);
                } else if (n.nodeType === 1 && n.tagName !== 'A') {
                    bungkusKata(n, spans);
                }
            });
        }

        paragraf.forEach(function (el) {
            var spans = [];
            bungkusKata(el, spans);
            if (spans.length) blok.push({ el: el, spans: spans, lit: -1 });
        });

        function perbarui() {
            var vh = window.innerHeight || document.documentElement.clientHeight;
            var mulai = vh * 0.92;
            var akhir = vh * 0.42;

            blok.forEach(function (b) {
                var r = b.el.getBoundingClientRect();
                var progres = (mulai - r.top) / (mulai - akhir);
                progres = Math.max(0, Math.min(1, progres));

                var target = Math.round(progres * b.spans.length);
                if (target === b.lit) return;
                b.lit = target;

                for (var i = 0; i < b.spans.length; i++) {
                    b.spans[i].classList.toggle('is-lit', i < target);
                }
            });
        }

        var raf = 0;
        function minta() {
            if (raf) return;
            raf = requestAnimationFrame(function () { raf = 0; perbarui(); });
        }

        window.addEventListener('scroll', minta, { passive: true });
        window.addEventListener('resize', minta);
        perbarui();
    })();
})();