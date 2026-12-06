import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  // CORS: orígenes permitidos separados por coma en CORS_ORIGINS.
  // Si la variable está vacía, CORS queda desactivado (más seguro por defecto).
  const origenesPermitidos = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origenesPermitidos.length > 0 ? origenesPermitidos : false,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = Number(process.env.PORT ?? 3000);

  const builder = new DocumentBuilder()
    .setTitle('API Inventario de Dispositivos')
    .setDescription(
      'API REST para la gestión de inventario de dispositivos, categorías y control de acceso por roles (ADMIN y SOPORTE).',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Ingresa el token JWT obtenido en POST /auth/login',
      },
      'JWT-auth',
    );

  // Si hay URL pública, va primero para que "Try it out" apunte al servidor desplegado.
  if (process.env.API_PUBLIC_URL) {
    builder.addServer(process.env.API_PUBLIC_URL, 'Producción');
  }
  builder.addServer(`http://localhost:${port}`, 'Local');

  const document = SwaggerModule.createDocument(app, builder.build());
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
}
void bootstrap();
