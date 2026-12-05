/*!
 * Blue Jhasha motion primitives.
 * Plain-JavaScript ports of Motion Primitives components (motion-primitives.com,
 * MIT, by Julien Thibeaut), built on Motion (motion.dev, MIT). WordPress block
 * themes do not run React, so each component is driven by a class name the editor
 * keeps:
 *
 *   mp-text-effect   TextEffect: words (or letters with mp-per-char) blur and rise in
 *   mp-in-view       InView: the block fades up when it scrolls into view
 *   mp-stagger       InView for each child in turn
 *   mp-magnetic      Magnetic: the button leans toward the pointer
 *   mp-tilt          Tilt: the card tilts toward the pointer (mp-tilt-soft = gentler)
 *   mp-spotlight     Spotlight: a soft light follows the pointer inside the block
 *   mp-number        AnimatedNumber: counts up to the number it holds
 *   mp-slider        InfiniteSlider: the first list inside scrolls on a loop
 *   mp-scramble      TextScramble: letters shuffle before settling
 *   mp-text-loop     TextLoop: the spans inside take turns
 *   mp-border-trail  BorderTrail: a light runs round the block's edge
 *   mp-scroll-progress  ScrollProgress: the bar fills as the page scrolls
 *
 * Two scroll helpers for the themes' own scripts, in the manner of Glood's pinned story:
 *   BJMotion.scene(section, options)   pins a section and reports its scroll progress
 *   BJMotion.flight(el, target, opts)  flies an element into a target as the page scrolls
 *
 * Everything is visible before this file runs and stays visible when motion is off.
 */
