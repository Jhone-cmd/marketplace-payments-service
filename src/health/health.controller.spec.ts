import { Test } from '@nestjs/testing';
import { HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';
import { RabbitMQHealthIndicator } from './rabbitmq.health-indicator.js';

describe('HealthController', () => {
  let controller: HealthController;

  const mockCheck = vi.fn();
  const mockPingCheck = vi.fn();
  const mockIsHealthy = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthCheckService,
          useValue: { check: mockCheck },
        },
        {
          provide: TypeOrmHealthIndicator,
          useValue: { pingCheck: mockPingCheck },
        },
        {
          provide: RabbitMQHealthIndicator,
          useValue: { isHealthy: mockIsHealthy },
        },
      ],
    }).compile();

    controller = moduleRef.get<HealthController>(HealthController);
  });

  it('deve executar pingCheck("database") e isHealthy("rabbitmq") e retornar o resultado', async () => {
    const healthPayload = {
      status: 'ok',
      info: {
        database: { status: 'up' },
        rabbitmq: { status: 'up' },
      },
      error: {},
      details: {
        database: { status: 'up' },
        rabbitmq: { status: 'up' },
      },
    };

    mockPingCheck.mockResolvedValue({ database: { status: 'up' } });
    mockIsHealthy.mockReturnValue({ rabbitmq: { status: 'up' } });

    mockCheck.mockImplementation(
      async (indicators: Array<() => unknown>) => {
        for (const indicator of indicators) {
          await indicator();
        }
        return healthPayload;
      },
    );

    const response = await controller.check();

    expect(mockCheck).toHaveBeenCalledTimes(1);
    expect(mockPingCheck).toHaveBeenCalledTimes(1);
    expect(mockPingCheck).toHaveBeenCalledWith('database');
    expect(mockIsHealthy).toHaveBeenCalledTimes(1);
    expect(mockIsHealthy).toHaveBeenCalledWith('rabbitmq');
    expect(response).toEqual(healthPayload);
  });

  it('deve repassar erro quando pingCheck("database") falhar', async () => {
    mockPingCheck.mockRejectedValue(new Error('Database connection failed'));
    mockIsHealthy.mockReturnValue({ rabbitmq: { status: 'up' } });

    mockCheck.mockImplementation(
      async (indicators: Array<() => unknown>) => {
        for (const indicator of indicators) {
          await indicator();
        }
      },
    );

    await expect(controller.check()).rejects.toThrow(
      'Database connection failed',
    );
    expect(mockPingCheck).toHaveBeenCalledWith('database');
  });

  it('deve repassar erro quando isHealthy("rabbitmq") lançar exceção', async () => {
    mockPingCheck.mockResolvedValue({ database: { status: 'up' } });
    mockIsHealthy.mockImplementation(() => {
      throw new Error('RabbitMQ health check failed');
    });

    mockCheck.mockImplementation(
      async (indicators: Array<() => unknown>) => {
        for (const indicator of indicators) {
          await indicator();
        }
      },
    );

    await expect(controller.check()).rejects.toThrow(
      'RabbitMQ health check failed',
    );
    expect(mockIsHealthy).toHaveBeenCalledWith('rabbitmq');
  });
});