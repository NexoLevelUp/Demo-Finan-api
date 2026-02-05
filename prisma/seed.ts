import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de datos por defecto...');

  // 1. Crear roles por defecto
  console.log('📝 Creando roles...');
  const roles = await Promise.all([
    prisma.role.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        name: 'Administrador',
        description: 'Acceso completo al sistema'
      }
    }),
    prisma.role.upsert({
      where: { id: 2 },
      update: {},
      create: {
        id: 2,
        name: 'Operador',
        description: 'Operaciones diarias del sistema'
      }
    }),
    prisma.role.upsert({
      where: { id: 3 },
      update: {},
      create: {
        id: 3,
        name: 'Autorizador',
        description: 'Autorización de transacciones'
      }
    }),
    prisma.role.upsert({
      where: { id: 4 },
      update: {},
      create: {
        id: 4,
        name: 'Consulta',
        description: 'Solo lectura del sistema'
      }
    }),
    prisma.role.upsert({
      where: { id: 5 },
      update: {},
      create: {
        id: 5,
        name: 'Cumplimiento',
        description: 'Supervisión y cumplimiento normativo'
      }
    })
  ]);

  // 2. Crear grupo principal
  console.log('🏢 Creando grupo principal...');
  const grupoId = 1n; // BigInt para seed
  const grupo = await prisma.group.upsert({
    where: { id: grupoId },
    update: {},
    create: {
      id: grupoId,
      name: 'Kailash',
      fiscalId: 'KAI123456789',
      isActive: true
    }
  });

  // 3. Crear empresa por defecto
  console.log('🏭 Creando empresa por defecto...');
  const empresaId = 1n; // BigInt para seed
  const empresa = await prisma.company.upsert({
    where: { id: empresaId },
    update: {},
    create: {
      id: empresaId,
      groupId: grupo.id,
      commercialName: 'ACME1',
      legalName: 'ACME Corporation S.A. de C.V.',
      taxId: 'ACM230101ABC',
      isActive: true
    }
  });

  console.log('✅ Seed completado exitosamente!');
  console.log(`📊 Creados:`);
  console.log(`   - ${roles.length} roles`);
  console.log(`   - 1 grupo: ${grupo.name}`);
  console.log(`   - 1 empresa: ${empresa.commercialName}`);
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });