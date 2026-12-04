/*!
 * Blue Jhasha Studio: rulers on the page edges, the measured selection frame round
 * the headline, and three scroll scenes in the manner of Glood's pinned story:
 *   1. the Blue Jhasha mark flies from the opening into the header and lands there,
 *   2. the gold sun rises over the rooftops while the three offers appear one by one,
 *   3. a house roof gains a panel for each of the eight credit steps.
 * Built on Motion (motion.dev). Content is complete without this file.
 */
(function () {
	'use strict';

	var M = window.Motion;
	var BJ = window.BJMotion;
	var root = document.documentElement;

	function motionOn() {
		return root.getAttribute('data-motion') !== 'off';
	}

	function make(tag, cls, parent) {
		var el = document.createElement(tag);
		if (cls) {
			el.className = cls;
		}
		if (parent) {
			parent.appendChild(el);
		}
		return el;
	}

	function pad(k) {
		return (k < 10 ? '0' : '') + k;
	}

	var wide = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');

	/* ---------- Rulers ---------- */
	function buildRulers() {
		if (!wide.matches || document.querySelector('.ss-ruler')) {
			return;
		}
		root.classList.add('ss-has-rulers');
		var top = make('div', 'ss-ruler ss-ruler--top', document.body);
		var left = make('div', 'ss-ruler ss-ruler--left', document.body);
		make('div', 'ss-ruler__corner', document.body);
		[top, left].forEach(function (r) {
			r.setAttribute('aria-hidden', 'true');
		});
		var ticks = make('div', 'ss-ruler__ticks', left);
		var topMark = make('span', 'ss-ruler__mark', top);
		var leftMark = make('span', 'ss-ruler__mark', left);

		for (var x = 0; x < 4000; x += 100) {
			var n = make('span', 'ss-ruler__n', top);
			n.style.left = x + 'px';
			n.textContent = x;
		}
		var labels = [];
		for (var i = 0; i < 24; i++) {
			var l = make('span', 'ss-ruler__n', ticks);
			labels.push(l);
		}

		function syncLeft() {
			var y = window.scrollY;
			var base = Math.floor(y / 100) * 100;
			var offset = y - base;
			ticks.style.transform = 'translateY(' + -offset + 'px)';
			labels.forEach(function (l, k) {
				var v = base + (k - 1) * 100;
				l.style.top = k * 100 + 'px';
				l.textContent = v >= 0 ? v : '';
			});
		}
		syncLeft();
		window.addEventListener('scroll', syncLeft, { passive: true });

		document.addEventListener('pointermove', function (e) {
			topMark.style.transform = 'translateX(' + (e.clientX - 20) + 'px)';
			leftMark.style.transform = 'translateY(' + e.clientY + 'px)';
		});
	}
	buildRulers();

	/* ---------- The selection frame round the headline ---------- */
	var frame = document.querySelector('.ss-frame');
	if (frame) {
		['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(function (pos) {
			var h = make('span', 'ss-handle ss-handle--' + pos, frame);
			h.setAttribute('aria-hidden', 'true');
		});
		var size = make('span', 'ss-size', frame);
		size.setAttribute('aria-hidden', 'true');
		// The frame hugs the longest line of the headline, like a real selection box.
		var title = frame.querySelector('h1');
		var hugging = false;
		var measure = function () {
			if (title && !hugging) {
				hugging = true;
				title.style.width = '';
				var range = document.createRange();
				range.selectNodeContents(title);
				var left = Infinity;
				var right = -Infinity;
				Array.prototype.forEach.call(range.getClientRects(), function (rc) {
					if (rc.width > 1) {
						left = Math.min(left, rc.left);
						right = Math.max(right, rc.right);
					}
				});
				if (right > left) {
					title.style.width = Math.ceil(right - left + 2) + 'px';
				}
				requestAnimationFrame(function () {
					hugging = false;
				});
			}
			var r = frame.getBoundingClientRect();
			size.textContent = 'W ' + Math.round(r.width) + ' × H ' + Math.round(r.height);
		};
		measure();
		if (window.ResizeObserver) {
			new ResizeObserver(measure).observe(frame);
		}
		window.addEventListener('resize', measure);
		if (document.fonts && document.fonts.ready) {
			document.fonts.ready.then(measure);
		}
		if (M && motionOn()) {
			M.animate(frame, { clipPath: ['inset(0% 100% 100% 0%)', 'inset(-8% -4% -30% -4%)'] }, { duration: 0.9, ease: [0.22, 1, 0.36, 1] }).then(function () {
				frame.style.clipPath = '';
			});
			M.animate(frame.querySelectorAll('.ss-handle'), { opacity: [0, 1] }, { delay: M.stagger(0.05, { startDelay: 0.55 }), duration: 0.3 });
			M.animate(size, { opacity: [0, 1] }, { delay: 0.95, duration: 0.4 });
		}
	}

	/* ---------- Depth: copies of an image stacked behind it ---------- */
	function extrude(stack, face, layerClass, depth, step) {
		for (var d = depth; d > 0; d--) {
			var layer = face.cloneNode(true);
			layer.className = layerClass;
			layer.style.transform = 'translateZ(' + -d * step + 'px)';
			stack.insertBefore(layer, face);
		}
		face.style.transform = 'translateZ(1px)';
	}

	/* ---------- Scene 1: the mark flies into the header ---------- */
	var hero = document.querySelector('.ss-hero');
	var mark = document.querySelector('.ss-mark');
	var headerLogo = document.querySelector('.bj-site-header .bj-brand__logo img');
	if (mark) {
		var markStack = mark.querySelector('.ss-mark__stack');
		extrude(markStack, markStack.querySelector('.ss-mark__face'), 'ss-mark__layer', 12, 1.6);
		if (M) {
			var sway = M.animate(markStack, { rotateY: [-22, -8, -22], rotateX: [6, 4, 6] }, { duration: 9, ease: 'easeInOut', repeat: Infinity });
			if (!motionOn()) {
				sway.pause();
			}
			if (BJ) {
				BJ.addLoop(sway);
			}
		}
		if (BJ && BJ.flight && headerLogo && hero) {
			BJ.flight(mark, headerLogo, {
				// Phones land it within the first short scroll, before the headline slides under its path.
				distance: function () {
					return window.innerWidth < 782 ? 170 : hero.offsetHeight * 0.6;
				},
				onFrame: function (e, flyer) {
					var s = flyer.querySelector('.ss-mark__stack');
					if (s) {
						s.style.transform = 'rotateY(' + -22 * (1 - e) + 'deg) rotateX(' + 6 * (1 - e) + 'deg)';
					}
				},
			});
		}
	}

	/* ---------- Scene 2: the sun rises over the rooftops ---------- */
	var rise = document.querySelector('.ss-rise');
	if (rise) {
		var sunStack = rise.querySelector('.ss-sun__stack');
		var sun = rise.querySelector('.ss-sun');
		var sky = rise.querySelector('.ss-sky');
		var count = rise.querySelector('.ss-sky__count b');
		var offers = Array.prototype.slice.call(rise.querySelectorAll('.ss-offer'));
		if (sunStack) {
			extrude(sunStack, sunStack.querySelector('.ss-sun__face'), 'ss-sun__layer', 16, 1.5);
		}
		var shown = -1;
		// The sun climbs out from behind the rooftops and turns to face the viewer as it
		// rises: fully up and face-on by 90% of the scene, never more than 20 degrees away.
		var placeSun = function (p) {
			var q = Math.min(1, p / 0.9);
			var e = 1 - Math.pow(1 - q, 2);
			sun.style.setProperty('--sun-x', -78 + 56 * q + '%');
			sun.style.setProperty('--sun-y', 150 - 138 * e + '%');
			if (sunStack) {
				sunStack.style.transform = 'rotateY(' + (-20 * (1 - q)).toFixed(2) + 'deg) rotateX(' + (5 * (1 - q)).toFixed(2) + 'deg)';
			}
			sky.style.setProperty('--ss-dawn', (0.34 - 0.24 * q).toFixed(3));
		};
		var showOffer = function (k) {
			if (k === shown) {
				return;
			}
			offers.forEach(function (o, i) {
				o.classList.toggle('is-in', i <= k);
				o.classList.toggle('is-on', i === k);
			});
			if (count) {
				count.textContent = pad(k + 1);
			}
			var more = offers[k] && offers[k].querySelector('.ss-offer__more');
			if (more && M && shown !== -1) {
				M.animate(more, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] }, { duration: 0.4, ease: [0.22, 1, 0.36, 1] });
			}
			shown = k;
		};
		if (BJ && BJ.scene) {
			BJ.scene(rise, {
				length: 3,
				when: '(min-width: 901px) and (min-height: 620px), (min-height: 800px)',
				onProgress: function (p) {
					placeSun(p);
					showOffer(Math.min(offers.length - 1, Math.floor(p * offers.length * 1.05)));
				},
				onEnable: function () {
					shown = -1;
					placeSun(0);
					showOffer(0);
				},
				onDisable: function () {
					offers.forEach(function (o) {
						o.classList.remove('is-in', 'is-on');
					});
					shown = -1;
					placeSun(1);
					if (count) {
						count.textContent = pad(offers.length);
					}
				},
			});
		}
	}

	/* ---------- Scene 3: one panel on the roof for each step ---------- */
	var steps = document.querySelector('.ss-steps');
	var panel = steps && steps.querySelector('.ss-panel');
	if (panel) {
		var items = Array.prototype.slice.call(panel.querySelectorAll('.ss-steplist > li'));
		var stage = panel.querySelector('.ss-stage');
		if (items.length && stage) {
			var data = items.map(function (li) {
				var strong = li.querySelector('strong');
				var title = strong ? strong.textContent.trim() : '';
				var text = li.textContent.replace(title, '').trim();
				if (strong) {
					var rest = make('span', 'ss-steplist__text');
					rest.textContent = ' ' + text;
					while (strong.nextSibling) {
						li.removeChild(strong.nextSibling);
					}
					li.appendChild(rest);
				}
				return { title: title, text: text };
			});
			var house = stage.querySelector('.bj-house');
			var panels = house ? Array.prototype.slice.call(house.querySelectorAll('.bj-house__panel')) : [];
			var numEl = stage.querySelector('.ss-stage__num span');
			var ofEl = stage.querySelector('.ss-stage__of');
			var titleEl = stage.querySelector('.ss-stage__title');
			var textEl = stage.querySelector('.ss-stage__text');
			var dots = make('div', 'ss-stage__dots');
			dots.setAttribute('aria-hidden', 'true');
			items.forEach(function () {
				make('span', '', dots);
			});
			stage.appendChild(dots);
			ofEl.textContent = '/' + pad(items.length);
			var current = -1;
			var pinned = false;

			var show = function (k, animate) {
				if (k === current) {
					return;
				}
				var before = current;
				current = k;
				items.forEach(function (li, i) {
					li.setAttribute('aria-pressed', i === k ? 'true' : 'false');
				});
				Array.prototype.forEach.call(dots.children, function (d, i) {
					d.classList.toggle('is-done', i <= k);
				});
				panels.forEach(function (pn, i) {
					var on = i <= k;
					var was = !pn.hasAttribute('hidden');
					if (on && !was) {
						pn.removeAttribute('hidden');
						if (animate && M && motionOn()) {
							M.animate(pn, { opacity: [0, 1], transform: ['translateY(-26px)', 'translateY(0px)'] }, { type: 'spring', stiffness: 420, damping: 26 });
						}
					} else if (!on && was) {
						pn.setAttribute('hidden', '');
					}
				});
				if (house) {
					house.classList.toggle('is-on', k === items.length - 1);
				}
				titleEl.textContent = data[k].title;
				textEl.textContent = data[k].text;
				var target = pad(k + 1);
				if (animate && M && motionOn() && before !== -1) {
					var n = 0;
					var scr = setInterval(function () {
						numEl.textContent = String(Math.floor(Math.random() * 10)) + Math.floor(Math.random() * 10);
						if (++n > 6) {
							clearInterval(scr);
							numEl.textContent = target;
						}
					}, 40);
					M.animate([titleEl, textEl], { opacity: [0, 1], y: [10, 0] }, { duration: 0.4, delay: M.stagger(0.05) });
				} else {
					numEl.textContent = target;
				}
			};

			// A click picks a step. While the scene is pinned, it scrolls to that step instead.
			var pick = function (i) {
				if (pinned) {
					var top = steps.getBoundingClientRect().top + window.scrollY;
					var span = steps.offsetHeight - window.innerHeight;
					window.scrollTo({ top: top + span * ((i + 0.5) / items.length), behavior: 'smooth' });
				} else {
					show(i, true);
				}
			};
			items.forEach(function (li, i) {
				li.setAttribute('role', 'button');
				li.setAttribute('tabindex', '0');
				li.addEventListener('click', function () {
					pick(i);
				});
				li.addEventListener('keydown', function (e) {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						pick(i);
					}
				});
			});
			panel.classList.add('is-live');
			show(items.length - 1, false);

			if (BJ && BJ.scene) {
				BJ.scene(steps, {
					length: 4,
					when: '(min-height: 620px)',
					onProgress: function (p) {
						show(Math.min(items.length - 1, Math.floor(p * items.length * 1.04)), true);
					},
					onEnable: function () {
						pinned = true;
						show(0, false);
					},
					onDisable: function () {
						pinned = false;
						show(items.length - 1, false);
					},
				});
			}
		}
	}

	/* ---------- Offer filter ---------- */
	var board = document.querySelector('.ss-board');
	if (board) {
		var table = board.querySelector('table');
		var chips = Array.prototype.slice.call(board.querySelectorAll('.ss-chip'));
		if (table) {
			var heads = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) {
				return th.textContent.trim();
			});
			var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'));
			rows.forEach(function (tr) {
				Array.prototype.forEach.call(tr.children, function (td, i) {
					if (i > 0 && heads[i]) {
						td.setAttribute('data-label', heads[i]);
					}
				});
			});
			chips.forEach(function (chip) {
				chip.addEventListener('click', function () {
					var which = chip.getAttribute('data-row');
					chips.forEach(function (c) {
						c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
					});
					rows.forEach(function (tr, i) {
						tr.classList.toggle('is-dim', which !== 'all' && String(i + 1) !== which);
					});
				});
			});
		}
	}
})();
