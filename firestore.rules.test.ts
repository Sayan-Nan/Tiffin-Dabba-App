import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = fs.existsSync(path.resolve('firestore.rules'))
  ? path.resolve('firestore.rules')
  : path.resolve('DRAFT_firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('rules enforce default-deny catch-all and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('rules require verified email and strict owner matching for all collections', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /request\.auth\.uid == userId/);
  assert.match(rulesText, /existing\(\)\.ownerId == request\.auth\.uid/);
});

test('rules cover all three blueprint collections with validation helpers and strict keys', () => {
  assert.match(rulesText, /match \/users\/\{userId\}\/config\/\{configId\}/);
  assert.match(rulesText, /match \/users\/\{userId\}\/mealEntries\/\{dateKey\}/);
  assert.match(rulesText, /match \/users\/\{userId\}\/monthlyBills\/\{monthKey\}/);
  assert.match(rulesText, /function isValidTiffinConfig/);
  assert.match(rulesText, /function isValidMealEntry/);
  assert.match(rulesText, /function isValidMonthlyBill/);
  assert.match(rulesText, /data\.keys\(\)\.hasAll/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
  assert.match(rulesText, /data\.updatedAt == request\.time/);
});

test('rules block oversized notes, invalid counts, and path/payload mismatches', () => {
  assert.match(rulesText, /data\.note\.size\(\) <= 200/);
  assert.match(rulesText, /data\.serviceName\.size\(\) <= 80/);
  assert.match(rulesText, /data\.vegCount >= 0/);
  assert.match(rulesText, /data\.vegCount <= 20/);
  assert.match(rulesText, /data\.dateKey == dateKey/);
  assert.match(rulesText, /data\.dateKey\[0:7\] == data\.monthKey/);
  assert.match(rulesText, /existing\(\)\.status == 'settled'/);
});
