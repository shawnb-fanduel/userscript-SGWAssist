// ==UserScript==
// @name         SGW Assist
// @namespace    fanduel.com
// @version      0.15.0
// @description  Highlights possible concerns in SGW
// @author       Shawn Brooker
// @match        http*://*racing-sgw.prd.use2.racing.fndlint.net/*
// @match        http*://racing-sgw.stg.use2.racing.fndlint.net/*
// @match        http*://racing-sgw.int.use2.racing.fndlint.net/*
// @downloadURL  https://raw.githubusercontent.com/shawnb-fanduel/userscript-SGWAssist/refs/heads/main/app.user.js
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function () {
	'use strict';

	// Settings
	const colorLevels = {
		info: "#00aaff",
		warning: "#cca000",
		caution: "#cc6600",
		error: "#fe5f55",
		success: "#008844",
	};
	const validTrackCodes = {
		'GPX': [
			{ code: 'GPT', from: '2026-05-01', to: '2026-11-25' },
			{ code: 'GPM', from: '2026-11-26', to: '2026-12-31' }
		],
		'LRX': ['LRM'],
		'PRX': ['PIM']
	};
    // Track File Code -> expected TVG Card TVG Track Name
	const trackNameMap = {
		// ARC
		'ARCCHC': "CL - Club Hipico Concepcion (simulcast)",
		'ARCVSC':  "CL - Valparaiso Sporting Club (simulcast)",
		'ARCGVA': "BR - Gavea (simulcast)",
		'ARCSI':  "AR - San Isidro (simulcast)",
		'ARCCHS': "CL - Club Hipico Santiago (simulcast)",
		'ARCCPR': "PA - Presidente Remon (simulcast)",
		'ARCLAP': "UY - Las Piedras (simulcast)",
		'ARCMRN': "UY - Maronas (simulcast)",

		// South America (non-simulcast)
		'RASCHHCH': "CL - Hipodromo Chile",
		'RASARPAL':  "AR - Hipodromo Palermo",

		// Alternate (non-ARC) providers - also valid for the same track name
		'ARHAR':         "AR - Hipodromo Palermo",
		'ARSI':          "AR - San Isidro (simulcast)",
		'BRGVA':         "BR - Gavea (simulcast)",
		'CHLCHC':        "CL - Club Hipico Concepcion (simulcast)",
		'CHLCHS':        "CL - Club Hipico Santiago (simulcast)",
		'CHLHCH':        "CL - Hipodromo Chile",
		'CHLVSC':        "CL - Valparaiso Sporting Club (simulcast)",
		'[URUGUAY]MXS':  "UY - Las Piedras (simulcast)",
		'[URUGUAY]MRN':  "UY - Maronas (simulcast)",
	};
	// TVG Track Codes for Sweden/Nordic/German ATG tracks - Track File Code must start with ATG
	const atgTvgCodes = [
		'AA0', 'AAR', 'AAT', 'AAX', 'ABY', 'AL0', 'AMA', 'AO0', 'ARV', 'AXE', 'BER', 'BI0', 'BJ0', 'BL0', 'BM0', 'BN0',
		'BO0', 'BOL', 'BON', 'BPG', 'BT0', 'CH0', 'D3A', 'D3Z', 'DAR', 'DR0', 'ESK', 'FAR', 'FO0', 'FS0', 'GAV', 'GD0',
		'GGG', 'GGT', 'HA0', 'HAG', 'HAM', 'HB0', 'HOT', 'JA0', 'JA1', 'JGR', 'JO0', 'JY0', 'KA0', 'KAL', 'KAS', 'KL0',
		'KL1', 'KO0', 'KT0', 'KU0', 'LE0', 'LIN', 'LO0', 'LP0', 'LYC', 'MAI', 'MAP', 'MK0', 'MO0', 'N83', 'NY0', 'OD0',
		'OP0', 'ORO', 'OST', 'OV0', 'OVI', 'PO0', 'RAT', 'ROM', 'RV0', 'SE0', 'SI0', 'SKE', 'SO0', 'SOT', 'SOV', 'ST0',
		'TIN', 'TO0', 'UL0', 'UMA', 'V86', 'VA0', 'VAG', 'VE0', 'VIS', 'XAA', 'XBA', 'XCA', 'XDA', 'YL0'
	];
	const trackAssoc = {
		'ArenaRC': ['GB - Ascot', 'GB - Bangor-on-Dee', 'GB - Bath', 'GB - Brighton', 'GB - Chepstow', 'GB - Chester', '	GB - Doncaster',
			'GB - FFos Las', 'GB - Fontwell Park', 'GB - Hereford', 'GB - Hexham', 'GB - Lingfield', 'GB - Newbury', 'GB - Newcastle',
			'GB - Newton Abbot', 'GB - Plumpton', 'GB - Ripon', 'GB - Sedgefield', 'GB - Southwell', 'GB - Uttoxeter', 'GB - Windsor',
			'GB - Wolverhampton', 'GB - Worcester', 'GB - Yarmouth']
	}

	// Calls to functions wrapped in try-catch
	if (location.href.toLowerCase().includes('tvgcardlist')) {
		try {
			fn_HighlightSpecialCharactersInTrackName();
		} catch (error) {
			console.error('Error running fn_HighlightSpecialCharactersInTrackName:', error);
		}
		try {
			fn_ValidateTrackCodes();
		} catch (error) {
			console.error('Error running fn_ValidateTrackCodes:', error);
		}
		try {
			initTrackSettingsManager()
			fn_matchTrackRowsToSettings(window.customTrackSettings || []);
		} catch (error) {
			console.error('Error running fn_matchTrackRowsToSettings:', error);
		}
		try {
			fn_saveTrackData();
		} catch (error) {
			console.error('Error running fn_saveTrackData:', error);
		}
        try {
			fn_validateTrackNamesToFileCodes();
		} catch (error) {
			console.error('Error running fn_validateTrackNamesToFileCodes:', error);
		}
        try {
			fn_autoFillTrackName();
		} catch (error) {
			console.error('Error running fn_autoFillTrackName:', error);
		}
		try {
			fn_checkAusHarnessAndSkyCodes();
		} catch (error) {
			console.error('Error running fn_checkAusHarnessAndSkyCodes:', error);
		}
	}
	if (location.href.toLowerCase().includes('tvgcardid')) {
		try {
			fn_HighlightDates();
		} catch (error) {
			console.error('Error running fn_HighlightDates:', error);
		}
		try {
			fn_ShortenCells();
		} catch (error) {
			console.error('Error running fn_ShortenCells:', error);
		}
		try {
			fn_highlightSpecialCardsConfigMissing();
		} catch (error) {
			console.error('Error running fn_highlightSpecialCardsConfigMissing:', error);
		}
	}
	if (location.href.toLowerCase().includes('specialcards')) {
		try {
			fn_checkSpecialCardRaceRefs();
		} catch (error) {
			console.error('Error running fn_checkSpecialCardRaceRefs:', error);
		}
	}
	if (location.href.toLowerCase().includes('racebettype')) {
		// Short delay so the page's dropdowns are fully built
		setTimeout(() => {
			try {
				fn_selectPortNJ();
			} catch (error) {
				console.error('Error running fn_selectPortNJ:', error);
			}
			try {
				fn_watchWagerProfileForBetTypes();
			} catch (error) {
				console.error('Error running fn_watchWagerProfileForBetTypes:', error);
			}
		}, 500);
	}
	if (location.href.toLowerCase().includes('reportdifferentrunners')) {
		try {
			fn_highlightRunnerDiff();
		} catch (error) {
			console.error('Error running highlightRunnerDiff:', error);
		}
		try {
			fn_addTrackNameColumn();
			fn_addCutOffTextButton();
		} catch (error) {
			console.error('Error running fn_addTrackNameColumn:', error);
		}

	}
	if (location.href.toLowerCase().includes('dailyoverrideswp')) {
		try {
			fn_addEnabledTracksButton()
		} catch (error) {
			console.error('Error running fn_listEnabledTracks:', error);
		}
	}
	if (location.href.toLowerCase().includes('favoriteraces')) {
		try {
			fn_descriptionCharCounter();
		} catch (error) {
			console.error('Error running fn_descriptionCharCounter:', error);
		}
	}


	// ALL FUNCTIONS

	// Race Bet Type: profile that the Pool Blackouts table applies to
	const BLACKOUT_PROFILE = 'PORT-NJ';

	// Race Bet Type: bet types listed in the Wager Profile Pool Blackouts table.
	// If the table has a Wager Profile column, only rows for profileName are used.
	function fn_getBlacklistedBetTypes(profileName) {
		const table = document.getElementById('datatable_Wager_Profile_Pool_Blackouts');
		if (!table) {
			console.log('Pool Blackouts table not found');
			return [];
		}

		let betCol = -1;
		let profileCol = -1;
		table.querySelectorAll('thead th').forEach((th, i) => {
			const text = th.textContent;
			if (text.includes('Bet Type Pool Name')) betCol = i;
			else if (/wager profile/i.test(text) && !/id/i.test(text)) profileCol = i;
		});
		if (betCol === -1) {
			console.log('Bet Type Pool Name column not found');
			return [];
		}

		// No profile column: the table only describes BLACKOUT_PROFILE
		if (profileCol === -1 && profileName !== BLACKOUT_PROFILE) return [];

		const betTypes = [];
		table.querySelectorAll('tbody tr').forEach(row => {
			const cells = row.querySelectorAll('td');
			if (profileCol !== -1 && cells[profileCol]?.textContent.trim() !== profileName) return;
			const text = cells[betCol]?.textContent.trim();
			if (text) betTypes.push(text);
		});

		return betTypes;
	}

	// Race Bet Type: rebuild the SECOND BetTypePoolReferenceID dropdown for the selected profile.
	// Starts from the page's original list every time, so switching profiles brings options back.
	let betTypeOriginalOptions = null;
	function fn_refreshBetTypeOptions() {
		const selects = document.querySelectorAll('select#BetTypePoolReferenceID');
		if (selects.length < 2) {
			console.log(`Second bet type dropdown not found (found ${selects.length})`);
			return;
		}
		const select = selects[1];

		// Snapshot the untouched list the first time through
		if (!betTypeOriginalOptions) {
			betTypeOriginalOptions = Array.from(select.options).map(o => o.cloneNode(true));
		}

		const profileSelect = document.getElementById('TVGWagerProfileID');
		const profileName = profileSelect?.selectedOptions[0]?.textContent.trim() || '';
		const blacklisted = fn_getBlacklistedBetTypes(profileName);

		const previousValue = select.value;
		select.innerHTML = '';
		let removed = 0;
		betTypeOriginalOptions.forEach(original => {
			// Bet type is the text inside the parentheses, e.g. "123 (Exacta)"
			const m = original.textContent.match(/\(([^)]*)\)/);
			if (m && blacklisted.includes(m[1].trim())) {
				removed++;
				return;
			}
			select.appendChild(original.cloneNode(true));
		});

		// Keep the user's choice if it's still available
		if (Array.from(select.options).some(o => o.value === previousValue)) {
			select.value = previousValue;
		}

		console.log(`✓ Bet types for ${profileName || '(no profile)'}: removed ${removed} blacklisted option(s)`);
	}

	// Race Bet Type: re-filter whenever the wager profile changes.
	// Polls as well as listening, because select2/jQuery changes don't fire native events.
	function fn_watchWagerProfileForBetTypes() {
		const profileSelect = document.getElementById('TVGWagerProfileID');
		let lastValue = null;

		const check = () => {
			const value = profileSelect ? profileSelect.value : '';
			if (value === lastValue) return;
			lastValue = value;
			fn_refreshBetTypeOptions();
		};

		profileSelect?.addEventListener('change', check);
		setInterval(check, 300);
		check();
	}

	// Race Bet Type: auto-select PORT-NJ in the wager profile dropdown
	function fn_selectPortNJ() {
		const select = document.getElementById('TVGWagerProfileID');
		if (!select) {
			console.log('Wager profile dropdown not found');
			return;
		}

		const options = Array.from(select.querySelectorAll('option'));
		const portNJ = options.find(o => o.textContent.trim() === BLACKOUT_PROFILE);
		if (!portNJ) {
			console.log('PORT-NJ option not found');
			return;
		}

		options.forEach(o => o.removeAttribute('selected'));
		portNJ.setAttribute('selected', 'selected');
		select.value = portNJ.value;
		console.log('✓ Auto-selected PORT-NJ');
	}
	function fn_autoFillTrackName() {
		const SPAN_ID = 'select2-AxcisTrackCode-container';
		let lastAutoValue = '';
		let lastSelection = '';

		function apply() {
			const span = document.getElementById(SPAN_ID);
			const input = document.getElementById('TVGCardTVGTrackName');
			if (!span || !input) return;

			const selected = (span.getAttribute('title') || span.textContent || '').trim();
			if (!selected || selected === lastSelection) return;
			lastSelection = selected;

						// was: const match = trackNameMap.find(([re]) => re.test(selected));
			const code = selected.split(/\s/)[0].toUpperCase();
			const expectedName = trackNameMap[code];
			if (!expectedName) return;

            input.value = expectedName;
			lastAutoValue = expectedName;
			input.dispatchEvent(new Event('input', { bubbles: true }));
			input.dispatchEvent(new Event('change', { bubbles: true }));
			console.log(`Auto-filled TVG Card Track Name: "${expectedName}" (from "${selected}")`);
		}

		const observer = new MutationObserver(apply);
		observer.observe(document.body, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ['title'],
		});
		apply();
	}

    	function fn_validateTrackNamesToFileCodes() {
		const table = document.querySelector('#datatable_TVG_Card_List');
		if (!table) return;

		const colIndex = {};
		table.querySelectorAll('thead th').forEach((th, i) => {
			const label = th.getAttribute('aria-label') || '';
			if (label.startsWith('TVG Card TVG Track Name')) colIndex.name = i;
			else if (label.startsWith('Track File Code')) colIndex.file = i;
		});
		if (colIndex.name === undefined || colIndex.file === undefined) {
			console.warn('Track Name or Track File Code column not found');
			return;
		}

		// Reverse lookup: name -> list of valid codes (a track can have several providers)
		const nameToCodes = {};
		Object.entries(trackNameMap).forEach(([code, name]) => {
			(nameToCodes[name] = nameToCodes[name] || []).push(code);
		});

		let mismatches = 0;
		table.querySelectorAll('tbody tr').forEach(row => {
			const tds = row.querySelectorAll('td');
			const nameCell = tds[colIndex.name];
			const fileCell = tds[colIndex.file];
			if (!nameCell || !fileCell) return;

			const name = nameCell.textContent.trim();
			const file = fileCell.textContent.trim().toUpperCase();
			const expectedName = trackNameMap[file];
			const validCodes = nameToCodes[name];

			let problem = '';
			if (expectedName && name !== expectedName) {
				problem = `File code ${file} expects name: "${expectedName}"`;
			} else if (validCodes && !validCodes.includes(file)) {
				problem = `Name "${name}" expects file code: ${validCodes.join(' or ')}`;
			}

			if (problem) {
				[nameCell, fileCell].forEach(cell => {
					cell.style.setProperty('background-color', colorLevels.error, 'important');
					cell.title = problem;
				});
				mismatches++;
			}
		});
		console.log(`Track name/file code check: ${mismatches} mismatch(es)`);
	}

	// Card list checks:
	//   AU harness names must look like "AU1 - Tamworth" (generic "Australian Harness 1" -> error)
	//   Track File Codes starting with SKY -> warning (provider we generally don't use)
	//   AU tracks must use RASAU* file codes, HK tracks RASHK*, NZ/NZH tracks RASNZ*, JP tracks RASJP*, Swedish/Nordic ATG*, GB/IE GSA* -> error
	function fn_checkAusHarnessAndSkyCodes() {
		const table = document.querySelector('#datatable_TVG_Card_List');
		if (!table) return;

		const colIndex = {};
		table.querySelectorAll('thead th').forEach((th, i) => {
			const label = th.getAttribute('aria-label') || th.textContent.trim();
			if (label.startsWith('TVG Track Code')) colIndex.tvg = i;
			else if (label.startsWith('TVG Card TVG Track Name')) colIndex.name = i;
			else if (label.startsWith('Track File Code')) colIndex.file = i;
		});

		// Track File Code must start with prefix for these tracks
		const fileCodePrefixRules = [
			{ region: 'Australian', prefix: 'RASAU',
			  match: (name, tvg) => /^AU\d*\s*-/i.test(name) || /^AU\d*$/.test(tvg) || /australian\s+harness/i.test(name) },
			{ region: 'Hong Kong', prefix: 'RASHK',
			  match: (name) => /^hong\s*kong\b/i.test(name) },   // "Hong Kong Sha Tin", "Hong Kong Happy Valley"
			{ region: 'New Zealand', prefix: 'RASNZ',
			  match: (name) => /^NZH?\s*-/i.test(name) },        // "NZ - Ruakaka", "NZH - ..."
			{ region: 'Japanese', prefix: 'RASJP',
			  match: (name) => /^JP\s*-/i.test(name) },          // "JP - Kochi"
			{ region: 'Swedish/Nordic (ATG)', prefix: 'ATG',
			  // Known ATG TVG Track Codes (from TVG Track Code Reference), plus any SE/DK/NO/FI-named track
			  match: (name, tvg) => atgTvgCodes.includes(tvg) || /^(SE|DK|NO|FI)\s*-/i.test(name) },
			{ region: 'GB/IE', prefix: 'GSA',
			  match: (name) => /^(GB|IE)\s*-/i.test(name) },     // "GB - Ascot", "IE - Leopardstown"
			{ region: 'French', prefix: ['FT', 'FH'],
			  match: (name) => /^FR\s*-/i.test(name) },          // "FR - Vincennes"
		];

		let auErrors = 0;
		let prefixErrors = 0;
		let skyWarnings = 0;
		table.querySelectorAll('tbody tr').forEach(row => {
			const tds = row.querySelectorAll('td');
			const tvgCode = (tds[colIndex.tvg]?.textContent || '').trim().toUpperCase();
			const nameCell = tds[colIndex.name];
			const fileCell = tds[colIndex.file];

			// Australian harness naming
			if (nameCell) {
				const name = nameCell.textContent.trim();
				const isAuCode = /^AU\d+$/.test(tvgCode);
				const isGenericName = /australian\s+harness/i.test(name);
				if (isAuCode || isGenericName) {
					// Must start with "AU<n> - <venue>"; if the TVG code is AU<n>, the prefix must match it
					const m = name.match(/^(AU\d+) - \S/);
					let problem = '';
					if (!m) problem = `Expected name like "${isAuCode ? tvgCode : 'AU1'} - <Venue>"`;
					else if (isAuCode && m[1] !== tvgCode) problem = `Name prefix ${m[1]} does not match TVG Track Code ${tvgCode}`;
					if (problem) {
						nameCell.style.setProperty('background-color', colorLevels.error, 'important');
						nameCell.title = problem;
						auErrors++;
					}
				}
			}

			// Required Track File Code prefixes by region (error if missing)
			if (fileCell && nameCell) {
				const name = nameCell.textContent.trim();
				const file = fileCell.textContent.trim().toUpperCase();
				const rule = fileCodePrefixRules.find(r => r.match(name, tvgCode));
				const prefixes = rule ? [].concat(rule.prefix) : [];   // prefix can be a string or an array
				if (rule && !prefixes.some(p => file.startsWith(p))) {
					fileCell.style.setProperty('background-color', colorLevels.error, 'important');
					fileCell.title = `${rule.region} tracks must use a Track File Code starting with ${prefixes.join(' or ')} (found "${file || 'blank'}")`;
					prefixErrors++;
				}
			}

			// SKY data provider
			if (fileCell) {
				const file = fileCell.textContent.trim().toUpperCase();
				// Don't override an error already flagged by another check
				if (/^SKY/.test(file) && fileCell.style.backgroundColor === '') {
					fileCell.style.setProperty('background-color', colorLevels.warning, 'important');
					fileCell.title = 'SKY data provider - not normally used';
					skyWarnings++;
				}
			}
		});
		console.log(`[SGW Assist] AU harness names: ${auErrors} error(s); file code prefixes: ${prefixErrors} error(s); SKY file codes: ${skyWarnings} warning(s)`);
	}

	function fn_HighlightDates() {
		try {
			console.log('Highlight dates & times started');
			const table = document.querySelector('#datatable_TVG_Race_List');
			if (!table) {
				console.log('Table not found');
				return;
			}
			const headers = table.querySelectorAll('thead th');
			let postTimeColIndex = -1;
			headers.forEach((header, index) => {
				const normalized = header.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
				if (normalized === 'tvg race post time') {
					postTimeColIndex = index + 1; // nth-child is 1-based
				}
			});
			if (postTimeColIndex === -1) {
				console.warn('Could not find "TVG Race Post Time" column.');
				return;
			}
			const tbody = table.querySelector('tbody');
			if (!tbody) {
				console.log('Tbody not found');
				return;
			}
			const cardDate = document.querySelector(
				'body > div.container-fluid > div:nth-child(1) > div > h6 > a:nth-child(1)'
			)?.innerText.trim();
			const rows = Array.from(tbody.querySelectorAll("tr"));
			let prevTime = null;
			rows.forEach((row) => {
				const cell = row.querySelector(`td:nth-child(${postTimeColIndex})`);
				if (!cell) return;

				const cellText = cell.textContent.trim();
				if (!cellText) return;

				const todayDate = new Date().toISOString().slice(0, 10);
				if (cellText.includes(todayDate) && !cellText.includes(cardDate)) {
					cell.style.backgroundColor = colorLevels.warning;
				}

				const dateObj = new Date(cellText);
				if (isNaN(dateObj)) return;

				const hours = dateObj.getHours();
				const minutes = dateObj.getMinutes();
				const seconds = dateObj.getSeconds();
				const timeInSeconds = hours * 3600 + minutes * 60 + seconds;

				if (hours >= 2 && hours < 4) {
					cell.style.backgroundColor = colorLevels.caution;
				}

				if (prevTime !== null && dateObj < prevTime) {
					cell.style.backgroundColor = colorLevels.info;
				}
				prevTime = dateObj;
			});
		} catch (error) {
			console.error('Error in fn_HighlightDates:', error);
		}
	}

    	function fn_descriptionCharCounter() {
		console.log('[SGW Assist] fn_descriptionCharCounter started');
		const MAX = 20; // must be < 20
		const SEL = 'input[name="Description"]';

		function getCounter(input) {
			let counter = input.nextElementSibling;
			if (counter && counter.classList.contains('sgw-char-counter')) return counter;

			counter = document.createElement('small');
			counter.className = 'sgw-char-counter';
			counter.style.cssText = 'display:block; text-align:right; margin-top:2px;';
			input.insertAdjacentElement('afterend', counter);
			console.log('[SGW Assist] Char counter attached to', input);
			return counter;
		}

		function update(input) {
			const counter = getCounter(input);
			const len = input.value.length;
			const text = `${len} / ${MAX}`;
			if (counter.textContent !== text) counter.textContent = text;
			counter.style.color =
				len > MAX ? colorLevels.error :
				len >= MAX - 2 ? colorLevels.warning :
				colorLevels.success;
			counter.style.fontWeight = len > MAX ? 'bold' : 'normal';
		}

		const refreshAll = () => document.querySelectorAll(SEL).forEach(update);

		// 1. Typing
		document.addEventListener('input', e => {
			if (e.target.matches?.(SEL)) update(e.target);
		});

		// 2. Edit link clicked -> formEdit() fills the field, then we refresh
		document.addEventListener('click', e => {
			const link = e.target.closest?.('a[onclick*="formEdit"]');
			if (!link) return;
			console.log('[SGW Assist] Edit clicked, waiting for modal');
			[0, 50, 200, 500].forEach(ms => setTimeout(refreshAll, ms));
		}, true);

		// 3. Modal added or shown (class/style changes)
		let pending = false;
		new MutationObserver(() => {
			if (pending) return;
			pending = true;
			requestAnimationFrame(() => { pending = false; refreshAll(); });
		}).observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['class', 'style'],
		});

		refreshAll();
	}

	// Function Definitions
	function fn_HighlightSpecialCharactersInTrackName() {
		// Define a list of special characters to look for
		const specialCharsRegex = /[\\\/<>&%]/g;

		// Get the table headers to find the "TVG Card TVG Track Name" column
		const headers = document.querySelectorAll('#datatable_TVG_Card_List th');
		let trackNameColIndex = -1;

		headers.forEach((header, index) => {
			if (header.textContent.trim() === 'TVG Card TVG Track Name') {
				trackNameColIndex = index + 1; // Since nth-child is 1-based
			}
		});

		if (trackNameColIndex === -1) {
			console.log('Track Name column not found');
			return;
		}

		// Get the tbody from the table with id="datatable_TVG_Card_List"
		const tbody = document.querySelector('#datatable_TVG_Card_List tbody');
		if (!tbody) {
			console.log('Tbody not found');
			return;
		}

		// Loop through each row in the table body
		const rows = tbody.querySelectorAll("tr");
		rows.forEach(row => {
			// Locate the specific cell(s) where track names are stored based on the dynamic index
			const trackNameCell = row.querySelector(`td:nth-child(${trackNameColIndex})`);
			if (trackNameCell) {
				const cellText = trackNameCell.textContent.trim();
				// Check if the cell contains any special characters
				if (specialCharsRegex.test(cellText)) {
					// Highlight the cell by changing its background color
					trackNameCell.style.backgroundColor = colorLevels.warning;
				}
			}
		});
	}

	function fn_ValidateTrackCodes() {
		// Find the index for the TVG Track Code column
		const headers = document.querySelectorAll('#datatable_TVG_Card_List th');
		let tvgTrackCodeColIndex = -1;
		let itspTrackCodeColIndex = -1;

		headers.forEach((header, index) => {
			const headerText = header.textContent.trim();
			if (headerText === 'TVG Track Code') {
				tvgTrackCodeColIndex = index + 1; // Adjust for nth-child being 1-based
			} else if (headerText === 'ITSP Track Code') {
				itspTrackCodeColIndex = index + 1; // Adjust for nth-child being 1-based
			}
		});

		if (tvgTrackCodeColIndex === -1 || itspTrackCodeColIndex === -1) {
			console.log('TVG or ITSP Track Code column not found');
			return;
		}

		// Get the tbody from the table with id="datatable_TVG_Card_List"
		const tbody = document.querySelector('#datatable_TVG_Card_List tbody');
		if (!tbody) {
			console.log('Tbody not found');
			return;
		}

		const cardDate = fn_getCardDate();

		// Loop through each row in the table body
		const rows = tbody.querySelectorAll("tr");
		rows.forEach(row => {
			// Get the TVG Track Code cell based on the column index
			const tvgTrackCodeCell = row.querySelector(`td:nth-child(${tvgTrackCodeColIndex})`);
			const itspTrackCodeCell = row.querySelector(`td:nth-child(${itspTrackCodeColIndex})`);

			if (tvgTrackCodeCell && itspTrackCodeCell) {
				const tvgTrackCode = tvgTrackCodeCell.textContent.trim();
				const itspTrackCode = itspTrackCodeCell.textContent.trim();

				const allowed = fn_getValidItspCodes(tvgTrackCode, cardDate);
				// null = no rule for this track/date, so nothing to check
				if (allowed && !allowed.includes(itspTrackCode)) {
					itspTrackCodeCell.style.backgroundColor = colorLevels.error;
					itspTrackCodeCell.title = `Expected for ${cardDate}: ${allowed.join(' or ')}`;
				}
			}
		});
	}

	function fn_getValidItspCodes(tvgTrackCode, date) {
		const rules = validTrackCodes[tvgTrackCode];
		if (!rules) return null;

		const codes = rules
			.filter(r => typeof r === 'string' ||
				(date && (!r.from || date >= r.from) && (!r.to || date <= r.to)))
			.map(r => typeof r === 'string' ? r : r.code);

		return codes.length ? codes : null;
	}

	function fn_getCardDate() {
		// Two inputs have id="CardDate" (one is hidden in the Edit modal), so target the date picker form
		const input = document.querySelector('form[action="tvgCardList"] input[name="CardDate"]');
		if (input?.value) return input.value;

		const param = new URLSearchParams(location.search).get('CardDate');
		if (param) return param.slice(0, 10);

		const link = document.querySelector('a[href*="processTVGCard?CardDate="]');
		const m = link?.getAttribute('href').match(/CardDate=(\d{4}-\d{2}-\d{2})/);
		return m ? m[1] : null;
	}

	function fn_ShortenCells() {
		const table = document.querySelector('#datatable_TVG_Race_List'); // Target the correct table
		if (!table) return; // Exit if the table is not found

		const headers = table.querySelectorAll('th'); // Find all table header cells
		const columnsToCheck = ['TVG Race Conditions', 'Analyst Verdict']; // Array of column names to check
		let columnIndices = {}; // Object to store column indices

		// Find the index for each column name in the array
		headers.forEach((header, index) => {
			const columnName = header.textContent.trim();
			if (columnsToCheck.includes(columnName)) {
				columnIndices[columnName] = index;
			}
		});

		if (Object.keys(columnIndices).length === 0) return; // Exit if none of the columns are found
		const rows = table.getElementsByTagName("tr");
		for (let i = 0; i < rows.length; i++) {
			const cells = rows[i].getElementsByTagName("td");

			// Loop through each column that needs to be checked
			for (const columnName of columnsToCheck) {
				const columnIndex = columnIndices[columnName];

				if (cells.length > columnIndex) {
					let cellText = cells[columnIndex].innerText;

					// If the cell text is longer than 30 characters, truncate and append "[...]"
					if (cellText.length > 30) {
						cellText = cellText.slice(0, 30) + "[...]";
						// Update the cell text
						cells[columnIndex].innerText = cellText;
					}
				}
			}
		}
	}

    function fn_highlightRunnerDiff() {
        // Get the table headers to find the relevant columns
        const headers = document.querySelectorAll('#datatable_Report_Different_Runners th');
        let tvgHorsesColIndex = -1;
        let utRunnersColIndex = -1;
        // Find column indices by looking at aria-label attributes
        for (let i = 0; i < headers.length; i++) {
            const ariaLabel = headers[i].getAttribute('aria-label');
            if (ariaLabel && ariaLabel.includes('Number Of TVG Horses')) {
                tvgHorsesColIndex = i + 1; // nth-child is 1-based
            } else if (ariaLabel && ariaLabel.includes('Number Of UT Runners')) {
                utRunnersColIndex = i + 1;
            }
        }
        // Check if both columns were found
        if (tvgHorsesColIndex == -1 || utRunnersColIndex == -1) {
            console.log('Column(s) not found:', 'TVG Horses:', tvgHorsesColIndex, 'UT Runners:', utRunnersColIndex);
            return;
        }
        // Get the tbody from the table
        const tbody = document.querySelector('#datatable_Report_Different_Runners tbody');
        if (!tbody) {
            console.log('Tbody not found');
            return;
        }
        // Loop through each row in the table body
        const rows = tbody.querySelectorAll('tr');
        let warningRows = 0;
        let errorRows = 0;
        for (let j = 0; j < rows.length; j++) {
            const row = rows[j];
            // Get the cells for both columns
            const tvgHorsesCell = row.children[tvgHorsesColIndex - 1]; // Convert to 0-based for children
            const utRunnersCell = row.children[utRunnersColIndex - 1];
            if (tvgHorsesCell && utRunnersCell) {
                // Get text content of UT Runners cell
                const utRunnersText = utRunnersCell.textContent.trim();
                // Check if UT Runners is blank
                const isUtRunnersBlank = utRunnersText == '';
                // Get the numeric values from the cells
                const tvgHorsesCount = parseInt(tvgHorsesCell.textContent.trim(), 10) || 0;
                const utRunnersCount = isUtRunnersBlank ? 0 : parseInt(utRunnersText, 10) || 0;
                // Calculate absolute difference
                const diff = Math.abs(tvgHorsesCount - utRunnersCount);
                // Apply different highlight colors to entire row based on difference magnitude and blank status
                if (diff == 1 || isUtRunnersBlank) {
                    // Yellow for difference of exactly 1 or blank UT Runners
                    row.style.setProperty('background-color', colorLevels.warning, 'important');
                    warningRows++;
                } else if (diff >= 2) {
                    // Red for difference of 2 or more (but not blank)
                    row.style.setProperty('background-color', colorLevels.error, 'important');
                    errorRows++;
                }
            }
        }
        console.log(`Runner difference check completed. Found ${warningRows} rows with difference of 1 or blank UT Runners, and ${errorRows} rows with difference >= 2.`);
    }

	function fn_highlightSpecialCardsConfigMissing() {
		const table = document.querySelector('#datatable_TVG_Race_List');
		if (!table) return;

		const headers = table.querySelectorAll('thead th');
		let configColIndex = -1;
		let conditionsColIndex = -1;

		headers.forEach((header, index) => {
			const text = header.textContent.trim().toLowerCase();
			if (text.includes("special cards config")) configColIndex = index;
			if (text.includes("tvg race conditions")) conditionsColIndex = index;
		});

		if (configColIndex === -1 || conditionsColIndex === -1) return;

		// Insert new header after the config column
		const headerRow = table.querySelector('thead tr');
		const newHeader = document.createElement('th');
		newHeader.textContent = "Race Ref";
		headerRow.insertBefore(newHeader, headerRow.children[configColIndex + 1]);

		const rows = table.querySelectorAll('tbody tr');

		rows.forEach(row => {
			const cells = row.querySelectorAll('td');

			// --- Highlight "Add New Config" Cells ---
			if (cells.length > configColIndex) {
				const configCell = cells[configColIndex];
				const link = configCell.querySelector('a');
				const linkText = link ? link.textContent.trim().toLowerCase() : "";
				if (linkText.includes('add new config')) {
					configCell.style.backgroundColor = colorLevels.warning;
				}
			}

			// --- Extract "IND R4" or similar from TVG Race Conditions ---
			let raceRefText = "";
			if (cells.length > conditionsColIndex) {
				const conditionText = cells[conditionsColIndex].textContent.trim();
				const match = conditionText.match(/\b([A-Z]{2,4})\s*[-–]\s*(?:RACE\s*)?R\s*([0-9]{1,2})\b/i);
				if (match) {
					raceRefText = `${match[1]} R${match[2]}`;
				}
			}

			// --- Insert Race Ref Cell after config column ---
			const newCell = document.createElement('td');
			newCell.textContent = raceRefText;
			row.insertBefore(newCell, cells[configColIndex + 1]);
		});
	}

	// Special Cards: pull "DMR - R5" from Special TVG Race Conditions into a "Race Ref" column
	// and compare it with the Linked TVG Track Code / Linked TVG Race Number.
	//   race number wrong            -> error
	//   race right, track code wrong -> caution
	function fn_checkSpecialCardRaceRefs() {
		const tables = document.querySelectorAll('table[id^="datatable_Special_Cards"]');
		tables.forEach(table => {
			const headers = Array.from(table.querySelectorAll('thead th'));
			const col = name => headers.findIndex(th => th.textContent.trim() === name);

			const conditionsCol = col('Special TVG Race Conditions');
			const linkedTrackCol = col('Linked TVG Track Code');
			const linkedRaceCol = col('Linked TVG Race Number');
			const insertAfterCol = col('Special TVG Race Number');

			if ([conditionsCol, linkedTrackCol, linkedRaceCol, insertAfterCol].includes(-1)) {
				console.log(`[SGW Assist] Special Cards columns not found in #${table.id}`);
				return;
			}

			// New header right after "Special TVG Race Number" so it stays visible
			const newHeader = document.createElement('th');
			newHeader.textContent = 'Race Ref';
			headers[insertAfterCol].after(newHeader);

			let errors = 0;
			let cautions = 0;
			table.querySelectorAll('tbody tr').forEach(row => {
				const cells = row.querySelectorAll('td');
				if (cells.length <= Math.max(conditionsCol, linkedTrackCol, linkedRaceCol)) return; // e.g. "Nothing found" row

				const conditions = cells[conditionsCol].textContent.trim();
				const linkedTrack = cells[linkedTrackCol].textContent.trim().toUpperCase();
				const linkedRace = parseInt(cells[linkedRaceCol].textContent.trim(), 10);

				// AU / AU1 / AU2 mappings are often a wrong default (first in the alphabetical track list).
				// Highlight the linked track code, and the track name beside it (e.g. "AU1 - Cobram").
				if (/^AU\d*$/.test(linkedTrack)) {
					const auCells = [cells[linkedTrackCol]];
					const nameCell = cells[linkedTrackCol + 1];
					if (/^AU\d*\s*-/i.test(nameCell?.textContent.trim() || '')) auCells.push(nameCell);
					auCells.forEach(cell => {
						cell.style.setProperty('background-color', colorLevels.caution, 'important');
						cell.title = 'AU mapping - check this is not the default selection';
					});
					cautions++;
				}

				const newCell = document.createElement('td');
				// Finds "DMR - R8" anywhere in the text (it may follow a stakes name, e.g. "Red Carpet S. DMR - R8").
				// Case-sensitive on purpose so ordinary words like "Older - R5" don't match.
				const match = conditions.match(/\b([A-Z][A-Z0-9]{1,3})\s*[-–]\s*(?:RACE|Race|R)\s*(\d{1,2})\b/);

				if (match) {
					const track = match[1].toUpperCase();
					const race = parseInt(match[2], 10);
					newCell.textContent = `${track} Race${race}`;

					const raceOk = race === linkedRace;
					const trackOk = track === linkedTrack;
					const linkedText = `${linkedTrack || '?'} Race${isNaN(linkedRace) ? '?' : linkedRace}`;

					if (!raceOk) {
						newCell.style.setProperty('background-color', colorLevels.error, 'important');
						newCell.title = `Linked to ${linkedText}`;
						errors++;
					} else if (!trackOk) {
						newCell.style.setProperty('background-color', colorLevels.caution, 'important');
						newCell.title = `Race matches, but linked track is ${linkedTrack || '(blank)'}`;
						cautions++;
					}
				}

				cells[insertAfterCol].after(newCell);
			});

			console.log(`[SGW Assist] Special Cards race refs: ${errors} error(s), ${cautions} caution(s)`);
		});
	}

    function fn_matchTrackRowsToSettings(trackSettings) {
        const table = document.querySelector("#datatable_TVG_Card_List");
        if (!table) return;
        const headers = table.querySelectorAll("thead th");
        const colIndex = {};
        headers.forEach((th, i) => {
            const label = th.getAttribute("aria-label") || "";
            if (label.includes("TVG Track Code")) colIndex.tvg = i;
            else if (label.includes("ITSP Track Code")) colIndex.itsp = i;
            else if (label.includes("Track File Code")) colIndex.file = i;
            else if (label.includes("Advance Code")) colIndex.adv = i;
            else if (label.includes("TVG Stream Track Code")) colIndex.stream = i;
            else if (label.includes("Replay Track Code")) colIndex.replay = i;
        });
        const rows = table.querySelectorAll("tbody tr");
        const seenTVGCodes = new Set();
        rows.forEach((row, rowIndex) => {
            const tds = row.querySelectorAll("td");
            if (tds.length === 0) return;
            const tvgCell = tds[colIndex.tvg];
            const itspCell = tds[colIndex.itsp];
            const fileCell = tds[colIndex.file];
            const advCell = colIndex.adv !== undefined ? tds[colIndex.adv] : null;
            const streamCell = colIndex.stream !== undefined ? tds[colIndex.stream] : null;
            const replayCell = colIndex.replay !== undefined ? tds[colIndex.replay] : null;
            const tvgText = tvgCell?.innerText.trim() || "";
            const itspText = itspCell?.innerText.trim() || "";
            const fileText = fileCell?.innerText.trim() || "";
            const advText = advCell?.innerText.trim() || "";
            const streamText = streamCell?.innerText.trim() || "";
            const replayText = replayCell?.innerText.trim() || "";
            seenTVGCodes.add(tvgText);
            const setting = trackSettings.find(s => tvgText === s.tvgTrackCode);
            if (!setting) return;
            let hasError = false;
            // ITSP Code
            if (itspText !== setting.itspTrackCode) {
                itspCell.style.backgroundColor = colorLevels.error;
                itspCell.title = `Expected: ${setting.itspTrackCode}`;
                hasError = true;
            } else {
                itspCell.style.backgroundColor = colorLevels.success;
                itspCell.title = "";
            }
            // Track File Code
            if (fileText !== setting.trackFileCode) {
                fileCell.style.backgroundColor = colorLevels.error;
                fileCell.title = `Expected: ${setting.trackFileCode}`;
                hasError = true;
            } else {
                fileCell.style.backgroundColor = colorLevels.success;
                fileCell.title = "";
            }
            // Advance Code
            if (setting.advanceCode !== undefined && advCell) {
                if (advText !== setting.advanceCode) {
                    advCell.style.backgroundColor = colorLevels.error;
                    advCell.title = `Expected: ${setting.advanceCode}`;
                    hasError = true;
                } else {
                    advCell.style.backgroundColor = colorLevels.success;
                    advCell.title = "";
                }
            } else if (advCell) {
                advCell.style.backgroundColor = "";
                advCell.title = "";
            }
            // Stream Track Code
            if (setting.streamTrackCode !== undefined && streamCell) {
                if (streamText !== setting.streamTrackCode) {
                    streamCell.style.backgroundColor = colorLevels.error;
                    streamCell.title = `Expected: ${setting.streamTrackCode}`;
                    hasError = true;
                } else {
                    streamCell.style.backgroundColor = colorLevels.success;
                    streamCell.title = "";
                }
            }
            // Replay Code
            if (setting.replayCode !== undefined && replayCell) {
                if (replayText !== setting.replayCode) {
                    replayCell.style.backgroundColor = colorLevels.error;
                    replayCell.title = `Expected: ${setting.replayCode}`;
                    hasError = true;
                } else {
                    replayCell.style.backgroundColor = colorLevels.success;
                    replayCell.title = "";
                }
            }
            if (!hasError) {
                console.log(`✅ Row ${rowIndex + 1} passed validation.`);
            } else {
                console.warn(`❌ Row ${rowIndex + 1} failed validation.`);
            }
        });
        // Alert if any trackSettings didn't match any row
        const unusedSettings = trackSettings
        .filter(setting => !seenTVGCodes.has(setting.tvgTrackCode))
        .map(s => s.tvgTrackCode);
        if (unusedSettings.length > 0) {
            alert("⚠️ These track settings were not matched to any row:\n" + unusedSettings.join(", "));
        }
    }

	// add things to the page
	function initTrackSettingsManager() {
		const LOCAL_STORAGE_KEY = "customTrackSettings";

		// Load custom settings from localStorage
		let trackSettings = [];
		try {
			const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
			if (stored) {
				trackSettings = JSON.parse(stored);
				console.log("✅ Loaded saved trackSettings from localStorage");
			}
		} catch (e) {
			console.error("❌ Failed to parse stored trackSettings:", e);
		}

		// Make available globally
		window.customTrackSettings = trackSettings;

		// Inject button if not already there
		const buttonContainer = document.querySelector(".dt-buttons");
		if (buttonContainer && !document.getElementById("loadTrackSettingsBtn")) {
			const btn = document.createElement("button");
			btn.id = "loadTrackSettingsBtn";
			btn.className = "dt-button"; // match existing style
			btn.textContent = "Load trackSettings";
			buttonContainer.appendChild(btn);

			btn.addEventListener("click", () => {
				const input = prompt("Paste your updated trackSettings JSON:");

				if (!input) return;

				try {
					const parsed = JSON.parse(input);
					if (!Array.isArray(parsed)) throw new Error("Input must be a JSON array");

					localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsed));
					window.customTrackSettings = parsed;

					alert("✅ New trackSettings saved. Reapplying settings...");
					fn_matchTrackRowsToSettings(window.customTrackSettings || []);
				} catch (err) {
					alert("❌ Invalid JSON:\n" + err.message);
				}
			});
		}
	}
})();



