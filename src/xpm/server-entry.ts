import { createApp } from './server';
import { resolveDataDir } from './server';

const PORT = parseInt(process.env.XCODE_REGISTRY_PORT || '3456', 10);
const app = createApp();

app.listen(PORT, () => {
  console.log(`XCODE Registry Server running on http://localhost:${PORT}`);
  console.log(`Data directory: ${resolveDataDir()}`);
});
