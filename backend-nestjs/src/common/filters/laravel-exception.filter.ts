import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class LaravelExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Une erreur interne est survenue.';
    let errors: Record<string, string[]> | undefined = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, any>;
        message = resObj.message || message;

        // Custom validation errors passed directly
        if (resObj.errors) {
          errors = resObj.errors;
        } else if (Array.isArray(resObj.message) && status === HttpStatus.UNPROCESSABLE_ENTITY) {
          // Flatten class-validator messages into Laravel-like errors object
          errors = {};
          for (const msg of resObj.message) {
            const parts = (msg as string).split(' ');
            const field = parts[0] || 'general';
            if (!errors[field]) errors[field] = [];
            errors[field].push(msg);
          }
          message = resObj.message[0] || 'Les données fournies ne sont pas valides.';
        }
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    const payload: Record<string, any> = { message };
    if (errors) {
      payload.errors = errors;
    }

    response.status(status).json(payload);
  }
}
