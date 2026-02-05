import { Controller, Post, Body, HttpCode, HttpStatus, Req, Headers, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { LoginDto } from './dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
    private readonly configService: ConfigService
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Login de usuario',
    description: 'Permite login usando email o username (ambos son tratados como email). Solo uno de los dos es requerido.'
  })
  @ApiHeader({ name: 'x-client-hash', description: 'Device fingerprint', required: true })
  @ApiHeader({ name: 'x-platform', description: 'Platform: web, ios, android', required: true })
  @ApiResponse({ 
    status: 200, 
    description: 'Login exitoso',
    type: AuthResponseDto
  })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  @ApiResponse({ status: 400, description: 'Email o username requerido' })
  async login(@Body() loginDto: LoginDto, @Req() req: Request): Promise<AuthResponseDto> {
    return this.authService.login(loginDto, req.deviceInfo);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refrescar token de acceso' })
  @ApiHeader({ name: 'x-client-hash', description: 'Device fingerprint', required: true })
  @ApiResponse({ 
    status: 200, 
    description: 'Token refrescado exitosamente',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Token refrescado exitosamente' },
        accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        refreshToken: { type: 'string', example: 'refresh_token_string...' },
        expiresIn: { type: 'string', example: '7d' },
        sessionId: { type: 'string', example: 'session_uuid' }
      }
    }
  })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refreshToken(refreshTokenDto.refreshToken, req.deviceInfo);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión actual' })
  @ApiResponse({ 
    status: 200, 
    description: 'Logout exitoso',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Logout exitoso' },
        timestamp: { type: 'string', example: '2025-01-05T10:30:00.000Z' }
      }
    }
  })
  async logout(@Req() req: Request) {
   
    
    try {
   
      const payload = await this.validateAuthToken(req);
      
     

      const sessionId = payload.sessionId;
      if (!sessionId) {
     
        throw new BadRequestException({
          message: 'Session ID no encontrado en el token',
          error: 'MISSING_SESSION_ID'
        });
      }
      
    
      return this.authService.logout(sessionId);
      
    } catch (error) {
     
      throw error;
    }
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar todas las sesiones del usuario' })
  @ApiResponse({ 
    status: 200, 
    description: 'Todas las sesiones cerradas exitosamente'
  })
  async logoutAll(@Req() req: Request) {
   
    
    try {
      // Validar token y obtener payload
      const payload = await this.validateAuthToken(req);
      
      const userId = payload.sub;
      if (!userId) {
       
        throw new BadRequestException({
          message: 'User ID no encontrado en el token',
          error: 'MISSING_USER_ID'
        });
      }
      
      
      return this.authService.logoutAll(userId);
      
    } catch (error) {
     
      throw error;
    }
  }

  private async validateAuthToken(req: Request) {
  
    
    // 1. Extraer token del header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
     
      throw new UnauthorizedException({
        message: 'Token de autorización requerido',
        error: 'MISSING_AUTH_TOKEN'
      });
    }

    const token = authHeader.substring(7);
  

    // 2. Verificar JWT
    let payload;
    try {
      payload = this.jwtService.verify(token, {
        secret: this.configService.get('jwt.secret')
      });
     
    } catch (error) {
     
      throw new UnauthorizedException({
        message: 'Token de acceso inválido',
        error: 'INVALID_ACCESS_TOKEN'
      });
    }

    // 3. Verificar tipo de token
    if (payload.type !== 'access') {
     
      throw new UnauthorizedException({
        message: 'Tipo de token inválido',
        error: 'INVALID_TOKEN_TYPE'
      });
    }

    // 4. Validar sesión si deviceInfo está disponible
    if (req.deviceInfo) {
      const session = await this.sessionService.validateSession(
        payload.sub,
        req.deviceInfo.fingerprint,
        req.deviceInfo.platform
      );

      if (!session) {
       
        throw new UnauthorizedException({
          message: 'Sesión inválida o expirada',
          error: 'INVALID_SESSION'
        });
      }

     
    }

   
    return payload;
  }
}
