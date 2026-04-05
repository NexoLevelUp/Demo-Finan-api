import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { FirebaseModule } from './firebase/firebase.module';
import { InternalRoutesMiddleware } from './common/middleware/internal-routes.middleware';
import { SecurityMiddleware } from './common/middleware/security.middleware';
import { AuthValidationMiddleware } from './common/middleware/auth-validation.middleware';
import { AuthController } from './auth/auth.controller';
import { DashboardController } from './dashboard/dashboard.controller';
import { appConfig, databaseConfig, jwtConfig, securityConfig, firebaseConfig } from './config';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, securityConfig, firebaseConfig],
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 10,  // 10 requests per minute
      },
    ]),
    PrismaModule,
    FirebaseModule,
    AuthModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    
    // Aplicar middleware de seguridad a rutas de autenticación Y dashboard
    consumer
      .apply(SecurityMiddleware)
      .forRoutes(AuthController, DashboardController);

    // Proteger rutas del dashboard con middleware de autenticación
    consumer
      .apply(AuthValidationMiddleware)
      .forRoutes(DashboardController);

    // Proteger rutas internas  
    consumer
      .apply(InternalRoutesMiddleware)
      .forRoutes({ path: 'bsefinanciera/internal/*path', method: RequestMethod.ALL });
      
   
  }
}
