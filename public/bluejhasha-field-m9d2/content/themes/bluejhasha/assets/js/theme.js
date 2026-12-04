/*!
 * Blue Jhasha Field: specks of sunlight that burst from the headline, drift on the
 * blue field and scatter as the visitor scrolls; the header that settles onto the
 * field once the page moves; and three scroll scenes in the manner of Glood's story:
 *   1. the Blue Jhasha mark flies from the opening into the header and lands there,
 *   2. the sun rises over the city while the offers take turns,
 *   3. a house roof gains a panel for each of the eight credit steps.
 * Content is complete without this file.
 */
(function () {
	'use strict';

	var root = document.documentElement;
	var BJ = window.BJMotion;

	function motionOn() {
		return root.getAttribute('data-motion') !== 'off';
	}

	/* ---------- Header settles onto the field after the first scroll ---------- */
	var header = document.querySelector('.bj-site-header');
	if (header) {
		var onScroll = function () {
			header.classList.toggle('is-scrolled', window.scrollY > 24);
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
	}

	var BJS = window.BJMotion;
	var M = window.Motion;
	var burst = null; // set once the specks canvas is ready

	/* ---------- Scene 1: the mark flies into the header ---------- */
	var hero = document.querySelector('.fl-hero');
	var mark = document.querySelector('.fl-mark');
	var headerLogo = document.querySelector('.bj-site-header .bj-brand__logo img');
	if (mark && hero && headerLogo && BJS && BJS.flight) {
		// Phones land it within the first short scroll, before the headline slides under its path.
		var flightEnd = function () {
			return window.innerWidth < 782 ? 150 : hero.offsetHeight * 0.42;
		};
		BJS.flight(mark, headerLogo, {
			distance: flightEnd,
			onFrame: function (e, flyer) {
				var img = flyer.querySelector('img');
				if (img) {
					img.style.transform = 'rotate(' + 360 * e + 'deg)';
				}
			},
		});
		// A small burst of sunlight where the mark lands.
		var landed = window.scrollY >= flightEnd();
		window.addEventListener(
			'scroll',
			function () {
				var now = window.scrollY >= flightEnd();
				if (now && !landed && burst) {
					burst(headerLogo, 18);
				}
				landed = now;
			},
			{ passive: true }
		);
	}

	/* ---------- Scene 2: the sun rises over the city, the offers take turns ---------- */
	var offers = document.querySelector('.fl-offers');
	if (offers && BJS && BJS.scene) {
		var rows = Array.prototype.slice.call(offers.querySelectorAll('.fl-row'));
		var sky = offers.querySelector('.fl-sky');
		var sun = offers.querySelector('.fl-sky__sun');
		var heading = offers.querySelector('.fl-title');
		var counter = document.createElement('span');
		counter.className = 'fl-count';
		counter.setAttribute('aria-hidden', 'true');
		counter.innerHTML = '<b>1</b> of ' + rows.length;
		if (heading) {
			heading.insertAdjacentElement('afterend', counter);
		}
		var placeSun = function (p) {
			var e = 1 - Math.pow(1 - p, 2);
			sun.style.setProperty('--sun-x', 62 + 14 * p + '%');
			sun.style.setProperty('--sun-y', 96 - 90 * e + '%');
			sky.style.setProperty('--fl-dawn', (0.42 - 0.3 * p).toFixed(3));
		};
		var on = -1;
		var showRow = function (k) {
			if (k === on) {
				return;
			}
			on = k;
			rows.forEach(function (r, i) {
				r.classList.toggle('is-on', i === k);
				if (i === k) {
					r.removeAttribute('inert');
				} else {
					r.setAttribute('inert', '');
				}
			});
			counter.firstChild.textContent = String(k + 1);
		};
		BJS.scene(offers, {
			length: 3,
			// Phones pin only when the whole offer fits on screen; shorter ones get the still stack.
			when: '(min-width: 782px) and (min-height: 640px), (min-height: 820px)',
			onProgress: function (p) {
				placeSun(p);
				showRow(Math.min(rows.length - 1, Math.floor(p * rows.length * 1.05)));
			},
			onEnable: function () {
				on = -1;
				placeSun(0);
				showRow(0);
			},
			onDisable: function () {
				on = -1;
				rows.forEach(function (r) {
					r.classList.remove('is-on');
					r.removeAttribute('inert');
				});
				sun.style.removeProperty('--sun-x');
				sun.style.removeProperty('--sun-y');
				sky.style.removeProperty('--fl-dawn');
			},
		});
	}

	/* ---------- Scene 3: one panel on the roof for each step ---------- */
	var stepsSection = document.querySelector('.fl-steps');
	var list = stepsSection && stepsSection.querySelector('.fl-contents');
	if (list) {
		var items = Array.prototype.slice.call(list.children);
		items.forEach(function (li, i) {
			li.setAttribute('data-n', String(i + 1));
		});
		var house = stepsSection.querySelector('.bj-house');
		var houseCard = stepsSection.querySelector('.fl-house');
		var panels = house ? Array.prototype.slice.call(house.querySelectorAll('.bj-house__panel')) : [];
		var col = document.createElement('div');
		col.className = 'fl-steps__col';
		list.parentNode.insertBefore(col, list);
		col.appendChild(list);
		var progress = document.createElement('div');
		progress.className = 'fl-progress';
		progress.setAttribute('aria-hidden', 'true');
		items.forEach(function () {
			progress.appendChild(document.createElement('span'));
		});
		col.appendChild(progress);
		var current = -1;
		var pinned = false;
		var showStep = function (k, animate) {
			if (k === current) {
				return;
			}
			current = k;
			items.forEach(function (li, i) {
				li.classList.toggle('is-current', i === k);
			});
			Array.prototype.forEach.call(progress.children, function (d, i) {
				d.classList.toggle('is-done', i <= k);
			});
			panels.forEach(function (pn, i) {
				var show = i <= k;
				var was = !pn.hasAttribute('hidden');
				if (show && !was) {
					pn.removeAttribute('hidden');
					if (animate && M) {
						M.animate(pn, { opacity: [0, 1], transform: ['translateY(-24px)', 'translateY(0px)'] }, { type: 'spring', stiffness: 380, damping: 24 });
					}
				} else if (!show && was) {
					pn.setAttribute('hidden', '');
				}
			});
			var done = k === items.length - 1;
			if (house) {
				house.classList.toggle('is-on', done);
			}
			if (animate && M && pinned) {
				M.animate(items[k], { opacity: [0, 1], transform: ['translateY(14px)', 'translateY(0px)'] }, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
				if (done && burst && houseCard) {
					burst(houseCard, 30);
				}
			}
		};
		showStep(items.length - 1, false);
		if (BJS && BJS.scene) {
			BJS.scene(stepsSection, {
				length: 4,
				when: '(min-height: 640px)',
				onProgress: function (p) {
					showStep(Math.min(items.length - 1, Math.floor(p * items.length * 1.04)), true);
				},
				onEnable: function () {
					pinned = true;
					showStep(0, false);
				},
				onDisable: function () {
					pinned = false;
					showStep(items.length - 1, false);
				},
			});
		}
	}

	/* ---------- Sunlight specks ---------- */
	var canvas = document.createElement('canvas');
	canvas.className = 'fl-specks';
	canvas.setAttribute('aria-hidden', 'true');
	document.body.insertBefore(canvas, document.body.firstChild);
	var ctx = canvas.getContext('2d');
	if (!ctx) {
		return;
	}

	var COLOURS = ['#F2C230', '#F9E3A0', '#F4EEE3', '#BFD3FF', '#F2C230'];
	var specks = [];
	var w = 0;
	var h = 0;
	var dpr = 1;
	var lastY = window.scrollY;
	var scrollPush = 0;
	var running = false;
	var frame = null;

	function resize() {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		w = window.innerWidth;
		h = window.innerHeight;
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	}

	function rand(a, b) {
		return a + Math.random() * (b - a);
	}

	function speck(x, y, burst) {
		var angle = rand(0, Math.PI * 2);
		var speed = burst ? rand(2, 9) : 0;
		return {
			x: x,
			y: y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed - (burst ? 1.5 : 0),
			r: rand(1.2, 4.2),
			stretch: rand(1.2, 2.4),
			rot: rand(0, Math.PI),
			spin: rand(-0.02, 0.02),
			depth: rand(0.3, 1),
			drift: rand(0.08, 0.3),
			phase: rand(0, Math.PI * 2),
			colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
			alpha: rand(0.45, 0.95),
			life: burst ? rand(220, 420) : Infinity,
		};
	}

	function seed() {
		specks = [];
		var count = Math.round(Math.min(70, (w * h) / 22000));
		for (var i = 0; i < count; i++) {
			specks.push(speck(rand(0, w), rand(0, h), false));
		}
	}

	function burstFrom(el, count) {
		if (!el || !motionOn()) {
			return;
		}
		var r = el.getBoundingClientRect();
		for (var i = 0; i < count; i++) {
			specks.push(speck(rand(r.left + r.width * 0.2, r.right - r.width * 0.2), rand(r.top, r.bottom), true));
		}
		start();
	}

	function draw(still) {
		ctx.clearRect(0, 0, w, h);
		for (var i = specks.length - 1; i >= 0; i--) {
			var s = specks[i];
			if (!still) {
				s.vx *= 0.96;
				s.vy *= 0.96;
				s.phase += 0.01;
				s.x += s.vx + Math.sin(s.phase) * s.drift;
				s.y += s.vy - s.drift * 0.6 + scrollPush * s.depth;
				s.rot += s.spin + scrollPush * 0.002;
				if (s.life !== Infinity) {
					s.life -= 1;
					if (s.life <= 0) {
						specks.splice(i, 1);
						continue;
					}
				} else {
					if (s.y < -20) {
						s.y = h + 20;
						s.x = rand(0, w);
					} else if (s.y > h + 20) {
						s.y = -20;
						s.x = rand(0, w);
					}
					if (s.x < -20) {
						s.x = w + 20;
					} else if (s.x > w + 20) {
						s.x = -20;
					}
				}
			}
			var fade = s.life === Infinity ? 1 : Math.min(1, s.life / 120);
			ctx.save();
			ctx.translate(s.x, s.y);
			ctx.rotate(s.rot);
			ctx.globalAlpha = s.alpha * fade;
			ctx.fillStyle = s.colour;
			ctx.beginPath();
			ctx.ellipse(0, 0, s.r * s.stretch, s.r, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
		scrollPush *= 0.9;
	}

	function loop() {
		if (!running) {
			return;
		}
		draw(false);
		frame = requestAnimationFrame(loop);
	}

	function start() {
		if (running || !motionOn() || document.hidden) {
			return;
		}
		running = true;
		frame = requestAnimationFrame(loop);
	}

	function stop() {
		running = false;
		if (frame) {
			cancelAnimationFrame(frame);
		}
		specks = specks.filter(function (s) {
			return s.life === Infinity;
		});
		draw(true);
	}

	burst = burstFrom;
	resize();
	seed();
	window.addEventListener('resize', function () {
		resize();
		seed();
		if (!running) {
			draw(true);
		}
	});
	window.addEventListener(
		'scroll',
		function () {
			var y = window.scrollY;
			scrollPush = Math.max(-14, Math.min(14, scrollPush - (y - lastY) * 0.12));
			lastY = y;
		},
		{ passive: true }
	);
	document.addEventListener('visibilitychange', function () {
		if (document.hidden) {
			running = false;
		} else {
			start();
		}
	});

	if (motionOn()) {
		start();
		setTimeout(function () {
			burstFrom(document.querySelector('.fl-hero__title'), 46);
		}, 350);
	} else {
		draw(true);
	}

	var finale = document.querySelector('.fl-final__title');
	if (finale && 'IntersectionObserver' in window) {
		var fired = false;
		new IntersectionObserver(
			function (entries) {
				if (entries[0].isIntersecting && !fired) {
					fired = true;
					burstFrom(finale, 40);
				}
			},
			{ threshold: 0.6 }
		).observe(finale);
	}

	if (BJ) {
		BJ.on(function (on) {
			if (on) {
				start();
			} else {
				stop();
			}
		});
	}
})();
