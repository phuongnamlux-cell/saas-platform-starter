import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { EmailProcessor, EmailJob, VerifyEmailJob, InviteMemberJob } from '../email.processor.js';

// Mock nodemailer
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' }),
  }),
}));

describe('EmailProcessor', () => {
  let emailProcessor: EmailProcessor;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockSendMail: jest.Mock;

  beforeEach(() => {
    mockConfigService = {
      get: jest.fn((key: string, defaultValue?: string) => {
        const config: Record<string, string> = {
          SMTP_HOST: 'localhost',
          SMTP_PORT: '1025',
          EMAIL_FROM: 'noreply@test.com',
          WEB_URL: 'http://localhost:3000',
        };
        return config[key] || defaultValue;
      }),
    } as unknown as jest.Mocked<ConfigService>;

    emailProcessor = new EmailProcessor(mockConfigService);

    // Get reference to mocked sendMail
    mockSendMail = (emailProcessor as any).transporter.sendMail;
    mockSendMail.mockClear();
  });

  describe('process', () => {
    it('should process "send" job', async () => {
      const emailData: EmailJob = {
        to: 'user@example.com',
        subject: 'Test Subject',
        html: '<p>Test HTML</p>',
        text: 'Test Text',
      };

      const mockJob = {
        id: 'job-1',
        name: 'send',
        data: emailData,
      } as unknown as Job;

      await emailProcessor.process(mockJob);

      expect(mockSendMail).toHaveBeenCalledWith({
        from: 'noreply@test.com',
        to: 'user@example.com',
        subject: 'Test Subject',
        html: '<p>Test HTML</p>',
        text: 'Test Text',
      });
    });

    it('should process "verify-email" job', async () => {
      const verifyData: VerifyEmailJob = {
        userId: 'user-123',
        email: 'user@example.com',
        token: 'verify-token-123',
      };

      const mockJob = {
        id: 'job-2',
        name: 'verify-email',
        data: verifyData,
      } as unknown as Job;

      await emailProcessor.process(mockJob);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Verify your email address',
        })
      );
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          html: expect.stringContaining('verify-token-123'),
        })
      );
    });

    it('should process "reset-password" job', async () => {
      const resetData = {
        userId: 'user-123',
        email: 'user@example.com',
        token: 'reset-token-456',
      };

      const mockJob = {
        id: 'job-3',
        name: 'reset-password',
        data: resetData,
      } as unknown as Job;

      await emailProcessor.process(mockJob);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Reset your password',
        })
      );
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          html: expect.stringContaining('reset-token-456'),
        })
      );
    });

    it('should process "invite-member" job', async () => {
      const inviteData: InviteMemberJob = {
        inviteId: 'invite-123',
        email: 'newuser@example.com',
        orgName: 'Test Organization',
        inviteUrl: 'http://localhost:3000/invites/abc123/accept',
      };

      const mockJob = {
        id: 'job-4',
        name: 'invite-member',
        data: inviteData,
      } as unknown as Job;

      await emailProcessor.process(mockJob);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'newuser@example.com',
          subject: "You've been invited to join Test Organization",
        })
      );
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          html: expect.stringContaining('Test Organization'),
        })
      );
    });

    it('should handle unknown job type gracefully', async () => {
      const mockJob = {
        id: 'job-5',
        name: 'unknown-type',
        data: {},
      } as unknown as Job;

      // Should not throw
      await expect(emailProcessor.process(mockJob)).resolves.not.toThrow();
      expect(mockSendMail).not.toHaveBeenCalled();
    });
  });

  describe('sendEmail', () => {
    it('should use configured from address', async () => {
      const emailData: EmailJob = {
        to: 'user@example.com',
        subject: 'Test',
        html: '<p>Test</p>',
      };

      const mockJob = {
        id: 'job-6',
        name: 'send',
        data: emailData,
      } as unknown as Job;

      await emailProcessor.process(mockJob);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'noreply@test.com',
        })
      );
    });

    it('should handle email with only HTML (no text)', async () => {
      const emailData: EmailJob = {
        to: 'user@example.com',
        subject: 'Test',
        html: '<p>Test HTML</p>',
      };

      const mockJob = {
        id: 'job-7',
        name: 'send',
        data: emailData,
      } as unknown as Job;

      await emailProcessor.process(mockJob);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          html: '<p>Test HTML</p>',
          text: undefined,
        })
      );
    });
  });

  describe('event handlers', () => {
    it('should log on job completion', () => {
      const mockJob = { id: 'job-8', name: 'send' } as unknown as Job;

      // Should not throw
      expect(() => emailProcessor.onCompleted(mockJob)).not.toThrow();
    });

    it('should log on job failure', () => {
      const mockJob = { id: 'job-9', name: 'send' } as unknown as Job;
      const error = new Error('SMTP connection failed');

      // Should not throw
      expect(() => emailProcessor.onFailed(mockJob, error)).not.toThrow();
    });
  });
});
