import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { UsersService } from './users.service';
import {
  CreateUserRequest,
  GetUserRequest,
  ListUsersRequest,
  AuthenticateRequest,
  UserResponse,
  ListUsersResponse,
  AuthResponse,
} from './interfaces/users.interface';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @GrpcMethod('UserService', 'CreateUser')
  async createUser(data: CreateUserRequest): Promise<UserResponse> {
    return this.usersService.createUser(data);
  }

  @GrpcMethod('UserService', 'GetUser')
  async getUser(data: GetUserRequest): Promise<UserResponse> {
    return this.usersService.getUser(data);
  }

  @GrpcMethod('UserService', 'ListUsers')
  async listUsers(data: ListUsersRequest): Promise<ListUsersResponse> {
    return this.usersService.listUsers(data);
  }

  @GrpcMethod('UserService', 'Authenticate')
  async authenticate(data: AuthenticateRequest): Promise<AuthResponse> {
    return this.usersService.authenticate(data);
  }
}
