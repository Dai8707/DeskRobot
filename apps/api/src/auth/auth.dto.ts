import { IsOptional, IsString, Length } from 'class-validator';

export class SmsLoginDto {
  @IsString()
  @Length(11, 11)
  phone!: string;

  @IsOptional()
  @IsString()
  nickname?: string;
}

export class AdminLoginDto {
  @IsString()
  username!: string;

  @IsString()
  password!: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken!: string;
}
