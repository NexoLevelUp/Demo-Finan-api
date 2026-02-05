import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength, IsOptional, ValidateIf } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email del usuario (se puede usar email o username)',
    required: false
  })
  @ValidateIf(o => !o.username)
  @IsNotEmpty({ message: 'Email o username es requerido' })
  @IsEmail({}, { message: 'Debe ser un email válido' })
  email?: string;

  @ApiProperty({
    example: 'user@example.com',
    description: 'Username (tratado como email, se puede usar email o username)',
    required: false
  })
  @ValidateIf(o => !o.email)
  @IsNotEmpty({ message: 'Email o username es requerido' })
  @IsString({ message: 'Username debe ser texto' })
  username?: string;

  @ApiProperty({
    example: 'password123',
    description: 'Contraseña del usuario',
    minLength: 6
  })
  @IsString()
  @IsNotEmpty({ message: 'La contraseña es requerida' })
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;
}