// Function 1: Save track data with 30-day expiration
function fn_saveTrackData() {
	const table = document.querySelector("#datatable_TVG_Card_List");
	if (!table) return;

	const headers = table.querySelectorAll("thead th");
	const colIndex = {};

	headers.forEach((th, i) => {
		const label = th.getAttribute("aria-label") || "";
		if (label.includes("TVG Track Code")) colIndex.tvg = i;
		else if (label.includes("Track Name")) colIndex.name = i;
		else if (label.includes("ITSP Track Code")) colIndex.itsp = i;
	});

	if (colIndex.tvg === undefined || colIndex.name === undefined || colIndex.itsp === undefined) {
		console.warn("Could not find all required columns for track data");
		return;
	}

	// Get existing data from GM storage
	let trackData = {};
	try {
		const stored = GM_getValue('sgw_track_data', '{}');
		trackData = JSON.parse(stored);
	} catch (e) {
		console.error("Error parsing stored track data:", e);
		trackData = {};
	}

	const now = Date.now();
	const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000);

	// Clean out data older than 30 days
	Object.keys(trackData).forEach(key => {
		if (trackData[key].timestamp < thirtyDaysAgo) {
			delete trackData[key];
		}
	});

	// Extract new data from table
	const tbody = table.querySelector("tbody");
	if (tbody) {
		const rows = tbody.querySelectorAll("tr");
		rows.forEach(row => {
			const cells = row.querySelectorAll("td");
			if (cells.length > Math.max(colIndex.tvg, colIndex.name, colIndex.itsp)) {
				const tvgCode = cells[colIndex.tvg]?.textContent.trim();
				const trackName = cells[colIndex.name]?.textContent.trim();
				const itspCode = cells[colIndex.itsp]?.textContent.trim();

				if (tvgCode && trackName && itspCode) {
					trackData[tvgCode] = {
						tvgCode: tvgCode,
						trackName: trackName,
						itspCode: itspCode,
						timestamp: now
					};
				}
			}
		});
	}

	// Save back to GM storage
	try {
		GM_setValue('sgw_track_data', JSON.stringify(trackData));
		console.log(`Saved ${Object.keys(trackData).length} track entries`);
	} catch (e) {
		console.error("Error saving track data:", e);
	}
}

