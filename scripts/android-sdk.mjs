// Optional project-local installation of the two build components and adb.
// Choose an existing SDK instead by setting ANDROID_HOME or ANDROID_SDK_ROOT.
import {createHash} from 'node:crypto'
import {createReadStream,existsSync,mkdirSync,mkdtempSync,renameSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'

const sdk=resolve('.android-sdk')
const parts=[
  ['platform-36_r02.zip','37607369a28c5b640b3a7998868d45898ebcb777565a0e85f9acf36f29631d2e','android-36','platforms/android-36','android.jar'],
  ['build-tools_r36_linux.zip','5d9ac77fb6ff43d9da518a337b4fcf8f9097113df531d99ccefe80ef7ce8250b','android-16','build-tools/36.0.0','apksigner'],
  ['platform-tools_r37.0.3-linux.zip','214548146cadb2ca3508143d8a1d4be4c59de5bb837253e3ede89ed74cf450d1','platform-tools','platform-tools','adb']
]
if(process.platform!=='linux'||process.arch!=='x64')throw Error('请手动安装 Android SDK Platform 36 与 Build Tools 36.0.0，并设置 ANDROID_HOME。')
mkdirSync(sdk,{recursive:true})
const work=mkdtempSync(join(sdk,'setup-'))
try{
  for(const [file,expected,root,relative,probe] of parts){
    const destination=join(sdk,relative)
    if(existsSync(join(destination,probe)))continue
    console.log('安装',relative)
    const archive=join(process.env.YUNHAI_SDK_ARCHIVES||work,file)
    if(!existsSync(archive)){
      execFileSync('curl',['-fSL','--retry','3','--max-time','600','--proto','=https',
        'https://dl.google.com/android/repository/'+file,'-o',archive],{stdio:'inherit'})
    }
    const hash=createHash('sha256')
    for await(const chunk of createReadStream(archive))hash.update(chunk)
    if(hash.digest('hex')!==expected)throw Error('SDK 文件校验失败 '+file)
    execFileSync('unzip',['-q',archive,'-d',work])
    mkdirSync(join(destination,'..'),{recursive:true})
    renameSync(join(work,root),destination)
  }
}finally{rmSync(work,{recursive:true,force:true})}
console.log('Android SDK 已就绪',sdk)
