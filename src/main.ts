import { NestFactory } from '@nestjs/core';
import { Logger, LogLevel, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { config } from 'dotenv';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { AzureAdGuard } from './modules/auth/azure-ad.guard';

// Load environment variables
config();

/**
 * Returns the NestJS log levels to enable based on the LOG_LEVEL env var.
 * Order (most → least verbose): verbose, debug, log, warn, error
 * Setting a level enables that level and all levels above it.
 */
function getLogLevels(): LogLevel[] {
  const allLevels: LogLevel[] = ['verbose', 'debug', 'log', 'warn', 'error'];
  const configured = (process.env.LOG_LEVEL || 'log').toLowerCase() as LogLevel;
  const index = allLevels.indexOf(configured);
  if (index === -1) return ['log', 'warn', 'error']; // fallback
  return allLevels.slice(index);
}

async function bootstrap() {
  const isProduction = process.env.NODE_ENV === 'production';
  const logger = new Logger('Bootstrap');

  // Log database configuration before starting
  const dbType = process.env.DB_TYPE || 'sqlite';
  logger.log('=== Database Configuration ===');
  logger.log(`Database Type: ${dbType.toUpperCase()}`);
  if (dbType === 'postgres') {
    logger.log(`PostgreSQL: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_DATABASE}`);
    logger.log(`Username: ${process.env.DB_USERNAME}`);
  } else {
    logger.log(`SQLite Database: ${process.env.DB_DATABASE || 'roles.db'}`);
  }
  logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.log(`Synchronize: ${process.env.DB_SYNCHRONIZE === 'true' ? 'Enabled' : 'Disabled'}`);
  logger.log(`Log Level: ${process.env.LOG_LEVEL || 'log'}`);
  logger.log('==============================');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: getLogLevels(),
  });

  logger.log('Database connected successfully!');

  // ─── Security Middleware ───

  // Helmet: sets various HTTP security headers
  app.use(
    helmet({
      // Allow inline scripts/styles for the SPA frontend
      contentSecurityPolicy: isProduction
        ? undefined // use defaults in production
        : false,    // disable in dev for HMR
    }),
  );

  // Compression: gzip responses
  app.use(compression());

  // Rate limiting: prevent abuse
  const apiLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '90000000', 10), // default 15 min
    max: parseInt(process.env.RATE_LIMIT_MAX || '10000', 10), // default 100 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: { statusCode: 429, message: 'Too many requests, please try again later.' },
  });

  // Apply rate limiting only to API routes
  app.use('/api', apiLimiter);

  // ─── CORS ───
  const corsOrigins = process.env.CORS_ORIGINS;
  if (corsOrigins) {
    app.enableCors({
      origin: corsOrigins.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });
  } else {
    // Development: allow all origins
    app.enableCors();
  }

  // ─── Request body size limit ───
  app.useBodyParser('json', { limit: process.env.BODY_SIZE_LIMIT || '10mb' });

  // ─── Validation ───
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  // ─── Azure AD JWT Guard (global) ───
  const reflector = app.get(Reflector);
  app.useGlobalGuards(new AzureAdGuard(reflector));

  // ─── File uploads ───
  const uploadDirs = [
    join(__dirname, '..', 'uploads', 'employees', 'photos'),
    join(__dirname, '..', 'uploads', 'employees', 'resumes'),
  ];
  uploadDirs.forEach((dir) => {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
      logger.log(`Created directory: ${dir}`);
    }
  });

  // Serve uploaded files as static assets
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // Serve static files from frontend build (production mode)
  const publicPath = join(__dirname, 'public');
  if (existsSync(publicPath)) {
    app.useStaticAssets(publicPath);
    app.setBaseViewsDir(publicPath);
    logger.log(`Serving frontend from: ${publicPath}`);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`Roles Module Application is running on: http://localhost:${port}`);
  logger.log(`API endpoints available at: http://localhost:${port}/api/roles`);
  logger.log(`Employee API at: http://localhost:${port}/api/employees`);
  logger.log(`Master Data API at: http://localhost:${port}/api/master-data`);
  if (existsSync(publicPath)) {
    logger.log(`Web UI available at: http://localhost:${port}`);
  } else {
    logger.warn('Frontend not built yet. Run "npm run build:frontend" to build it.');
  }
}

bootstrap();
