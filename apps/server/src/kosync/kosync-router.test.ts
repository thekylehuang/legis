import { User } from '@legis/common';
import { Request, Response } from 'express';
import { vi } from 'vitest';
import { KosyncRepository } from './kosync-repository';
import { kosyncRouter } from './kosync-router';
import { UserRepository } from './user-repository';

type RouteHandler = (req: Request, res: Response, next?: () => void) => Promise<void> | void;

function getRouteHandlers(method: 'get' | 'put' | 'post', path: string): RouteHandler[] {
  const layer = kosyncRouter.stack.find(
    (entry: any) => entry.route?.path === path && entry.route?.methods?.[method]
  );
  if (!layer || !layer.route) {
    throw new Error(`Route ${method.toUpperCase()} ${path} not found`);
  }
  return layer.route.stack.map((s: any) => s.handle);
}

function createMockResponse() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

type MockRequest = {
  header?: (name: string) => string | undefined;
  body?: unknown;
  user?: User;
};

async function runHandlers(
  handlers: RouteHandler[],
  req: MockRequest,
  res: ReturnType<typeof createMockResponse>
) {
  for (const handler of handlers) {
    let calledNext = false;
    await handler(req as Request, res as Response, () => {
      calledNext = true;
    });
    if (!calledNext) {
      break;
    }
  }
}

describe('kosync-router', () => {
  const mockUser: User = {
    id: 1,
    username: 'testuser',
    password_hash: 'hashed-password',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(UserRepository, 'login').mockResolvedValue(mockUser);
  });

  describe('PUT /syncs/progress', () => {
    const handlers = getRouteHandlers('put', '/syncs/progress');

    it('accepts percentage: 0 (start of book)', async () => {
      const payload = {
        document: 'doc-123',
        progress: '/body/DocFragment[1]/body/p[1]',
        percentage: 0,
        device: 'Kindle',
        device_id: 'device-1',
      };
      const expected = { id: 1, user_id: mockUser.id, ...payload };
      const upsertSpy = vi.spyOn(KosyncRepository, 'upsert').mockResolvedValue(expected as any);

      const req = {
        header: (name: string) =>
          name === 'x-auth-user' ? 'testuser' : name === 'x-auth-key' ? 'secret' : undefined,
        body: payload,
      };
      const res = createMockResponse();

      await runHandlers(handlers, req, res);

      expect(res.status).toHaveBeenCalledTimes(1);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledTimes(1);
      expect(res.json).toHaveBeenCalledWith(expected);
      expect(upsertSpy).toHaveBeenCalledWith(mockUser.id, payload);
    });

    it('returns 400 when percentage is missing', async () => {
      const upsertSpy = vi.spyOn(KosyncRepository, 'upsert');
      const req = {
        header: (name: string) =>
          name === 'x-auth-user' ? 'testuser' : name === 'x-auth-key' ? 'secret' : undefined,
        body: {
          document: 'doc-123',
          progress: '/body/DocFragment[1]/body/p[1]',
          device: 'Kindle',
          device_id: 'device-1',
        },
      };
      const res = createMockResponse();

      await runHandlers(handlers, req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: 'All fields are required' });
      expect(upsertSpy).not.toHaveBeenCalled();
    });

    it('returns 400 when percentage is null, NaN, Infinity, or non-numeric', async () => {
      const upsertSpy = vi.spyOn(KosyncRepository, 'upsert');

      for (const percentage of [null, NaN, Infinity, -Infinity, '0', 'abc']) {
        const req = {
          header: (name: string) =>
            name === 'x-auth-user' ? 'testuser' : name === 'x-auth-key' ? 'secret' : undefined,
          body: {
            document: 'doc-123',
            progress: '/body/DocFragment[1]/body/p[1]',
            percentage,
            device: 'Kindle',
            device_id: 'device-1',
          },
        };
        const res = createMockResponse();

        await runHandlers(handlers, req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'All fields are required' });
      }

      expect(upsertSpy).not.toHaveBeenCalled();
    });

    it('returns 500 and does not fall through when upsert throws', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(KosyncRepository, 'upsert').mockRejectedValue(new Error('DB failure'));

      const req = {
        header: (name: string) =>
          name === 'x-auth-user' ? 'testuser' : name === 'x-auth-key' ? 'secret' : undefined,
        body: {
          document: 'doc-123',
          progress: '/body/DocFragment[1]/body/p[1]',
          percentage: 0.5,
          device: 'Kindle',
          device_id: 'device-1',
        },
      };
      const res = createMockResponse();

      await runHandlers(handlers, req, res);

      expect(res.status).toHaveBeenCalledTimes(1);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledTimes(1);
      expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  describe('GET /syncs/progress', () => {
    const handlers = getRouteHandlers('get', '/syncs/progress');

    it('returns all progress records without authentication headers', async () => {
      const records = [
        {
          document: 'doc-123',
          progress: '/body/p[1]',
          percentage: 0,
          device: 'Kindle',
          device_id: 'device-1',
          username: 'testuser',
        },
      ];
      vi.spyOn(KosyncRepository, 'getAll').mockResolvedValue(records as any);

      const req = { header: () => undefined };
      const res = createMockResponse();

      await runHandlers(handlers, req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(records);
    });
  });
});
