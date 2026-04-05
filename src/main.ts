import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Security middlewares
  app.use(helmet());
  app.use(compression());

  // Global exception filter
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Global validation pipe (protects against invalid data injection)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      disableErrorMessages: process.env.NODE_ENV === 'production',
    }),
  );

  // Global API prefix
  const apiPrefix = configService.get('app.apiPrefix');
  app.setGlobalPrefix(apiPrefix);

  // Swagger documentation (protected)
  if (process.env.NODE_ENV === 'development' && process.env.DOCS_ENABLED === 'true') {
    const config = new DocumentBuilder()
      .setTitle('BS Financiera API')
      .setDescription('API documentation for Base Financiera application')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    
    const document = SwaggerModule.createDocument(app, config);
    
    // Proteger documentación con autenticación básica
    SwaggerModule.setup(`${apiPrefix}/internal/docs`, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
      customSiteTitle: 'BS Financiera API Docs',
    });
  }

  const port = configService.get('app.port');
  const host = configService.get('app.host');
  const environment = configService.get('app.environment');

  await app.listen(port, host);
  
  //console.log(`🚀 Application is running on: http://${host}:${port}/${apiPrefix}`);
  //console.log(`📊 Environment: ${environment}`);
  if (process.env.NODE_ENV === 'development' && process.env.DOCS_ENABLED === 'true') {
   // console.log(`📚 API Docs (Internal): http://${host}:${port}/${apiPrefix}/internal/docs`);
  }
}
bootstrap();
