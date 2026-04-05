import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { AuthController } from './auth.controller';
import { AuthValidationMiddleware } from '../common/middleware/auth-validation.middleware';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('jwt.secret'),
        signOptions: {
          expiresIn: configService.get('jwt.expiration'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [AuthService, SessionService, AuthValidationMiddleware],
  controllers: [AuthController],
  exports: [AuthService, SessionService, JwtModule],
})
export class AuthModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    
    
    
    consumer
      .apply(AuthValidationMiddleware)
      .forRoutes(
        { path: 'bsefinanciera/auth/logout', method: RequestMethod.POST },
        { path: 'bsefinanciera/auth/logout-all', method: RequestMethod.POST }
      );
      
   
  }
}
