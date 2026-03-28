import { Request, Response, Router } from 'express';

/**
 * Health check response interface
 */
interface HealthCheckResponse {
  status: 'ok' | 'error';
  timestamp: string;
  uptime?: number;
}

/**
 * Creates and returns a router with health check endpoint
 * @returns Express router with /health endpoint configured
 */
export function createHealthRouter(): Router {
  const router = Router();
  
  router.get('/health', handleHealthCheck);
  
  return router;
}

/**
 * Health check endpoint handler
 * Returns system health status with timestamp
 * @param req - Express request object
 * @param res - Express response object
 */
export async function handleHealthCheck(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const response: HealthCheckResponse = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    };

    res.status(200).json(response);
  } catch (error) {
    // Log error for monitoring purposes
    console.error('Health check failed:', error);
    
    const errorResponse: HealthCheckResponse = {
      status: 'error',
      timestamp: new Date().toISOString()
    };

    res.status(503).json(errorResponse);
  }
}

/**
 * Direct middleware function for health checks
 * Can be used directly with app.get() without router
 * @param req - Express request object
 * @param res - Express response object
 */
export const healthCheck = handleHealthCheck;