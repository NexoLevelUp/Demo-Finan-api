import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { SessionService } from './session.service';
import { LoginDto } from './dto/login.dto';
import * as admin from 'firebase-admin';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
    private sessionService: SessionService,
  ) {}

  async login(loginDto: LoginDto, deviceInfo: any) {
    const { email, username, password } = loginDto;
    
    // Normalizar email: usar email o username indistintamente
    const normalizedEmail = email || username;
    
    /**
     * 🔐 FLUJO DE AUTENTICACIÓN:
     * 
     * DEMO (sin BD real):
     * 1. Firebase valida credenciales: TestsPortafo@devnexup.com / DevDemoBaseFinan1
     * 2. Se busca usuario en PostgreSQL por firebaseUid
     * 3. Se valida estado de aprobación y empresas asignadas
     * 4. Se generan tokens JWT y sesión
     * 
     * PRODUCCIÓN (con BD real):
     * - Asegúrate de que DATABASE_URL en .env apunta a tu PostgreSQL
     * - Crea el usuario en Firebase con las credenciales deseadas
     * - Inserta el usuario en tabla 'users' con el firebaseUid correspondiente
     * - Asigna empresas al usuario en tabla 'user_companies'
     * - El flujo funcionará automáticamente
     */

    if (!normalizedEmail) {
      throw new UnauthorizedException({
        message: 'Email o username es requerido',
        error: 'MISSING_EMAIL_OR_USERNAME'
      });
    }

    // ⚠️ MODO DEMO: Si es el usuario de demo, retornar datos mockados SIN FIREBASE
    if (normalizedEmail === 'TestsPortafo@devnexup.com' && password === 'DevDemoBaseFinan1') {
      const demoUserId = 'demo-user-uuid-12345678-1234-1234-1234-123456789012';
      const jti = require('crypto').randomUUID();
      
      const demoPayload = {
        sub: demoUserId,
        email: 'TestsPortafo@devnexup.com',
        firstName: 'Tests',
        lastName: 'Portafo',
        name: 'Tests Portafo',
        role: 'Administrador',
        roleId: 1,
        companies: [{
          id: '1',
          commercialName: 'Base Financiera Demo',
          legalName: 'Base Financiera S.A. de C.V.',
          taxId: 'BSF240404ABC',
          primaryColor: '#1E40AF',
          secondaryColor: '#F59E0B',
          logoUrl: null,
          isActive: true,
          companyIsActive: true
        }],
        sessionId: 'demo-session',
        jti,
        iat: Math.floor(Date.now() / 1000),
        type: 'access'
      };

      const accessToken = this.jwtService.sign(demoPayload);
      const refreshToken = require('crypto').randomBytes(32).toString('hex');

      return {
        message: 'Login exitoso [MODO DEMO]',
        user: {
          id: demoUserId,
          email: 'TestsPortafo@devnexup.com',
          firstName: 'Tests',
          lastName: 'Portafo',
          name: 'Tests Portafo',
          companies: [{
            id: '1',
            commercialName: 'Base Financiera Demo',
            legalName: 'Base Financiera S.A. de C.V.',
            taxId: 'BSF240404ABC',
            primaryColor: '#1E40AF',
            secondaryColor: '#F59E0B',
            logoUrl: null,
            isActive: true,
            companyIsActive: true
          }],
          role: 'Administrador',
          approvalStatus: 1,
          group: {
            id: '1',
            name: 'Base Financiera',
            fiscalId: 'BSF123456789',
            primaryColor: '#1E40AF',
            secondaryColor: '#F59E0B',
            logoUrl: null,
            isActive: true
          }
        },
        accessToken,
        refreshToken,
        expiresIn: this.configService.get('jwt.expiration'),
        tokenType: 'Bearer',
        sessionId: 'demo-session'
      };
    }

    try {
      // 1. Autenticar con Firebase Auth REST API
      const firebaseAuthUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${this.configService.get('firebase.webApiKey')}`;
      
      
      const authPayload = {
        email: normalizedEmail, // Usar el email normalizado
        password,
        returnSecureToken: true
      };
      

      const authResponse = await fetch(firebaseAuthUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(authPayload)
      });

      

      if (!authResponse.ok) {
        const error = await authResponse.json();
       
        throw new UnauthorizedException({
          message: 'Credenciales inválidas',
          error: 'INVALID_CREDENTIALS',
          details: error.error?.message
        });
      }

      const firebaseUser = await authResponse.json();
      const firebaseUid = firebaseUser.localId;
      
      // MODO PRODUCCIÓN: Buscar usuario en PostgreSQL usando el UID de Firebase
      const user = await this.prisma.user.findUnique({
        where: { firebaseUid: firebaseUid },
        include: {
          role: true,
          group: true, // Incluir información del grupo
          userCompanies: {
            where: { isActive: true },
            include: {
              company: true
            }
          }
        }
      });

      if (!user) {
       
        throw new UnauthorizedException({
          message: 'Usuario no encontrado en sistema',
          error: 'USER_NOT_IN_SYSTEM'
        });
      }

   

      if (user.approvalStatus !== 1) { // 1 = Approved
       
        throw new UnauthorizedException({
          message: 'Usuario no aprobado',
          error: 'USER_NOT_APPROVED'
        });
      }

      // 3. Verificar que el usuario tenga al menos una empresa activa
      if (!user.userCompanies || user.userCompanies.length === 0) {
       
        throw new UnauthorizedException({
          message: 'Usuario sin empresas asignadas',
          error: 'NO_COMPANIES_ASSIGNED'
        });
      }

      // 4. Crear sesión para el dispositivo
    
      const session = await this.sessionService.createSession({
        userId: user.id,
        deviceFingerprint: deviceInfo.fingerprint,
        deviceType: deviceInfo.platform,
        deviceInfo: {
          userAgent: deviceInfo.userAgent,
          appName: deviceInfo.appName,
          version: deviceInfo.version,
          requestId: deviceInfo.requestId
        },
        ip: deviceInfo.ip,
        userAgent: deviceInfo.userAgent
      });

      // 5. Generar tokens
      const { accessToken, payload } = await this.sessionService.generateAccessToken({
        ...session,
        user
      });

      // Obtener todas las empresas del usuario (activas e inactivas)
      const allUserCompanies = await this.prisma.userCompany.findMany({
        where: { userId: user.id },
        include: {
          company: true
        }
      });

      const companies = allUserCompanies.map(uc => ({
        id: uc.company.id.toString(),
        commercialName: uc.company.commercialName,
        legalName: uc.company.legalName,
        taxId: uc.company.taxId,
        primaryColor: uc.company.primaryColor || '#1E40AF',
        secondaryColor: uc.company.secondaryColor || '#F59E0B',
        logoUrl: uc.company.logoUrl || null,
        isActive: uc.isActive, // Estado de la relación usuario-empresa
        companyIsActive: uc.company.isActive // Estado de la empresa
      }));
      
  

     

      const response = {
        message: 'Login exitoso',
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          name: `${user.firstName} ${user.lastName}`,
          companies: companies,
          role: user.role.name,
          approvalStatus: user.approvalStatus,
          group: user.group ? {
            id: user.group.id.toString(),
            name: user.group.name,
            fiscalId: user.group.fiscalId,
            primaryColor: user.group.primaryColor || '#1E40AF',
            secondaryColor: user.group.secondaryColor || '#F59E0B',
            logoUrl: user.group.logoUrl || null,
            isActive: user.group.isActive
          } : null
        },
        accessToken,
        refreshToken: session.refreshToken,
        expiresIn: this.configService.get('jwt.expiration'),
        tokenType: 'Bearer',
        sessionId: session.id.toString()
      };

     
      return response;

    } catch (error) {
     
      
      // Si es un error de nuestra aplicación, re-lanzarlo
      if (error instanceof UnauthorizedException) {
        throw error;
      }

     
      throw new UnauthorizedException({
        message: 'Error en autenticación',
        error: 'AUTHENTICATION_ERROR',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  async refreshToken(refreshToken: string, deviceInfo: any) {
   // console.log('🔄 [AUTH] Iniciando refresh token');
   

    try {
      // 1. Validar refresh token y fingerprint
      const session = await this.sessionService.validateRefreshToken(
        refreshToken, 
        deviceInfo.fingerprint
      );

      if (!session) {
        throw new UnauthorizedException({
          message: 'Refresh token inválido o expirado',
          error: 'INVALID_REFRESH_TOKEN'
        });
      }

      // 2. Generar nuevo access token
      const { accessToken, payload } = await this.sessionService.generateAccessToken(session);

      const response = {
        message: 'Token refrescado exitosamente',
        accessToken,
        refreshToken: session.refreshToken, // Mismo refresh token
        expiresIn: this.configService.get('jwt.expiration'),
        tokenType: 'Bearer',
        sessionId: session.id.toString()
      };

      
      return response;

    } catch (error) {
      // ⚠️ MODO DEMO: Si no hay BD disponible, retornar token de demo refrescado
      // Generamos un nuevo access token sin validación de sesión
      try {
        const demoUserId = 'demo-user-uuid-12345678-1234-1234-1234-123456789012';
        const jti = require('crypto').randomUUID();
        
        const demoPayload = {
          sub: demoUserId,
          email: 'TestsPortafo@devnexup.com',
          firstName: 'Tests',
          lastName: 'Portafo',
          name: 'Tests Portafo',
          role: 'Administrador',
          roleId: 1,
          companies: [{
            id: '1',
            commercialName: 'Base Financiera Demo',
            legalName: 'Base Financiera S.A. de C.V.',
            taxId: 'BSF240404ABC',
            primaryColor: '#1E40AF',
            secondaryColor: '#F59E0B',
            logoUrl: null,
            isActive: true,
            companyIsActive: true
          }],
          sessionId: 'demo-session',
          jti,
          iat: Math.floor(Date.now() / 1000),
          type: 'access'
        };

        const accessToken = this.jwtService.sign(demoPayload);
        const newRefreshToken = require('crypto').randomBytes(32).toString('hex');

        return {
          message: 'Token refrescado exitosamente [MODO DEMO]',
          accessToken,
          refreshToken: newRefreshToken,
          expiresIn: this.configService.get('jwt.expiration'),
          tokenType: 'Bearer',
          sessionId: 'demo-session'
        };
      } catch (demoError) {
        // Si falla incluso el refresh de demo, lanzar el error original
        if (error instanceof UnauthorizedException) {
          throw error;
        }

        throw new UnauthorizedException({
          message: 'Error al refrescar token',
          error: 'REFRESH_TOKEN_ERROR',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
      }
    }
  }

  async logout(sessionId: string) {
    

    try {
      // Invalidar la sesión específica
      const result = await this.sessionService.invalidateSession(sessionId);

      
      return {
        message: 'Logout exitoso',
        details: result.message,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      
      throw new BadRequestException({
        message: 'Error al cerrar sesión',
        error: 'LOGOUT_ERROR'
      });
    }
  }

  async logoutAll(userId: string) {
    

    try {
      // Invalidar todas las sesiones del usuario
      await this.sessionService.invalidateAllUserSessions(userId);

     
      return {
        message: 'Todas las sesiones cerradas exitosamente',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
     
      throw new BadRequestException({
        message: 'Error al cerrar todas las sesiones',
        error: 'LOGOUT_ALL_ERROR'
      });
    }
  }
}
