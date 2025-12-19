import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { createTransport, Transporter } from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import { createLogger } from '@saas/logger';
import { QUEUES } from '@saas/shared';

const logger = createLogger({ name: 'email-processor' });

export interface EmailJob {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface VerifyEmailJob {
  userId: string;
  email: string;
  token: string;
}

export interface ResetPasswordJob {
  userId: string;
  email: string;
  token: string;
}

export interface InviteMemberJob {
  inviteId: string;
  email: string;
  orgName: string;
  inviteUrl: string;
}

@Processor(QUEUES.EMAIL)
export class EmailProcessor extends WorkerHost {
  private transporter: Transporter;

  constructor(private configService: ConfigService) {
    super();

    // Configure email transport
    const smtpHost = this.configService.get<string>('SMTP_HOST') || 'localhost';
    const smtpPort = parseInt(this.configService.get<string>('SMTP_PORT') || '1025', 10);
    const smtpUser = this.configService.get<string>('SMTP_USER');
    const smtpPass = this.configService.get<string>('SMTP_PASS');

    this.transporter = createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: smtpUser && smtpPass ? { user: smtpUser, pass: smtpPass } : undefined,
    });
  }

  async process(job: Job): Promise<void> {
    logger.info({ jobId: job.id, jobName: job.name }, 'Processing email job');

    switch (job.name) {
      case 'send':
        await this.sendEmail(job.data as EmailJob);
        break;
      case 'verify-email':
        await this.sendVerifyEmail(job.data as VerifyEmailJob);
        break;
      case 'reset-password':
        await this.sendResetPassword(job.data as ResetPasswordJob);
        break;
      case 'invite-member':
        await this.sendInviteMember(job.data as InviteMemberJob);
        break;
      default:
        logger.warn({ jobName: job.name }, 'Unknown email job type');
    }
  }

  private async sendEmail(data: EmailJob): Promise<void> {
    const fromEmail = this.configService.get<string>('EMAIL_FROM') || 'noreply@example.com';

    await this.transporter.sendMail({
      from: fromEmail,
      to: data.to,
      subject: data.subject,
      html: data.html,
      text: data.text,
    });

    logger.info({ to: data.to, subject: data.subject }, 'Email sent successfully');
  }

  private async sendVerifyEmail(data: VerifyEmailJob): Promise<void> {
    const webUrl = this.configService.get<string>('WEB_URL') || 'http://localhost:3000';
    const verifyUrl = `${webUrl}/auth/verify-email?token=${data.token}`;

    await this.sendEmail({
      to: data.email,
      subject: 'Verify your email address',
      html: `
        <h1>Verify your email</h1>
        <p>Click the link below to verify your email address:</p>
        <a href="${verifyUrl}">${verifyUrl}</a>
        <p>This link will expire in 24 hours.</p>
      `,
      text: `Verify your email by visiting: ${verifyUrl}`,
    });
  }

  private async sendResetPassword(data: ResetPasswordJob): Promise<void> {
    const webUrl = this.configService.get<string>('WEB_URL') || 'http://localhost:3000';
    const resetUrl = `${webUrl}/auth/reset-password?token=${data.token}`;

    await this.sendEmail({
      to: data.email,
      subject: 'Reset your password',
      html: `
        <h1>Reset your password</h1>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, you can ignore this email.</p>
      `,
      text: `Reset your password by visiting: ${resetUrl}`,
    });
  }

  private async sendInviteMember(data: InviteMemberJob): Promise<void> {
    await this.sendEmail({
      to: data.email,
      subject: `You've been invited to join ${data.orgName}`,
      html: `
        <h1>You're invited!</h1>
        <p>You've been invited to join <strong>${data.orgName}</strong>.</p>
        <p>Click the link below to accept the invitation:</p>
        <a href="${data.inviteUrl}">${data.inviteUrl}</a>
        <p>This invitation will expire in 7 days.</p>
      `,
      text: `You've been invited to join ${data.orgName}. Accept the invitation: ${data.inviteUrl}`,
    });
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    logger.info({ jobId: job.id, jobName: job.name }, 'Email job completed');
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    logger.error({ jobId: job.id, jobName: job.name, error: error.message }, 'Email job failed');
  }
}
