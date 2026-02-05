import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';
import { SessionService } from '../../auth/session.service';

// Extender el tipo Request para incluir user data
declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: string;
        email: string;
        firstName: string;
        lastName: string;
        name: string;
        role: string;
        roleId: number;
        companies: any[];
        sessionId: string;
        jti: string;
        iat: number;
        exp: number;
      };
    }
  }
}

@Injectable()
export class AuthValidationMiddleware implements NestMiddleware {
  constructor(
    private jwtService: JwtService,
    private sessionService: SessionService,
    private configService: ConfigService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    /*
    console.log('🔐 [AUTH-VALIDATION] ========== INICIANDO VALIDACIÓN ==========');
    console.log('🔐 [AUTH-VALIDATION] Validando autenticación en ruta:', req.method, req.url);
    console.log('🔐 [AUTH-VALIDATION] Headers recibidos:', {
      authorization: req.headers.authorization ? req.headers.authorization.substring(0, 20) + '...' : 'missing',
      'x-client-hash': req.headers['x-client-hash'] ? 'present' : 'missing'
    });
    */

    try {
      // 1. Extraer token del header Authorization
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
      
        throw new UnauthorizedException({
          message: 'Token de autorización requerido',
          error: 'MISSING_AUTH_TOKEN'
        });
      }

      const token = authHeader.substring(7); // Remover "Bearer "
     

      // 2. Verificar el JWT
     
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('jwt.secret')
      });

     

      // 3. Validar que sea un access token
      if (payload.type !== 'access') {
        
        throw new UnauthorizedException({
          message: 'Tipo de token inválido',
          error: 'INVALID_TOKEN_TYPE'
        });
      }

      // 4. Validar que la sesión siga activa
      if (!req.deviceInfo) {
       // console.error('❌ [AUTH-VALIDATION] Device info no disponible');
        throw new UnauthorizedException({
          message: 'Información del dispositivo requerida',
          error: 'MISSING_DEVICE_INFO'
        });
      }

      const session = await this.sessionService.validateSession(
        payload.sub,
        req.deviceInfo.fingerprint,
        req.deviceInfo.platform
      );

      if (!session) {
        // console.error('❌ [AUTH-VALIDATION] Sesión inválida o expirada');
        throw new UnauthorizedException({
          message: 'Sesión inválida o expirada',
          error: 'INVALID_SESSION'
        });
      }

      // 5. Verificar que el JTI del token coincida con el de la sesión
      if (session.accessTokenJti && session.accessTokenJti !== payload.jti) {
        // console.error('❌ [AUTH-VALIDATION] JTI del token no coincide con la sesión');
        throw new UnauthorizedException({
          message: 'Token invalidado',
          error: 'TOKEN_INVALIDATED'
        });
      }

      // 6. Agregar información del usuario al request
      req.user = payload;

    

     
      next();

    } catch (error) {
    
      
      if (error instanceof UnauthorizedException) {
        return res.status(401).json({
          message: error.message,
          error: error.getResponse(),
          statusCode: 401,
          timestamp: new Date().toISOString()
        });
      }

   
      
      return res.status(401).json({
        message: 'Token de acceso inválido',
        error: 'INVALID_ACCESS_TOKEN',
        statusCode: 401,
        timestamp: new Date().toISOString()
      });
    }
  }
}