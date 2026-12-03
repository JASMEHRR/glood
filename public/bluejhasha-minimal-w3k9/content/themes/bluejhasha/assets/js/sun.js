/*
 * Today's sun over Chandigarh, for the almanac arc on the home page.
 * Sunrise and sunset come from the standard solar position equations (the same ones
 * NOAA publishes), so nothing is fetched. The server already printed today's figure;
 * this script moves the sun to the current minute, redraws the hour ticks and the
 * dateline for the visitor's day, and keeps them current.
 */
( function () {
	'use strict';

	var RAD = Math.PI / 180;
	var DAY_MS = 86400000;
	var J1970 = 2440588;
	var J2000 = 2451545;
	var OBLIQUITY = RAD * 23.4397;
	var J0 = 0.0009;
	var SVG_NS = 'http://www.w3.org/2000/svg';

	// The arc: quadratic curve from (40,170) through control (600,-90) to (1160,170).
	var P0 = { x: 40, y: 170 };
	var P1 = { x: 600, y: -90 };
	var P2 = { x: 1160, y: 170 };

	function toDays( date ) {
		return date.valueOf() / DAY_MS - 0.5 + J1970 - J2000;
	}

	function fromJulian( j ) {
		return new Date( ( j + 0.5 - J1970 ) * DAY_MS );
	}

	function sunTimes( date, lat, lon ) {
		var lw = RAD * -lon;
		var phi = RAD * lat;
		var d = toDays( date );
		var n = Math.round( d - J0 - lw / ( 2 * Math.PI ) );
		var ds = J0 + lw / ( 2 * Math.PI ) + n;
		var M = RAD * ( 357.5291 + 0.98560028 * ds );
		var C = RAD * ( 1.9148 * Math.sin( M ) + 0.02 * Math.sin( 2 * M ) + 0.0003 * Math.sin( 3 * M ) );
		var L = M + C + RAD * 102.9372 + Math.PI;
		var dec = Math.asin( Math.sin( OBLIQUITY ) * Math.sin( L ) );
		var noon = J2000 + ds + 0.0053 * Math.sin( M ) - 0.0069 * Math.sin( 2 * L );
		var cosW = ( Math.sin( RAD * -0.833 ) - Math.sin( phi ) * Math.sin( dec ) ) / ( Math.cos( phi ) * Math.cos( dec ) );
		if ( cosW < -1 || cosW > 1 ) {
			return null;
		}
		var w = Math.acos( cosW );
		var set = J2000 + ( J0 + ( w + lw ) / ( 2 * Math.PI ) + n ) + 0.0053 * Math.sin( M ) - 0.0069 * Math.sin( 2 * L );
		var rise = noon - ( set - noon );
		return { rise: fromJulian( rise ), set: fromJulian( set ) };
	}

	var clock = new Intl.DateTimeFormat( 'en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' } );
	var dateEn = new Intl.DateTimeFormat( 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' } );
	var dateHi = new Intl.DateTimeFormat( 'hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' } );
	var hourOnly = new Intl.DateTimeFormat( 'en-GB', { hour: 'numeric', minute: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' } );

	function time( date ) {
		return clock.format( date ).replace( /\s?(am|pm)$/i, function ( m ) {
			return ' ' + m.trim().toLowerCase();
		} );
	}

	function span( ms ) {
		var minutes = Math.max( 0, Math.round( ms / 60000 ) );
		var h = Math.floor( minutes / 60 );
		var m = minutes % 60;
		return h + ' h ' + ( m < 10 ? '0' : '' ) + m + ' m';
	}

	function setText( root, selector, text ) {
		var el = root.querySelector( selector );
		if ( el ) {
			el.textContent = text;
		}
	}

	function lerp( a, b, t ) {
		return { x: a.x + ( b.x - a.x ) * t, y: a.y + ( b.y - a.y ) * t };
	}

	function pointAt( t ) {
		return lerp( lerp( P0, P1, t ), lerp( P1, P2, t ), t );
	}

	// First whole hour (India time) after the given moment.
	function nextWholeHour( date ) {
		var parts = hourOnly.format( date ).split( ':' );
		var minutes = parseInt( parts[ 1 ], 10 );
		return new Date( date.valueOf() + ( 60 - minutes ) * 60000 - date.getSeconds() * 1000 - date.getMilliseconds() );
	}

	function drawTicks( figure, rise, set ) {
		var group = figure.querySelector( '[data-sun-ticks]' );
		if ( ! group ) {
			return;
		}
		while ( group.firstChild ) {
			group.removeChild( group.firstChild );
		}
		for ( var h = nextWholeHour( rise ); h < set; h = new Date( h.valueOf() + 3600000 ) ) {
			var x = ( 40 + 1120 * ( h - rise ) / ( set - rise ) ).toFixed( 1 );
			var tick = document.createElementNS( SVG_NS, 'line' );
			tick.setAttribute( 'class', 'al-sun__tick' );
			tick.setAttribute( 'x1', x );
			tick.setAttribute( 'x2', x );
			tick.setAttribute( 'y1', '170' );
			tick.setAttribute( 'y2', '178' );
			tick.setAttribute( 'vector-effect', 'non-scaling-stroke' );
			group.appendChild( tick );
		}
	}

	function render( figure ) {
		var lat = parseFloat( figure.getAttribute( 'data-lat' ) );
		var lon = parseFloat( figure.getAttribute( 'data-lon' ) );
		var city = figure.getAttribute( 'data-city' ) || 'the city';
		if ( isNaN( lat ) || isNaN( lon ) ) {
			return;
		}

		var now = new Date();
		var today = sunTimes( now, lat, lon );
		if ( ! today ) {
			return;
		}

		var t;
		var status;
		if ( now < today.rise ) {
			t = 0;
			status = 'The sun rises over ' + city + ' at ' + time( today.rise ) + '.';
		} else if ( now > today.set ) {
			var tomorrow = sunTimes( new Date( now.valueOf() + DAY_MS ), lat, lon );
			t = 1;
			status = 'The sun has set over ' + city + '. It rises again at ' + ( tomorrow ? time( tomorrow.rise ) : 'dawn' ) + '.';
		} else {
			t = ( now - today.rise ) / ( today.set - today.rise );
			status = span( today.set - now ) + ' of daylight left over ' + city + ' today.';
		}

		setText( figure, '[data-sun-date]', dateEn.format( now ) );
		setText( figure, '[data-sun-date-hi]', dateHi.format( now ) );
		setText( figure, '[data-sun-rise]', time( today.rise ) );
		setText( figure, '[data-sun-set]', time( today.set ) );
		setText( figure, '[data-sun-status]', status );
		drawTicks( figure, today.rise, today.set );

		var sunPoint = pointAt( t );
		var sun = figure.querySelector( '.al-sun__sun' );
		if ( sun ) {
			sun.setAttribute( 'cx', sunPoint.x.toFixed( 1 ) );
			sun.setAttribute( 'cy', sunPoint.y.toFixed( 1 ) );
		}

		// The travelled part of the arc is the same curve cut at t (de Casteljau).
		var done = figure.querySelector( '.al-sun__done' );
		if ( done ) {
			var control = lerp( P0, P1, t );
			done.setAttribute( 'd', 'M40 170 Q' + control.x.toFixed( 1 ) + ' ' + control.y.toFixed( 1 ) + ' ' + sunPoint.x.toFixed( 1 ) + ' ' + sunPoint.y.toFixed( 1 ) );
		}
		figure.classList.add( 'is-live' );
	}

	function start() {
		var figures = document.querySelectorAll( '[data-sun]' );
		Array.prototype.forEach.call( figures, render );
		window.setInterval( function () {
			Array.prototype.forEach.call( figures, render );
		}, 60000 );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
}() );
