import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * Performance Monitoring Middleware
 * Tracks request duration and logs slow requests
 *
 * To enable, add to app.module.ts:
 *
 * export class AppModule implements NestModule {
 *   configure(consumer: MiddlewareConsumer) {
 *     consumer.apply(PerformanceMiddleware).forRoutes('*');
 *   }
 * }
 */

@Injectable()
export class PerformanceMiddleware implements NestMiddleware {
  private readonly logger = new Logger(PerformanceMiddleware.name);
  private readonly SLOW_REQUEST_THRESHOLD = 100; // ms
  private readonly ENABLE_LOGGING = process.env.NODE_ENV !== 'production';

  // Store request statistics
  private stats = {
    totalRequests: 0,
    slowRequests: 0,
    errorRequests: 0,
    totalDuration: 0,
  };

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const { method, originalUrl } = req;

    // Increment request counter
    this.stats.totalRequests++;

    // Log request start (optional)
    if (this.ENABLE_LOGGING) {
      this.logger.debug(`→ ${method} ${originalUrl}`);
    }

    // Capture response finish event
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const { statusCode } = res;

      // Update statistics
      this.stats.totalDuration += duration;

      if (statusCode >= 400) {
        this.stats.errorRequests++;
      }

      if (duration > this.SLOW_REQUEST_THRESHOLD) {
        this.stats.slowRequests++;
      }

      // Build log message
      const statusEmoji = this.getStatusEmoji(statusCode);
      const durationColor = this.getDurationColor(duration);

      // Log all requests in development
      if (this.ENABLE_LOGGING) {
        this.logger.debug(
          `← ${statusEmoji} ${method} ${originalUrl} - ${statusCode} - ${durationColor}${duration}ms\x1b[0m`,
        );
      }

      // Always log slow requests
      if (duration > this.SLOW_REQUEST_THRESHOLD) {
        this.logger.warn(
          `SLOW REQUEST: ${method} ${originalUrl} took ${duration}ms (threshold: ${this.SLOW_REQUEST_THRESHOLD}ms)`,
        );
      }

      // Always log errors
      if (statusCode >= 400) {
        this.logger.error(
          `${method} ${originalUrl} - ${statusCode} - ${duration}ms`,
        );
      }
    });

    next();
  }

  /**
   * Get emoji based on status code
   */
  private getStatusEmoji(statusCode: number): string {
    if (statusCode >= 200 && statusCode < 300) return '✅';
    if (statusCode >= 300 && statusCode < 400) return '↪️ ';
    if (statusCode >= 400 && statusCode < 500) return '⚠️ ';
    if (statusCode >= 500) return '❌';
    return '  ';
  }

  /**
   * Get ANSI color code based on duration
   */
  private getDurationColor(duration: number): string {
    if (duration < 50) return '\x1b[32m'; // Green
    if (duration < 100) return '\x1b[33m'; // Yellow
    if (duration < 200) return '\x1b[35m'; // Magenta
    return '\x1b[31m'; // Red
  }

  /**
   * Get current statistics
   */
  getStats() {
    const avgDuration =
      this.stats.totalRequests > 0
        ? this.stats.totalDuration / this.stats.totalRequests
        : 0;

    const slowPercentage =
      this.stats.totalRequests > 0
        ? (this.stats.slowRequests / this.stats.totalRequests) * 100
        : 0;

    const errorPercentage =
      this.stats.totalRequests > 0
        ? (this.stats.errorRequests / this.stats.totalRequests) * 100
        : 0;

    return {
      totalRequests: this.stats.totalRequests,
      slowRequests: this.stats.slowRequests,
      errorRequests: this.stats.errorRequests,
      avgDuration: avgDuration.toFixed(2),
      slowPercentage: slowPercentage.toFixed(2),
      errorPercentage: errorPercentage.toFixed(2),
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      totalRequests: 0,
      slowRequests: 0,
      errorRequests: 0,
      totalDuration: 0,
    };
  }

  /**
   * Print statistics summary
   */
  printStats() {
    const stats = this.getStats();
    this.logger.log(
      `\nPERFORMANCE STATISTICS | Total: ${stats.totalRequests} | Slow: ${stats.slowRequests} (${stats.slowPercentage}%) | Errors: ${stats.errorRequests} (${stats.errorPercentage}%) | Avg: ${stats.avgDuration}ms`,
    );
  }
}
