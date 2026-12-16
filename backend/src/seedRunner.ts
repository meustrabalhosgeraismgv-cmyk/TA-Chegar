import { seedInitialData } from './seed';
import { closeStore, initStore } from './store';

const run = async () => {
  await initStore();
  await seedInitialData();
  console.log('[seed] Base pronta.');
  await closeStore();
};

run().catch((error) => {
  console.error('[seed] Falha ao preparar a base de dados.', error);
  process.exit(1);
});