// Function 2: Retrieve stored track data
function fn_getTrackData(tvgCode = null) {
	try {
		const stored = GM_getValue('sgw_track_data', '{}');
		const trackData = JSON.parse(stored);
		const now = Date.now();
		const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000);

		// Clean expired data
		Object.keys(trackData).forEach(key => {
			if (trackData[key].timestamp < thirtyDaysAgo) {
				delete trackData[key];
			}
		});

		if (tvgCode) {
			return trackData[tvgCode] || null;
		}

		return trackData;
	} catch (e) {
		console.error("Error retrieving track data:", e);
		return tvgCode ? null : {};
	}
}

function fn_addTrackNameColumn() {
	const table = document.querySelector("#datatable_Report_Different_Runners");
	if (!table) {
		console.warn("Different Runners table not found");
		return;
	}

	// Get stored track data
	const trackData = fn_getTrackData();

	// Find the TVG Track Code column index
	const headers = table.querySelectorAll("thead th");
	let tvgCodeIndex = -1;

	headers.forEach((th, i) => {
		const text = th.textContent.trim();
		if (text === "TVG Track Code") {
			tvgCodeIndex = i;
		}
	});

	if (tvgCodeIndex === -1) {
		console.warn("TVG Track Code column not found");
		return;
	}

	// Add header for Track Name column (insert after TVG Track Code)
	const headerRow = table.querySelector("thead tr");
	const newHeader = document.createElement("th");
	newHeader.textContent = "Track Name";
	newHeader.className = "sorting";
	newHeader.tabIndex = 0;
	newHeader.setAttribute("aria-controls", "datatable_Report_Different_Runners");
	newHeader.setAttribute("rowspan", "1");
	newHeader.setAttribute("colspan", "1");
	newHeader.setAttribute("aria-label", "Track Name: activate to sort column ascending");

	// Insert after TVG Track Code header
	const tvgHeader = headers[tvgCodeIndex];
	tvgHeader.parentNode.insertBefore(newHeader, tvgHeader.nextSibling);

	// Add Track Name cells to each row
	const tbody = table.querySelector("tbody");
	if (tbody) {
		const rows = tbody.querySelectorAll("tr");
		rows.forEach(row => {
			const cells = row.querySelectorAll("td");
			if (cells.length > tvgCodeIndex) {
				const tvgCode = cells[tvgCodeIndex].textContent.trim();
				const trackInfo = trackData[tvgCode];

				// Create new cell
				const newCell = document.createElement("td");
				if (trackInfo && trackInfo.trackName) {
					newCell.textContent = trackInfo.trackName;
				} else {
					newCell.textContent = "—"; // Em dash for unknown
					newCell.style.color = "#999";
					newCell.title = "Track name not found in saved data";
				}

				// Insert after TVG Track Code cell
				const tvgCell = cells[tvgCodeIndex];
				tvgCell.parentNode.insertBefore(newCell, tvgCell.nextSibling);
			}
		});
	}

	console.log("Track Name column added to Different Runners report");
}


