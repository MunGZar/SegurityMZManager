import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: isProd ? undefined : false,
      contentSecurityPolicy: isProd ? undefined : false,
    }),
  );
  app.use(compression());
  app.use(cookieParser());

  // Habilitar CORS para permitir llamadas del frontend (soporta múltiples orígenes separados por coma)
  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
  });

  // Prefijo global para las rutas
  app.setGlobalPrefix('api');

  // Configuración de Swagger (solo fuera de producción)
  if (!isProd) {
    const config = new DocumentBuilder()
      .setTitle('SegurityMZ Manager API')
      .setDescription(
        'API para la administración de clientes, cotizaciones, instalaciones y finanzas',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  // Habilitar validaciones globales
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}/api`);
  if (!isProd) {
    console.log(
      `Swagger API docs available at: http://localhost:${port}/api/docs`,
    );
  }
}
void bootstrap();
