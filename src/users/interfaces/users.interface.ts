export class CreateUserRequest {
  username!: string;
  email!: string;
  password!: string;
  full_name!: string;
}

export class GetUserRequest {
  id!: number;
}

export class ListUsersRequest {
  page!: number;
  page_size!: number;
}

export class AuthenticateRequest {
  email!: string;
  password!: string;
}

export class UserResponse {
  id!: number;
  username!: string;
  email!: string;
  full_name!: string;
  created_at!: string;
}

export class ListUsersResponse {
  users!: UserResponse[];
  total!: number;
}

export class AuthResponse {
  success!: boolean;
  token!: string;
  user?: UserResponse;
}
