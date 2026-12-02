import type { FastifyPluginAsync } from 'fastify';
import {
  ApiErrorSchema,
  PacketizeRequestSchema,
  PacketizeResponseSchema,
  toCarPlan,
  type PacketizeRequest,
  type PacketizeResponse,
} from '@netsim/shared';

export const packetizeRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: PacketizeRequest; Reply: PacketizeResponse }>(
    '/packetize',
    {
      schema: {
        tags: ['packetize'],
        summary: 'Split a file size or message into packets and cars',
        body: PacketizeRequestSchema,
        response: {
          200: PacketizeResponseSchema,
          400: { description: 'Invalid packetize request', ...ApiErrorSchema },
        },
      },
    },
    async ({ body }) => {
      const totalBytes =
        body.source === 'file' ? body.sizeBytes : new TextEncoder().encode(body.message).length;
      return toCarPlan(totalBytes);
    },
  );
};
