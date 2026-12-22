// layers/user/domain/user.port.ts — что домену нужно от хранилища; не знает ни о HTTP, ни о DTO
import type { User } from './user.model'

export interface UserRepository {
  getAll(): Promise<User[]>
  findByEmail(email: string): Promise<User | null>
  create(user: Omit<User, 'id'>): Promise<User>
}
