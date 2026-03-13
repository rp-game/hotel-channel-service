import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { IndividualProgramStats } from '@hotel/contracts';
import { TaxConfigurationDto, HotelOperationSettingsDto } from '@hotel/contracts/inventory';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Global prefix for all routes
  app.setGlobalPrefix('api');

  console.log('====cors', JSON.stringify(configService.get<string>('CORS_ORIGIN')));

  // Enable CORS
  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN') || '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Swagger configuration
  const swaggerTitle = configService.get<string>('SWAGGER_TITLE') || 'SaziHotel API Gateway';
  const swaggerDescription =
    configService.get<string>('SWAGGER_DESCRIPTION') || 'API Gateway for the SaziHotel multi-tenant platform';
  const swaggerVersion = configService.get<string>('SWAGGER_VERSION') || '1.0';

  const config = new DocumentBuilder()
    .setTitle(swaggerTitle)
    .setDescription(swaggerDescription)
    .setVersion(swaggerVersion)
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management endpoints')
    .addTag('tenants', 'Tenant management endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [IndividualProgramStats, TaxConfigurationDto, HotelOperationSettingsDto], // Include external contract classes
  });
  SwaggerModule.setup(configService.get<string>('SWAGGER_PATH') || 'api/docs', app, document);

  // Start the server
  const port = configService.get<number>('PORT') || 3000;
  await app.listen(port);
  console.log(`API Gateway is running on: http://localhost:${port}`);
  console.log(
    `Swagger documentation is available at: http://localhost:${port}/${configService.get<string>('SWAGGER_PATH') || 'api/docs'}`,
  );
}

bootstrap();
