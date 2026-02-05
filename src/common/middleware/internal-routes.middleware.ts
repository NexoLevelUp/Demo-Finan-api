import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class InternalRoutesMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Solo permitir rutas internas en desarrollo
    if (process.env.NODE_ENV !== 'development') {
      return res.status(404).json({
        statusCode: 404,
        message: 'Route not found',
        error: 'Not Found',
      });
    }

    // Verificar IP local (opcional - más seguridad)
    const clientIp = req.ip || req.connection.remoteAddress;
    const isLocalhost = 
      clientIp === '127.0.0.1' || 
      clientIp === '::1' || 
      clientIp?.startsWith('192.168.') || 
      clientIp?.startsWith('10.') ||
      clientIp?.includes('localhost');

    if (!isLocalhost && process.env.NODE_ENV === 'development') {
      return res.status(403).json({
        statusCode: 403,
        message: 'Access denied - Internal routes only accessible from localhost',
        error: 'Forbidden',
      });
    }

    next();
  }
}