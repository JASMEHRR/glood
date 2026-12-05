/*!
 * Blue Jhasha Plan: the roofs of the Virtual Solar Power Plant light up across the
 * city plan, and the pinned opening zooms from the city to one 700 sq ft roof,
 * lands its panels, wires it back to the plant and pulls out to the city again.
 * Built on Motion (motion.dev). Content is complete without this file.
 */
(function () {
	'use strict';

	var BJ = window.BJMotion;
	var root = document.documentElement;

	function motionOn() {
		return root.getAttribute('data-motion') !== 'off';
	}

	var hero = document.querySelector('.pl-hero');
	var svg = hero && hero.querySelector('.pl-plan');
	if (!hero || !svg) {
		return;
	}

	/* ---------- Roofs light up and wire into the plant ---------- */
	var lit = Array.prototype.slice.call(svg.querySelectorAll('.pl-roof.is-plant'));
	var links = Array.prototype.slice.call(svg.querySelectorAll('.pl-link'));
	var byIndex = function (a, b) {
		return Number(a.getAttribute('data-i')) - Number(b.getAttribute('data-i'));
	};
	lit.sort(byIndex);
	links.sort(byIndex);
	// Lit means worked: a third of the plant lights as the page opens, the rest lights
	// sector by sector as the visitor scrolls, and the whole plant is lit by the last note.
	var lightTo = function (n) {
		lit.forEach(function (roof, i) {
			roof.classList.toggle('is-lit', i < n);
			if (links[i]) {
				links[i].classList.toggle('is-lit', i < n);
			}
		});
	};
	var opening = Math.round(lit.length / 3);
	var loading = true;
	if (motionOn() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		var step = 1600 / Math.max(1, opening);
		for (var k = 1; k <= opening; k++) {
			(function (n) {
				setTimeout(function () {
					if (loading) {
						lightTo(n);
					}
				}, 300 + n * step);
			})(k);
		}
		setTimeout(function () {
			loading = false;
		}, 400 + opening * step);
	} else {
		loading = false;
		lightTo(lit.length);
	}
	if (BJ) {
		BJ.on(function (on) {
			if (!on) {
				loading = false;
				lightTo(lit.length);
			}
		});
	}

	/* ---------- The zoom from city to roof ---------- */
	var frames;
	try {
		frames = JSON.parse(svg.getAttribute('data-frames'));
	} catch (e) {
		return;
	}
	var notes = Array.prototype.slice.call(hero.querySelectorAll('.pl-notes > li'));
	var panels = Array.prototype.slice.call(svg.querySelectorAll('.pl-panel'));
	var wire = svg.querySelector('.pl-wire');
	var focus = svg.querySelector('.pl-focus');
	var count = hero.querySelector('.pl-step-count b');
	notes.forEach(function (li, i) {
		li.setAttribute('data-n', (i < 9 ? '0' : '') + (i + 1));
	});

	function ease(t) {
		return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
	}

	// Centre moves straight; width changes by ratio, so a 27 times zoom feels even.
	function between(a, b, t) {
		var w = a[2] * Math.pow(b[2] / a[2], t);
		var h = a[3] * Math.pow(b[3] / a[3], t);
		var cx = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - (a[0] + a[2] / 2)) * t;
		var cy = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - (a[1] + a[3] / 2)) * t;
		return [cx - w / 2, cy - h / 2, w, h];
	}

	function setBox(box) {
		svg.setAttribute('viewBox', box.map(function (v) {
			return v.toFixed(2);
		}).join(' '));
	}

	function clamp01(v) {
		return Math.max(0, Math.min(1, v));
	}

	var current = -2;
	function showNote(k) {
		if (k === current) {
			return;
		}
		current = k;
		notes.forEach(function (li, i) {
			li.classList.toggle('is-current', i === k);
		});
		hero.classList.toggle('is-zoomed', k >= 0);
		if (count) {
			count.textContent = k >= 0 ? '0' + (k + 1) : '00';
		}
		if (k >= 0 && window.Motion && notes[k]) {
			window.Motion.animate(notes[k], { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0px)'] }, { duration: 0.4, ease: [0.22, 1, 0.36, 1] });
		}
	}

	// The detail frames reshape to the screen, so a tall phone shows the whole roof,
	// lifted above the notes panel; the city frames keep filling the sheet.
	var F = frames;
	var stage = hero.querySelector('.pl-hero__stage');
	function fit(b) {
		// Detail frames are seen on the full sheet, so measure the stage, not the sheet's
		// current size (on phones the sheet grows once the zoom begins).
		var r = hero.classList.contains('is-pinned') && stage ? stage.getBoundingClientRect() : svg.getBoundingClientRect();
		if (!r.width || !r.height) {
			return b;
		}
		var ar = r.height / r.width;
		var w = ar > 1 ? b[2] * 0.82 : b[2];
		var h = ar > 1 ? b[3] * 0.82 : b[3];
		var cx = b[0] + w / 2;
		var cy = b[1] + h / 2;
		if (h / w < ar) {
			h = w * ar;
		} else {
			w = h / ar;
		}
		cy += h * (ar > 1 ? 0.16 : 0.06);
		return [cx - w / 2, cy - h / 2, w, h];
	}
	function refit() {
		var phone = window.innerWidth < 782;
		F = frames.map(function (b, i) {
			if (i === 0) {
				// Phones open on the east of the city, where the trunk reaches the plant.
				return phone ? [940, 280, 560, 420] : b;
			}
			// The finale keeps its full width on phones so the plant stays in frame.
			return i === frames.length - 1 ? fitWide(b) : fit(b);
		});
		Fcity = phone ? [260, -24, 1100, 1000] : frames[0];
	}
	var Fcity = frames[0];
	function fitWide(b) {
		var r = stage ? stage.getBoundingClientRect() : svg.getBoundingClientRect();
		if (!r.width || !r.height) {
			return b;
		}
		var ar = r.height / r.width;
		var h = Math.max(b[3], b[2] * ar);
		var w = h / ar;
		var cx = b[0] + b[2] / 2;
		var cy = b[1] + b[3] / 2;
		return [cx - w / 2, cy - h / 2, w, h];
	}
	refit();
	window.addEventListener('resize', refit);

	function progress(p) {
		var box;
		if (p < 0.06) {
			box = F[0];
		} else if (p < 0.2) {
			box = Fcity;
		} else if (p < 0.4) {
			box = between(Fcity, F[1], ease(clamp01((p - 0.2) / 0.16)));
		} else if (p < 0.6) {
			var t = clamp01((p - 0.4) / 0.16);
			box = t < 0.5 ? between(F[1], F[2], ease(t * 2)) : between(F[2], F[3], ease(t * 2 - 1));
		} else if (p < 0.8) {
			box = F[4];
		} else {
			box = between(F[4], F[5], ease(clamp01((p - 0.86) / 0.14)));
		}
		setBox(box);

		var landed = p < 0.6 ? 0 : Math.min(panels.length, Math.ceil(((p - 0.6) / 0.16) * panels.length));
		panels.forEach(function (pn, i) {
			pn.classList.toggle('is-off', i >= landed);
		});
		var wired = p >= 0.8;
		if (wire) {
			wire.classList.toggle('is-off', !wired);
		}
		if (focus) {
			focus.classList.toggle('is-on', wired);
		}
		showNote(p < 0.06 ? -1 : Math.min(notes.length - 1, Math.floor(p * 5)));
		if (!loading || p > 0.06) {
			loading = false;
			var share = p < 0.2 ? 1 / 3 : p < 0.4 ? 1 / 3 + (0.7 - 1 / 3) * ((p - 0.2) / 0.2) : p < 0.8 ? 0.7 : 1;
			lightTo(Math.round(lit.length * share));
		}
	}

	function still() {
		refit();
		setBox(F[0]);
		loading = false;
		lightTo(lit.length);
		current = -2;
		notes.forEach(function (li) {
			li.classList.remove('is-current');
		});
		hero.classList.remove('is-zoomed');
		panels.forEach(function (pn) {
			pn.classList.remove('is-off');
		});
		if (wire) {
			wire.classList.remove('is-off');
		}
		if (focus) {
			focus.classList.add('is-on');
		}
	}

	if (BJ && BJ.scene) {
		BJ.scene(hero, {
			length: 5,
			when: '(min-height: 560px)',
			onProgress: progress,
			onEnable: function () {
				current = -2;
				refit();
				progress(0);
			},
			onDisable: still,
		});
	} else {
		still();
	}
})();
