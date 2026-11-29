import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer, request } from 'node:https'
import { request as forward } from 'node:http'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { production } from './browser-support.mjs'
import { PROTOCOL } from '../dist/server/shared/protocol/messages.js'

const temp = await mkdtemp(join(tmpdir(),'abyss-tls-'))
const key = join(temp,'key.pem'), cert = join(temp,'cert.pem')
let app, proxy, client
try {
  execFileSync('openssl',['req','-new','-x509','-nodes','-newkey','rsa:2048','-days','1','-subj','/CN=localhost','-keyout',key,'-out',cert],{stdio:'ignore'})
  app = await production(process.cwd(),{ABYSS_DB_PATH:join(temp,'profiles.db')})
  const target = new URL(app.url)
  proxy = createServer({key:await readFile(key),cert:await readFile(cert)},(source,response)=>{
    const upstream = forward(new URL(source.url,target),{
      method:source.method,headers:{...source.headers,'x-forwarded-proto':'https'}
    },received=>{
      response.writeHead(received.statusCode,received.headers)
      received.pipe(response)
    })
    upstream.on('error',()=>response.writeHead(502).end())
    source.pipe(upstream)
  })
  proxy.on('upgrade',(source,socket,head)=>{
    const upstream = connect(Number(target.port),'127.0.0.1',()=>{
      const headers = Object.entries(source.headers).map(([key,value])=>key+': '+value)
      upstream.write([source.method+' '+source.url+' HTTP/1.1',...headers,'x-forwarded-proto: https','',''].join('\r\n'))
      if (head.length) upstream.write(head)
      socket.pipe(upstream).pipe(socket)
    })
    socket.on('error',()=>upstream.destroy())
    socket.on('close',()=>upstream.destroy())
    upstream.on('error',()=>socket.destroy())
  })
  proxy.listen(0,'127.0.0.1')
  await once(proxy,'listening')
  const url = 'https://127.0.0.1:'+proxy.address().port
  const ask = (path,method='GET',cookie) => new Promise((resolve,reject)=>{
    // The fixture is self-signed and local. Browser deployment uses publicly trusted TLS.
    const call = request(url+path,{method,rejectUnauthorized:false,headers:cookie && {Cookie:cookie}},response=>{
      let body = ''
      response.setEncoding('utf8').on('data',line=>{body+=line}).on('end',()=>resolve({code:response.statusCode,headers:response.headers,data:JSON.parse(body)}))
    })
    call.on('error',reject); call.end()
  })
  const health = await ask('/health')
  assert.equal(health.data.protocol,PROTOCOL)
  const signup = await ask('/api/profile','POST')
  assert.equal(signup.code,201)
  assert.match(signup.headers['set-cookie'][0],/HttpOnly; SameSite=Strict; Max-Age=2592000; Secure$/)
  const cookie = signup.headers['set-cookie'][0].split(';')[0]
  assert.equal((await ask('/api/profile','GET',cookie)).code,200)
  client = new WebSocket(url.replace(/^https/,'wss')+'/ws',{rejectUnauthorized:false,origin:url,headers:{Cookie:cookie}})
  const packets = []
  client.on('message',buffer=>packets.push(JSON.parse(buffer.toString())))
  await once(client,'open')
  client.send(JSON.stringify({type:'join',v:PROTOCOL,mode:'create',room:'',kit:'farmer',name:'Gezgin'}))
  for (let times=0; packets.length<2 && times<200; times++) await new Promise(resolve=>setTimeout(resolve,10))
  assert.equal(packets[0]?.type,'welcome')
  assert.equal(packets[1]?.type,'snapshot')
  const result={httpsHealth:200,secureCookie:true,httpsAuthenticatedProfile:200,wssJoin:true,protocol:PROTOCOL}
  await writeFile(new URL('../reports/alpha8-local-tls.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
} finally {
  client?.terminate()
  if (proxy) await new Promise(resolve=>proxy.close(resolve))
  await app?.stop()
  await rm(temp,{recursive:true,force:true})
}
