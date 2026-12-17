import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'

@Injectable()
export class SuperadminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest()
    if (request.user?.role !== 'superadmin') throw new ForbiddenException('Superadmin access is required.')
    return true
  }
}
