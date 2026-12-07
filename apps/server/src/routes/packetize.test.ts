import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { LIMITS, type ApiError, type PacketizeResponse } from '@netsim/shared';
import { buildApp } from '../app.js';

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

async function packetize(payload: object) {
  app ??= await buildApp();
  return app.inject({ method: 'POST', url: '/api/packetize', payload });
}

describe('POST /api/packetize', () => {
  it('returns a file car plan whose bytes sum to the declared size', async () => {
    const res = await packetize({ source: 'file', fileName: 'essay.pdf', sizeBytes: 1_000_000 });

    expect(res.statusCode).toBe(200);
    const body = res.json<PacketizeResponse>();
    expect(body.totalBytes).toBe(1_000_000);
    expect(body.cars.reduce((sum, car) => sum + car.bytes, 0)).toBe(1_000_000);
  });

  it('uses the shared plan for a UTF-8 message', async () => {
    const message = 'Hello Oregon 🌲';
    const res = await packetize({ source: 'message', message });

    expect(res.statusCode).toBe(200);
    expect(res.json<PacketizeResponse>()).toMatchObject({
      totalBytes: 17,
      packetSizeBytes: LIMITS.packetSizeBytes,
      packetCount: 1,
      cars: [{ id: 'car-0', seq: 0, firstPacket: 0, lastPacket: 0, bytes: 17 }],
    });
  });

  it.each([
    ['empty file name', { source: 'file', fileName: '', sizeBytes: 1 }],
    ['overlong file name', { source: 'file', fileName: 'x'.repeat(256), sizeBytes: 1 }],
    ['zero file size', { source: 'file', fileName: 'a', sizeBytes: 0 }],
    ['over-limit file size', { source: 'file', fileName: 'a', sizeBytes: 10_000_001 }],
    ['fractional file size', { source: 'file', fileName: 'a', sizeBytes: 1.5 }],
    ['empty message', { source: 'message', message: '' }],
    ['overlong message', { source: 'message', message: 'x'.repeat(141) }],
    ['extra field', { source: 'file', fileName: 'a', sizeBytes: 1, extra: true }],
  ])('rejects %s with VALIDATION_ERROR', async (_label, payload) => {
    const res = await packetize(payload);

    expect(res.statusCode).toBe(400);
    expect(res.json<ApiError>().error.code).toBe('VALIDATION_ERROR');
  });

  it.each([
    ['file name at maximum length', { source: 'file', fileName: 'x'.repeat(255), sizeBytes: 1 }],
    ['file size at maximum', { source: 'file', fileName: 'a', sizeBytes: LIMITS.fileMaxBytes }],
    ['message at maximum length', { source: 'message', message: 'x'.repeat(140) }],
  ])('accepts %s', async (_label, payload) => {
    const res = await packetize(payload);

    expect(res.statusCode).toBe(200);
    expect(res.json<PacketizeResponse>().totalBytes).toBeGreaterThan(0);
  });
});
