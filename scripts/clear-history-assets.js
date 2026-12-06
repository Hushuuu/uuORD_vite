import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const sourceUrl = new URL('../src/data/ord-clear-histories.json', import.meta.url);
const assetPrefix = 'assets/ord-clear-histories-';
const batchSize = 20;
const moduleId = 'virtual:clear-history-index';
const resolvedModuleId = '\0' + moduleId;
const devIndexFile = assetPrefix + 'index.json';

async function createHistoryAssets() {
  const histories = JSON.parse(await readFile(sourceUrl, 'utf8'));
  histories.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));

  const files = new Map();
  const batches = [];
  const currentBatches = new Map();

  function addAsset(name, data) {
    const source = JSON.stringify(data);
    const hash = createHash('sha256').update(source).digest('hex').slice(0, 16);
    const file = assetPrefix + name + '-' + hash + '.json';
    files.set(file, source);
    return file;
  }

  const rows = histories.map((history) => {
    const { difficulty, elder, navigation, node, units } = history;
    let batch = currentBatches.get(difficulty);
    if (!batch || batch.records.length === batchSize) {
      batch = { index: batches.length, records: [] };
      batches.push(batch);
      currentBatches.set(difficulty, batch);
    }

    const offset = batch.records.length;
    batch.records.push(history);
    const unitCodes = [...new Set(units.map(({ code }) => code))];
    return [batch.index, offset, difficulty, elder, navigation, node, unitCodes];
  });

  const batchFiles = batches.map(({ records }) => (
    addAsset('batch', records).slice('assets/'.length)
  ));
  const indexFile = addAsset('index', { batchFiles, rows });
  return { files, indexFile };
}

export function clearHistoryAssets() {
  let dev = false;
  let assets;
  let sourceVersion;

  return {
    name: 'clear-history-assets',
    configResolved(config) {
      dev = config.command === 'serve';
    },
    async buildStart() {
      if (dev) return;
      this.addWatchFile(fileURLToPath(sourceUrl));
      assets = await createHistoryAssets();
    },
    resolveId(id) {
      if (id === moduleId) return resolvedModuleId;
    },
    load(id) {
      if (id !== resolvedModuleId) return;
      const file = dev ? devIndexFile : assets.indexFile;
      return `export default ${JSON.stringify('/' + file)};`;
    },
    generateBundle() {
      for (const [fileName, source] of assets.files) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const file = request.url.split('?')[0].slice(1);
        if (!file.startsWith(assetPrefix)) return next();

        try {
          if (file === devIndexFile || !assets) {
            const { mtimeMs, size } = await stat(sourceUrl);
            const version = `${mtimeMs}:${size}`;
            if (sourceVersion !== version) {
              assets = await createHistoryAssets();
              sourceVersion = version;
            }
          }
          const assetFile = file === devIndexFile ? assets.indexFile : file;
          const source = assets.files.get(assetFile);
          if (source === undefined) {
            response.statusCode = 404;
            return response.end();
          }

          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          if (file === devIndexFile) response.setHeader('Cache-Control', 'no-store');
          response.end(request.method === 'HEAD' ? undefined : source);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