(function () {
	'use strict';

	var M = window.Motion;
	var root = document.documentElement;
	var STORE = 'bj-motion';
	var listeners = [];
	var loops = [];
	var EASE = [0.22, 1, 0.36, 1];
	var WAITING = '.mp-text-effect, .mp-in-view, .mp-stagger';
	var pending = [];

	function prefersReduced() {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	function motionOn() {
		return root.getAttribute('data-motion') !== 'off';
	}

	function finePointer() {
		return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	}

	function $$(sel, scope) {
		return Array.prototype.slice.call((scope || document).querySelectorAll(sel));
	}

	function reveal(el) {
		el.classList.add('mp-done');
	}

	function inView(el, fn, margin) {
		if (!M || !M.inView) {
			fn();
			return;
		}
		M.inView(el, function () {
			fn();
		}, { margin: margin || '0px 0px -12% 0px', amount: 0 });
	}

	/* ---------- Motion switch ---------- */

	function setMotion(on, save) {
		root.setAttribute('data-motion', on ? 'on' : 'off');
		if (save) {
			try {
				localStorage.setItem(STORE, on ? 'on' : 'off');
			} catch (e) {}
		}
		loops.forEach(function (loop) {
			if (on) {
				loop.play();
			} else {
				loop.pause();
			}
		});
		if (!on) {
			$$(WAITING).forEach(reveal);
			pending.splice(0).forEach(function (t) {
				t.style.opacity = '';
				t.style.transform = '';
				t.style.filter = '';
			});
		}
		listeners.forEach(function (fn) {
			fn(on);
		});
	}

	function buildToggle() {
		var slot = document.querySelector('.bj-header__actions');
		if (!slot || slot.querySelector('.mp-toggle')) {
			return;
		}
		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'mp-toggle';
		btn.innerHTML =
			'<span class="mp-toggle__track" aria-hidden="true"><span class="mp-toggle__knob"></span></span>' +
			'<span class="mp-toggle__label"></span>';
		function sync() {
			var on = motionOn();
			btn.setAttribute('aria-pressed', on ? 'true' : 'false');
			btn.querySelector('.mp-toggle__label').textContent = on ? 'Motion on' : 'Motion off';
		}
		btn.addEventListener('click', function () {
			setMotion(!motionOn(), true);
			sync();
		});
		sync();
		slot.insertBefore(btn, slot.firstChild);
	}

	/* ---------- TextEffect ---------- */

	var PRESETS = {
		blur: { from: { opacity: 0, filter: 'blur(12px)' }, to: { opacity: 1, filter: 'blur(0px)' } },
		'fade-in-blur': {
			from: { opacity: 0, transform: 'translateY(20px)', filter: 'blur(12px)' },
			to: { opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' },
		},
		scale: { from: { opacity: 0, transform: 'scale(0)' }, to: { opacity: 1, transform: 'scale(1)' } },
		fade: { from: { opacity: 0 }, to: { opacity: 1 } },
		slide: {
			from: { opacity: 0, transform: 'translateY(20px)' },
			to: { opacity: 1, transform: 'translateY(0px)' },
		},
	};

	function splitText(el, perChar) {
		var segments = [];
		function walk(node) {
			Array.prototype.slice.call(node.childNodes).forEach(function (child) {
				if (child.nodeType === 3) {
					var parts = child.textContent.split(/(\s+)/);
					var frag = document.createDocumentFragment();
					parts.forEach(function (part) {
						if (!part) {
							return;
						}
						if (/^\s+$/.test(part)) {
							frag.appendChild(document.createTextNode(part));
							return;
						}
						var word = document.createElement('span');
						word.className = 'mp-word';
						if (perChar) {
							Array.prototype.forEach.call(part, function (ch) {
								var c = document.createElement('span');
								c.className = 'mp-seg mp-char';
								c.textContent = ch;
								word.appendChild(c);
								segments.push(c);
							});
						} else {
							word.classList.add('mp-seg');
							word.textContent = part;
							segments.push(word);
						}
						frag.appendChild(word);
					});
					child.parentNode.replaceChild(frag, child);
				} else if (child.nodeType === 1 && !/^(BR|SVG|IMG)$/i.test(child.tagName)) {
					walk(child);
				}
			});
		}
		walk(el);
		return segments;
	}

	function presetOf(el) {
		var names = Object.keys(PRESETS);
		for (var i = 0; i < names.length; i++) {
			if (el.classList.contains('mp-preset-' + names[i])) {
				return PRESETS[names[i]];
			}
		}
		return PRESETS['fade-in-blur'];
	}

	function textEffect(el) {
		var perChar = el.classList.contains('mp-per-char');
		var preset = presetOf(el);
		var label = el.textContent.replace(/\s+/g, ' ').trim();
		var hasLink = !!el.querySelector('a');
		var segments = splitText(el, perChar);
		if (!hasLink) {
			el.setAttribute('aria-label', label);
			$$('.mp-word', el).forEach(function (w) {
				w.setAttribute('aria-hidden', 'true');
			});
		}
		var delay = parseFloat(getComputedStyle(el).getPropertyValue('--mp-delay')) || 0;
		segments.forEach(function (s) {
			Object.keys(preset.from).forEach(function (k) {
				s.style[k] = preset.from[k];
			});
		});
		pending.push.apply(pending, segments);
		reveal(el);
		inView(el, function () {
			if (!motionOn()) {
				return;
			}
			M.animate(segments, preset.to, {
				duration: 0.7,
				ease: EASE,
				delay: M.stagger(perChar ? 0.03 : 0.05, { startDelay: delay }),
			}).then(function () {
				segments.forEach(function (s) {
					s.style.filter = '';
					s.style.transform = '';
				});
			});
		});
	}

	/* ---------- InView ---------- */

	function inViewBlock(el) {
		var targets = el.classList.contains('mp-stagger') ? Array.prototype.slice.call(el.children) : [el];
		targets.forEach(function (t) {
			t.style.opacity = '0';
			t.style.transform = 'translateY(28px)';
		});
		pending.push.apply(pending, targets);
		reveal(el);
		inView(el, function () {
			if (!motionOn()) {
				return;
			}
			M.animate(
				targets,
				{ opacity: 1, transform: 'translateY(0px)' },
				{ duration: 0.8, ease: EASE, delay: M.stagger(0.08) }
			).then(function () {
				targets.forEach(function (t) {
					t.style.transform = '';
				});
			});
		});
	}

	/* ---------- Magnetic ---------- */

	var MAGNET_SPRING = { type: 'spring', stiffness: 26.7, damping: 4.1, mass: 0.2 };

	function magnetic(el) {
		var target = el.matches('.wp-block-button') ? el.querySelector('a') || el : el;
		var intensity = 0.6;
		var range = 100;
		var hovered = false;
		target.addEventListener('pointerenter', function () {
			hovered = true;
		});
		target.addEventListener('pointerleave', function () {
			hovered = false;
			M.animate(target, { x: 0, y: 0 }, MAGNET_SPRING);
		});
		document.addEventListener('pointermove', function (e) {
			if (!hovered || !motionOn()) {
				return;
			}
			var r = target.getBoundingClientRect();
			var dx = e.clientX - (r.left + r.width / 2);
			var dy = e.clientY - (r.top + r.height / 2);
			var dist = Math.sqrt(dx * dx + dy * dy);
			if (dist > range) {
				return;
			}
			var scale = 1 - dist / range;
			M.animate(target, { x: dx * intensity * scale, y: dy * intensity * scale }, MAGNET_SPRING);
		});
	}

	/* ---------- Tilt ---------- */

	function tilt(el) {
		var factor = el.classList.contains('mp-tilt-soft') ? 6 : 15;
		var spring = { type: 'spring', stiffness: 150, damping: 15, mass: 0.5 };
		el.addEventListener('pointermove', function (e) {
			if (!motionOn()) {
				return;
			}
			var r = el.getBoundingClientRect();
			var px = (e.clientX - r.left) / r.width - 0.5;
			var py = (e.clientY - r.top) / r.height - 0.5;
			M.animate(el, { rotateX: -py * factor, rotateY: px * factor }, spring);
		});
		el.addEventListener('pointerleave', function () {
			M.animate(el, { rotateX: 0, rotateY: 0 }, spring);
		});
	}

	/* ---------- Spotlight ---------- */

	function spotlight(el) {
		var light = document.createElement('span');
		light.className = 'mp-spotlight__light';
		light.setAttribute('aria-hidden', 'true');
		el.appendChild(light);
		var size = parseFloat(getComputedStyle(el).getPropertyValue('--mp-spot-size')) || 200;
		el.addEventListener('pointermove', function (e) {
			if (!motionOn()) {
				return;
			}
			var r = el.getBoundingClientRect();
			M.animate(
				light,
				{ x: e.clientX - r.left - size / 2, y: e.clientY - r.top - size / 2 },
				{ type: 'spring', bounce: 0, duration: 0.5 }
			);
			light.style.opacity = '1';
		});
		el.addEventListener('pointerleave', function () {
			light.style.opacity = '0';
		});
	}

	/* ---------- AnimatedNumber ---------- */

	function animatedNumber(el) {
		var raw = el.textContent.trim();
		var value = parseFloat(raw.replace(/[^0-9.]/g, ''));
		if (isNaN(value)) {
			return;
		}
		var pad = raw.replace(/[^0-9]/g, '').length;
		el.style.minWidth = el.getBoundingClientRect().width + 'px';
		inView(el, function () {
			M.animate(0, value, {
				type: 'spring',
				bounce: 0,
				duration: 1.4,
				onUpdate: function (v) {
					el.textContent = String(Math.round(v)).padStart(raw.charAt(0) === '0' ? pad : 0, '0');
				},
			});
		});
	}

	/* ---------- InfiniteSlider ---------- */

	function slider(el) {
		var track = el.firstElementChild;
		if (!track) {
			return;
		}
		var items = Array.prototype.slice.call(track.children);
		items.forEach(function (item) {
			var copy = item.cloneNode(true);
			copy.setAttribute('aria-hidden', 'true');
			$$('a, button', copy).forEach(function (a) {
				a.setAttribute('tabindex', '-1');
			});
			track.appendChild(copy);
		});
		var speed = parseFloat(getComputedStyle(el).getPropertyValue('--mp-speed')) || 60;
		var anim = null;
		function start() {
			if (anim) {
				anim.stop();
			}
			var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
			var half = track.scrollWidth / 2 + gap / 2;
			anim = M.animate(track, { x: [0, -half] }, { duration: half / speed, ease: 'linear', repeat: Infinity });
			if (!motionOn()) {
				anim.pause();
			}
			loops.push(anim);
		}
		start();
		el.addEventListener('pointerenter', function () {
			if (anim) {
				anim.speed = 0.25;
			}
		});
		el.addEventListener('pointerleave', function () {
			if (anim) {
				anim.speed = 1;
			}
		});
		var timer;
		window.addEventListener('resize', function () {
			clearTimeout(timer);
			timer = setTimeout(function () {
				loops.splice(loops.indexOf(anim), 1);
				start();
			}, 200);
		});
	}

	/* ---------- TextScramble ---------- */

	var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

	function scramble(el) {
		var text = el.textContent;
		inView(el, function () {
			var steps = 0.8 / 0.04;
			var step = 0;
			var timer = setInterval(function () {
				var out = '';
				var progress = step / steps;
				for (var i = 0; i < text.length; i++) {
					if (text[i] === ' ') {
						out += ' ';
					} else if (progress * text.length > i) {
						out += text[i];
					} else {
						out += CHARS[Math.floor(Math.random() * CHARS.length)];
					}
				}
				el.textContent = out;
				step++;
				if (step > steps) {
					clearInterval(timer);
					el.textContent = text;
				}
			}, 40);
		});
	}

	/* ---------- TextLoop ---------- */

	function textLoop(el) {
		var items = Array.prototype.slice.call(el.children);
		if (items.length < 2) {
			return;
		}
		el.classList.add('mp-text-loop--ready');
		var i = 0;
		items.forEach(function (it, n) {
			it.style.opacity = n === 0 ? '1' : '0';
			if (n) {
				it.setAttribute('aria-hidden', 'true');
			}
		});
		var interval = (parseFloat(getComputedStyle(el).getPropertyValue('--mp-interval')) || 2.4) * 1000;
		var running = true;
		loops.push({
			play: function () {
				running = true;
			},
			pause: function () {
				running = false;
			},
		});
		setInterval(function () {
			if (!running || !motionOn() || document.hidden) {
				return;
			}
			var out = items[i];
			i = (i + 1) % items.length;
			var next = items[i];
			M.animate(out, { opacity: 0, transform: 'translateY(-20px)' }, { duration: 0.3 });
			out.setAttribute('aria-hidden', 'true');
			next.removeAttribute('aria-hidden');
			M.animate(
				next,
				{ opacity: [0, 1], transform: ['translateY(20px)', 'translateY(0px)'] },
				{ duration: 0.3, delay: 0.12 }
			);
		}, interval);
	}

	/* ---------- BorderTrail ---------- */

	function borderTrail(el) {
		if (!window.CSS || !CSS.supports('offset-path', 'rect(0 auto auto 0 round 8px)')) {
			return;
		}
		var trail = document.createElement('span');
		trail.className = 'mp-border-trail__trail';
		trail.setAttribute('aria-hidden', 'true');
		var wrap = document.createElement('span');
		wrap.className = 'mp-border-trail__mask';
		wrap.setAttribute('aria-hidden', 'true');
		wrap.appendChild(trail);
		el.appendChild(wrap);
		var anim = M.animate(trail, { offsetDistance: ['0%', '100%'] }, { duration: 5, ease: 'linear', repeat: Infinity });
		if (!motionOn()) {
			anim.pause();
		}
		loops.push(anim);
	}

	/* ---------- ScrollProgress ---------- */

	function scrollProgress(el) {
		if (!M.scroll) {
			return;
		}
		M.scroll(function (p) {
			el.style.transform = 'scaleX(' + p + ')';
		});
	}

	/* ---------- Pinned scroll scene ---------- */

	// Pins `section` for `length` screens and calls onProgress(0..1) as it scrolls.
	// Pinning only runs with motion on and while `when` (a media query) matches;
	// otherwise the section is an ordinary block and onDisable() sets its still state.
	function scene(section, opts) {
		var stop = null;
		var mq = opts.when ? window.matchMedia(opts.when) : null;
		function enable() {
			if (stop || !M || !M.scroll) {
				return;
			}
			section.classList.add('is-pinned');
			section.style.setProperty('--scene-len', String(opts.length || 3));
			if (opts.onEnable) {
				opts.onEnable();
			}
			stop = M.scroll(
				function (p) {
					opts.onProgress(Math.max(0, Math.min(1, p)));
				},
				{ target: section, offset: ['start start', 'end end'] }
			);
		}
		function disable() {
			if (stop) {
				stop();
				stop = null;
			}
			section.classList.remove('is-pinned');
			if (opts.onDisable) {
				opts.onDisable();
			}
		}
		function sync() {
			if (motionOn() && (!mq || mq.matches)) {
				enable();
			} else {
				disable();
			}
		}
		if (mq && mq.addEventListener) {
			mq.addEventListener('change', sync);
		}
		listeners.push(sync);
		sync();
	}

	/* ---------- Flight into a target ---------- */

	// While the page scrolls from the top to opts.distance() pixels, a fixed copy of `el`
	// flies from where `el` sits into `target` (the header logo), then `target` takes over.
	// The copy travels sideways first and rises last, so it comes up into the header
	// from below and never crosses the site name beside the logo.
	// opts.onFrame(e, flyer) can add its own touches (e runs 0..1).
	function flight(el, target, opts) {
		var flyer = null;
		var start = null;
		function ease(t) {
			return 1 - Math.pow(1 - t, 3);
		}
		function measure() {
			var r = el.getBoundingClientRect();
			start = { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
		}
		function place() {
			if (!flyer) {
				return;
			}
			var d = Math.max(1, opts.distance());
			var p = Math.max(0, Math.min(1, window.scrollY / d));
			if (p <= 0) {
				flyer.style.visibility = 'hidden';
				el.style.visibility = '';
				root.classList.add('bj-mark-away');
				return;
			}
			el.style.visibility = 'hidden';
			if (p >= 1) {
				flyer.style.visibility = 'hidden';
				root.classList.remove('bj-mark-away');
				return;
			}
			root.classList.add('bj-mark-away');
			var e = ease(p);
			var ey = p * p;
			var t = target.getBoundingClientRect();
			var sx = start.x - window.scrollX;
			var sy = start.y;
			var sc = 1 + (t.width / start.w - 1) * e;
			flyer.style.visibility = 'visible';
			flyer.style.transform = 'translate(' + (sx + (t.left - sx) * e) + 'px,' + (sy + (t.top - sy) * ey) + 'px) scale(' + sc + ')';
			if (opts.onFrame) {
				opts.onFrame(e, flyer);
			}
		}
		function enable() {
			if (flyer) {
				return;
			}
			measure();
			flyer = el.cloneNode(true);
			flyer.classList.add('bj-flyer');
			flyer.setAttribute('aria-hidden', 'true');
			Array.prototype.forEach.call(flyer.querySelectorAll('[id]'), function (n) {
				n.removeAttribute('id');
			});
			flyer.style.cssText = 'position:fixed;left:0;top:0;margin:0;z-index:80;pointer-events:none;transform-origin:0 0;visibility:hidden;width:' + start.w + 'px;height:' + start.h + 'px';
			document.body.appendChild(flyer);
			place();
		}
		function disable() {
			if (flyer) {
				flyer.remove();
				flyer = null;
			}
			el.style.visibility = '';
			root.classList.remove('bj-mark-away');
		}
		window.addEventListener('scroll', place, { passive: true });
		// The mark never moves itself (only its copy does), so its page position holds at any scroll.
		window.addEventListener('resize', function () {
			if (!flyer) {
				return;
			}
			measure();
			flyer.style.width = start.w + 'px';
			flyer.style.height = start.h + 'px';
			place();
		});
		function sync() {
			if (motionOn()) {
				enable();
			} else {
				disable();
			}
		}
		listeners.push(sync);
		sync();
	}

	/* ---------- Start ---------- */

	function init() {
		buildToggle();
		if (!M) {
			$$(WAITING).forEach(reveal);
			return;
		}
		var animate = motionOn();
		if (animate) {
			$$('.mp-text-effect').forEach(textEffect);
			$$('.mp-in-view, .mp-stagger').forEach(inViewBlock);
			$$('.mp-number').forEach(animatedNumber);
			$$('.mp-scramble').forEach(scramble);
		}
		$$(WAITING).forEach(reveal);
		if (finePointer()) {
			$$('.mp-magnetic').forEach(magnetic);
			$$('.mp-tilt').forEach(tilt);
			$$('.mp-spotlight').forEach(spotlight);
		}
		$$('.mp-slider').forEach(slider);
		$$('.mp-text-loop').forEach(textLoop);
		$$('.mp-border-trail').forEach(borderTrail);
		$$('.mp-scroll-progress').forEach(scrollProgress);
	}

	window.BJMotion = {
		on: function (fn) {
			listeners.push(fn);
		},
		isOn: motionOn,
		addLoop: function (loop) {
			loops.push(loop);
		},
		reduced: prefersReduced,
		scene: scene,
		flight: flight,
	};

	// Deferred scripts run before DOMContentLoaded, so each theme's own script has
	// added its elements by the time this starts. The load event is a backstop.
	var booted = false;
	function boot() {
		if (booted) {
			return;
		}
		booted = true;
		init();
	}
	if (document.readyState === 'complete') {
		boot();
	} else {
		document.addEventListener('DOMContentLoaded', boot);
		window.addEventListener('load', boot);
	}
})();
