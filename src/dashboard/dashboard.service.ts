import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmpresaStatusResponse, EmpresaStatusListResponse } from './dto';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  /**
   * Obtener el status de las empresas del usuario autenticado
   * Si empresaId está especificado, filtra solo esa empresa
   */
  async getEmpresaStatus(
    userId: string,
    page: number = 1,
    limit: number = 10,
    empresaId?: string | null
  ): Promise<EmpresaStatusListResponse> {
    
    try {
      // Calcular offset para paginación
      const offset = (page - 1) * limit;

      // Construir condiciones de filtrado
      const whereConditions: any = {
        userId,
        isActive: true
      };

      // Si se especifica empresaId, filtrar por esa empresa específica
      if (empresaId) {
       
        whereConditions.companyId = BigInt(empresaId);
      }

      // Obtener empresas del usuario con información de status
      const [companies, total] = await Promise.all([
        this.prisma.userCompany.findMany({
          where: whereConditions,
          include: {
            company: {
              select: {
                id: true,
                commercialName: true,
                legalName: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
                primaryColor: true,
                secondaryColor: true,
                logoUrl: true
              }
            }
          },
          skip: offset,
          take: limit,
          orderBy: {
            company: {
              commercialName: 'asc'
            }
          }
        }),
        this.prisma.userCompany.count({
          where: whereConditions
        })
      ]);

      // Transformar los datos al formato de respuesta
      const empresaStatusList: EmpresaStatusResponse[] = companies.map((userCompany) => {
        const company = userCompany.company;
        
        // Determinar status basado en la lógica de negocio
        let status: 'active' | 'inactive' | 'pending' | 'suspended';
        if (company.isActive) {
          status = 'active';
        } else {
          status = 'inactive';
        }

        return {
          id: company.id.toString(), // Convertir BigInt a string
          name: company.commercialName,
          isActive: company.isActive,
          status,
          createdAt: company.createdAt,
          updatedAt: company.updatedAt
        };
      });

     

      return {
        companies: empresaStatusList,
        total,
        page,
        limit,
        hasNext: offset + limit < total,
        hasPrevious: page > 1
      };
    } catch (error) {
      // ⚠️ MODO DEMO: Si no hay BD, retornar datos mockeados
      const demoCompanies: EmpresaStatusResponse[] = [
        {
          id: '1',
          name: 'Base Financiera Demo',
          isActive: true,
          status: 'active',
          createdAt: new Date('2026-01-15'),
          updatedAt: new Date('2026-04-04')
        }
      ];

      // Si se solicitó una empresa específica, filtrar
      if (empresaId) {
        const filtered = demoCompanies.filter(c => c.id === empresaId);
        return {
          companies: filtered,
          total: filtered.length,
          page,
          limit,
          hasNext: false,
          hasPrevious: false
        };
      }

      // Aplicar paginación a los datos mockeados
      const offset = (page - 1) * limit;
      const paginated = demoCompanies.slice(offset, offset + limit);

      return {
        companies: paginated,
        total: demoCompanies.length,
        page,
        limit,
        hasNext: offset + limit < demoCompanies.length,
        hasPrevious: page > 1
      };
    }
  }

  /**
   * Obtener estadísticas generales del dashboard
   */
  async getDashboardStats(userId: string) {
    
    try {
      const [totalCompanies, activeCompanies, inactiveCompanies] = await Promise.all([
        this.prisma.userCompany.count({
          where: { userId }
        }),
        this.prisma.userCompany.count({
          where: {
            userId,
            isActive: true,
            company: {
              isActive: true
            }
          }
        }),
        this.prisma.userCompany.count({
          where: {
            userId,
            OR: [
              { isActive: false },
              {
                company: {
                  isActive: false
                }
              }
            ]
          }
        })
      ]);

      return {
        totalCompanies,
        activeCompanies,
        inactiveCompanies,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      // ⚠️ MODO DEMO: Retornar estadísticas mockeadas
      return {
        totalCompanies: 1,
        activeCompanies: 1,
        inactiveCompanies: 0,
        lastUpdated: new Date().toISOString()
      };
    }
  }
}