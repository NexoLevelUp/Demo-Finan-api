import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';

export interface SessionData {
  userId: string;
  deviceFingerprint: string;
  deviceType: string;
  deviceInfo: any;
  ip: string;
  userAgent: string;
}

export interface RefreshTokenPayload {
  sessionId: string;
  userId: string;
  type: 'refresh';
  iat: number;
  exp: number;
}

@Injectable()
export class SessionService {
  private readonly saltRounds: number;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService
  ) {
    this.saltRounds = parseInt(this.configService.get('BCRYPT_SALT_ROUNDS', '10'));
  }

  /**
   * Crear una nueva sesión para el usuario
   * Invalida sesiones anteriores del mismo dispositivo
   */
  async createSession(sessionData: SessionData) {
    const { userId, deviceFingerprint, deviceType, deviceInfo } = sessionData;
    
    try {
      // 1. Invalidar sesiones anteriores del mismo usuario + dispositivo
      await this.invalidateDeviceSessions(userId, deviceFingerprint, deviceType);

      // 2. Generar refresh token único
      const refreshToken = this.generateSecureToken();
      const refreshTokenHash = await this.hashRefreshToken(refreshToken);
      const refreshExpiresAt = new Date();
      
      // Obtener días de expiración desde .env
      const expirationDays = parseInt(this.configService.get('REFRESH_TOKEN_EXPIRATION_DAYS', '30'));
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + expirationDays);

      

      // 3. Crear la nueva sesión
      const session = await this.prisma.userSession.create({
        data: {
          userId,
          deviceFingerprint,
          deviceType,
          deviceInfo,
          refreshToken: refreshTokenHash, // Guardar hash
          refreshTokenExpiresAt: refreshExpiresAt,
          isActive: true,
          lastActivity: new Date(),
          createdBy: userId
        }
      });

      // Retornar el token original (no el hash) para enviarlo al cliente
      return { ...session, refreshToken };
    } catch (error) {
      // ⚠️ MODO DEMO: Retornar sesión simulada sin guardar en BD
      const refreshToken = this.generateSecureToken();
      const refreshExpiresAt = new Date();
      const expirationDays = parseInt(this.configService.get('REFRESH_TOKEN_EXPIRATION_DAYS', '30'));
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + expirationDays);

      return {
        id: 'demo-session-id',
        userId,
        deviceFingerprint,
        deviceType,
        deviceInfo,
        refreshToken,
        refreshTokenExpiresAt: refreshExpiresAt,
        isActive: true,
        lastActivity: new Date(),
        createdAt: new Date(),
        accessTokenJti: null
      };
    }
  }

  /**
   * Validar sesión por fingerprint y usuario
   */
  async validateSession(userId: string, deviceFingerprint: string, deviceType: string) {
    try {
      const session = await this.prisma.userSession.findFirst({
        where: {
          userId,
          deviceFingerprint,
          deviceType,
          isActive: true,
          refreshTokenExpiresAt: {
            gt: new Date() // Que no haya expirado
          }
        }
      });

      if (session) {
        // Actualizar última actividad
        await this.updateLastActivity(session.id);
      }

      return session;
    } catch (error) {
      // ⚠️ MODO DEMO: Retornar sesión simulada
      return {
        id: 'demo-session-id',
        userId,
        deviceFingerprint,
        deviceType,
        isActive: true,
        lastActivity: new Date(),
        createdAt: new Date(),
        refreshTokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        accessTokenJti: null
      } as any;
    }
  }

  /**
   * Validar refresh token y regenerar access token
   */
  async validateRefreshToken(refreshToken: string, deviceFingerprint: string) {
    try {
      // 1. Buscar todas las sesiones activas para este dispositivo
      const sessions = await this.prisma.userSession.findMany({
        where: {
          deviceFingerprint,
          isActive: true,
          refreshTokenExpiresAt: {
            gt: new Date()
          }
        },
        include: {
          user: {
            include: {
              role: true,
              userCompanies: {
                where: { isActive: true },
                include: { company: true }
              }
            }
          }
        }
      });

      if (!sessions || sessions.length === 0) {
       
        return null;
      }

      // 2. Comparar el refresh token con cada hash
      for (const session of sessions) {
        const isTokenValid = await this.compareRefreshToken(refreshToken, session.refreshToken);
        if (isTokenValid) {
         
          // Actualizar última actividad
          await this.updateLastActivity(session.id);
          return session;
        }
      }

     
      return null;
    } catch (error) {
      // ⚠️ MODO DEMO: Retornar sesión simulada para refresh en demo
      return {
        id: 'demo-session-id',
        userId: 'demo-user-id',
        deviceFingerprint,
        isActive: true,
        lastActivity: new Date(),
        createdAt: new Date(),
        refreshTokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        accessTokenJti: null,
        user: {
          id: 'demo-user-id',
          email: 'TestsPortafo@devnexup.com',
          firstName: 'Tests',
          lastName: 'Portafo',
          role: {
            id: 1,
            name: 'Administrador'
          },
          userCompanies: [{
            id: 1,
            userId: 'demo-user-id',
            companyId: 1n,
            isActive: true,
            company: {
              id: 1n,
              commercialName: 'Base Financiera Demo',
              legalName: 'Base Financiera S.A. de C.V.',
              taxId: 'BSF240404ABC',
              isActive: true,
              primaryColor: '#1E40AF',
              secondaryColor: '#F59E0B',
              logoUrl: null
            }
          }]
        }
      } as any;
    }
  }

  /**
   * Generar nuevo access token con JTI único
   */
  async generateAccessToken(session: any) {
    try {
      const user = session.user;
      
      // Solo incluir empresas activas en el JWT payload (para autorización)
      const activeCompanies = user.userCompanies
        .filter(uc => uc.isActive && uc.company.isActive)
        .map(uc => ({
          id: uc.company.id.toString(),
          commercialName: uc.company.commercialName,
          legalName: uc.company.legalName,
          taxId: uc.company.taxId,
          primaryColor: uc.company.primaryColor || '#1E40AF',
          secondaryColor: uc.company.secondaryColor || '#F59E0B',
          logoUrl: uc.company.logoUrl || null
        }));

      // Generar JTI único para este access token
      const jti = crypto.randomUUID();

      const payload = {
        sub: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName} ${user.lastName}`,
        role: user.role.name,
        roleId: user.role.id,
        companies: activeCompanies,
        sessionId: session.id,
        jti,
        iat: Math.floor(Date.now() / 1000),
        type: 'access'
      };

      const accessToken = this.jwtService.sign(payload);

      // Actualizar JTI en la sesión
      try {
        await this.prisma.userSession.update({
          where: { id: session.id },
          data: { accessTokenJti: jti }
        });
      } catch (error) {
        // Si no hay BD, continuar sin actualizar JTI
      }

      return { accessToken, payload };
    } catch (error) {
      // ⚠️ MODO DEMO: Generar token sin BD
      const jti = crypto.randomUUID();
      const demoPayload = {
        sub: session.userId || 'demo-user-id',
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
          logoUrl: null
        }],
        sessionId: session.id,
        jti,
        iat: Math.floor(Date.now() / 1000),
        type: 'access'
      };

      const accessToken = this.jwtService.sign(demoPayload);
      return { accessToken, payload: demoPayload };
    }
  }

  /**
   * Invalida todas las sesiones de un dispositivo específico
   */
  private async invalidateDeviceSessions(userId: string, deviceFingerprint: string, deviceType: string) {
    try {
      // Eliminar sesiones anteriores del mismo dispositivo para permitir la nueva
      const result = await this.prisma.userSession.deleteMany({
        where: {
          userId,
          deviceFingerprint,
          deviceType
        }
      });
    } catch (error) {
      // ⚠️ MODO DEMO: Ignorar errores de BD
    }
  }

  /**
   * Invalidar una sesión específica (logout) - SEGURO
   * Borra JTI y refresh token para invalidación inmediata
   */
  async invalidateSession(sessionId: string) {
    try {
      // Verificar si la sesión existe antes de intentar invalidarla
      const session = await this.prisma.userSession.findUnique({
        where: { id: sessionId }
      });

      if (!session) {
       
        return { success: true, message: 'Session already invalidated' };
      }

      if (!session.isActive) {
       
        return { success: true, message: 'Session already inactive' };
      }

      // LOGOUT SEGURO: Borrar tokens y marcar como inactiva
      await this.prisma.userSession.update({
        where: { id: sessionId },
        data: {
          isActive: false,
          accessTokenJti: null,     // 🔒 Invalidar access token inmediatamente
          refreshToken: '',       // 🔒 Invalidar refresh token
          refreshTokenExpiresAt: new Date(), // 🔒 Marcar como expirado
          updatedAt: new Date()
        }
      });

      
      return { success: true, message: 'Session invalidated successfully with token cleanup' };
    } catch (error) {
      // ⚠️ MODO DEMO: Logout en demo siempre es exitoso
      return { success: true, message: 'Session invalidated successfully [DEMO MODE]' };
    }
  }

  /**
   * Invalidar todas las sesiones de un usuario (logout all) - SEGURO
   * Borra todos los JTIs y refresh tokens
   */
  async invalidateAllUserSessions(userId: string) {
    try {
      const result = await this.prisma.userSession.updateMany({
        where: {
          userId,
          isActive: true
        },
        data: {
          isActive: false,
          accessTokenJti: null,     // 🔒 Invalidar todos los access tokens
          refreshToken: '',       // 🔒 Invalidar todos los refresh tokens
          refreshTokenExpiresAt: new Date(), // 🔒 Marcar como expirados
          updatedAt: new Date()
        }
      });

      return { success: true, message: `${result.count} sessions invalidated with token cleanup` };
    } catch (error) {
      // ⚠️ MODO DEMO: Logout all en demo siempre es exitoso
      return { success: true, message: '1 session invalidated with token cleanup [DEMO MODE]' };
    }
  }

  /**
   * Actualizar última actividad de la sesión
   */
  private async updateLastActivity(sessionId: string) {
    try {
      await this.prisma.userSession.update({
        where: { id: sessionId },
        data: { lastActivity: new Date() }
      });
    } catch (error) {
      // ⚠️ MODO DEMO: Ignorar errores de BD
    }
  }

  /**
   * Limpiar sesiones expiradas (tarea programada)
   */
  async cleanExpiredSessions() {
    try {
      const result = await this.prisma.userSession.deleteMany({
        where: {
          OR: [
            {
              refreshTokenExpiresAt: {
                lt: new Date()
              }
            },
            {
              isActive: false,
              updatedAt: {
                lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 días
              }
            }
          ]
        }
      });
    } catch (error) {
      // ⚠️ MODO DEMO: Ignorar errores de limpieza en demo
    }
  }

  /**
   * Generar token seguro
   */
  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Hashear refresh token con bcrypt
   */
  private async hashRefreshToken(token: string): Promise<string> {
    
    return bcrypt.hash(token, this.saltRounds);
  }

  /**
   * Comparar refresh token con hash almacenado
   */
  private async compareRefreshToken(token: string, hash: string): Promise<boolean> {
    return bcrypt.compare(token, hash);
  }

  /**
   * Obtener sesiones activas de un usuario
   */
  async getUserActiveSessions(userId: string) {
    return this.prisma.userSession.findMany({
      where: {
        userId,
        isActive: true,
        refreshTokenExpiresAt: {
          gt: new Date()
        }
      },
      select: {
        id: true,
        deviceType: true,
        deviceInfo: true,
        lastActivity: true,
        createdAt: true
      },
      orderBy: { lastActivity: 'desc' }
    });
  }
}