import test from 'node:test';
import assert from 'node:assert/strict';
import { HISTORY_LIMIT, addEntry, removeEntry, replaceEntry, restoreEntries, validEntries } from '../js/domain/history.js';
import { createLetter, letterFromFile, printedFields } from '../js/domain/letter.js';
import { packLetter, readLetter } from '../js/infrastructure/pdfData.js';

const entry = (id, at, subject = id) => ({ id, at, type: 'pdf', name: `${id}.pdf`, letter: { subject } });
const ids = list => list.map(e => e.id);

test('newest first, repeats move up, and the list is capped', () => {
  let list = addEntry(addEntry([], entry('a', 1)), entry('b', 2));
  assert.deepEqual(ids(list), ['b', 'a']);
  list = addEntry(list, entry('a2', 3, 'a'));
  assert.deepEqual(ids(list), ['a2', 'b']);
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) list = addEntry(list, entry(`n${i}`, 10 + i));
  assert.equal(list.length, HISTORY_LIMIT);
});

test('a deleted entry returns to its place', () => {
  const list = [entry('c', 3), entry('b', 2), entry('a', 1)];
  const left = removeEntry(list, 'b');
  assert.deepEqual(ids(left), ['c', 'a']);
  assert.deepEqual(restoreEntries(left, [list[1]]), list);
});

test('damaged storage is ignored', () => {
  assert.deepEqual(validEntries({}), []);
  assert.deepEqual(validEntries([null, { id: 1 }, entry('a', 1)]).length, 1);
});

test('a letter survives the trip through the file', () => {
  const letter = { ...createLetter('ar'), subject: 'طلب تسجيل 🌱', body: '<p>نص</p>', fontSize: 12 };
  const file = new TextEncoder().encode(`%PDF-1.3\n${packLetter(printedFields(letter))}\n%%EOF`);
  assert.deepEqual(letterFromFile(readLetter(file.buffer)), letter);
  assert.equal(readLetter(new TextEncoder().encode('%PDF-1.3').buffer), null);
});

test('hidden fields and the quotation stay out of the file', () => {
  const fields = printedFields({ ...createLetter('ar'), refOn: false, refNo: 'secret', quote: { phone: '010' } });
  assert.ok(!('refNo' in fields) && !('quote' in fields));
});

test('values edited in the file cannot break the form', () => {
  const l = letterFromFile({ lang: 'xx', size: 'A9', fontSize: 9000, date: '"><b>', sigLine: 'no', body: 5, evil: 1 });
  assert.deepEqual(l, createLetter('ar'));
});

test('replacing keeps the id, moves to the top and adds nothing', () => {
  const list = replaceEntry([entry('b', 2), entry('a', 1)], 'a', entry('x', 3));
  assert.deepEqual(ids(list), ['a', 'b']);
  assert.equal(list[0].letter.subject, 'x');
});
