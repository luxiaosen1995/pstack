import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'

const root = process.cwd()
const lib = path.join(root, 'lib')
fs.rmSync(lib, { recursive: true, force: true })
fs.mkdirSync(lib, { recursive: true })

await build({
  absWorkingDir: root,
  entryPoints: ['src/index.ts'],
  outfile: 'lib/index.js',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  legalComments: 'none',
  logLevel: 'info',
})

const client = await build({
  absWorkingDir: root,
  entryPoints: ['src/client/index.tsx'],
  bundle: true,
  write: false,
  platform: 'browser',
  format: 'cjs',
  target: 'es2020',
  jsx: 'automatic',
  minify: true,
  charset: 'utf8',
  external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  legalComments: 'none',
  logLevel: 'info',
})
const code = client.outputFiles[0]?.text ?? ''
const wrapped = [
  '/* dsh-pstack 客户端包：由 scripts/build.ts 生成，请勿手改。 */',
  'window.__ModuleLoader__.load({',
  '  id: "@luxiaosen1995/dsh-pstack",',
  '  factory: (require) => {',
  '    var module = { exports: {} };',
  '    var exports = module.exports;',
  code,
  '    return module.exports;',
  '  },',
  '});',
  '',
].join('\n')
fs.writeFileSync(path.join(lib, 'client.js'), wrapped, 'utf8')
process.stdout.write('已构建 lib/index.js 与 lib/client.js\n')
