import { registerAs } from '@nestjs/config';

export default registerAs('security', () => ({
  rateLimitTtl: parseInt(process.env.RATE_LIMIT_TTL || '60'),
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '10'),
  corsEnabled: process.env.CORS_ENABLED === 'true',
  corsOrigins: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
}));