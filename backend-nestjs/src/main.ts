import { NestFactory } from '@nestjs/core';
import { ValidationPipe, ValidationError, HttpException, HttpStatus } from '@nestjs/common';
import { AppModule } from './app.module';
import { LaravelExceptionFilter } from './common/filters/laravel-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global API route prefix: /api
  app.setGlobalPrefix('api');

  // CORS matching frontend Vite dev server
  app.enableCors({
    origin: true,
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization',
  });

  // Global ValidationPipe formatted exactly like Laravel 422
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: (validationErrors: ValidationError[] = []) => {
        const errors: Record<string, string[]> = {};
        let firstMessage = 'Les données fournies ne sont pas valides.';

        for (const err of validationErrors) {
          const field = err.property;
          const constraints = err.constraints ? Object.values(err.constraints) : [];
          if (!errors[field]) {
            errors[field] = [];
          }
          errors[field].push(...constraints);
          if (firstMessage === 'Les données fournies ne sont pas valides.' && constraints.length > 0) {
            firstMessage = constraints[0];
          }
        }

        return new HttpException(
          {
            message: firstMessage,
            errors,
          },
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      },
    }),
  );

  // Global Laravel Exception Filter
  app.useGlobalFilters(new LaravelExceptionFilter());

  const port = process.env.PORT || 8000;
  await app.listen(port, '0.0.0.0');
  console.log(`NestJS SalesCRM Backend listening on port ${port} with prefix /api`);
}

bootstrap();
