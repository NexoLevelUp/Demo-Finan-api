import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty({ example: 'Login exitoso' })
  message: string;

  @ApiProperty({
    example: {
      id: 'usr_123456789',
      email: 'usuario@ejemplo.com', 
      name: 'Juan Pérez',
      role: 'user'
    }
  })
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token: string;

  @ApiProperty({ example: '7d' })
  expiresIn: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;
}