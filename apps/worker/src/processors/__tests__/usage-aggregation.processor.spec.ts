import { Job } from 'bullmq';
import { PrismaClient, AggregatePeriod } from '@prisma/client';
import { UsageAggregationProcessor } from '../usage-aggregation.processor.js';

describe('UsageAggregationProcessor', () => {
  let processor: UsageAggregationProcessor;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      usageRecord: {
        groupBy: jest.fn(),
      },
      usageAggregate: {
        upsert: jest.fn(),
        groupBy: jest.fn(),
      },
    } as unknown as jest.Mocked<PrismaClient>;

    processor = new UsageAggregationProcessor(mockPrisma);
  });

  describe('process', () => {
    it('should process daily aggregation job', async () => {
      mockPrisma.usageRecord.groupBy = jest.fn().mockResolvedValue([
        { orgId: 'org-1', metric: 'API_CALLS', _sum: { quantity: 100 } },
        { orgId: 'org-2', metric: 'STORAGE_MB', _sum: { quantity: 50 } },
      ]);
      mockPrisma.usageAggregate.upsert = jest.fn().mockResolvedValue({});

      const mockJob = {
        id: 'job-1',
        data: { type: 'daily' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageRecord.groupBy).toHaveBeenCalled();
      expect(mockPrisma.usageAggregate.upsert).toHaveBeenCalledTimes(2);
    });

    it('should process daily aggregation for specific date', async () => {
      mockPrisma.usageRecord.groupBy = jest.fn().mockResolvedValue([]);
      mockPrisma.usageAggregate.upsert = jest.fn().mockResolvedValue({});

      const mockJob = {
        id: 'job-2',
        data: { type: 'daily', date: '2024-01-15' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageRecord.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            createdAt: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        })
      );
    });

    it('should process monthly aggregation job', async () => {
      mockPrisma.usageAggregate.groupBy = jest.fn().mockResolvedValue([
        { orgId: 'org-1', metric: 'API_CALLS', _sum: { total: 3000 } },
      ]);
      mockPrisma.usageAggregate.upsert = jest.fn().mockResolvedValue({});

      const mockJob = {
        id: 'job-3',
        data: { type: 'monthly' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageAggregate.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            period: AggregatePeriod.DAILY,
          }),
        })
      );
    });

    it('should aggregate daily records correctly', async () => {
      mockPrisma.usageRecord.groupBy = jest.fn().mockResolvedValue([
        { orgId: 'org-1', metric: 'API_CALLS', _sum: { quantity: 150 } },
      ]);
      mockPrisma.usageAggregate.upsert = jest.fn().mockResolvedValue({});

      const mockJob = {
        id: 'job-4',
        data: { type: 'daily', date: '2024-01-15' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageAggregate.upsert).toHaveBeenCalledWith({
        where: {
          orgId_metric_period_periodKey: {
            orgId: 'org-1',
            metric: 'API_CALLS',
            period: AggregatePeriod.DAILY,
            periodKey: '2024-01-15',
          },
        },
        create: {
          orgId: 'org-1',
          metric: 'API_CALLS',
          period: AggregatePeriod.DAILY,
          periodKey: '2024-01-15',
          total: 150,
        },
        update: {
          total: 150,
        },
      });
    });

    it('should handle empty usage records', async () => {
      mockPrisma.usageRecord.groupBy = jest.fn().mockResolvedValue([]);

      const mockJob = {
        id: 'job-5',
        data: { type: 'daily' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageAggregate.upsert).not.toHaveBeenCalled();
    });

    it('should handle null sum values', async () => {
      mockPrisma.usageRecord.groupBy = jest.fn().mockResolvedValue([
        { orgId: 'org-1', metric: 'API_CALLS', _sum: { quantity: null } },
      ]);
      mockPrisma.usageAggregate.upsert = jest.fn().mockResolvedValue({});

      const mockJob = {
        id: 'job-6',
        data: { type: 'daily', date: '2024-01-15' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageAggregate.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            total: 0,
          }),
        })
      );
    });

    it('should throw error on processing failure', async () => {
      mockPrisma.usageRecord.groupBy = jest.fn().mockRejectedValue(new Error('Database error'));

      const mockJob = {
        id: 'job-7',
        data: { type: 'daily' },
      } as unknown as Job;

      await expect(processor.process(mockJob)).rejects.toThrow('Database error');
    });
  });

  describe('aggregateMonthly', () => {
    it('should sum daily aggregates for the month', async () => {
      mockPrisma.usageAggregate.groupBy = jest.fn().mockResolvedValue([
        { orgId: 'org-1', metric: 'API_CALLS', _sum: { total: 4500 } },
        { orgId: 'org-1', metric: 'STORAGE_MB', _sum: { total: 1000 } },
      ]);
      mockPrisma.usageAggregate.upsert = jest.fn().mockResolvedValue({});

      const mockJob = {
        id: 'job-8',
        data: { type: 'monthly', date: '2024-01-15' },
      } as unknown as Job;

      await processor.process(mockJob);

      expect(mockPrisma.usageAggregate.upsert).toHaveBeenCalledTimes(2);
      expect(mockPrisma.usageAggregate.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            period: AggregatePeriod.MONTHLY,
            periodKey: '2024-01',
          }),
        })
      );
    });
  });

  describe('scheduled jobs', () => {
    it('should have scheduledDailyAggregation method', () => {
      expect(processor.scheduledDailyAggregation).toBeDefined();
      expect(typeof processor.scheduledDailyAggregation).toBe('function');
    });

    it('should have scheduledMonthlyAggregation method', () => {
      expect(processor.scheduledMonthlyAggregation).toBeDefined();
      expect(typeof processor.scheduledMonthlyAggregation).toBe('function');
    });
  });
});
