import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/utils/prisma.js';

after(async () => { await prisma.$disconnect(); });

const bad = 'javascript:alert(1)';
const row = { title: 't', company: 'c', location: 'l', source: 'TEST', url: bad };

test('job.create rejects non-http(s) URLs', async () => {
  await assert.rejects(() => prisma.job.create({ data: row }), /Invalid job URL/);
});
test('job.createMany rejects non-http(s) URLs', async () => {
  await assert.rejects(() => prisma.job.createMany({ data: [row] }), /Invalid job URL/);
});
test('job.update rejects non-http(s) URLs', async () => {
  await assert.rejects(() => prisma.job.update({ where: { id: 'x' }, data: { url: bad } }), /Invalid job URL/);
});
test('job.upsert rejects non-http(s) URLs', async () => {
  await assert.rejects(
    () => prisma.job.upsert({ where: { url: 'https://example.com/x' }, create: row, update: {} }),
    /Invalid job URL/
  );
});
