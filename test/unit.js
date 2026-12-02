// Offline checks on the built package (run `npm run build` first): id and area
// parsing, and the trigger's signature check against the signing Lyre's server does.
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const DIST = path.join(__dirname, '..', 'dist');
const { parseIds, parseAreas } = require(path.join(DIST, 'nodes/LyreLeads/shared/transforms.js'));
const { signatureIsValid } = require(
	path.join(DIST, 'nodes/LyreLeadsTrigger/LyreLeadsTrigger.node.js'),
);

let n = 0;
const ok = (name, fn) => {
	fn();
	n++;
	console.log('ok  ' + name);
};

ok('ids from a comma list', () => assert.deepEqual(parseIds('101, 102,103'), [101, 102, 103]));
ok('ids from an array of numbers and strings', () =>
	assert.deepEqual(parseIds([5, '6', 6]), [5, 6]),
);
ok('one number', () => assert.deepEqual(parseIds(42), [42]));
ok('newlines and semicolons', () => assert.deepEqual(parseIds('1\n2;3'), [1, 2, 3]));
ok('empty is empty', () => assert.deepEqual(parseIds(''), []));
ok('a non-id throws with the value', () => assert.throws(() => parseIds('12, abc'), /"abc"/));
ok('a fraction throws', () => assert.throws(() => parseIds('1.5'), /"1.5"/));
ok('zero throws', () => assert.throws(() => parseIds('0'), /"0"/));

ok('areas one per line keep their commas', () =>
	assert.deepEqual(parseAreas('Houston, Texas\nAustin, Texas\n'), [
		'Houston, Texas',
		'Austin, Texas',
	]),
);
ok('areas by semicolon', () =>
	assert.deepEqual(parseAreas('Houston, Texas; springfield-missouri-b2c98c'), [
		'Houston, Texas',
		'springfield-missouri-b2c98c',
	]),
);
ok('areas from an array', () => assert.deepEqual(parseAreas([' Odense ', '']), ['Odense']));
ok('windows line endings', () =>
	assert.deepEqual(parseAreas('Aarhus\r\nOdense'), ['Aarhus', 'Odense']),
);

// The server's signing, copied from webhooks.js: HMAC-SHA256 over "<ts>.<body>", hex,
// sent as "sha256=<digest>".
const serverSign = (secret, ts, body) =>
	crypto.createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex');
const secret = 'whsec_' + 'ab'.repeat(24);
const body = JSON.stringify({
	event: 'signal.detected',
	created_at: '2026-12-02T14:00:00Z',
	data: { name: 'Acme Roofing' },
});
const now = 1_800_000_000;
const ts = String(now - 10);
const sig = 'sha256=' + serverSign(secret, ts, body);
ok('a delivery the server signed passes', () =>
	assert.equal(signatureIsValid(secret, ts, sig, body, now), true),
);
ok('a changed body fails', () =>
	assert.equal(signatureIsValid(secret, ts, sig, body.replace('Acme', 'Evil'), now), false),
);
ok('another secret fails', () =>
	assert.equal(signatureIsValid(secret + 'x', ts, sig, body, now), false),
);
ok('a delivery older than five minutes fails', () =>
	assert.equal(
		signatureIsValid(
			secret,
			String(now - 301),
			'sha256=' + serverSign(secret, String(now - 301), body),
			body,
			now,
		),
		false,
	),
);
ok('no signature fails', () =>
	assert.equal(signatureIsValid(secret, ts, undefined, body, now), false),
);
ok('a short signature fails without throwing', () =>
	assert.equal(signatureIsValid(secret, ts, 'sha256=ab', body, now), false),
);
ok('a non-numeric timestamp fails', () =>
	assert.equal(signatureIsValid(secret, 'soon', sig, body, now), false),
);

console.log(`\n${n} passed`);
