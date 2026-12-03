/*
 * Today's sun over Chandigarh, for the almanac arc on the home page.
 * Sunrise and sunset come from the standard solar position equations (the same ones
 * NOAA publishes), so nothing is fetched. The server already printed today's times;
 * this script moves the sun to the current minute and keeps it there.
 */
( function () {
	'use strict';

	var RAD = Math.PI / 180;
	var DAY_MS = 86400000;
	var J1970 = 2440588;
	var J2000 = 2451545;
	var OBLIQUITY = RAD * 23.4397;
	var J0 = 0.0009;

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

	var clock = new Intl.DateTimeFormat( 'en-IN', {
		hour: 'numeric',
		minute: '2-digit',
		hour12: true,
		timeZone: 'Asia/Kolkata',
	} );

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

		setText( figure, '[data-sun-rise]', time( today.rise ) );
		setText( figure, '[data-sun-set]', time( today.set ) );
		setText( figure, '[data-sun-length]', span( today.set - today.rise ) );
		setText( figure, '[data-sun-status]', status );

		var path = figure.querySelector( '.al-sun__path' );
		var sun = figure.querySelector( '.al-sun__sun' );
		var done = figure.querySelector( '.al-sun__done' );
		if ( path && sun && typeof path.getTotalLength === 'function' ) {
			var point = path.getPointAtLength( path.getTotalLength() * t );
			sun.setAttribute( 'cx', point.x.toFixed( 1 ) );
			sun.setAttribute( 'cy', point.y.toFixed( 1 ) );
		}
		if ( done ) {
			done.style.strokeDasharray = t.toFixed( 4 ) + ' 1';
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
