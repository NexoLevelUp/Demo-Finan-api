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
      name: 'Base Financiera',
      fiscalId: 'BSF123456789',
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
      commercialName: 'Base Financiera Demo',
      legalName: 'Base Financiera S.A. de C.V.',
      taxId: 'BSF240404ABC',
      isActive: true
    }
  });

  console.log('✅ Seed completado exitosamente!');
  console.log(`📊 Creados:`);
  console.log(`   - ${roles.length} roles`);
  console.log(`   - 1 grupo: ${grupo.name}`);
  console.log(`   - 1 empresa: ${empresa.commercialName}`);
  
  console.log(`\n📝 USUARIO DE DEMO (PARA PRUEBAS RÁPIDAS):`);
  console.log(`   Email: TestsPortafo@devnexup.com`);
  console.log(`   Contraseña: DevDemoBaseFinan1`);
  console.log(`   Rol: Administrador`);
  console.log(`\n⚠️  NOTA: Para usar estas credenciales de demo:`);
  console.log(`   1. Crea el usuario en Firebase Authentication con email y contraseña`);
  console.log(`   2. Obtén el firebaseUid de Firebase`);
  console.log(`   3. Inserta manualmente en BD (tabla users) con ese UID`);
  console.log(`   4. Crea el registro en tabla user_companies para asignarlo a ACME1`);
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });