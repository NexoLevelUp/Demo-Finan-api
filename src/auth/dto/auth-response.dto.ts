import { ApiProperty } from '@nestjs/swagger';

export class CompanyDto {
  @ApiProperty({ example: '1' })
  id: string;

  @ApiProperty({ example: 'ACME1' })
  commercialName: string;

  @ApiProperty({ example: 'ACME Corporation S.A. de C.V.' })
  legalName: string;

  @ApiProperty({ example: 'ACM230101ABC' })
  taxId: string;

  @ApiProperty({ example: '#1E40AF', description: 'Color primario de la empresa', required: false })
  primaryColor?: string | null;

  @ApiProperty({ example: '#F59E0B', description: 'Color secundario de la empresa', required: false })
  secondaryColor?: string | null;

  @ApiProperty({ example: 'https://cdn.acme.com/logo.png', description: 'URL del logo de la empresa', required: false })
  logoUrl?: string | null;

  @ApiProperty({ example: true, description: 'Si la relación usuario-empresa está activa' })
  isActive: boolean;

  @ApiProperty({ example: true, description: 'Si la empresa está activa en el sistema' })
  companyIsActive: boolean;
}

export class AuthResponseDto {
  @ApiProperty({ example: 'Login exitoso' })
  message: string;

  @ApiProperty({
    example: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      email: 'user@example.com',
      firstName: 'Juan',
      lastName: 'Pérez',
      name: 'Juan Pérez',
      companies: [
        {
          id: '1',
          commercialName: 'ACME1',
          legalName: 'ACME Corporation S.A. de C.V.',
          taxId: 'ACM230101ABC',
          primaryColor: '#1E40AF',
          secondaryColor: '#F59E0B',
          logoUrl: 'https://cdn.acme.com/logo.png',
          isActive: true,
          companyIsActive: true
        },
        {
          id: '2',
          commercialName: 'BETA Corp',
          legalName: 'Beta Corporation Ltd.',
          taxId: 'BET230202XYZ',
          primaryColor: '#DC2626',
          secondaryColor: '#FBBF24',
          logoUrl: null,
          isActive: false,
          companyIsActive: true
        }
      ],
      role: 'Administrador',
      approvalStatus: 1
    }
  })
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    name: string;
    companies: CompanyDto[];
    role: string;
    approvalStatus: number;
  };

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'refresh_token_string...' })
  refreshToken: string;

  @ApiProperty({ example: '7d' })
  expiresIn: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001' })
  sessionId: string;
}