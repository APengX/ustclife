import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
await build({entryPoints:['public/map.js'],bundle:true,minify:true,outfile:'public/map.bundle.js'})
writeFileSync('高新校区.html',readFileSync('public/index.html','utf8').replace(' src="./map.bundle.js">',()=>'>'+readFileSync('public/map.bundle.js','utf8')))
