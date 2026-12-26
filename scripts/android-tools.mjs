import {existsSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const env=process.env
const sdk=[env.ANDROID_HOME,env.ANDROID_SDK_ROOT,resolve('.android-sdk'),join(homedir(),'Android/Sdk'),join(homedir(),'Library/Android/sdk')]
  .find(root=>root&&existsSync(join(root,'platforms/android-36/android.jar'))&&existsSync(join(root,'build-tools/36.0.0/aapt2')))
if(!sdk)throw Error('未找到 Android SDK Platform 36 和 Build Tools 36.0.0。Linux x64 可先运行 npm run android:setup。')
export const jar=join(sdk,'platforms/android-36/android.jar')
export const tool=name=>join(sdk,'build-tools/36.0.0',name)
export const run=(cmd,args,opts={})=>execFileSync(cmd,args,{stdio:'inherit',...opts})

export function verify(signed,version,files){
  run(tool('apksigner'),['verify','--verbose','--print-certs',signed])
  run(tool('zipalign'),['-c','-P','16','4',signed])
  const metadata=execFileSync(tool('aapt2'),['dump','badging',signed],{encoding:'utf8'})
  if(!metadata.includes("package: name='cn.yunhai.yijing'")||!metadata.includes("versionName='"+version+"'")
    ||!metadata.includes("launchable-activity: name='cn.yunhai.yijing.GameActivity'")||metadata.includes('uses-permission:'))
    throw Error('APK 清单检查失败\n'+metadata)
  for(const [name,bytes] of files){
    const web=execFileSync('unzip',['-p',signed,'assets/'+name],{maxBuffer:32*1024*1024})
    if(!web.equals(bytes))throw Error('APK 资源和预期不符 '+name)
  }
  console.log('签名、对齐、启动页、权限及 '+files.size+' 份离线资源校验通过')
}
