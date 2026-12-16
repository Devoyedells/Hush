import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { createHash } from 'node:crypto'
import { ILike, Repository } from 'typeorm'
import { UserEntity } from './user.entity.js'

@Injectable()
export class SuperadminSeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SuperadminSeederService.name)
  constructor(@InjectRepository(UserEntity) private readonly users: Repository<UserEntity>, private readonly config: ConfigService) {}

  async onApplicationBootstrap() {
    const email = this.config.get<string>('SUPERADMIN_EMAIL')?.trim().toLowerCase()
    if (!email || email.startsWith('your-')) return
    const user = await this.users.findOne({ where: { email: ILike(email) } })
    if (!user) {
      const googleSubject = `bootstrap:${createHash('sha256').update(email).digest('hex')}`
      await this.users.save(this.users.create({ googleSubject, email, fullName: 'Superadmin', avatarUrl: null, role: 'superadmin' }))
      this.logger.log('Superadmin seed account created; it will be linked at verified Google sign-in.')
      return
    }
    if (user.role === 'superadmin') return
    user.role = 'superadmin'
    await this.users.save(user)
    this.logger.log('Configured superadmin account was seeded.')
  }
}
