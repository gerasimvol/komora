const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')

const root = path.resolve(__dirname, '..')
const output = path.join(root, 'docs/index.html')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

function image(file) {
  const type = file.endsWith('.jpg') ? 'jpeg' : 'png'
  const data = fs.readFileSync(path.join(root, 'assets', file), 'base64')
  return `data:image/${type};base64,${data}`
}

function buildPage() {
  const { outputFiles } = esbuild.buildSync({
    absWorkingDir: root,
    entryPoints: ['src/scene.js'],
    alias: { three: './lib/three.module.min.js' },
    bundle: true,
    minify: true,
    write: false,
  })
  const slots = {
    STYLES: '<style>' + read('src/styles.css') + '</style>',
    LICENSE: '<!--' + read('lib/LICENSE') + '-->',
    SCRIPT: '<script>' + outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
  }
  const template = read('src/template.html')
  for (const key of Object.keys(slots)) {
    if (template.split(`<!-- ${key} -->`).length !== 2) {
      throw new Error(`Expected exactly one ${key} marker in the template`)
    }
  }
  return template
    .replace(/<!-- (STYLES|LICENSE|SCRIPT) -->/g, (_, key) => slots[key])
    .replace(/src="assets\/([^"]+)"/g, (_, file) => `src="${image(file)}"`)
}

const html = buildPage()
if (process.argv.includes('--check')) {
  if (!fs.existsSync(output) || read('docs/index.html') !== html) {
    throw new Error('docs/index.html is missing or outdated. Run npm run build.')
  }
  console.log('The published page matches the source.')
} else {
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, html)
}
