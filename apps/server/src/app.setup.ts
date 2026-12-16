import { ValidationPipe } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import helmet from 'helmet'
import { ConfigService } from '@nestjs/config'
import { isTrustedClientOrigin } from './common/client-origin.js'

export function configureApp(app: NestExpressApplication, config: ConfigService) {
  app.use(helmet())
  app.enableCors({
    origin: (origin, callback) => callback(null, !origin || isTrustedClientOrigin(origin, config.get<string>('CLIENT_ORIGIN'))),
    credentials: true,
  })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
}
