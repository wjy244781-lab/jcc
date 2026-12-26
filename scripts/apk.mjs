// Android SDK build-tools pipeline. No Gradle daemon or remote dependency
// resolution is required, and the APK uses the same game code and assets as the web release.
import {androidAssets} from './android-assets.mjs'
import {jar,tool,run,verify} from './android-tools.mjs'
import {chmodSync,copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {randomBytes} from 'node:crypto'

const env=process.env
const jdk=name=>env.JAVA_HOME?join(env.JAVA_HOME,'bin',name):name
const version=JSON.parse(readFileSync('package.json','utf8')).version
const code=version.split('.').reduce((a,n)=>a*1000+Number(n),0)
if(!/^\d+\.\d{1,3}\.\d{1,3}$/.test(version)||code>2100000000)throw Error('版本号必须可转换为安卓 versionCode')
function signing(){
  let pass=env.YUNHAI_STORE_PASSWORD
  let keystore=env.YUNHAI_KEYSTORE
  const alias=env.YUNHAI_KEY_ALIAS||'yunhai'
  if(keystore){
    if(!pass||!existsSync(keystore))throw Error('请检查 YUNHAI_KEYSTORE 文件和 YUNHAI_STORE_PASSWORD')
  }else{
    const folder=join(homedir(),'.local/share/yunhai-yijing/signing')
    mkdirSync(folder,{recursive:true,mode:0o700})
    keystore=join(folder,'release.p12')
    const secret=join(folder,'release.pass')
    if(!existsSync(keystore)&&!existsSync(secret)){
      pass=randomBytes(32).toString('hex')
      const temp=mkdtempSync(join(folder,'.generate-'))
      try{
        const generated=join(temp,'release.p12')
        run(jdk('keytool'),['-genkeypair','-storetype','PKCS12','-keystore',generated,
          '-storepass:env','JCC_SIGN_PASS','-alias',alias,'-keyalg','RSA','-keysize','3072',
          '-validity','10000','-dname','CN=Yunhai Yijing, O=Yunhai, C=CN'],{env:{...env,JCC_SIGN_PASS:pass}})
        chmodSync(generated,0o600)
        writeFileSync(secret,pass+'\n',{mode:0o600,flag:'wx'})
        renameSync(generated,keystore)
        console.log('已创建本机签名，请私下备份整个签名目录',folder)
      }finally{rmSync(temp,{recursive:true,force:true})}
    }
    if(!existsSync(keystore)||!existsSync(secret))throw Error('签名文件不完整，请恢复备份 '+folder)
    pass=readFileSync(secret,'utf8').trim()
  }
  return {alias,keystore,pass}
}
mkdirSync('android/build',{recursive:true})
const work=mkdtempSync(resolve('android/build/apk-'))
const path=f=>join(work,f)
try{
  for(const d of ['assets','classes','dex'])mkdirSync(path(d))
  const files=await androidAssets()
  for(const [name,bytes] of files){
    const dest=join(path('assets'),name)
    mkdirSync(dirname(dest),{recursive:true})
    writeFileSync(dest,bytes)
  }
  run(tool('aapt2'),['compile','--dir','android/res','-o',path('res.zip')])
  run(tool('aapt2'),['link','--manifest','android/AndroidManifest.xml','--version-code',String(code),
    '--version-name',version,'-I',jar,'-A',path('assets'),'-o',path('game.apk'),path('res.zip')])
  const sources=readdirSync('android/src',{recursive:true}).filter(n=>n.endsWith('.java')).map(n=>join('android/src',n))
  run(jdk('javac'),['-encoding','UTF-8','-source','8','-target','8','-Xlint:-options','-bootclasspath',jar+':'+tool('core-lambda-stubs.jar'),'-d',path('classes'),...sources])
  const classes=readdirSync(path('classes'),{recursive:true}).filter(n=>n.endsWith('.class')).map(n=>join(path('classes'),n))
  run(tool('d8'),['--release','--min-api','26','--lib',jar,'--output',path('dex'),...classes])
  run('zip',['-q','-0',path('game.apk'),'classes.dex'],{cwd:path('dex')})
  run(tool('zipalign'),['-P','16','4',path('game.apk'),path('aligned.apk')])
  const {keystore,alias,pass}=signing()
  const signed=path('Yunhai.apk')
  run(tool('apksigner'),['sign','--ks',keystore,'--ks-key-alias',alias,
    '--ks-pass','env:JCC_STORE','--key-pass','env:JCC_KEY','--v4-signing-enabled','false',
    '--out',signed,path('aligned.apk')],{env:{...env,JCC_STORE:pass,JCC_KEY:env.YUNHAI_KEY_PASSWORD||pass}})
  verify(signed,version,files)
  copyFileSync(signed,'dist/Yunhai.apk')
  console.log('已生成 dist/Yunhai.apk，版本 '+version+' ('+code+')')
}finally{
  rmSync(work,{recursive:true,force:true})
}
