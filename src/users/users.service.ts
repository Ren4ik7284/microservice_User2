import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './users.entity';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import {
  CreateUserRequest,
  GetUserRequest,
  ListUsersRequest,
  AuthenticateRequest,
  UserResponse,
  ListUsersResponse,
  AuthResponse,
} from './interfaces/users.interface';

const JWT_SECRET = process.env.JWT_SECRET || 'secret123';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  private mapUserToResponse(user: User): UserResponse {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.fullName,
      created_at: user.createdAt ? user.createdAt.toISOString() : new Date().toISOString(),
    };
  }

  async createUser(request: CreateUserRequest): Promise<UserResponse> {
    const { username, email, password, full_name } = request;

    // Check if user already exists (performance optimization + early fail)
    const existing = await this.usersRepository.findOne({
      where: [{ username }, { email }],
    });
    if (existing) {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: 'User with this username or email already exists',
      });
    }

    try {
      const passwordHash = await bcrypt.hash(password, 10);
      const user = this.usersRepository.create({
        username,
        email,
        passwordHash,
        fullName: full_name,
      });

      const savedUser = await this.usersRepository.save(user);
      return this.mapUserToResponse(savedUser);
    } catch (err: any) {
      // Catch db-level unique constraint violations if race conditions occurred
      if (err.message && (err.message.includes('UNIQUE') || err.code === 'SQLITE_CONSTRAINT')) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'User with this username or email already exists',
        });
      }
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal database error',
      });
    }
  }

  async getUser(request: GetUserRequest): Promise<UserResponse> {
    const user = await this.usersRepository.findOne({ where: { id: request.id } });
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `User with id ${request.id} not found`,
      });
    }
    return this.mapUserToResponse(user);
  }

  async listUsers(request: ListUsersRequest): Promise<ListUsersResponse> {
    const page = request.page || 1;
    const pageSize = request.page_size || 10;
    const skip = (page - 1) * pageSize;

    try {
      const [users, total] = await this.usersRepository.findAndCount({
        order: { id: 'ASC' },
        take: pageSize,
        skip: skip,
      });

      return {
        users: users.map((user) => this.mapUserToResponse(user)),
        total,
      };
    } catch (err: any) {
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Failed to list users',
      });
    }
  }

  async authenticate(request: AuthenticateRequest): Promise<AuthResponse> {
    try {
      const user = await this.usersRepository.findOne({ where: { email: request.email } });
      if (!user) {
        return { success: false, token: '' };
      }

      const isPasswordValid = await bcrypt.compare(request.password, user.passwordHash);
      if (!isPasswordValid) {
        return { success: false, token: '' };
      }

      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
        expiresIn: '1d',
      });

      return {
        success: true,
        token,
        user: this.mapUserToResponse(user),
      };
    } catch (err: any) {
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Authentication error',
      });
    }
  }
}
