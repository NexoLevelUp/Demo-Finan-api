import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { DashboardService } from './dashboard.service';
import { EmpresaStatusListResponse } from './dto';

@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /**
   * GET /bsefinanciera/empresastatus?empresaId=empresa-123
   * Obtener el status de la empresa específica con la que está trabajando
   */
  @Get('empresastatus')
  async getEmpresaStatus(
    @Req() req: Request,
    @Query('empresaId') empresaId?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ): Promise<EmpresaStatusListResponse | any> {
    /*
    console.log('📊 [DASHBOARD-CONTROLLER] Usuario autenticado:', {
      userId: req.user?.sub,
      email: req.user?.email,
      role: req.user?.role
    });
    */
   

    if (!req.user?.sub) {
      throw new Error('Usuario no autenticado');
    }

    // Validar que se proporcione empresaId obligatoriamente
    if (!empresaId) {
      return {
        success: false,
        message: 'El parámetro empresaId es obligatorio',
        error: 'EMPRESA_ID_REQUIRED',
        example: '/bsefinanciera/empresastatus?empresaId=123',
        timestamp: new Date().toISOString()
      };
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;

    // Validar parámetros
    const validatedPage = Math.max(1, pageNum);
    const validatedLimit = Math.min(Math.max(1, limitNum), 100); // Máximo 100 registros

    return this.dashboardService.getEmpresaStatus(
      req.user.sub,
      validatedPage,
      validatedLimit,
      empresaId // Pasar empresaId del query parameter
    );
  }

  /**
   * GET /bsefinanciera/dashboard/stats
   * Obtener estadísticas generales del dashboard
   */
  @Get('dashboard/stats')
  async getDashboardStats(@Req() req: Request) {
   
    if (!req.user?.sub) {
      throw new Error('Usuario no autenticado');
    }

    return this.dashboardService.getDashboardStats(req.user.sub);
  }
}