function fn_addCutOffTextButton() {
	const buttonContainer = document.querySelector(".dt-buttons");
	if (buttonContainer && !document.getElementById("createCutOffTextBtn")) {
		const btn = document.createElement("button");
		btn.id = "createCutOffTextBtn";
		btn.className = "dt-button"; // match existing style
		btn.textContent = "Create CutOff Text";
		btn.onclick = function () {
			fn_createCutOffText();
		};
		buttonContainer.appendChild(btn);
		console.log("Create CutOff Text button added");
	}
}

function fn_createCutOffText() {
	const table = document.querySelector("#datatable_Report_Different_Runners");
	if (!table) {
		console.warn("Different Runners table not found");
		return;
	}

	// Find column indexes
	const headers = table.querySelectorAll("thead th");
	let tvgCodeIndex = -1;
	let trackNameIndex = -1;
	let raceNumberIndex = -1;
	let utRunnersIndex = -1;

	headers.forEach((th, i) => {
		const text = th.textContent.trim();
		if (text === "TVG Track Code") tvgCodeIndex = i;
		else if (text === "Track Name") trackNameIndex = i;
		else if (text === "TVG Race Number") raceNumberIndex = i;
		else if (text === "Number Of UT Runners") utRunnersIndex = i;
	});

	if (tvgCodeIndex === -1 || raceNumberIndex === -1 || utRunnersIndex === -1) {
		console.warn("Required columns not found");
		alert("Error: Could not find required columns in table");
		return;
	}

	// Collect data by track
	const trackMap = {};
	const tbody = table.querySelector("tbody");
	if (tbody) {
		const rows = tbody.querySelectorAll("tr");
		rows.forEach(row => {
			const cells = row.querySelectorAll("td");
			if (cells.length > Math.max(tvgCodeIndex, raceNumberIndex, utRunnersIndex)) {
				const tvgCode = cells[tvgCodeIndex].textContent.trim();
				const trackName = trackNameIndex !== -1 ? cells[trackNameIndex].textContent.trim() : tvgCode;
				const raceNumber = parseInt(cells[raceNumberIndex].textContent.trim());
				const utRunners = cells[utRunnersIndex].textContent.trim();

				if (!trackMap[tvgCode]) {
					trackMap[tvgCode] = {
						trackName: trackName,
						races: [],
						hasBlank: false
					};
				}

				const isBlank = utRunners === "" || utRunners === "—";
				if (isBlank) {
					trackMap[tvgCode].hasBlank = true;
				}

				trackMap[tvgCode].races.push({
					number: raceNumber,
					hasUT: !isBlank
				});
			}
		});
	}

	// Generate cutoff text only for tracks with blanks
	const outputLines = ["LATE NIGHT RACING:"];
	const trackOutputs = [];

	Object.keys(trackMap).forEach(tvgCode => {
		const track = trackMap[tvgCode];

		// Skip tracks that have no blanks
		if (!track.hasBlank) {
			return;
		}


		// Skip tracks that have no blanks
		if (!track.hasBlank) {
			return;
		}

		track.races.sort((a, b) => a.number - b.number);

		// Find the last race with UT runners (before the blanks start)
		let lastOfferedRace = 0;
		track.races.forEach(race => {
			if (race.hasUT) {
				lastOfferedRace = Math.max(lastOfferedRace, race.number);
			}
		});

		if (lastOfferedRace > 0) {
			let raceText;
			if (lastOfferedRace === 1) {
				raceText = "Race 1 offered";
			} else {
				raceText = `Races 1 - ${lastOfferedRace} offered`;
			}

			trackOutputs.push(`${track.trackName}; ${raceText}`);
		}
	});

	// Sort alphabetically by track name
	trackOutputs.sort((a, b) => a.localeCompare(b));

	// Add sorted tracks to output
	outputLines.push(...trackOutputs);

	// Join and copy to clipboard
	const outputText = outputLines.join("\n");

	// Copy to clipboard using GM function
	if (typeof GM_setClipboard !== 'undefined') {
		GM_setClipboard(outputText);
		alert("Cutoff text copied to clipboard!");
	} else {
		// Fallback to navigator.clipboard
		navigator.clipboard.writeText(outputText).then(() => {
			alert("Cutoff text copied to clipboard!");
		}).catch(err => {
			console.error("Failed to copy to clipboard:", err);
			alert("Copy failed. Text:\n\n" + outputText);
		});
	}
}


