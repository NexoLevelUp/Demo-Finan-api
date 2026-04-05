import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger('PrismaService');
  private isConnected = false;

  async onModuleInit() {
    try {
      await this.$connect();
      this.isConnected = true;
      this.logger.log('✅ Conectado a la base de datos');
    } catch (error) {
      this.logger.warn('⚠️ No se pudo conectar a la BD. Continuando en modo demo...');
      this.logger.debug(error.message);
      this.isConnected = false;
    }
  }

  async onModuleDestroy() {
    if (this.isConnected) {
      await this.$disconnect();
    }
  }

  /**
   * Verificar si hay conexión a BD activa
   */
  isDbConnected(): boolean {
    return this.isConnected;
  }
}