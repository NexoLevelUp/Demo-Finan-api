export interface EmpresaStatusResponse {
  id: string;
  name: string;
  isActive: boolean;
  status: 'active' | 'inactive' | 'pending' | 'suspended';
  lastActivity?: Date;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface EmpresaStatusListResponse {
  companies: EmpresaStatusResponse[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrevious: boolean;
}