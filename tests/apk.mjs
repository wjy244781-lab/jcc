import {readFileSync} from 'node:fs'
import {androidAssets} from '../scripts/android-assets.mjs'
import {verify} from '../scripts/android-tools.mjs'
const {version}=JSON.parse(readFileSync('package.json','utf8'))
verify('dist/Yunhai.apk',version,await androidAssets())
