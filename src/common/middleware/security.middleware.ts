import { Injectable, NestMiddleware, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';

// Extender el tipo Request para incluir deviceInfo
declare global {
  namespace Express {
    interface Request {
      deviceInfo?: {
        platform: string;
        appName: string;
        version: string;
        fingerprint: string;
        ip: string;
        userAgent: string;
        requestId: string;
      };
    }
  }
}

@Injectable()
export class SecurityMiddleware implements NestMiddleware {
  private readonly VALID_PLATFORMS = ['web', 'ios', 'android'];
  private readonly REQUIRED_APP_NAME = 'bsefinanciera';

  constructor(private readonly configService: ConfigService) {}

  use(req: Request, res: Response, next: NextFunction) {
   // console.log('� [SECURITY] Middleware ejecutándose en ruta:', req.method, req.url);
   
    
    

    // 1. Validar token de API fijo
    const apiToken = req.headers['x-api-token'] as string;
    const expectedApiToken = this.configService.get<string>('API_TOKEN');
    
    if (!apiToken || apiToken !== expectedApiToken) {
    
      throw new BadRequestException({
        message: 'Invalid Access',
        error: 'INVALID_ACCESS'
      });
    }

    // 2. Validar nombre de la aplicación
    const appName = req.headers['x-app-name'] as string;
    if (!appName || appName.toLowerCase() !== this.REQUIRED_APP_NAME) {
     
      throw new BadRequestException({
         message: 'Invalid Access',
        error: 'INVALID_ACCESS'
      });
    }

    // 2. Validar plataforma
    const platform = req.headers['x-platform'] as string;
    if (!platform || !this.VALID_PLATFORMS.includes(platform.toLowerCase())) {
     
      throw new BadRequestException({
          message: 'Invalid Access',
        error: 'INVALID_ACCESS'
      });
    }

    // 3. Validar versión de la app
    const version = req.headers['x-app-version'] as string;
    if (!version) {
     
      throw new BadRequestException({
          message: 'Invalid Access',
        error: 'INVALID_ACCESS'
      });
    }

    // 4. Validar fingerprint del dispositivo
    const fingerprint = req.headers['x-client-hash'] as string;
    if (!fingerprint) {
      
      throw new BadRequestException({
         message: 'Invalid Access',
        error: 'INVALID_ACCESS'
      });
    }

    // 5. Generar request ID único
    const requestId = req.headers['x-request-id'] as string || this.generateRequestId();

    // 6. Obtener información del dispositivo
    const deviceInfo = {
      platform: platform.toLowerCase(),
      appName: appName.toLowerCase(),
      version,
      fingerprint,
      ip: this.getRealIP(req),
      userAgent: req.headers['user-agent'] || 'Unknown',
      requestId
    };

    // 7. Enriquecer request con información del dispositivo
    req.deviceInfo = deviceInfo;

   

    // 8. Agregar headers de respuesta de seguridad
    res.setHeader('X-Request-ID', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');

    next();
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getRealIP(req: Request): string {
    return (
      req.headers['x-forwarded-for'] as string ||
      req.headers['x-real-ip'] as string ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      'unknown'
    );
  }
}