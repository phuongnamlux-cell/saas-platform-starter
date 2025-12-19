import { NextResponse } from 'next/server';

/**
 * Health check endpoint for Docker/Kubernetes liveness probe
 * GET /api/health
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'web',
  });
}