function fn_addEnabledTracksButton() {
	const buttonContainer = document.querySelector(".dt-buttons");
	if (buttonContainer && !document.getElementById("listEnabledTracksBtn")) {
		const btn = document.createElement("button");
		btn.id = "listEnabledTracksBtn";
		btn.className = "dt-button";
		btn.textContent = "List Enabled Tracks";
		btn.onclick = function () {
			fn_listEnabledTracks();
		};
		buttonContainer.appendChild(btn);
		console.log("List Enabled Tracks button added");
	}
}

function fn_listEnabledTracks() {
	const table = document.querySelector("#datatable_Daily_Overrides__Wager_Profile");
	if (!table) {
		console.warn("TVG Card List table not found");
		return;
	}

	// Find column indexes
	const headers = table.querySelectorAll("thead th");
	let trackNameIndex = -1;
	let tvgCodeIndex = -1;
	let isActiveIndex = -1;

	headers.forEach((th, i) => {
		const label = th.getAttribute("aria-label") || "";
		if (label.includes("Track Name")) trackNameIndex = i;
		else if (label.includes("TVG Track Code")) tvgCodeIndex = i;
		else if (label.includes("TVG Card Wager Profile Track Is Active")) isActiveIndex = i;
	});

	if (trackNameIndex === -1 || isActiveIndex === -1) {
		console.warn("Required columns not found");
		alert("Error: Could not find required columns in table");
		return;
	}

	// Collect enabled tracks
	const enabledTracks = [];
	const tbody = table.querySelector("tbody");
	if (tbody) {
		const rows = tbody.querySelectorAll("tr");
		rows.forEach(row => {
			const cells = row.querySelectorAll("td");
			if (cells.length > Math.max(trackNameIndex, isActiveIndex)) {
				const trackName = cells[trackNameIndex].textContent.trim();
				const tvgCode = tvgCodeIndex !== -1 ? cells[tvgCodeIndex].textContent.trim() : "";
				const isActiveCell = cells[isActiveIndex];

				// Check if the cell contains "Enabled" text in the label
				const label = isActiveCell.querySelector("label");
				if (label && label.textContent.trim() === "Enabled") {
					// Also check if the checkbox is actually checked
					const checkbox = isActiveCell.querySelector("input[type='checkbox']");
					if (checkbox && checkbox.checked) {
						enabledTracks.push(trackName);
					}
				}
			}
		});
	}

	// Sort alphabetically
	enabledTracks.sort((a, b) => a.localeCompare(b));

	// Create output text (one track per line)
	const outputText = enabledTracks.join("\n");

	// Copy to clipboard
	if (typeof GM_setClipboard !== 'undefined') {
		GM_setClipboard(outputText);
		console.log("Enabled tracks copied to clipboard:");
		console.log(outputText);
		alert(`${enabledTracks.length} enabled tracks copied to clipboard!`);
	} else {
		navigator.clipboard.writeText(outputText).then(() => {
			console.log("Enabled tracks copied to clipboard:");
			console.log(outputText);
			alert(`${enabledTracks.length} enabled tracks copied to clipboard!`);
		}).catch(err => {
			console.error("Failed to copy to clipboard:", err);
			alert("Copy failed. Tracks:\n\n" + outputText);
		});
	}
}
