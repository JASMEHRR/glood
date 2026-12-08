/**
 * Solar savings calculator (pattern bluejhasha/calculator).
 * All figures come from data- attributes on the form, so they can be edited
 * in the block editor. The maths lives in estimate() so it can be tested on its own.
 */
( function () {
	'use strict';

	var DAYS_PER_MONTH = 365 / 12;

	function subsidyFor( kw ) {
		// PM Surya Ghar: Muft Bijli Yojana, homes only.
		var first = Math.min( kw, 2 ) * 30000;
		var third = Math.max( 0, Math.min( kw, 3 ) - 2 ) * 18000;
		return Math.min( first + third, 78000 );
	}

	function estimate( input, cfg ) {
		var bill = Number( input.bill );
		var rate = Number( input.rate );
		if ( ! ( bill > 0 ) || ! ( rate > 0 ) ) {
			return { error: 'Enter your monthly bill and the price per unit.' };
		}
		var monthlyUnits = bill / rate;
		var perKwMonth = cfg.unitsPerKwDay * DAYS_PER_MONTH;
		var maxKw = input.type === 'business' ? cfg.businessMaxKw : cfg.homeMaxKw;
		var kw = Math.round( ( monthlyUnits / perKwMonth ) * 2 ) / 2;
		var note = '';

		if ( kw < 1 ) {
			kw = 1;
			note = 'Your use is small, so this shows the smallest common system, 1 kW.';
		}
		if ( kw > maxKw ) {
			kw = maxKw;
			note = 'Shown at ' + maxKw + ' kW. Bigger systems are sized at the roof visit.';
		}
		var roof = Number( input.roof );
		if ( roof > 0 ) {
			var roofKw = Math.floor( ( roof / cfg.sqftPerKw ) * 2 ) / 2;
			if ( roofKw < 1 ) {
				return { error: 'About ' + cfg.sqftPerKw + ' sq ft is needed for 1 kW. A roof visit can check other spaces.' };
			}
			if ( roofKw < kw ) {
				kw = roofKw;
				note = 'Limited by your roof area. Panels on ' + roof + ' sq ft cover part of your bill.';
			}
		}

		var yearlyUnits = kw * cfg.unitsPerKwDay * 365;
		var usedUnits = Math.min( yearlyUnits, monthlyUnits * 12 );
		var saving = usedUnits * rate;
		var costLow = kw * cfg.costPerKwLow;
		var costHigh = kw * cfg.costPerKwHigh;
		var subsidy = input.type === 'business' ? 0 : subsidyFor( kw );
		var netLow = Math.max( 0, costLow - subsidy );
		var netHigh = Math.max( 0, costHigh - subsidy );

		return {
			kw: kw,
			note: note,
			costLow: costLow,
			costHigh: costHigh,
			subsidy: subsidy,
			netLow: netLow,
			netHigh: netHigh,
			saving: saving,
			paybackLow: saving > 0 ? netLow / saving : null,
			paybackHigh: saving > 0 ? netHigh / saving : null,
			co2Kg: yearlyUnits * cfg.co2KgPerUnit,
		};
	}

	function money( n ) {
		return '₹' + ( Math.round( n / 100 ) * 100 ).toLocaleString( 'en-IN' );
	}

	function years( n ) {
		var v = Math.round( n * 10 ) / 10;
		return ( v % 1 === 0 ? v.toFixed( 0 ) : v.toFixed( 1 ) );
	}

	function range( a, b, format ) {
		return format( a ) === format( b ) ? format( a ) : format( a ) + ' to ' + format( b );
	}

	function co2( kg ) {
		return kg >= 1000 ? years( kg / 1000 ) + ' tonnes' : Math.round( kg ) + ' kg';
	}

	function readConfig( form ) {
		var d = form.dataset;
		return {
			unitsPerKwDay: Number( d.unitsPerKwDay ) || 4,
			costPerKwLow: Number( d.costPerKwLow ) || 50000,
			costPerKwHigh: Number( d.costPerKwHigh ) || 70000,
			sqftPerKw: Number( d.sqftPerKw ) || 100,
			co2KgPerUnit: Number( d.co2KgPerUnit ) || 0.727,
			homeMaxKw: Number( d.homeMaxKw ) || 10,
			businessMaxKw: Number( d.businessMaxKw ) || 100,
		};
	}

	function setup( root ) {
		var form = root.querySelector( '.ss-calc__form' );
		var result = root.querySelector( '.ss-calc__result' );
		if ( ! form || ! result ) {
			return;
		}
		var cfg = readConfig( form );
		var out = {};
		result.querySelectorAll( '[data-out]' ).forEach( function ( el ) {
			out[ el.getAttribute( 'data-out' ) ] = el;
		} );
		var subsidyRow = out.subsidy && out.subsidy.parentElement;

		function render() {
			var type = form.querySelector( 'input[name="type"]:checked' );
			var r = estimate( {
				bill: form.elements.bill.value,
				rate: form.elements.rate.value,
				roof: form.elements.roof.value,
				type: type ? type.value : 'home',
			}, cfg );

			result.classList.toggle( 'is-empty', Boolean( r.error ) );
			if ( r.error ) {
				out.note.textContent = r.error;
				out.note.hidden = false;
				return;
			}
			out.size.textContent = years( r.kw );
			out.note.textContent = r.note;
			out.note.hidden = ! r.note;
			out.cost.textContent = range( r.costLow, r.costHigh, money );
			out.subsidy.textContent = r.subsidy ? money( r.subsidy ) : 'Homes only';
			if ( subsidyRow ) {
				subsidyRow.classList.toggle( 'is-muted', ! r.subsidy );
			}
			out.net.textContent = range( r.netLow, r.netHigh, money );
			out.saving.textContent = money( r.saving );
			out.payback.textContent = r.paybackLow === null ? 'n/a' : range( r.paybackLow, r.paybackHigh, years ) + ' years';
			out.co2.textContent = co2( r.co2Kg );
		}

		form.addEventListener( 'input', render );
		form.addEventListener( 'change', render );
		form.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
		} );
		render();
	}

	window.BJCalculator = { estimate: estimate };

	function init() {
		document.querySelectorAll( '.ss-calc' ).forEach( setup );
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
}() );
